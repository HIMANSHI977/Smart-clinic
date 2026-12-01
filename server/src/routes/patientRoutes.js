
import express from "express";

import {
  getPatients,
  getMyPatient,
  getPatientById,
  updatePatient,
  deletePatient
} from "../controllers/patientController.js";

import {
  protect,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get(
  "/",
  authorize("admin", "receptionist"),
  getPatients
);

router.get(
  "/me",
  authorize("patient"),
  getMyPatient
);

router.put(
  "/me",
  authorize("patient"),
  updatePatient
);

router.get(
  "/:id",
  authorize("admin", "receptionist", "doctor", "patient"),
  getPatientById
);

router.put(
  "/:id",
  authorize("admin", "receptionist", "patient"),
  updatePatient
);

router.delete(
  "/:id",
  authorize("admin", "receptionist"),
  deletePatient
);

export default router;
