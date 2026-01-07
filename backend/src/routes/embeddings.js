import express from "express";
import {
  storeProfileEmbedding,
  searchSimilarProfiles,
  collection,
} from "../db/vector.js";
import { sql } from "../db/postgres.js";
import {
  generateProfileSummary,
  processProfileForEmbedding,
  batchProcessProfiles,
} from "../services/embeddingService.js"; // Import the service

const router = express.Router();

// POST: Store profile embedding
router.post("/store", async (req, res) => {
  try {
    const result = await storeProfileEmbedding(req.body);
    res.status(201).json({
      success: true,
      message: "Profile embedding stored successfully",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// POST: Search similar profiles
router.post("/search", async (req, res) => {
  try {
    const { query, limit = 5 } = req.body;
    const results = await searchSimilarProfiles(query, limit);
    res.status(200).json({
      success: true,
      data: results,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// GET: Check collection status
router.get("/status", async (req, res) => {
  try {
    if (!collection) {
      return res.status(200).json({
        success: true,
        status: "not_initialized",
        message: "Vector database collection not initialized",
      });
    }

    const count = await collection.count();
    res.status(200).json({
      success: true,
      status: "active",
      collection_name: "oceanographic_profiles",
      document_count: count,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// GET: List all stored profiles
router.get("/profiles", async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const results = await collection.get({
      limit: parseInt(limit),
      include: ["metadatas", "documents"],
    });

    res.status(200).json({
      success: true,
      count: results.ids.length,
      data: results.metadatas.map((metadata, index) => ({
        id: results.ids[index],
        ...metadata,
        summary: results.documents[index],
      })),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Use the batch processing service for migration
router.post("/migrate-profiles", async (req, res) => {
  try {
    const { limit = 50 } = req.body || {};

    // Use the service function instead of duplicating logic
    const result = await batchProcessProfiles(limit);

    res.json({
      success: true,
      migrated: result.processed,
      total_processed: result.processed,
      message: `Migration completed. ${result.processed} profiles successfully migrated.`,
      details: result.results.slice(0, 5), // Show first 5 results
    });
  } catch (error) {
    console.error("Migration error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to migrate profiles to vector database",
    });
  }
});

// Process single profile endpoint
router.post("/process-profile", async (req, res) => {
  try {
    const { platform_number, cycle_number } = req.body;

    if (!platform_number || !cycle_number) {
      return res.status(400).json({
        success: false,
        message: "platform_number and cycle_number are required",
      });
    }

    const result = await processProfileForEmbedding(
      platform_number,
      cycle_number
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: `No measurements found for profile ${platform_number}_${cycle_number}`,
      });
    }

    res.status(201).json({
      success: true,
      message: "Profile processed and stored successfully",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

export default router;
