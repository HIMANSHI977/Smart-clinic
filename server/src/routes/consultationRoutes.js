
import express from "express";
import {
  createConsultation,
  getConsultations,
  getConsultationById,
  updateConsultation
} from "../controllers/consultationController.js";

import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get(
  "/",
  authorize("admin", "receptionist", "doctor", "patient"),
  getConsultations
);

router.get("/:id", getConsultationById);

router.post(
  "/",
  authorize("doctor"),
  createConsultation
);

router.put(
  "/:id",
  authorize("doctor"),
  updateConsultation
);

export default router;
