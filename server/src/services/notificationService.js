import Notification from "../models/Notification.js";
import User from "../models/User.js";

export const notifyUsers = async (userIds, notification) => {
  try {
    const uniqueIds = [...new Set(userIds.filter(Boolean).map((id) => id.toString()))];
    if (!uniqueIds.length) return;

    const preferencePath = notification.type === "consultation"
      ? "preferences.notifications.consultations"
      : "preferences.notifications.appointments";
    const users = await User.find({
      _id: { $in: uniqueIds },
      isActive: true,
      [preferencePath]: { $ne: false }
    }).select("_id");

    if (!users.length) return;
    await Notification.insertMany(users.map(({ _id }) => ({
      recipient: _id,
      type: notification.type,
      title: notification.title,
      message: notification.message
    })));
  } catch (error) {
    console.error("Notification delivery failed:", error.message);
  }
};