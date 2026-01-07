import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { initDB } from "./db/postgres.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { initVectorDB } from "./db/vector.js";

// Import routes
import chatRoutes from "./routes/chat.js";
import profileRoutes from "./routes/profiles.js";
import floatRoutes from "./routes/floats.js";
import bulkRoutes from "./routes/bulk.js";
import measureRoutes from "./routes/measure.js";
import embeddingRoutes from "./routes/embeddings.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:3000",
      "http://localhost:8080",
      "https://floatchat-ins.vercel.app",
    ], // Added 8080
    credentials: true,
  })
);
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Routes
app.use("/api/floats", floatRoutes);
app.use("/api/profiles", profileRoutes);
app.use("/api/measurements", measureRoutes);
app.use("/api/bulk", bulkRoutes);
app.use("/api/embeddings", embeddingRoutes);
app.use("/api/chat", chatRoutes);

// Health check
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "FloatChat API is running!",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// Database initialization
app.get("/api/init-db", initDB);

// Error handling middleware (must be last)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🌊 FloatChat backend running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}`);
  console.log(`💬 Chat API: http://localhost:${PORT}/api/chat`);
});

export default app;
