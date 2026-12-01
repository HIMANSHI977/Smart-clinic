
import mongoose from "mongoose";
import AppointmentSlot from "../models/AppointmentSlot.js";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await AppointmentSlot.init();
    console.log("MongoDB Connected Successfully");
  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);
    process.exit(1);
  }
};

export default connectDB;
