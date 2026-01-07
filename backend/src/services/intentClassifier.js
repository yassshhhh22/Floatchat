import { INTENT_DEFINITIONS } from "../config/intents.js";
import { entityExtractor } from "./entityExtractor.js";
import { llmClient } from "../utils/llmClient.js";

export class IntentClassifier {
  async classifyIntent(text) {
    try {
      // Step 1: Classify intent first
      const intentResult = await this.classifyWithLLM(text);
      const intentDef = INTENT_DEFINITIONS[intentResult.intent];

      if (!intentDef) {
        return this.createUnknownResponse();
      }

      // Step 2: Extract entities specific to this intent
      const entities = await entityExtractor.extractEntitiesForIntent(
        text,
        intentResult.intent,
        intentDef
      );

      // Step 3: Validate entities for this specific intent
      const validation = entityExtractor.validateEntitiesForIntent(
        entities,
        intentResult.intent,
        intentDef
      );

      return {
        intent: intentResult.intent,
        confidence: intentResult.confidence,
        entities: entities,
        handler_type: intentDef.handler_type,
        validation: validation,
        requires_entities: intentDef.entities?.length > 0,
      };
    } catch (error) {
      console.error("Intent classification failed:", error);
      return this.createUnknownResponse();
    }
  }

  async classifyWithLLM(text) {
    const intentPrompt = this.buildIntentClassificationPrompt(text);

    const response = await llmClient.generateResponse(intentPrompt);
    return this.parseIntentResponse(response);
  }

  buildIntentClassificationPrompt(text) {
    // Group intents by handler type for better context
    const sqlIntents = [];
    const semanticIntents = [];
    const systemIntents = [];

    Object.entries(INTENT_DEFINITIONS).forEach(([intent, def]) => {
      const intentInfo = `${intent}: ${def.description}`;

      if (def.handler_type === "sql") {
        sqlIntents.push(intentInfo);
      } else if (def.handler_type === "semantic") {
        semanticIntents.push(intentInfo);
      } else {
        systemIntents.push(intentInfo);
      }
    });

    return `Classify this ARGO float oceanographic data query: "${text}"

Available intent categories:

DIRECT DATA QUERIES (sql):
${sqlIntents.join("\n")}

COMPLEX ANALYSIS (semantic):
${semanticIntents.join("\n")}

SYSTEM QUERIES:
${systemIntents.join("\n")}

Rules:
1. Choose the most specific intent that matches the user's request
2. Consider what type of data or analysis they want
3. SQL intents are for direct data retrieval
4. Semantic intents are for analysis, comparisons, trends
5. System intents are for help or unclear requests
6. Confidence should reflect how well the query matches the intent

Return ONLY this JSON format:
{
  "intent": "INTENT_NAME",
  "confidence": 0.85
}`;
  }

  parseIntentResponse(response) {
    try {
      const jsonMatch = response.match(/\{[\s\S]*?\}/);
      if (!jsonMatch) {
        throw new Error("No JSON found in response");
      }

      const parsed = JSON.parse(jsonMatch[0]);

      // Validate intent exists
      if (!INTENT_DEFINITIONS[parsed.intent]) {
        return { intent: "UNKNOWN", confidence: 0.0 };
      }

      return {
        intent: parsed.intent,
        confidence: Math.max(0, Math.min(1, parsed.confidence || 0)),
      };
    } catch (error) {
      console.error("Failed to parse intent response:", response);
      return { intent: "UNKNOWN", confidence: 0.0 };
    }
  }

  createUnknownResponse() {
    return {
      intent: "UNKNOWN",
      confidence: 0.0,
      entities: {},
      handler_type: "system",
      validation: {
        missing: [],
        invalid: [],
        isValid: true,
        hasRequiredEntities: true,
      },
      requires_entities: false,
    };
  }
}

// Export singleton instance
export const intentClassifier = new IntentClassifier();
