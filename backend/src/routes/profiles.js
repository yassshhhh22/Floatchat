import express from "express";
import {
  getProfiles,
  getProfilesByFloat,
  getProfileByCycle,
  saveProfileData,
  updateProfile,
  deleteProfile,
} from "../controllers/profileController.js";

const router = express.Router();

// GET all profiles across floats
// POST add a profile (floatId is required in body for now, but also handled by param below)
router.route("/")
  .get(getProfiles);

// GET all profiles for a specific float
// POST add a profile for that float
router.route("/:platform_number")
  .get(getProfilesByFloat)
  .post(saveProfileData);

// GET a specific profile
// PUT update a specific profile
// DELETE remove a specific profile
router.route("/:platform_number/:cycle_number")
  .get(getProfileByCycle)
  .put(updateProfile)
  .delete(deleteProfile);

export default router;
