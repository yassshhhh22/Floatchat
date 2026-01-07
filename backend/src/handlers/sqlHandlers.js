import { sql } from "../db/postgres.js";
import { SQL_TEMPLATES } from "../config/queryTemplates.js";

export class SqlHandlers {
  async handle(intent, entities, sessionContext) {
    try {
      switch (intent) {
        case "GET_FLOAT_DATA":
          return await this.getFloatData(entities);

        case "GET_PROFILE_DATA":
          return await this.getProfileData(entities);

        case "GET_MEASUREMENTS":
          return await this.getMeasurements(entities);

        case "LOCATION_QUERY":
          return await this.getLocationData(entities);

        case "TIME_BASED_QUERY":
          return await this.getTimeBasedData(entities);

        case "DATA_QUALITY":
          return await this.getDataQuality(entities);

        case "FLOAT_STATUS":
          return await this.getFloatStatus(entities);

        default:
          throw new Error(`Unsupported SQL intent: ${intent}`);
      }
    } catch (error) {
      console.error(`SQL handler error for ${intent}:`, error);
      return {
        success: false,
        error: `Failed to retrieve ${intent
          .toLowerCase()
          .replace("_", " ")} data`,
        intent,
      };
    }
  }

  async getFloatData(entities) {
    const { platform_number } = entities;

    if (!platform_number) {
      return {
        success: false,
        error: "Platform number is required",
        intent: "GET_FLOAT_DATA",
      };
    }

    const result = await sql`
      SELECT * FROM floats WHERE platform_number = ${platform_number}
    `;

    if (result.length === 0) {
      return {
        success: false,
        error: `No data found for float ${platform_number}`,
        intent: "GET_FLOAT_DATA",
      };
    }

    return {
      success: true,
      data: result[0],
      intent: "GET_FLOAT_DATA",
      requiresRag: true,
      context: {
        query_type: "float_info",
        platform_number,
      },
    };
  }

  async getProfileData(entities) {
    const { platform_number, cycle_number } = entities;

    if (!platform_number) {
      return {
        success: false,
        error: "Platform number is required",
        intent: "GET_PROFILE_DATA",
      };
    }

    let result;

    if (cycle_number) {
      result = await sql`
        SELECT * FROM profiles 
        WHERE platform_number = ${platform_number} 
        AND cycle_number = ${cycle_number}
      `;
    } else {
      result = await sql`
        SELECT * FROM profiles 
        WHERE platform_number = ${platform_number} 
        ORDER BY cycle_number DESC 
        LIMIT 10
      `;
    }

    return {
      success: true,
      data: result,
      intent: "GET_PROFILE_DATA",
      requiresRag: true,
      context: {
        query_type: "profile_data",
        platform_number,
        cycle_number,
        profile_count: result.length,
      },
    };
  }

  async getMeasurements(entities) {
    const {
      platform_number,
      parameter_type,
      cycle_number,
      specific_date,
      date_range,
    } = entities;

    if (!platform_number) {
      return {
        success: false,
        error: "Platform number is required for measurements",
        intent: "GET_MEASUREMENTS",
      };
    }

    let result;

    if (parameter_type) {
      // Get specific parameter data with FULL arrays
      const standardParam = this.standardizeParameter(parameter_type);

      result = await sql`
        SELECT 
          p.platform_number,
          p.cycle_number,
          p.latitude,
          p.longitude,
          p.juld,
          p.direction,
          CASE 
            WHEN ${standardParam} = 'TEMP' THEN m.temp_adjusted
            WHEN ${standardParam} = 'PSAL' THEN m.psal_adjusted  
            WHEN ${standardParam} = 'PRES' THEN m.pres_adjusted
          END as parameter_values,
          CASE 
            WHEN ${standardParam} = 'TEMP' THEN m.temp_qc
            WHEN ${standardParam} = 'PSAL' THEN m.psal_qc
            WHEN ${standardParam} = 'PRES' THEN m.pres_qc
          END as qc_flags,
          -- Always include ALL arrays for potential cross-parameter plotting
          m.temp_adjusted,
          m.psal_adjusted,
          m.pres_adjusted,
          m.temp_qc,
          m.psal_qc,
          m.pres_qc,
          -- Include array lengths for validation
          array_length(m.temp_adjusted, 1) as temp_count,
          array_length(m.psal_adjusted, 1) as psal_count,
          array_length(m.pres_adjusted, 1) as pres_count,
          -- Include profile ID for debugging
          m.profile_id
        FROM measurements m
        JOIN profiles p ON m.profile_id = p.id
        WHERE p.platform_number = ${platform_number}
        ${cycle_number ? sql`AND p.cycle_number = ${cycle_number}` : sql``}
        ${this.buildDateFilter(specific_date, date_range)}
        ORDER BY p.cycle_number DESC
        LIMIT 50
      `;
    } else {
      // Get ALL measurement arrays for comprehensive plotting
      result = await sql`
        SELECT 
          p.platform_number,
          p.cycle_number,
          p.latitude,
          p.longitude,
          p.juld,
          p.direction,
          -- Return ALL parameter arrays for plotting (FULL ARRAYS)
          m.temp_adjusted,
          m.psal_adjusted,
          m.pres_adjusted,
          m.temp_qc,
          m.psal_qc,
          m.pres_qc,
          -- Calculate array lengths for validation
          array_length(m.temp_adjusted, 1) as temp_count,
          array_length(m.psal_adjusted, 1) as psal_count,
          array_length(m.pres_adjusted, 1) as pres_count,
          -- Include profile ID for debugging
          m.profile_id
        FROM measurements m
        JOIN profiles p ON m.profile_id = p.id
        WHERE p.platform_number = ${platform_number}
        ${cycle_number ? sql`AND p.cycle_number = ${cycle_number}` : sql``}
        ${this.buildDateFilter(specific_date, date_range)}
        ORDER BY p.cycle_number DESC
        LIMIT 20
      `;
    }

    return {
      success: true,
      data: result,
      intent: "GET_MEASUREMENTS",
      requiresRag: true,
      context: {
        query_type: "measurements",
        platform_number,
        parameter_type,
        cycle_number,
        specific_date,
        date_range,
        measurement_count: result.length,
        data_format: "arrays",
        plotting_ready: true,
      },
    };
  }

  async getLocationData(entities) {
    const { region, latitude, longitude, radius } = entities;

    let result;
    let searchMethod = "unknown";

    if (latitude && longitude) {
      // Coordinate-based search (LLM-resolved or user-provided)
      const searchRadius = radius || 500; // Default radius if not provided

      console.log(
        `Searching for floats within ${searchRadius}km of coordinates: ${latitude}, ${longitude} (Region: ${
          region || "N/A"
        })`
      );

      result = await sql`
        SELECT DISTINCT
          p.platform_number,
          f.project_name,
          f.pi_name,
          p.latitude,
          p.longitude,
          p.cycle_number,
          p.juld,
          (
            6371 * acos(
              cos(radians(${latitude})) * cos(radians(p.latitude)) * 
              cos(radians(p.longitude) - radians(${longitude})) + 
              sin(radians(${latitude})) * sin(radians(p.latitude))
            )
          ) AS distance_km
        FROM profiles p
        JOIN floats f ON p.platform_number = f.platform_number
        WHERE p.latitude IS NOT NULL 
        AND p.longitude IS NOT NULL
        AND (
          6371 * acos(
            cos(radians(${latitude})) * cos(radians(p.latitude)) * 
            cos(radians(p.longitude) - radians(${longitude})) + 
            sin(radians(${latitude})) * sin(radians(p.latitude))
          )
        ) <= ${searchRadius}
        ORDER BY distance_km
        LIMIT 100
      `;

      searchMethod = region
        ? "llm_resolved_coordinates"
        : "explicit_coordinates";
    } else if (region) {
      // Fallback: text-based search if coordinate resolution failed
      console.log(`Performing text-based search for region: ${region}`);

      result = await sql`
        SELECT DISTINCT
          p.platform_number,
          f.project_name,
          f.pi_name,
          p.latitude,
          p.longitude,
          COUNT(p.cycle_number) as profile_count,
          MAX(p.juld) as last_position_date
        FROM profiles p
        JOIN floats f ON p.platform_number = f.platform_number
        WHERE (f.project_name ILIKE ${"%" + region + "%"}
           OR f.pi_name ILIKE ${"%" + region + "%"})
        AND p.latitude IS NOT NULL 
        AND p.longitude IS NOT NULL
        GROUP BY p.platform_number, f.project_name, f.pi_name, p.latitude, p.longitude
        ORDER BY last_position_date DESC
        LIMIT 50
      `;

      searchMethod = "text_based_fallback";
    } else {
      return {
        success: false,
        error: "Either coordinates or region is required for location queries",
        intent: "LOCATION_QUERY",
      };
    }

    return {
      success: true,
      data: result,
      intent: "LOCATION_QUERY",
      requiresRag: true,
      context: {
        query_type: "location_search",
        region: region || null,
        coordinates:
          latitude && longitude
            ? {
                latitude,
                longitude,
                radius: radius || 500,
                llm_resolved: searchMethod === "llm_resolved_coordinates",
              }
            : null,
        float_count: result.length,
        search_method: searchMethod,
      },
    };
  }

  async getTimeBasedData(entities) {
    const { date_range, start_date, end_date } = entities;

    let result;

    if (start_date && end_date) {
      result = await sql`
        SELECT 
          p.platform_number,
          p.cycle_number,
          p.latitude,
          p.longitude,
          p.juld,
          CASE WHEN m.profile_id IS NOT NULL THEN 1 ELSE 0 END as has_measurements
        FROM profiles p
        LEFT JOIN measurements m ON p.id = m.profile_id
        WHERE p.juld BETWEEN ${start_date} AND ${end_date}
        ORDER BY p.juld DESC
        LIMIT 100
      `;
    } else if (date_range && date_range.includes("last")) {
      // Handle "last X months/days"
      const interval = this.parseInterval(date_range);
      result = await sql`
        SELECT 
          p.platform_number,
          p.cycle_number,
          p.latitude,
          p.longitude,
          p.juld,
          CASE WHEN m.profile_id IS NOT NULL THEN 1 ELSE 0 END as has_measurements
        FROM profiles p
        LEFT JOIN measurements m ON p.id = m.profile_id
        WHERE p.juld >= NOW() - INTERVAL ${interval}
        ORDER BY p.juld DESC
        LIMIT 100
      `;
    } else {
      return {
        success: false,
        error: "Valid date range is required",
        intent: "TIME_BASED_QUERY",
      };
    }

    return {
      success: true,
      data: result,
      intent: "TIME_BASED_QUERY",
      requiresRag: true,
      context: {
        query_type: "time_based",
        date_range,
        start_date,
        end_date,
        record_count: result.length,
      },
    };
  }

  async getDataQuality(entities) {
    const { platform_number, qc_flag, parameter_type } = entities;

    let result;

    if (platform_number) {
      result = await sql`
        SELECT 
          p.platform_number,
          p.cycle_number,
          CASE WHEN array_length(m.temp_qc, 1) > 0 THEN 'TEMP' END as has_temp,
          CASE WHEN array_length(m.psal_qc, 1) > 0 THEN 'PSAL' END as has_psal,
          CASE WHEN array_length(m.pres_qc, 1) > 0 THEN 'PRES' END as has_pres,
          array_length(m.temp_qc, 1) as temp_measurements,
          array_length(m.psal_qc, 1) as psal_measurements,
          array_length(m.pres_qc, 1) as pres_measurements
        FROM profiles p
        LEFT JOIN measurements m ON p.id = m.profile_id
        WHERE p.platform_number = ${platform_number}
        ORDER BY p.cycle_number DESC
        LIMIT 50
      `;
    } else {
      result = await sql`
        SELECT 
          p.platform_number,
          COUNT(m.profile_id) as profiles_with_measurements,
          COUNT(CASE WHEN array_length(m.temp_qc, 1) > 0 THEN 1 END) as temp_profiles,
          COUNT(CASE WHEN array_length(m.psal_qc, 1) > 0 THEN 1 END) as psal_profiles,
          COUNT(CASE WHEN array_length(m.pres_qc, 1) > 0 THEN 1 END) as pres_profiles
        FROM profiles p
        LEFT JOIN measurements m ON p.id = m.profile_id
        GROUP BY p.platform_number
        ORDER BY profiles_with_measurements DESC
        LIMIT 50
      `;
    }

    return {
      success: true,
      data: result,
      intent: "DATA_QUALITY",
      requiresRag: true,
      context: {
        query_type: "data_quality",
        platform_number,
        qc_flag,
        parameter_type,
        record_count: result.length,
      },
    };
  }

  async getFloatStatus(entities) {
    const { platform_number } = entities;

    if (!platform_number) {
      return {
        success: false,
        error: "Platform number is required",
        intent: "FLOAT_STATUS",
      };
    }

    const result = await sql`
      SELECT 
        f.platform_number,
        f.project_name,
        f.platform_type,
        f.pi_name,
        MAX(p.juld) as last_transmission,
        MAX(p.cycle_number) as last_cycle,
        COUNT(p.cycle_number) as total_cycles,
        MAX(p.latitude) as last_latitude,
        MAX(p.longitude) as last_longitude,
        CASE 
          WHEN MAX(p.juld) > NOW() - INTERVAL '30 days' THEN 'ACTIVE'
          WHEN MAX(p.juld) > NOW() - INTERVAL '90 days' THEN 'INACTIVE'
          ELSE 'LIKELY_DEAD'
        END as status
      FROM floats f
      LEFT JOIN profiles p ON f.platform_number = p.platform_number
      WHERE f.platform_number = ${platform_number}
      GROUP BY f.platform_number, f.project_name, f.platform_type, f.pi_name
    `;

    return {
      success: true,
      data: result[0] || null,
      intent: "FLOAT_STATUS",
      requiresRag: true,
      context: {
        query_type: "float_status",
        platform_number,
      },
    };
  }

  // Helper methods
  standardizeParameter(parameter) {
    const paramMap = {
      temperature: "TEMP",
      temp: "TEMP",
      salinity: "PSAL",
      psal: "PSAL",
      pressure: "PRES",
      pres: "PRES",
    };

    return paramMap[parameter.toLowerCase()] || parameter.toUpperCase();
  }

  // Add helper method for date filtering
  buildDateFilter(specific_date, date_range) {
    if (!specific_date && !date_range) {
      return sql``;
    }

    if (specific_date) {
      // Parse the specific date
      const parsedDate = this.parseSpecificDate(specific_date);
      if (parsedDate) {
        // Filter by date (within the same day)
        return sql`AND DATE(p.juld) = DATE(${parsedDate})`;
      }
    }

    if (date_range) {
      // Handle date ranges like "last 6 months", "last month"
      if (date_range.toLowerCase().includes("last")) {
        const interval = this.parseInterval(date_range);
        if (interval) {
          return sql`AND p.juld >= NOW() - INTERVAL ${sql(interval)}`;
        }
      }
    }

    return sql``;
  }

  // Add helper method to parse specific dates
  parseSpecificDate(dateString) {
    try {
      // Handle various date formats
      const currentYear = new Date().getFullYear();

      // Pattern: "14 sept" or "22nd sept"
      const septPattern = /(\d{1,2})(st|nd|rd|th)?\s*(sept?|september)/i;
      const match = dateString.match(septPattern);

      if (match) {
        const day = parseInt(match[1]);
        const month = 9; // September
        return `${currentYear}-${month.toString().padStart(2, "0")}-${day
          .toString()
          .padStart(2, "0")}`;
      }

      // Try direct parsing for ISO dates
      const parsed = new Date(dateString);
      if (!isNaN(parsed.getTime())) {
        return parsed.toISOString().split("T")[0];
      }

      return null;
    } catch (error) {
      console.error("Date parsing error:", error);
      return null;
    }
  }

  // Add helper method to parse intervals
  parseInterval(rangeString) {
    const lower = rangeString.toLowerCase();

    if (lower.includes("last month") || lower.includes("1 month")) {
      return "1 month";
    } else if (lower.includes("last 3 months") || lower.includes("3 months")) {
      return "3 months";
    } else if (lower.includes("last 6 months") || lower.includes("6 months")) {
      return "6 months";
    } else if (lower.includes("last year") || lower.includes("1 year")) {
      return "1 year";
    }

    return null;
  }
}

// Export singleton instance
export const sqlHandlers = new SqlHandlers();
