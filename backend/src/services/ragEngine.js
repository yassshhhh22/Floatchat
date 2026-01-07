import { llmClient } from "../utils/llmClient.js";
import { searchSimilarProfiles } from "../db/vector.js";

export class RAGEngine {
  async generateResponse(data, intent, entities, handlerType, context) {
    try {
      // Get relevant context from vector database if needed
      const vectorContext = await this.getVectorContext(
        intent,
        entities,
        context
      );

      // Create SUMMARY of data for LLM (not full arrays)
      const dataSummary = this.createDataSummary(data, intent, context);

      // Build prompt based on data SUMMARY (not full arrays)
      const prompt = this.buildRAGPrompt(
        dataSummary, // Use summary instead of full data
        intent,
        entities,
        handlerType,
        context,
        vectorContext
      );

      // Generate natural language response
      const response = await llmClient.generateResponse(prompt);

      // Format FULL data for frontend display (with arrays)
      const formattedData = this.formatDataForDisplay(data, intent, context);

      return {
        response,
        formatted_data: formattedData,
        context_used: vectorContext ? "vector_enhanced" : "data_only",
        generated_at: new Date().toISOString(),
      };
    } catch (error) {
      console.error("RAG generation failed:", error);
      return {
        response: this.createFallbackResponse(data, intent, context),
        formatted_data: this.formatDataForDisplay(data, intent, context),
        context_used: "fallback",
        error: error.message,
      };
    }
  }

  // NEW: Create summary for LLM (avoid token limit)
  createDataSummary(data, intent, context) {
    if (!Array.isArray(data)) return data;

    return data.map((profile) => {
      const summary = {
        platform_number: profile.platform_number,
        cycle_number: profile.cycle_number,
        latitude: profile.latitude,
        longitude: profile.longitude,
        date: profile.juld,
        direction: profile.direction,
      };

      // Add array length summaries (not full arrays)
      if (profile.temp_count) {
        summary.temperature_measurements = profile.temp_count;
        if (profile.temp_adjusted?.length > 0) {
          summary.temp_range = {
            min: Math.min(...profile.temp_adjusted.filter((v) => v != null)),
            max: Math.max(...profile.temp_adjusted.filter((v) => v != null)),
            avg:
              profile.temp_adjusted
                .filter((v) => v != null)
                .reduce((a, b) => a + b, 0) /
              profile.temp_adjusted.filter((v) => v != null).length,
          };
        }
      }

      if (profile.psal_count) {
        summary.salinity_measurements = profile.psal_count;
        if (profile.psal_adjusted?.length > 0) {
          summary.psal_range = {
            min: Math.min(...profile.psal_adjusted.filter((v) => v != null)),
            max: Math.max(...profile.psal_adjusted.filter((v) => v != null)),
            avg:
              profile.psal_adjusted
                .filter((v) => v != null)
                .reduce((a, b) => a + b, 0) /
              profile.psal_adjusted.filter((v) => v != null).length,
          };
        }
      }

      if (profile.pres_count) {
        summary.pressure_measurements = profile.pres_count;
        if (profile.pres_adjusted?.length > 0) {
          summary.depth_range = {
            min: Math.min(...profile.pres_adjusted.filter((v) => v != null)),
            max: Math.max(...profile.pres_adjusted.filter((v) => v != null)),
          };
        }
      }

      // If specific parameter requested, add its summary
      if (context?.parameter_type && profile.parameter_values) {
        const paramType = context.parameter_type.toUpperCase();
        summary.requested_parameter = paramType;
        summary.parameter_count = profile.parameter_values.length;

        const validValues = profile.parameter_values.filter((v) => v != null);
        if (validValues.length > 0) {
          summary.parameter_range = {
            min: Math.min(...validValues),
            max: Math.max(...validValues),
            avg: validValues.reduce((a, b) => a + b, 0) / validValues.length,
          };
        }
      }

      return summary;
    });
  }

  async getVectorContext(intent, entities, context) {
    // Only use vector context for semantic queries or when it adds value
    const vectorIntents = [
      "COMPARE_DATA",
      "TREND_ANALYSIS",
      "SEMANTIC_SEARCH",
      "RESEARCH_QUERY",
    ];

    if (!vectorIntents.includes(intent)) {
      return null;
    }

    try {
      // Build search query from entities
      const searchQuery = this.buildVectorSearchQuery(intent, entities);
      if (!searchQuery) return null;

      const vectorResults = await searchSimilarProfiles(searchQuery, 3);

      return vectorResults.length > 0
        ? {
            similar_profiles: vectorResults,
            search_query: searchQuery,
          }
        : null;
    } catch (error) {
      console.error("Vector context retrieval failed:", error);
      return null;
    }
  }

  buildVectorSearchQuery(intent, entities) {
    const { platform_number, platform_numbers, parameter_type, region } =
      entities;

    let query = "";

    if (platform_number) query += `platform ${platform_number} `;
    if (platform_numbers) query += `platforms ${platform_numbers.join(" ")} `;
    if (parameter_type) query += `${parameter_type} measurements `;
    if (region) query += `${region} region `;

    return query.trim() || null;
  }

  buildRAGPrompt(data, intent, entities, handlerType, context, vectorContext) {
    const basePrompt = `You are FloatChat, an expert assistant for ARGO float oceanographic data. 
Generate a helpful, informative response based on the query results.

Intent: ${intent}
Handler: ${handlerType}
Query Context: ${JSON.stringify(context, null, 2)}

Data Retrieved:
${JSON.stringify(data, null, 2)}

${
  vectorContext
    ? `Additional Context from Similar Profiles:
${JSON.stringify(vectorContext, null, 2)}`
    : ""
}

Instructions:
1. Provide a clear, conversational response about the oceanographic data
2. Include specific numbers, dates, and locations when available
3. Explain what the data means in oceanographic terms
4. If data is missing or limited, mention it clearly
5. Use emojis appropriately for better engagement
6. Keep response concise but informative
7. If comparing data, highlight key differences
8. For location queries, mention geographic context

Response style: Professional but friendly, like talking to a researcher colleague.`;

    return this.addIntentSpecificInstructions(basePrompt, intent, entities);
  }

  addIntentSpecificInstructions(basePrompt, intent, entities) {
    const intentInstructions = {
      GET_FLOAT_DATA: `Focus on: Platform details, deployment info, operational status, and project context.`,

      GET_MEASUREMENTS: `Focus on: Parameter values, depth ranges, measurement quality, and scientific interpretation of the data.`,

      LOCATION_QUERY: `Focus on: Geographic distribution, regional patterns, float coverage, and oceanographic significance of the location.`,

      FLOAT_STATUS: `Focus on: Operational status, last transmission, data completeness, and float lifecycle information.`,

      COMPARE_DATA: `Focus on: Key differences, similarities, trends, and scientific implications of the comparison.`,

      DATA_QUALITY: `Focus on: QC flags interpretation, data reliability, and recommendations for data usage.`,
    };

    const specificInstruction =
      intentInstructions[intent] || "Provide relevant oceanographic insights.";

    return `${basePrompt}

Specific focus for ${intent}: ${specificInstruction}`;
  }

  formatDataForDisplay(data, intent, context) {
    if (!data) return null;

    // Special handling for measurement arrays (for plotting)
    if (context?.data_format === "arrays" && Array.isArray(data)) {
      return {
        type: "measurement_arrays",
        count: data.length,
        profiles: data.map((profile) => {
          // Extract raw arrays directly from SQL results
          const measurements = {
            temperature: {
              values: profile.temp_adjusted || profile.parameter_values || [],
              qc_flags: profile.temp_qc || profile.qc_flags || [],
              count: profile.temp_count || profile.temp_adjusted?.length || 0,
            },
            salinity: {
              values: profile.psal_adjusted || [],
              qc_flags: profile.psal_qc || [],
              count: profile.psal_count || profile.psal_adjusted?.length || 0,
            },
            pressure: {
              values: profile.pres_adjusted || profile.depth_reference || [],
              qc_flags: profile.pres_qc || [],
              count: profile.pres_count || profile.pres_adjusted?.length || 0,
            },
          };

          // If specific parameter requested, prioritize that parameter's raw data
          if (context?.parameter_type) {
            const paramType = context.parameter_type.toUpperCase();
            if (paramType === "TEMP" && profile.parameter_values) {
              measurements.temperature.values = profile.parameter_values;
              measurements.temperature.qc_flags = profile.qc_flags || [];
              measurements.temperature.count =
                profile.parameter_values?.length || 0;
            } else if (paramType === "PSAL" && profile.parameter_values) {
              measurements.salinity.values = profile.parameter_values;
              measurements.salinity.qc_flags = profile.qc_flags || [];
              measurements.salinity.count =
                profile.parameter_values?.length || 0;
            } else if (paramType === "PRES" && profile.parameter_values) {
              measurements.pressure.values = profile.parameter_values;
              measurements.pressure.qc_flags = profile.qc_flags || [];
              measurements.pressure.count =
                profile.parameter_values?.length || 0;
            }
          }

          return {
            // Profile metadata
            platform_number: profile.platform_number,
            cycle_number: profile.cycle_number,
            latitude: profile.latitude,
            longitude: profile.longitude,
            date: profile.juld,
            direction: profile.direction,

            // Raw measurement arrays for plotting - FULL ARRAYS
            measurements: measurements,

            // REMOVED: Debug info to reduce response size
          };
        }),
        context: context?.query_type || "measurements",
        plotting_metadata: {
          parameter_requested: context?.parameter_type,
          total_measurements: data.reduce((sum, profile) => {
            const paramType = context?.parameter_type?.toUpperCase();
            if (paramType === "TEMP") {
              return (
                sum +
                (profile.temp_adjusted?.length ||
                  profile.parameter_values?.length ||
                  0)
              );
            } else if (paramType === "PSAL") {
              return (
                sum +
                (profile.psal_adjusted?.length ||
                  profile.parameter_values?.length ||
                  0)
              );
            } else if (paramType === "PRES") {
              return (
                sum +
                (profile.pres_adjusted?.length ||
                  profile.parameter_values?.length ||
                  0)
              );
            } else {
              // For all parameters
              return (
                sum +
                (profile.temp_adjusted?.length || 0) +
                (profile.psal_adjusted?.length || 0) +
                (profile.pres_adjusted?.length || 0)
              );
            }
          }, 0),
          ready_for_plotting: true,
        },
      };
    }

    // Handle regular array data (non-measurement arrays)
    if (Array.isArray(data)) {
      return {
        type: "table",
        count: data.length,
        data: data.slice(0, 10), // Limit display data
        has_more: data.length > 10,
        context: context?.query_type || "results",
      };
    } else if (typeof data === "object") {
      return {
        type: "object",
        data: data,
        context: context?.query_type || "single_result",
      };
    } else {
      return {
        type: "simple",
        data: data,
        context: context?.query_type || "value",
      };
    }

    // ADD THIS SECTION - Check for plotting keywords
    const plottingKeywords = ['plot', 'graph', 'chart', 'show', 'display', 'compare'];
    const queryText = result.context?.original_query?.toLowerCase() || '';
    const isPlottingQuery = plottingKeywords.some(keyword => queryText.includes(keyword));
    
    // ADD THIS SECTION - Add plotting metadata if measurement arrays present
    if (result.data?.profiles && Array.isArray(result.data.profiles) && isPlottingQuery) {
      result.data.plotting_metadata = {
        ready_for_plotting: true,
        total_measurements: result.data.profiles.length,
        parameter_requested: result.context?.parameter_type || 'temperature'
      };
    }
  }

  createFallbackResponse(data, intent, context) {
    const dataCount = Array.isArray(data) ? data.length : data ? 1 : 0;

    const fallbackResponses = {
      GET_FLOAT_DATA: `I found information about the requested ARGO float. Here are the details from our database.`,
      GET_MEASUREMENTS: `I retrieved ${dataCount} measurement records for your query. The data includes oceanographic parameters from the specified float.`,
      LOCATION_QUERY: `I found ${dataCount} floats in the requested area. These represent ARGO float deployments and their measurement locations.`,
      FLOAT_STATUS: `Here's the current status information for the requested float based on our latest data.`,
      COMPARE_DATA: `I've retrieved data for comparison between the specified floats. Here are the measurement records for analysis.`,
      DATA_QUALITY: `I've analyzed the data quality information for your request. Here are the quality control details.`,
    };

    return (
      fallbackResponses[intent] ||
      `I found ${dataCount} records matching your query. Here's the data from our ARGO float database.`
    );
  }
}

// Export singleton instance
export const ragEngine = new RAGEngine();
