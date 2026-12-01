import User from "../models/User.js";

export const getSettings = async (req, res) => {
  res.status(200).json({
    profile: {
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone,
      role: req.user.role
    },
    preferences: req.user.preferences || {
      notifications: { appointments: true, consultations: true }
    }
  });
};

export const updateSettings = async (req, res) => {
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

  if (req.body.preferences !== undefined) {
    const notifications = req.body.preferences?.notifications;
    if (
      !notifications ||
      (notifications.appointments !== undefined && typeof notifications.appointments !== "boolean") ||
      (notifications.consultations !== undefined && typeof notifications.consultations !== "boolean")
    ) {
      return res.status(400).json({ message: "Notification preferences must be boolean values" });
    }
    if (notifications.appointments !== undefined) {
      updates["preferences.notifications.appointments"] = notifications.appointments;
    }
    if (notifications.consultations !== undefined) {
      updates["preferences.notifications.consultations"] = notifications.consultations;
    }
  }

  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: "No settings were provided" });
  }

  try {
    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true
    }).select("-password");

    res.status(200).json({
      message: "Settings updated",
      profile: {
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      },
      preferences: user.preferences
    });
  } catch {
    res.status(500).json({ message: "Failed to update settings" });
  }
};