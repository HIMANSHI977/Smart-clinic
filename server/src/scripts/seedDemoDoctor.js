import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Doctor from "../models/Doctor.js";

dotenv.config();

const seedDemoDoctor = async () => {
  try {
    const required = ["MONGO_URI", "DEMO_DOCTOR_NAME", "DEMO_DOCTOR_EMAIL", "DEMO_DOCTOR_PASSWORD", "DEMO_DOCTOR_SPECIALIZATION", "DEMO_DOCTOR_QUALIFICATION"];
    const missing = required.filter((key) => !process.env[key]);
    if (missing.length) throw new Error(`Set these environment variables first: ${missing.join(", ")}`);
    if (process.env.DEMO_DOCTOR_PASSWORD.length < 8) throw new Error("DEMO_DOCTOR_PASSWORD must contain at least 8 characters");

    await mongoose.connect(process.env.MONGO_URI);
    const email = process.env.DEMO_DOCTOR_EMAIL.trim().toLowerCase();
    const existing = await User.findOne({ email });
    if (existing) throw new Error(`An account already exists for ${email}; no data was changed`);

    const user = await User.create({
      name: process.env.DEMO_DOCTOR_NAME.trim(),
      email,
      password: await bcrypt.hash(process.env.DEMO_DOCTOR_PASSWORD, 12),
      role: "doctor",
      phone: process.env.DEMO_DOCTOR_PHONE || "",
      isActive: true
    });
    await Doctor.create({
      user: user._id,
      specialization: process.env.DEMO_DOCTOR_SPECIALIZATION.trim(),
      qualification: process.env.DEMO_DOCTOR_QUALIFICATION.trim(),
      experience: Number(process.env.DEMO_DOCTOR_EXPERIENCE || 0),
      consultationFee: Number(process.env.DEMO_DOCTOR_FEE || 0),
      availability: [{
        day: process.env.DEMO_DOCTOR_DAY || "Monday",
        startTime: process.env.DEMO_DOCTOR_START || "09:00",
        endTime: process.env.DEMO_DOCTOR_END || "17:00"
      }],
      approvalStatus: "approved",
      isAvailable: true
    });
    console.log(`Demo doctor ${email} created and approved.`);
  } catch (error) {
    console.error("Demo doctor seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDemoDoctor();
