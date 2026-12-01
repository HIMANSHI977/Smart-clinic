
import mongoose from "mongoose";

const doctorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },
    specialization: {
      type: String,
      required: true
    },
    qualification: {
      type: String,
      required: true
    },
    experience: {
      type: Number,
      default: 0
    },
    consultationFee: {
      type: Number,
      default: 0,
      min: 0
    },
    availability: [
      {
        day: {
          type: String,
          enum: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday"
          ]
        },
        startTime: String,
        endTime: String
      }
    ],
    isAvailable: {
      type: Boolean,
      default: true
    },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved"],
      default: "approved"
    }
  },
  { timestamps: true }
);

const Doctor = mongoose.model("Doctor", doctorSchema);

export default Doctor;
