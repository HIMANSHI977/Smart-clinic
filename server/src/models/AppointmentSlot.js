import mongoose from "mongoose";

const appointmentSlotSchema = new mongoose.Schema(
  {
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
    appointmentDate: { type: Date, required: true },
    timeSlot: { type: String, required: true },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", required: true }
  },
  { timestamps: true }
);

appointmentSlotSchema.index(
  { doctor: 1, appointmentDate: 1, timeSlot: 1 },
  { unique: true, name: "one_active_appointment_per_doctor_slot" }
);

export default mongoose.model("AppointmentSlot", appointmentSlotSchema);
