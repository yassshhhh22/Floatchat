import express from "express";
import { chatController } from "../controllers/chatController.js";
import { intentClassifier } from "../services/intentClassifier.js";
import { sqlHandlers } from "../handlers/sqlHandlers.js";

const router = express.Router();

// POST /api/chat - Main chat endpoint
router.post("/", chatController.processMessage);

// POST /api/chat/intent - Test intent classification only
router.post("/intent", async (req, res) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        error: "Message text is required",
      });
    }

    const result = await intentClassifier.classifyIntent(text);

    res.json({
      success: true,
      text,
      classification: result,
    });
  } catch (error) {
    console.error("Intent classification error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to classify intent",
    });
  }
});

export default router;
