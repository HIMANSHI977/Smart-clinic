
import Consultation from "../models/Consultation.js";
import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import AppointmentSlot from "../models/AppointmentSlot.js";
import Patient from "../models/Patient.js";
import { notifyUsers } from "../services/notificationService.js";

export const createConsultation = async (req, res) => {
  try {
    const {
      appointmentId,
      symptoms,
      diagnosis,
      prescription,
      doctorNotes,
      followUpDate
    } = req.body;

    if (!appointmentId || !symptoms?.trim() || !diagnosis?.trim()) {
      return res.status(400).json({
        message: "Appointment, symptoms and diagnosis are required"
      });
    }

    const doctor = await Doctor.findOne({ user: req.user._id });

    if (!doctor) {
      return res.status(404).json({
        message: "Doctor profile not found"
      });
    }

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found"
      });
    }

    if (appointment.doctor.toString() !== doctor._id.toString()) {
      return res.status(403).json({
        message: "You can only manage your assigned appointments"
      });
    }

    if (!["confirmed", "completed"].includes(appointment.status)) {
      return res.status(400).json({
        message: "Consultation requires a confirmed appointment"
      });
    }

    const existing = await Consultation.findOne({
      appointment: appointmentId
    });

    if (existing) {
      return res.status(409).json({
        message: "Consultation already exists for this appointment"
      });
    }

    const consultation = await Consultation.create({
      appointment: appointment._id,
      patient: appointment.patient,
      doctor: doctor._id,
      symptoms,
      diagnosis,
      prescription: prescription || [],
      doctorNotes: doctorNotes || "",
      followUpDate: followUpDate || undefined
    });

    appointment.status = "completed";
    await appointment.save();
    await AppointmentSlot.deleteOne({ appointment: appointment._id });

    const patientProfile = await Patient.findById(appointment.patient).select("user");
    await notifyUsers([patientProfile?.user], {
      type: "consultation",
      title: "Visit record available",
      message: "Your clinician added a consultation and treatment record."
    });

    res.status(201).json({
      message: "Consultation created successfully",
      consultation
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to create consultation",
      error: error.message
    });
  }
};

export const getConsultations = async (req, res) => {
  try {
    let filter = {};

    if (req.user.role === "patient") {
      const patient = await Patient.findOne({ user: req.user._id });

      if (!patient) {
        return res.status(404).json({
          message: "Patient profile not found"
        });
      }

      filter.patient = patient._id;
    } else if (req.user.role === "doctor") {
      const doctor = await Doctor.findOne({ user: req.user._id });

      if (!doctor) {
        return res.status(404).json({
          message: "Doctor profile not found"
        });
      }

      filter.doctor = doctor._id;
    }

    const consultations = await Consultation.find(filter)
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
          select: "name email"
        }
      })
      .populate("appointment", "appointmentDate timeSlot status")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: consultations.length,
      consultations
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch consultations",
      error: error.message
    });
  }
};

export const getConsultationById = async (req, res) => {
  try {
    const consultation = await Consultation.findById(req.params.id)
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
          select: "name email"
        }
      })
      .populate("appointment", "appointmentDate timeSlot status");

    if (!consultation) {
      return res.status(404).json({
        message: "Consultation not found"
      });
    }

    if (req.user.role === "patient") {
      const patient = await Patient.findOne({ user: req.user._id });

      if (
        !patient ||
        consultation.patient._id.toString() !== patient._id.toString()
      ) {
        return res.status(403).json({ message: "Access denied" });
      }
    }

    if (req.user.role === "doctor") {
      const doctor = await Doctor.findOne({ user: req.user._id });

      if (
        !doctor ||
        consultation.doctor._id.toString() !== doctor._id.toString()
      ) {
        return res.status(403).json({ message: "Access denied" });
      }
    }

    res.status(200).json({ consultation });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch consultation",
      error: error.message
    });
  }
};

export const updateConsultation = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user._id });

    if (!doctor) {
      return res.status(404).json({
        message: "Doctor profile not found"
      });
    }

    const consultation = await Consultation.findOne({
      _id: req.params.id,
      doctor: doctor._id
    });

    if (!consultation) {
      return res.status(404).json({
        message: "Consultation not found"
      });
    }

    const allowedFields = [
      "symptoms",
      "diagnosis",
      "prescription",
      "doctorNotes",
      "followUpDate"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        consultation[field] = req.body[field];
      }
    });

    await consultation.save();

    res.status(200).json({
      message: "Consultation updated successfully",
      consultation
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update consultation",
      error: error.message
    });
  }
};
