import express from "express";
import { bulkInsertFromJSON } from "../controllers/bulkController.js";

const router = express.Router();

// POST bulk insert from your ARGO JSON format
router.post("/insert-json", bulkInsertFromJSON);

export default router;
