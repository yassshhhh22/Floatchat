import { ENTITY_DEFINITIONS } from "../config/intents.js";
import { llmClient } from "../utils/llmClient.js";

export class EntityExtractor {
  async extractEntitiesForIntent(text, intent, intentDefinition) {
    const requiredEntities = intentDefinition.entities || [];

    if (requiredEntities.length === 0) {
      return {};
    }

    const entityPrompt = this.buildIntentSpecificPrompt(
      text,
      intent,
      requiredEntities
    );

    try {
      const response = await llmClient.generateResponse(entityPrompt);
      const extractedEntities = this.parseEntityResponse(response);

      // Use LLM to resolve regional coordinates if region is mentioned
      const resolvedEntities = await this.resolveRegionalCoordinatesWithLLM(
        extractedEntities,
        intent,
        text
      );

      return this.standardizeEntities(resolvedEntities, requiredEntities);
    } catch (error) {
      console.error(`Entity extraction failed for intent ${intent}:`, error);
      return {};
    }
  }

  buildIntentSpecificPrompt(text, intent, requiredEntities) {
    const intentContext = this.getIntentContext(intent);

    const entityDescriptions = requiredEntities
      .map((entityType) => {
        const def = ENTITY_DEFINITIONS[entityType];
        if (!def) return null;

        let description = `- ${entityType}: ${def.description}
Examples: ${def.examples.join(", ")}
Format: ${def.format}
${def.aliases ? `Aliases: ${def.aliases.join(", ")}` : ""}`;

        // Add specific instructions for date entities
        if (entityType === "specific_date") {
          description += `
Note: Look for specific dates like "14 sept", "September 14", "22nd sept", "on date X". Extract exactly as mentioned.`;
        }

        if (entityType === "date_range") {
          description += `
Note: Look for time periods like "last month", "March 2024", "recent data". Extract the time expression.`;
        }

        // Add specific instructions for COMPARE_DATA intent
        if (intent === "COMPARE_DATA") {
          if (entityType === "platform_numbers") {
            description += `
Note: Extract ALL float numbers mentioned, return as array of strings: ["4901412", "5906468"]`;
          }
          if (entityType === "parameter_type") {
            description += `
Note: Extract the parameter being compared (temperature, salinity, pressure)`;
          }
          if (entityType === "region") {
            description += `
Note: Extract any geographic region mentioned for the comparison`;
          }
        }

        return description;
      })
      .filter(Boolean)
      .join("\n\n");

    return `The user's intent has been classified as: ${intent}
${intentContext}

Extract entities from the query: "${text}"

Required entities for this intent:
${entityDescriptions}

Important rules:
1. ONLY extract entities that are mentioned or clearly implied
2. For platform_number/platform_numbers: Must be 7-digit strings, not numbers
3. For parameter_type: Extract the measurement type being discussed
4. For dates: Extract specific dates or time periods mentioned
5. For specific_date: Look for exact dates like "14 sept", "September 22", etc.
6. For date_range: Look for periods like "last month", "recent", "March 2024"
7. Always return platform numbers as strings in quotes
8. Return empty object {} if no relevant entities found

Examples:
"Show me temperature data for float 1901750 on 14 sept"
→ {"platform_number": "1901750", "parameter_type": "temperature", "specific_date": "14 sept"}

"Get data from last month for float 4901412"  
→ {"platform_number": "4901412", "date_range": "last month"}

"Temperature measurements for float 1901750 on date September 14"
→ {"platform_number": "1901750", "parameter_type": "temperature", "specific_date": "September 14"}

Return ONLY a JSON object with found entities:`;
  }

  async resolveRegionalCoordinatesWithLLM(entities, intent, originalText) {
    // Only resolve coordinates for location queries that mention regions
    if (intent !== "LOCATION_QUERY" || !entities.region) {
      return entities;
    }

    // If coordinates are already provided, don't override them
    if (entities.latitude && entities.longitude) {
      return entities;
    }

    try {
      const coordinatePrompt = this.buildCoordinateResolutionPrompt(
        entities.region,
        originalText
      );
      const response = await llmClient.generateResponse(coordinatePrompt);
      const coordinates = this.parseCoordinateResponse(response);

      if (coordinates.latitude && coordinates.longitude) {
        console.log(
          `LLM resolved "${entities.region}" to coordinates: ${coordinates.latitude}, ${coordinates.longitude}, radius: ${coordinates.radius}km`
        );

        return {
          ...entities,
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
          radius: coordinates.radius,
        };
      }

      return entities;
    } catch (error) {
      console.error("Failed to resolve regional coordinates with LLM:", error);
      return entities; // Return original entities if resolution fails
    }
  }

  buildCoordinateResolutionPrompt(regionName, originalQuery) {
    return `You are an oceanographic expert. Determine the most appropriate coordinates and search radius for ARGO float data queries in the specified region.

Region mentioned: "${regionName}"
Original query: "${originalQuery}"

Your task:
1. Identify the central coordinates (latitude, longitude) for this ocean region
2. Determine an appropriate search radius in kilometers for ARGO float data
3. Consider the size and characteristics of the region
4. Use your knowledge of global ocean geography

Guidelines for different region types:
- Seas (Arabian Sea, Bay of Bengal): Use central coordinates, radius 300-600km
- Ocean basins (Indian Ocean): Use representative coordinates, radius 1000-2000km  
- Specific areas (Equatorial regions): Use appropriate equatorial coordinates, radius 500-1000km
- Coastal regions: Use coordinates that capture the marine area, radius 200-400km
- Current systems or fronts: Use coordinates of the main feature, radius 300-800km

Important oceanographic regions for reference:
- Arabian Sea: Northwestern Indian Ocean, bounded by Indian subcontinent and Arabian Peninsula
- Bay of Bengal: Northeastern Indian Ocean, bounded by India, Bangladesh, Myanmar
- Indian Ocean: Third largest ocean, spanning from Africa to Australia
- Equatorial Indian Ocean: Tropical belt around the equator in Indian Ocean
- Southern Ocean: Circumpolar ocean around Antarctica
- Andaman Sea: Marginal sea between Myanmar, Thailand, and Indonesia

Return ONLY a JSON object with coordinates and radius:
{
  "latitude": 15.0,
  "longitude": 65.0,
  "radius": 500,
  "reasoning": "Central Arabian Sea coordinates covering the main basin area"
}`;
  }

  parseCoordinateResponse(response) {
    try {
      let cleanResponse = response.trim();

      const jsonMatch = cleanResponse.match(/\{[\s\S]*?\}/);
      if (!jsonMatch) {
        throw new Error("No JSON found in coordinate response");
      }

      const parsed = JSON.parse(jsonMatch[0]);

      // Validate coordinate ranges
      const lat = parseFloat(parsed.latitude);
      const lon = parseFloat(parsed.longitude);
      const radius = parseFloat(parsed.radius);

      if (isNaN(lat) || lat < -90 || lat > 90) {
        throw new Error("Invalid latitude");
      }

      if (isNaN(lon) || lon < -180 || lon > 180) {
        throw new Error("Invalid longitude");
      }

      if (isNaN(radius) || radius <= 0 || radius > 5000) {
        throw new Error("Invalid radius");
      }

      return {
        latitude: lat,
        longitude: lon,
        radius: radius,
        reasoning: parsed.reasoning || "LLM-determined coordinates",
      };
    } catch (error) {
      console.error("Failed to parse coordinate response:", response, error);
      return {};
    }
  }

  getIntentContext(intent) {
    const contexts = {
      GET_FLOAT_DATA:
        "User wants basic information about a specific ARGO float. Look for platform/float numbers.",
      GET_PROFILE_DATA:
        "User wants profile data for specific float cycles. Look for platform numbers and cycle numbers.",
      GET_MEASUREMENTS:
        "User wants specific measurement data. Look for platform numbers, parameters, and cycles.",
      LOCATION_QUERY:
        "User wants data by location. Look for regions, coordinates, or place names mentioned in the query.",
      TIME_BASED_QUERY:
        "User wants data from specific time periods. Look for dates, time ranges, or temporal expressions.",
      COMPARE_DATA:
        "User wants to compare data. Look for multiple platform numbers or parameters to compare.",
      TREND_ANALYSIS:
        "User wants trend analysis. Look for parameters, regions, and time periods.",
      DATA_QUALITY:
        "User asks about data quality. Look for platform numbers and quality indicators.",
      FLOAT_STATUS:
        "User asks about float operational status. Look for platform numbers.",
      SEMANTIC_SEARCH:
        "Complex search query. Look for conditions, thresholds, and patterns.",
      RESEARCH_QUERY:
        "Research question. Look for scientific concepts and interpretation types.",
    };

    return contexts[intent] || "Extract entities relevant to this query.";
  }

  parseEntityResponse(response) {
    try {
      let cleanResponse = response.trim();

      const jsonMatch = cleanResponse.match(/\{[\s\S]*?\}/);
      if (!jsonMatch) {
        if (
          cleanResponse.toLowerCase().includes("no entities") ||
          cleanResponse.toLowerCase().includes("{}")
        ) {
          return {};
        }
        throw new Error("No valid JSON found in response");
      }

      const parsed = JSON.parse(jsonMatch[0]);
      return typeof parsed === "object" && parsed !== null ? parsed : {};
    } catch (error) {
      console.error("Failed to parse entity response:", response);
      return {};
    }
  }

  standardizeEntities(entities, requiredEntities) {
    const standardized = {};

    for (const entityType of requiredEntities) {
      const value = entities[entityType];

      if (value === undefined || value === null) {
        continue;
      }

      const definition = ENTITY_DEFINITIONS[entityType];

      if (definition?.standardized_values && typeof value === "string") {
        const standardValue =
          definition.standardized_values[value.toLowerCase()];
        standardized[entityType] = standardValue || value;
      } else {
        standardized[entityType] = value;
      }
    }

    return standardized;
  }

  validateEntitiesForIntent(entities, intent, intentDefinition) {
    const requiredEntities = intentDefinition.entities || [];
    const missing = [];
    const invalid = [];

    for (const entityType of requiredEntities) {
      const value = entities[entityType];

      if (!value) {
        // For location queries, if we have region, lat/lon are not strictly required
        // because they can be resolved by LLM
        if (
          intent === "LOCATION_QUERY" &&
          (entityType === "latitude" || entityType === "longitude") &&
          entities.region
        ) {
          continue;
        }
        missing.push(entityType);
        continue;
      }

      const validation = this.validateEntityValue(entityType, value);
      if (!validation.isValid) {
        invalid.push(`${entityType}: ${validation.error}`);
      }
    }

    return {
      missing,
      invalid,
      isValid: invalid.length === 0,
      hasRequiredEntities:
        missing.length === 0 ||
        (intent === "LOCATION_QUERY" && entities.region),
    };
  }

  validateEntityValue(entityType, value) {
    switch (entityType) {
      case "platform_number":
        if (!/^\d{7}$/.test(value)) {
          return { isValid: false, error: "must be 7-digit number" };
        }
        break;

      case "cycle_number":
        if (!/^\d+$/.test(String(value))) {
          return { isValid: false, error: "must be integer" };
        }
        break;

      case "platform_numbers":
        if (!Array.isArray(value) || !value.every((v) => /^\d{7}$/.test(v))) {
          return { isValid: false, error: "must be array of 7-digit numbers" };
        }
        break;

      case "latitude":
        const lat = parseFloat(value);
        if (isNaN(lat) || lat < -90 || lat > 90) {
          return { isValid: false, error: "must be between -90 and 90" };
        }
        break;

      case "longitude":
        const lon = parseFloat(value);
        if (isNaN(lon) || lon < -180 || lon > 180) {
          return { isValid: false, error: "must be between -180 and 180" };
        }
        break;
    }

    return { isValid: true };
  }
}

export const entityExtractor = new EntityExtractor();
