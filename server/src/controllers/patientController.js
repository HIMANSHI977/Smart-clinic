
import Patient from "../models/Patient.js";
import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import Appointment from "../models/Appointment.js";

const canAccessPatient = async (patient, user) => {
  if (["admin", "receptionist"].includes(user.role)) {
    return true;
  }

  if (user.role === "patient") {
    return patient.user.toString() === user._id.toString();
  }

  if (user.role === "doctor") {
    const doctor = await Doctor.findOne({ user: user._id });
    return Boolean(doctor && await Appointment.exists({
      doctor: doctor._id,
      patient: patient._id
    }));
  }

  return false;
};

export const getPatients = async (req, res) => {
  try {
    const patients = await Patient.find()
      .populate("user", "name email phone")
      .sort({ createdAt: -1 });

    res.status(200).json(patients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyPatient = async (req, res) => {
  try {
    const patient = await Patient.findOne({ user: req.user._id })
      .populate("user", "name email phone");

    if (!patient) {
      return res.status(404).json({ message: "Patient profile not found" });
    }

    res.status(200).json(patient);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getPatientById = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id)
      .populate("user", "name email phone");

    if (!patient) {
      return res.status(404).json({
        message: "Patient not found"
      });
    }

    if (!await canAccessPatient(patient, req.user)) {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    res.json(patient);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updatePatient = async (req, res) => {
  try {
    const patient = req.params.id === "me"
      ? await Patient.findOne({ user: req.user._id })
      : await Patient.findById(req.params.id);

    if (!patient) {
      return res.status(404).json({
        message: "Patient not found"
      });
    }

    if (!await canAccessPatient(patient, req.user)) {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    const allowedFields = [
      "dateOfBirth",
      "gender",
      "bloodGroup",
      "address",
      "emergencyContact",
      "allergies",
      "medicalHistory"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        patient[field] = req.body[field];
      }
    });

    await patient.save();

    if (
      patient.user.toString() === req.user._id.toString() ||
      ["admin", "receptionist"].includes(req.user.role)
    ) {
      const { name, phone } = req.body;

      await User.findByIdAndUpdate(patient.user, {
        ...(name !== undefined && { name }),
        ...(phone !== undefined && { phone })
      }, { runValidators: true });
    }

    const updatedPatient = await Patient.findById(patient._id)
      .populate("user", "name email phone");

    res.json({
      message: "Patient updated successfully",
      patient: updatedPatient
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deletePatient = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id);

    if (!patient) {
      return res.status(404).json({
        message: "Patient not found"
      });
    }

    await User.findByIdAndUpdate(patient.user, {
      isActive: false
    });

    await patient.deleteOne();

    res.json({
      message: "Patient record deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
