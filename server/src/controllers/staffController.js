import bcrypt from "bcryptjs";
import User from "../models/User.js";

const publicStaffFields = "name email phone role isActive createdAt";

export const getReceptionists = async (_req, res) => {
  try {
    const receptionists = await User.find({ role: "receptionist" })
      .select(publicStaffFields)
      .sort({ createdAt: -1 });

    res.status(200).json(receptionists);
  } catch {
    res.status(500).json({ message: "Failed to load receptionist accounts" });
  }
};

export const createReceptionist = async (req, res) => {
  try {
    const { name, email, password, phone = "" } = req.body;

    if (
      typeof name !== "string" || !name.trim() ||
      typeof email !== "string" || !email.trim() ||
      typeof password !== "string" || password.length < 8
    ) {
      return res.status(400).json({
        message: "Name, valid email and a password of at least 8 characters are required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const receptionist = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
      phone: typeof phone === "string" ? phone.trim() : "",
      role: "receptionist"
    });

    res.status(201).json({
      message: "Receptionist account created",
      receptionist: {
        id: receptionist._id,
        name: receptionist.name,
        email: receptionist.email,
        phone: receptionist.phone,
        role: receptionist.role,
        isActive: receptionist.isActive
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already registered" });
    }
    res.status(500).json({ message: "Failed to create receptionist account" });
  }
};

export const setReceptionistStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({ message: "isActive must be a boolean" });
    }

    const receptionist = await User.findOneAndUpdate(
      { _id: req.params.id, role: "receptionist" },
      { isActive },
      { new: true, runValidators: true }
    ).select(publicStaffFields);

    if (!receptionist) {
      return res.status(404).json({ message: "Receptionist account not found" });
    }

    res.status(200).json({
      message: `Receptionist account ${isActive ? "activated" : "deactivated"}`,
      receptionist
    });
  } catch {
    res.status(500).json({ message: "Failed to update receptionist account" });
  }
};

export const updateReceptionist = async (req, res) => {
  try {
    const updates = {};
    if (req.body.name !== undefined) {
      if (typeof req.body.name !== "string" || !req.body.name.trim()) {
        return res.status(400).json({ message: "Name cannot be empty" });
      }
      updates.name = req.body.name.trim();
    }
    if (req.body.phone !== undefined) {
      if (typeof req.body.phone !== "string") {
        return res.status(400).json({ message: "Phone must be a string" });
      }
      updates.phone = req.body.phone.trim();
    }
    if (!Object.keys(updates).length) {
      return res.status(400).json({ message: "Provide a name or phone to update" });
    }

    const receptionist = await User.findOneAndUpdate(
      { _id: req.params.id, role: "receptionist" },
      updates,
      { new: true, runValidators: true }
    ).select(publicStaffFields);

    if (!receptionist) {
      return res.status(404).json({ message: "Receptionist account not found" });
    }

    res.status(200).json({ message: "Receptionist account updated", receptionist });
  } catch {
    res.status(500).json({ message: "Failed to update receptionist account" });
  }
};