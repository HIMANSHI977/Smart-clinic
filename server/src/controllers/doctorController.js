
import Doctor from "../models/Doctor.js";
import User from "../models/User.js";
import bcrypt from "bcryptjs";

export const createDoctor = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      specialization,
      qualification,
      experience,
      consultationFee,
      availability
    } = req.body;

    if (
      !name || !email || !password ||
      !specialization || !qualification
    ) {
      return res.status(400).json({
        message: "Please provide all required doctor details"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters"
      });
    }

    const existingUser = await User.findOne({
      email: email.toLowerCase()
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: "doctor"
    });

    try {
      const doctor = await Doctor.create({
        user: user._id,
        specialization,
        qualification,
        experience,
        consultationFee,
        availability
      });

      res.status(201).json({
        message: "Doctor created successfully",
        doctor: await Doctor.findById(doctor._id)
          .populate("user", "name email phone")
      });
    } catch (error) {
      await User.findByIdAndDelete(user._id);
      throw error;
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getDoctors = async (req, res) => {
  try {
    const filter = req.user.role === "admin"
      ? {}
      : { user: { $in: await User.find({ role: "doctor", isActive: true }).distinct("_id") } };

    const doctors = await Doctor.find(filter)
      .populate("user", "name email phone isActive")
      .sort({ createdAt: -1 });

    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const approveDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({ message: "Doctor application not found" });
    }

    const user = await User.findById(doctor.user);
    if (!user || user.role !== "doctor") {
      return res.status(404).json({ message: "Doctor account not found" });
    }

    user.isActive = true;
    await user.save();
    doctor.approvalStatus = "approved";
    doctor.isAvailable = true;
    await doctor.save();

    res.status(200).json({
      message: "Doctor application approved",
      doctor: await Doctor.findById(doctor._id)
        .populate("user", "name email phone isActive")
    });
  } catch {
    res.status(500).json({ message: "Failed to approve doctor application" });
  }
};

export const getDoctorById = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id)
      .populate("user", "name email phone");

    if (!doctor) {
      return res.status(404).json({
        message: "Doctor not found"
      });
    }

    res.json(doctor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateDoctor = async (req, res) => {
  try {
    if (
      req.body.password !== undefined &&
      (typeof req.body.password !== "string" || req.body.password.length < 8)
    ) {
      return res.status(400).json({
        message: "A new password must contain at least 8 characters"
      });
    }

    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({
        message: "Doctor not found"
      });
    }

    const allowedFields = [
      "specialization",
      "qualification",
      "experience",
      "consultationFee",
      "availability",
      "isAvailable"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        doctor[field] = req.body[field];
      }
    });

    await doctor.save();

    const userUpdates = {};
    if (typeof req.body.name === "string") {
      userUpdates.name = req.body.name.trim();
    }
    if (typeof req.body.phone === "string") {
      userUpdates.phone = req.body.phone.trim();
    }
    if (typeof req.body.password === "string" && req.body.password.length) {
      userUpdates.password = await bcrypt.hash(req.body.password, 12);
    }
    if (Object.keys(userUpdates).length) {
      await User.findByIdAndUpdate(doctor.user, userUpdates, {
        runValidators: true
      });
    }

    const updatedDoctor = await Doctor.findById(doctor._id)
      .populate("user", "name email phone");

    res.json({
      message: "Doctor updated successfully",
      doctor: updatedDoctor
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({
        message: "Doctor not found"
      });
    }

    await User.findByIdAndUpdate(doctor.user, {
      isActive: false
    });

    await doctor.deleteOne();

    res.json({
      message: "Doctor deactivated successfully"
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
