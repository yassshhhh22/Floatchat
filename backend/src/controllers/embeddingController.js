import {
  processProfileForEmbedding,
  batchProcessProfiles,
} from "../services/embeddingService.js";
import { searchSimilarProfiles } from "../db/vector.js";
import ApiError from "../utils/ApiError.js";

// Process single profile for embedding
export const processProfile = async (req, res) => {
  const { platform_number, cycle_number } = req.params;

  const result = await processProfileForEmbedding(
    platform_number,
    cycle_number
  );

  if (!result) {
    throw new ApiError(404, "No measurements found for this profile");
  }

  res.status(200).json({
    message: "Profile processed and stored in vector database",
    data: result,
  });
};

// Batch process profiles
export const batchProcess = async (req, res) => {
  const { limit = 50 } = req.query;

  const result = await batchProcessProfiles(parseInt(limit));

  res.status(200).json({
    message: `Batch processing completed. Processed ${result.processed} profiles.`,
    data: result,
  });
};

// Search similar profiles
export const searchProfiles = async (req, res) => {
  const { query, limit = 5 } = req.body;

  if (!query) {
    throw new ApiError(400, "Query text is required");
  }

  const results = await searchSimilarProfiles(query, parseInt(limit));

  res.status(200).json({
    message: "Search completed",
    query,
    data: results,
  });
};
