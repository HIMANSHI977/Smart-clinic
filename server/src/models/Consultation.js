
import mongoose from "mongoose";

const consultationSchema = new mongoose.Schema(
  {
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      unique: true
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true
    },
    symptoms: {
      type: String,
      required: true
    },
    diagnosis: {
      type: String,
      required: true
    },
    prescription: [
      {
        medicine: {
          type: String,
          required: true
        },
        dosage: String,
        frequency: String,
        duration: String,
        instructions: String
      }
    ],
    doctorNotes: {
      type: String,
      default: ""
    },
    followUpDate: {
      type: Date
    }
  },
  { timestamps: true }
);

const Consultation = mongoose.model(
  "Consultation",
  consultationSchema
);

export default Consultation;
