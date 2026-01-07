import { INTENT_HANDLERS, INTENT_DEFINITIONS } from "../config/intents.js";
import { ragEngine } from "./ragEngine.js";

export class Dispatcher {
  constructor() {
    // Initialize handlers - we'll create these next
    this.sqlHandlers = null;
    this.semanticHandlers = null;
    this.systemHandlers = null;
  }

  // Main dispatch method
  async dispatch(classificationResult, sessionContext = {}) {
    const { intent, entities, handler_type, confidence, validation } =
      classificationResult;

    try {
      // Check if confidence meets threshold
      if (!this.meetsConfidenceThreshold(intent, confidence)) {
        return this.handleLowConfidence(intent, confidence, entities);
      }

      // Check if required entities are missing
      if (validation && !validation.isValid) {
        return this.handleInvalidEntities(intent, entities, validation);
      }

      // Route to appropriate handler based on handler_type
      switch (handler_type) {
        case "sql":
          return await this.handleSqlQuery(intent, entities, sessionContext);

        case "semantic":
          return await this.handleSemanticQuery(
            intent,
            entities,
            sessionContext
          );

        case "system":
          return await this.handleSystemQuery(intent, entities, sessionContext);

        default:
          throw new Error(`Unknown handler type: ${handler_type}`);
      }
    } catch (error) {
      console.error("Dispatch error:", error);
      return {
        success: false,
        error: "Failed to process your request. Please try again.",
        intent,
        handler_type: "system",
      };
    }
  }

  async handleSqlQuery(intent, entities, sessionContext) {
    // Lazy load SQL handlers
    if (!this.sqlHandlers) {
      const { sqlHandlers } = await import("../handlers/sqlHandlers.js");
      this.sqlHandlers = sqlHandlers;
    }

    const result = await this.sqlHandlers.handle(
      intent,
      entities,
      sessionContext
    );

    // If RAG engine is needed for natural language response
    if (result.success && result.requiresRag) {
      return await this.enhanceWithRAG(result, intent, entities, "sql");
    }

    return result;
  }

  async handleSemanticQuery(intent, entities, sessionContext) {
    // Lazy load semantic handlers
    if (!this.semanticHandlers) {
      const { semanticHandlers } = await import(
        "../handlers/semanticHandlers.js"
      );
      this.semanticHandlers = semanticHandlers;
    }

    const result = await this.semanticHandlers.handle(
      intent,
      entities,
      sessionContext
    );

    // Semantic queries typically need RAG for natural language responses
    if (result.success) {
      return await this.enhanceWithRAG(result, intent, entities, "semantic");
    }

    return result;
  }

  async handleSystemQuery(intent, entities, sessionContext) {
    // Lazy load system handlers
    if (!this.systemHandlers) {
      const { systemHandlers } = await import("../handlers/systemHandlers.js");
      this.systemHandlers = systemHandlers;
    }

    return await this.systemHandlers.handle(intent, entities, sessionContext);
  }

  async enhanceWithRAG(handlerResult, intent, entities, handlerType) {
    try {
      const ragResult = await ragEngine.generateResponse(
        handlerResult.data,
        intent,
        entities,
        handlerType,
        handlerResult.context
      );

      return {
        ...handlerResult,
        response: ragResult.response,
        formatted_data: ragResult.formatted_data,
        enhanced: true,
      };
    } catch (error) {
      console.error("RAG enhancement failed:", error);
      // Return original result if RAG fails
      return handlerResult;
    }
  }

  meetsConfidenceThreshold(intent, confidence) {
    const intentDef = this.getIntentDefinition(intent);
    const threshold = intentDef?.confidence_threshold || 0.5;
    return confidence >= threshold;
  }

  handleLowConfidence(intent, confidence, entities) {
    return {
      success: false,
      error: `I'm not confident about your request (${Math.round(
        confidence * 100
      )}% confidence). Could you please rephrase or be more specific?`,
      intent,
      confidence,
      entities,
      handler_type: "system",
      suggestions: this.getSuggestions(intent, entities),
    };
  }

  handleInvalidEntities(intent, entities, validation) {
    const missingEntities = validation.missing || [];
    const invalidEntities = validation.invalid || [];

    let errorMessage = "I need more information to help you:\n";

    if (missingEntities.length > 0) {
      errorMessage += `Missing: ${missingEntities.join(", ")}\n`;
    }

    if (invalidEntities.length > 0) {
      errorMessage += `Invalid: ${invalidEntities.join(", ")}\n`;
    }

    return {
      success: false,
      error: errorMessage.trim(),
      intent,
      entities,
      validation,
      handler_type: "system",
      suggestions: this.getEntitySuggestions(intent, missingEntities),
    };
  }

  getSuggestions(intent, entities) {
    const suggestions = {
      GET_FLOAT_DATA: [
        "Try: 'Tell me about float 4901412'",
        "Try: 'Show me details of platform 5906468'",
      ],
      GET_MEASUREMENTS: [
        "Try: 'Show me temperature data for float 4901412'",
        "Try: 'Get salinity measurements for cycle 150'",
      ],
      LOCATION_QUERY: [
        "Try: 'Show me floats in the Indian Ocean'",
        "Try: 'Find floats near 20N, 65E'",
      ],
      COMPARE_DATA: [
        "Try: 'Compare temperature between float 4901412 and 5906468'",
        "Try: 'How do salinity levels differ between regions?'",
      ],
    };

    return (
      suggestions[intent] || [
        "Try being more specific about what data you want",
        "Include float numbers, parameters, or locations in your query",
      ]
    );
  }

  getEntitySuggestions(intent, missingEntities) {
    const suggestions = [];

    if (missingEntities.includes("platform_number")) {
      suggestions.push("Please specify a float number (e.g., 4901412)");
    }

    if (missingEntities.includes("parameter_type")) {
      suggestions.push(
        "Please specify a parameter (temperature, salinity, or pressure)"
      );
    }

    if (missingEntities.includes("cycle_number")) {
      suggestions.push(
        "You can optionally specify a cycle number (e.g., cycle 150)"
      );
    }

    return suggestions;
  }

  getIntentDefinition(intent) {
    // Fix: Use imported INTENT_DEFINITIONS directly
    return INTENT_DEFINITIONS[intent];
  }

  // Method to update session context based on interaction
  updateSessionContext(sessionContext, intent, entities, result) {
    return {
      ...sessionContext,
      lastIntent: intent,
      lastEntities: entities,
      lastResult: result,
      timestamp: new Date().toISOString(),
    };
  }
}

// Export singleton instance
export const dispatcher = new Dispatcher();
