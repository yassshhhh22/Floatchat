import { CloudClient } from "chromadb";
import { HfInference } from "@huggingface/inference";
import ApiError from "../utils/ApiError.js";

// Initialize ChromaDB client
const client = new CloudClient({
  apiKey:
    process.env.CHROMA_API_KEY ,
  tenant: process.env.CHROMA_TENANT ,
  database: process.env.CHROMA_DATABASE,
});

// Initialize Hugging Face for embeddings
const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

let collection = null;

export const initVectorDB = async () => {
  try {
    // Create or get the collection for oceanographic profiles
    collection = await client.getOrCreateCollection({
      name: "oceanographic_profiles",
      metadata: { description: "ARGO float profile data with embeddings" },
    });

    console.log("Vector database initialized successfully");
    return collection;
  } catch (error) {
    console.error("Error initializing vector database:", error);
    throw new ApiError(500, "Failed to initialize vector database");
  }
};

// Generate embeddings using Hugging Face
export const generateEmbedding = async (text) => {
  try {
    const response = await hf.featureExtraction({
      model: "sentence-transformers/all-MiniLM-L6-v2",
      inputs: text,
    });
    return response;
  } catch (error) {
    console.error("Error generating embedding:", error);
    throw new ApiError(500, "Failed to generate embedding");
  }
};

// Store profile data with embeddings
export const storeProfileEmbedding = async (profileData) => {
  try {
    if (!collection) {
      await initVectorDB();
    }

    const {
      platform_number,
      cycle_number,
      date,
      lat,
      lon,
      parameters_available,
      qc_flags,
      summary_text,
    } = profileData;

    // Generate embedding from summary text
    const embedding = await generateEmbedding(summary_text);

    // Create unique ID for the document
    const documentId = `${platform_number}_cycle_${cycle_number}`;

    // Store in ChromaDB - Fix metadata types
    await collection.add({
      ids: [documentId],
      embeddings: [embedding],
      metadatas: [
        {
          platform_number: platform_number.toString(),
          cycle_number: parseInt(cycle_number),
          date: date ? date.toString() : null,
          lat: parseFloat(lat),
          lon: parseFloat(lon),
          // Convert arrays to comma-separated strings instead of JSON.stringify
          parameters_available: Array.isArray(parameters_available)
            ? parameters_available.join(",")
            : parameters_available?.toString() || "",
          qc_flags: Array.isArray(qc_flags)
            ? qc_flags.join(",")
            : qc_flags?.toString() || "",
        },
      ],
      documents: [summary_text],
    });

    console.log(`Stored embedding for profile ${documentId}`);
    return { success: true, documentId };
  } catch (error) {
    console.error("Error storing profile embedding:", error);
    throw new ApiError(500, "Failed to store profile embedding");
  }
};

// Search similar profiles using semantic search
export const searchSimilarProfiles = async (queryText, limit = 5) => {
  try {
    if (!collection) {
      await initVectorDB();
    }

    // Generate embedding for the query
    const queryEmbedding = await generateEmbedding(queryText);

    // Search in ChromaDB
    const results = await collection.query({
      queryEmbeddings: [queryEmbedding],
      nResults: limit,
      include: ["metadatas", "documents", "distances"],
    });

    return {
      success: true,
      results: results.metadatas[0].map((metadata, index) => ({
        ...metadata,
        summary: results.documents[0][index],
        similarity_score: 1 - results.distances[0][index], // Convert distance to similarity
      })),
    };
  } catch (error) {
    console.error("Error searching similar profiles:", error);
    throw new ApiError(500, "Failed to search similar profiles");
  }
};

export { collection };
