
import mongoose from "mongoose";

const patientSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },
    dateOfBirth: {
      type: Date
    },
    gender: {
      type: String,
      enum: ["male", "female", "other", "prefer_not_to_say"]
    },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
    },
    address: {
      type: String,
      default: ""
    },
    emergencyContact: {
      name: String,
      phone: String,
      relationship: String
    },
    allergies: {
      type: [String],
      default: []
    },
    medicalHistory: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

const Patient = mongoose.model("Patient", patientSchema);

export default Patient;
