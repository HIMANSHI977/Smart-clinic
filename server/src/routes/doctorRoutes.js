
import express from "express";

import {
  createDoctor,
  getDoctors,
  getDoctorById,
  updateDoctor,
  deleteDoctor,
  approveDoctor
} from "../controllers/doctorController.js";

import {
  protect,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.post(
  "/",
  authorize("admin"),
  createDoctor
);

router.get("/", getDoctors);

router.patch("/:id/approve", authorize("admin"), approveDoctor);

router.get("/:id", getDoctorById);

router.put(
  "/:id",
  authorize("admin"),
  updateDoctor
);

router.delete(
  "/:id",
  authorize("admin"),
  deleteDoctor
);

export default router;
