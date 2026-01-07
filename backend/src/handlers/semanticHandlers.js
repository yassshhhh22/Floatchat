import { sql } from "../db/postgres.js";
import { searchSimilarProfiles } from "../db/vector.js";

export class SemanticHandlers {
  async handle(intent, entities, sessionContext) {
    try {
      switch (intent) {
        case "COMPARE_DATA":
          return await this.handleCompareData(entities, sessionContext);

        case "TREND_ANALYSIS":
          return await this.handleTrendAnalysis(entities, sessionContext);

        case "SEMANTIC_SEARCH":
          return await this.handleSemanticSearch(entities, sessionContext);

        case "RESEARCH_QUERY":
          return await this.handleResearchQuery(entities, sessionContext);

        default:
          throw new Error(`Unsupported semantic intent: ${intent}`);
      }
    } catch (error) {
      console.error(`Semantic handler error for ${intent}:`, error);
      return {
        success: false,
        error: `Failed to process ${intent
          .toLowerCase()
          .replace("_", " ")} request`,
        intent,
      };
    }
  }

  async handleCompareData(entities, sessionContext) {
    const { platform_numbers, parameter_type, region, comparison_type } = entities;

    if (!platform_numbers || platform_numbers.length < 2) {
      return {
        success: false,
        error: "At least two platform numbers are required for comparison",
        intent: "COMPARE_DATA",
      };
    }

    // Get measurement data for each float
    const comparisonData = [];
    const profiles = []; // For plotting

    for (const platform_number of platform_numbers) {
      try {
        const floatData = await this.getFloatMeasurements(
          platform_number,
          parameter_type,
          region
        );
        
        // Add to profiles for plotting
        profiles.push(...floatData);
        
        comparisonData.push({
          platform_number,
          measurements: floatData,
          summary: this.summarizeFloatData(floatData, parameter_type),
        });
      } catch (error) {
        console.error(`Error processing float ${platform_number}:`, error);
        comparisonData.push({
          platform_number,
          measurements: [],
          summary: null,
          error: `Failed to get data for float ${platform_number}`
        });
      }
    }

    return {
      success: true,
      data: {
        type: "comparison",
        profiles: profiles, // Move profiles to data object for plotting
        comparison_results: comparisonData
      },
      intent: "COMPARE_DATA",
      requiresRag: true,
      context: {
        query_type: "comparison",
        platform_numbers,
        parameter_type,
        region,
        comparison_type,
        comparison_count: comparisonData.length,
      },
    };
  }

  async handleSemanticSearch(entities, sessionContext) {
    const { conditions, thresholds, patterns } = entities;

    // Use vector search for semantic queries
    const searchQuery = this.buildSemanticQuery(entities);

    try {
      const vectorResults = await searchSimilarProfiles(searchQuery, 10);

      return {
        success: true,
        data: vectorResults,
        intent: "SEMANTIC_SEARCH",
        requiresRag: true,
        context: {
          query_type: "semantic_search",
          search_query: searchQuery,
          conditions,
          result_count: vectorResults.length,
        },
      };
    } catch (error) {
      console.error("Vector search failed:", error);
      return {
        success: false,
        error: "Semantic search is currently unavailable",
        intent: "SEMANTIC_SEARCH",
      };
    }
  }

  async getFloatMeasurements(platform_number, parameter_type, region) {
    try {
      const result = await sql`
        SELECT 
          p.platform_number,
          p.cycle_number,
          p.latitude,
          p.longitude,
          p.juld as date,
          p.direction,
          m.temp_adjusted,
          m.psal_adjusted, 
          m.pres_adjusted,
          m.temp_qc,
          m.psal_qc,
          m.pres_qc
        FROM profiles p
        JOIN measurements m ON p.id = m.profile_id
        WHERE p.platform_number = ${platform_number}
        ORDER BY p.cycle_number DESC 
        LIMIT 10
      `;

      if (!result || result.length === 0) {
        console.log(`No data found for float ${platform_number}`);
        return [];
      }

      // Transform to match expected format with validation
      return result.map((profile) => ({
        platform_number: profile.platform_number,
        cycle_number: profile.cycle_number,
        latitude: profile.latitude || null,
        longitude: profile.longitude || null,
        date: profile.date || null, // Don't force invalid dates
        direction: profile.direction,
        measurements: {
          temperature: {
            values: Array.isArray(profile.temp_adjusted) ? profile.temp_adjusted : [],
            qc_flags: Array.isArray(profile.temp_qc) ? profile.temp_qc : []
          },
          salinity: {
            values: Array.isArray(profile.psal_adjusted) ? profile.psal_adjusted : [],
            qc_flags: Array.isArray(profile.psal_qc) ? profile.psal_qc : []
          },
          pressure: {
            values: Array.isArray(profile.pres_adjusted) ? profile.pres_adjusted : [],
            qc_flags: Array.isArray(profile.pres_qc) ? profile.pres_qc : []
          }
        }
      }));

    } catch (error) {
      console.error(`Error getting measurements for float ${platform_number}:`, error);
      return []; // Return empty array instead of undefined
    }
  }

  summarizeFloatData(data, parameter_type) {
    if (!data || !Array.isArray(data) || data.length === 0) {
      return {
        total_profiles: 0,
        error: "No data available"
      };
    }

    const summary = {
      total_profiles: data.length,
    };

    // Handle dates safely - filter out invalid dates
    const validDates = data
      .map(d => d.date || d.juld)
      .filter(date => date && !isNaN(new Date(date).getTime()))
      .map(date => new Date(date));

    if (validDates.length > 0) {
      summary.date_range = {
        start: new Date(Math.min(...validDates)).toISOString(),
        end: new Date(Math.max(...validDates)).toISOString(),
      };
    } else {
      summary.date_range = {
        start: null,
        end: null,
        error: "No valid dates found"
      };
    }

    // Handle coordinates safely
    const validLats = data.map(d => d.latitude).filter(Boolean);
    const validLons = data.map(d => d.longitude).filter(Boolean);

    if (validLats.length > 0 && validLons.length > 0) {
      summary.geographic_range = {
        lat_min: Math.min(...validLats),
        lat_max: Math.max(...validLats),
        lon_min: Math.min(...validLons),
        lon_max: Math.max(...validLons),
      };
    }

    // Add parameter-specific summary
    if (parameter_type) {
      const paramKey = parameter_type.toLowerCase();
      
      const values = data
        .flatMap((d) => {
          // Handle both old and new data structures
          if (d.measurements && d.measurements[paramKey]) {
            return d.measurements[paramKey].values || [];
          }
          // Fallback to direct property access
          const directField = paramKey === 'temperature' ? 'temp_adjusted' :
                             paramKey === 'salinity' ? 'psal_adjusted' : 'pres_adjusted';
          return d[directField] || [];
        })
        .filter((v) => v != null && typeof v === 'number' && !isNaN(v));
        
      if (values.length > 0) {
        summary.parameter_stats = {
          min: Math.min(...values),
          max: Math.max(...values),
          avg: values.reduce((a, b) => a + b, 0) / values.length,
          count: values.length,
        };
      } else {
        summary.parameter_stats = {
          error: "No valid parameter values found"
        };
      }
    }

    return summary;
  }

  buildSemanticQuery(entities) {
    const { conditions, thresholds, patterns } = entities;

    let query = "";
    if (conditions) query += `${conditions} `;
    if (thresholds) query += `${thresholds} `;
    if (patterns) query += `${patterns} `;

    return query.trim() || "oceanographic measurements";
  }

  async handleTrendAnalysis(entities, sessionContext) {
    // Placeholder for trend analysis - would need time series analysis
    return {
      success: true,
      data: { message: "Trend analysis coming soon" },
      intent: "TREND_ANALYSIS",
      requiresRag: true,
      context: { query_type: "trend_analysis" },
    };
  }

  async handleResearchQuery(entities, sessionContext) {
    // Placeholder for research queries - would use vector search + LLM analysis
    return {
      success: true,
      data: { message: "Research query analysis coming soon" },
      intent: "RESEARCH_QUERY",
      requiresRag: true,
      context: { query_type: "research_query" },
    };
  }
}

// Export singleton instance
export const semanticHandlers = new SemanticHandlers();
