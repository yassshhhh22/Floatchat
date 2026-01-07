import express from "express";
import {
  getAllMeasurements,
  getMeasurementsByProfile,
  saveMeasurementData,
  saveProfileWithMeasurements, // Add this import
  updateMeasurements,
  deleteMeasurements,
} from "../controllers/measureController.js";

const router = express.Router();

// GET all measurements
router.get("/", getAllMeasurements);

// POST profile with measurements (for JSON import)
router.post("/profile-with-measurements", saveProfileWithMeasurements);

// GET, POST, PUT, DELETE measurements by float + cycle
router
  .route("/:platform_number/:cycle_number")
  .get(getMeasurementsByProfile)
  .post(saveMeasurementData)
  .put(updateMeasurements)
  .delete(deleteMeasurements);

export default router;
