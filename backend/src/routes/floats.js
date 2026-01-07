import { Router } from "express";
import {
  saveFloatData,
  getFloatById,
  getAllFloats,
  updateFloatById,
  deleteFloatById,
} from "../controllers/floatController.js";

const router = Router();

// POST: Create float
// GET: Get all floats
router.route("/")
  .post(saveFloatData)
  .get(getAllFloats);

// GET: Get float by ID
// PUT: Update float by ID
// DELETE: Delete float by ID
router.route("/:id")
  .get(getFloatById)
  .put(updateFloatById)
  .delete(deleteFloatById);

export default router;
