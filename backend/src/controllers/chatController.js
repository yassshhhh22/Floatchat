import { intentClassifier } from "../services/intentClassifier.js";
import { dispatcher } from "../services/dispatcher.js";

// Session management (implement with Redis or in-memory store later)
const sessions = new Map();

const getSessionContext = (sessionId) => {
  if (!sessionId) return { history: [], context: {} };

  return (
    sessions.get(sessionId) || {
      sessionId,
      history: [],
      context: {},
      created: new Date().toISOString(),
    }
  );
};

const updateSessionContext = (sessionId, context) => {
  if (!sessionId) return;

  sessions.set(sessionId, {
    ...context,
    updated: new Date().toISOString(),
  });

  console.log(`Updated context for session ${sessionId}`);
};

const processMessage = async (req, res) => {
  try {
    const { text, sessionId } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        error: "Message text is required",
      });
    }

    console.log(`Processing message: "${text}" for session: ${sessionId}`);

    // Step 1: Classify intent and extract entities
    const classificationResult = await intentClassifier.classifyIntent(text);
    console.log("Classification result:", classificationResult);

    // Step 2: Get session context
    const sessionContext = getSessionContext(sessionId);

    // Step 3: Dispatch to appropriate handler
    const result = await dispatcher.dispatch(
      classificationResult,
      sessionContext
    );
    console.log("Dispatch result:", {
      success: result.success,
      intent: result.intent,
    });

    // Step 4: Update session context
    const updatedContext = dispatcher.updateSessionContext(
      sessionContext,
      classificationResult.intent,
      classificationResult.entities,
      result
    );

    // Step 5: Store updated context
    updateSessionContext(sessionId, updatedContext);

    // Step 6: Return comprehensive response
    const response = {
      success: result.success,
      message: text,
      intent: classificationResult.intent,
      confidence: classificationResult.confidence,
      entities: classificationResult.entities,
      handler_type: classificationResult.handler_type,
      sessionId,
      timestamp: new Date().toISOString(),
    };

    if (result.success) {
      response.response = result.response;
      response.data = result.formatted_data || result.data;
      response.enhanced = result.enhanced || false;
      response.context = result.context;
    } else {
      response.error = result.error;
      response.suggestions = result.suggestions;
    }

    res.json(response);
  } catch (error) {
    console.error("Chat processing error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to process your message. Please try again.",
      timestamp: new Date().toISOString(),
    });
  }
};

export const chatController = {
  processMessage,
  getSessionContext,
  updateSessionContext,
  sessions,
};
