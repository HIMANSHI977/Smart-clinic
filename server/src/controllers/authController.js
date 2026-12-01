
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Patient from "../models/Patient.js";
import Doctor from "../models/Doctor.js";

export const register = async (req, res) => {
  let user;

  try {
    const {
      name,
      email,
      password,
      phone,
      role = "patient",
      specialization,
      qualification,
      experience = 0,
      consultationFee = 0,
      availability
    } = req.body;

    if (!["patient", "doctor"].includes(role)) {
      return res.status(400).json({
        message: "Public registration is available for patients and doctor applications only"
      });
    }

    if (
      typeof name !== "string" || !name.trim() ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" || password.length < 8
    ) {
      return res.status(400).json({
        message: "Provide a name, valid email and password of at least 8 characters"
      });
    }

    if (role === "doctor") {
      if (
        typeof specialization !== "string" || !specialization.trim() ||
        typeof qualification !== "string" || !qualification.trim()
      ) {
        return res.status(400).json({
          message: "Doctor applications require a specialization and qualification"
        });
      }

      if (
        !Array.isArray(availability) ||
        availability.length === 0 ||
        availability.some((slot) =>
          !slot ||
          typeof slot.day !== "string" ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.startTime || "") ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.endTime || "") ||
          slot.startTime >= slot.endTime
        )
      ) {
        return res.status(400).json({
          message: "Doctor applications require at least one valid availability slot"
        });
      }
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: typeof phone === "string" ? phone.trim() : "",
      role,
      isActive: role === "patient"
    });

    if (role === "patient") {
      await Patient.create({ user: user._id });
    } else {
      await Doctor.create({
        user: user._id,
        specialization: specialization.trim(),
        qualification: qualification.trim(),
        experience,
        consultationFee,
        availability,
        isAvailable: false,
        approvalStatus: "pending"
      });
    }

    res.status(role === "doctor" ? 202 : 201).json({
      message: role === "doctor"
        ? "Doctor application submitted. Clinic administration must approve it before sign-in."
        : "Patient registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        ...(role === "doctor" && { approvalStatus: "pending" })
      }
    });
  } catch (error) {
    if (user) {
      await Doctor.deleteOne({ user: user._id }).catch(() => {});
      await User.findByIdAndDelete(user._id).catch(() => {});
    }

    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already registered" });
    }

    res.status(500).json({
      message: "Registration failed"
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    const supportedRoles = ["admin", "receptionist", "doctor", "patient"];

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    if (role !== undefined && !supportedRoles.includes(role)) {
      return res.status(400).json({ message: "Selected account role is invalid" });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user || !user.isActive || (role && user.role !== role)) {
      return res.status(401).json({
        message: "Invalid email, password, or selected account role"
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Login failed"
    });
  }
};

export const getMe = async (req, res) => {
  res.status(200).json({
    user: req.user
  });
};
