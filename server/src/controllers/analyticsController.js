import Appointment from "../models/Appointment.js";
import Consultation from "../models/Consultation.js";
import Doctor from "../models/Doctor.js";
import Patient from "../models/Patient.js";
import User from "../models/User.js";

export const getClinicAnalytics = async (_req, res) => {
  try {
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);
    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - 6);

    const [
      totalPatients,
      totalDoctors,
      totalReceptionists,
      appointmentsToday,
      pendingAppointments,
      totalConsultations,
      appointmentsByDay,
      appointmentsByStatus
    ] = await Promise.all([
      Patient.countDocuments(),
      Doctor.countDocuments({ isAvailable: true }),
      User.countDocuments({ role: "receptionist", isActive: true }),
      Appointment.countDocuments({
        appointmentDate: { $gte: todayStart, $lt: tomorrowStart }
      }),
      Appointment.countDocuments({ status: "pending" }),
      Consultation.countDocuments(),
      Appointment.aggregate([
        { $match: { appointmentDate: { $gte: weekStart, $lt: tomorrowStart } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$appointmentDate" }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Appointment.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ])
    ]);

    const activityByDay = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + index);
      const key = date.toISOString().slice(0, 10);
      return {
        date: key,
        label: date.toLocaleDateString("en", { weekday: "short" }),
        count: appointmentsByDay.find((item) => item._id === key)?.count || 0
      };
    });

    res.status(200).json({
      totals: {
        patients: totalPatients,
        doctors: totalDoctors,
        receptionists: totalReceptionists,
        appointmentsToday,
        pendingAppointments,
        consultations: totalConsultations
      },
      activityByDay,
      appointmentsByStatus: appointmentsByStatus.map(({ _id, count }) => ({ status: _id, count }))
    });
  } catch {
    res.status(500).json({ message: "Failed to load clinic analytics" });
  }
};