
import express from "express";

import {
  bookAppointment,
  getAppointments,
  getAppointmentById,
  updateAppointmentStatus
} from "../controllers/appointmentController.js";

import {
  protect,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// Book appointment
router.post(
  "/",
  authorize("admin", "receptionist", "patient"),
  bookAppointment
);

// Get appointments
router.get(
  "/",
  authorize("admin", "receptionist", "doctor", "patient"),
  getAppointments
);

// Get appointment details
router.get(
  "/:id",
  getAppointmentById
);

// Update appointment status
router.patch(
  "/:id/status",
  authorize("admin", "receptionist", "doctor", "patient"),
  updateAppointmentStatus
);

export default router;
