
import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";
import AppointmentSlot from "../models/AppointmentSlot.js";
import Patient from "../models/Patient.js";
import Doctor from "../models/Doctor.js";
import { notifyUsers } from "../services/notificationService.js";

const activeStatuses = ["pending", "confirmed"];

const populateAppointment = (query) => {
  return query
    .populate({
      path: "patient",
      populate: {
        path: "user",
        select: "name email phone"
      }
    })
    .populate({
      path: "doctor",
      populate: {
        path: "user",
        select: "name email phone"
      }
    })
    .populate("bookedBy", "name role");
};

const getPatientForUser = async (userId) => {
  return Patient.findOne({ user: userId });
};

// BOOK APPOINTMENT
export const bookAppointment = async (req, res) => {
  try {
    const {
      patientId,
      doctorId,
      appointmentDate,
      timeSlot,
      reason
    } = req.body;

    const patient = req.user.role === "patient"
      ? await getPatientForUser(req.user._id)
      : await Patient.findById(patientId);

    if (!patient) {
      return res.status(404).json({
        message: "Patient record not found"
      });
    }

    const doctor = await Doctor.findById(doctorId)
      .populate("user", "name email");

    if (!doctor || !doctor.isAvailable ||
        !doctor.user?.isActive) {
      return res.status(404).json({
        message: "Doctor is not available"
      });
    }

    if (!appointmentDate || !timeSlot || !reason) {
      return res.status(400).json({
        message: "Date, time and reason are required"
      });
    }

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(timeSlot)) {
      return res.status(400).json({
        message: "Use 24-hour time format, e.g. 14:30"
      });
    }

    const date = new Date(appointmentDate);

    if (Number.isNaN(date.getTime())) {
      return res.status(400).json({
        message: "Invalid appointment date"
      });
    }

    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);

    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    if (dayStart < new Date(new Date().setHours(0, 0, 0, 0))) {
      return res.status(400).json({
        message: "Past appointments cannot be booked"
      });
    }

    const dayName = date.toLocaleDateString("en-US", {
      weekday: "long"
    });

    const availability = doctor.availability.find(
      (item) => item.day === dayName
    );

    if (!availability) {
      return res.status(400).json({
        message: `Doctor is not available on ${dayName}`
      });
    }

    if (
      !availability.startTime ||
      !availability.endTime ||
      timeSlot < availability.startTime ||
      timeSlot >= availability.endTime
    ) {
      return res.status(400).json({
        message: "Selected time is outside doctor's working hours"
      });
    }

    const [hours, minutes] = timeSlot.split(":").map(Number);

    const requestedDateTime = new Date(date);
    requestedDateTime.setHours(hours, minutes, 0, 0);

    if (requestedDateTime <= new Date()) {
      return res.status(400).json({
        message: "Please select a future time"
      });
    }

    const existingAppointment = await Appointment.findOne({
      doctor: doctorId,
      appointmentDate: {
        $gte: dayStart,
        $lte: dayEnd
      },
      timeSlot,
      status: { $in: activeStatuses }
    });

    if (existingAppointment) {
      return res.status(409).json({
        message: "This doctor already has an appointment at this time"
      });
    }

    const appointmentId = new mongoose.Types.ObjectId();
    await AppointmentSlot.create({
      doctor: doctorId,
      appointmentDate: dayStart,
      timeSlot,
      appointment: appointmentId
    });

    let appointment;
    try {
      appointment = await Appointment.create({
        _id: appointmentId,
      patient: patient._id,
      doctor: doctorId,
      appointmentDate: dayStart,
      timeSlot,
      reason,
      bookedBy: req.user._id
      });
    } catch (error) {
      await AppointmentSlot.deleteOne({ appointment: appointmentId });
      throw error;
    }

    await notifyUsers([patient.user, doctor.user?._id], {
      type: "appointment",
      title: "Appointment request received",
      message: `A visit was requested for ${dayName} at ${timeSlot}.`
    });

    const result = await populateAppointment(
      Appointment.findById(appointment._id)
    );

    res.status(201).json({
      message: "Appointment booked successfully",
      appointment: result
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This doctor already has an appointment at this time"
      });
    }
    res.status(500).json({
      message: error.message
    });
  }
};

// GET ALL APPOINTMENTS
export const getAppointments = async (req, res) => {
  try {
    let filter = {};

    if (req.user.role === "patient") {
      const patient = await getPatientForUser(req.user._id);

      if (!patient) {
        return res.json([]);
      }

      filter.patient = patient._id;
    }

    if (req.user.role === "doctor") {
      const doctor = await Doctor.findOne({
        user: req.user._id
      });

      if (!doctor) {
        return res.json([]);
      }

      filter.doctor = doctor._id;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    if (req.query.date) {
      const date = new Date(req.query.date);

      if (Number.isNaN(date.getTime())) {
        return res.status(400).json({
          message: "Invalid date filter"
        });
      }

      const start = new Date(date);
      start.setHours(0, 0, 0, 0);

      const end = new Date(date);
      end.setHours(23, 59, 59, 999);

      filter.appointmentDate = {
        $gte: start,
        $lte: end
      };
    }

    const appointments = await populateAppointment(
      Appointment.find(filter).sort({
        appointmentDate: 1,
        timeSlot: 1
      })
    );

    res.json(appointments);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// GET SINGLE APPOINTMENT
export const getAppointmentById = async (req, res) => {
  try {
    const appointment = await populateAppointment(
      Appointment.findById(req.params.id)
    );

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found"
      });
    }

    const role = req.user.role;

    if (role === "patient") {
      const patient = await getPatientForUser(req.user._id);

      if (!patient ||
          appointment.patient._id.toString() !== patient._id.toString()) {
        return res.status(403).json({
          message: "Access denied"
        });
      }
    }

    if (role === "doctor") {
      const doctor = await Doctor.findOne({
        user: req.user._id
      });

      if (!doctor ||
          appointment.doctor._id.toString() !== doctor._id.toString()) {
        return res.status(403).json({
          message: "Access denied"
        });
      }
    }

    res.json(appointment);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// UPDATE APPOINTMENT STATUS
export const updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "confirmed",
      "rejected",
      "cancelled",
      "completed"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid appointment status"
      });
    }

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found"
      });
    }

    const role = req.user.role;

    if (role === "patient") {
      const patient = await getPatientForUser(req.user._id);

      if (
        !patient ||
        appointment.patient.toString() !== patient._id.toString() ||
        status !== "cancelled"
      ) {
        return res.status(403).json({
          message: "You can only cancel your own appointment"
        });
      }
    }

    if (role === "doctor") {
      const doctor = await Doctor.findOne({
        user: req.user._id
      });

      if (
        !doctor ||
        appointment.doctor.toString() !== doctor._id.toString() ||
        !["completed"].includes(status)
      ) {
        return res.status(403).json({
          message: "You cannot perform this action"
        });
      }
    }

    if (role === "receptionist" &&
        !["confirmed", "rejected", "cancelled"].includes(status)) {
      return res.status(403).json({
        message: "Receptionist cannot complete consultations"
      });
    }

    if (
      appointment.status === "completed" ||
      appointment.status === "cancelled" ||
      appointment.status === "rejected"
    ) {
      return res.status(400).json({
        message: "This appointment can no longer be modified"
      });
    }

    appointment.status = status;

    await appointment.save();

    if (!activeStatuses.includes(status)) {
      await AppointmentSlot.deleteOne({ appointment: appointment._id });
    }

    const patientProfile = await Patient.findById(appointment.patient).select("user");
    await notifyUsers([patientProfile?.user], {
      type: "appointment",
      title: `Appointment ${status}`,
      message: `Your appointment status is now ${status}.`
    });

    const result = await populateAppointment(
      Appointment.findById(appointment._id)
    );

    res.json({
      message: "Appointment status updated successfully",
      appointment: result
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};
