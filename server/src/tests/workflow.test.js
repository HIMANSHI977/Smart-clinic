import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { once } from "node:events";
import mongoose from "mongoose";
import { after, before, test } from "node:test";
import app from "../app.js";
import Appointment from "../models/Appointment.js";
import AppointmentSlot from "../models/AppointmentSlot.js";
import Doctor from "../models/Doctor.js";
import Patient from "../models/Patient.js";
import User from "../models/User.js";

const testUri = process.env.MONGO_TEST_URI;
const enabled = Boolean(testUri);
if (enabled) {
  const databaseName = new URL(testUri).pathname.replace(/^\//, "").split("?")[0];
  if (!/test/i.test(databaseName)) throw new Error("MONGO_TEST_URI database name must include 'test'");
}

let server;
let baseUrl;
const createdUsers = [];

before(async () => {
  if (!enabled) return;
  process.env.JWT_SECRET ||= "workflow-test-secret-with-enough-entropy";
  await mongoose.connect(testUri);
  await Promise.all([User.init(), Patient.init(), Doctor.init(), Appointment.init(), AppointmentSlot.init()]);
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    server.close();
    await once(server, "close");
  }
  if (enabled) {
    const userIds = createdUsers.map((id) => new mongoose.Types.ObjectId(id));
    const [patients, doctors] = await Promise.all([
      Patient.find({ user: { $in: userIds } }).distinct("_id"),
      Doctor.find({ user: { $in: userIds } }).distinct("_id")
    ]);
    await Promise.all([
      Appointment.deleteMany({ $or: [{ patient: { $in: patients } }, { doctor: { $in: doctors } }] }),
      AppointmentSlot.deleteMany({ doctor: { $in: doctors } }),
      Patient.deleteMany({ user: { $in: userIds } }),
      Doctor.deleteMany({ user: { $in: userIds } }),
      User.deleteMany({ _id: { $in: userIds } })
    ]);
    await mongoose.disconnect();
  }
});

test("doctor application approval and appointment slot workflow", { skip: !enabled }, async () => {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const admin = await User.create({
    name: "Workflow Admin",
    email: `admin-${suffix}@example.test`,
    password: await bcrypt.hash("workflow-admin-pass", 4),
    role: "admin"
  });
  createdUsers.push(admin._id.toString());
  const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: admin.email, password: "workflow-admin-pass", role: "admin" })
  });
  const { token: adminJwt } = await adminLogin.json();

  const patientResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Workflow Patient", email: `patient-${suffix}@example.test`, password: "patient-pass-123" })
  });
  assert.equal(patientResponse.status, 201);
  const patient = await patientResponse.json();
  createdUsers.push(patient.user.id);
  const patientLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: patient.user.email, password: "patient-pass-123", role: "patient" })
  });
  const { token: patientJwt } = await patientLogin.json();

  const date = new Date();
  date.setDate(date.getDate() + 2);
  date.setHours(0, 0, 0, 0);
  const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
  const applicationResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Workflow Doctor", email: `doctor-${suffix}@example.test`, password: "doctor-pass-123",
      role: "doctor", specialization: "Family medicine", qualification: "MD",
      availability: [{ day: weekday, startTime: "00:00", endTime: "23:59" }]
    })
  });
  assert.equal(applicationResponse.status, 202);
  const application = await applicationResponse.json();
  createdUsers.push(application.user.id);
  const lockedLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: application.user.email, password: "doctor-pass-123", role: "doctor" })
  });
  assert.equal(lockedLogin.status, 401);

  const pendingDoctor = await Doctor.findOne({ user: application.user.id });
  const approvalResponse = await fetch(`${baseUrl}/api/doctors/${pendingDoctor._id}/approve`, {
    method: "PATCH", headers: { Authorization: `Bearer ${adminJwt}` }
  });
  assert.equal(approvalResponse.status, 200);
  const doctorLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: application.user.email, password: "doctor-pass-123", role: "doctor" })
  });
  assert.equal(doctorLogin.status, 200);
  const doctor = await Doctor.findOne({ user: application.user.id });
  const patientRecord = await Patient.findOne({ user: patient.user.id });
  const dateText = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  const bookingBody = JSON.stringify({ doctorId: doctor._id, appointmentDate: dateText, timeSlot: "10:00", reason: "Workflow test" });
  const book = () => fetch(`${baseUrl}/api/appointments`, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${patientJwt}` }, body: bookingBody
  });
  const firstBooking = await book();
  const firstBookingBody = await firstBooking.json();
  assert.equal(firstBooking.status, 201, firstBookingBody.message);
  const bookedAppointment = firstBookingBody.appointment;
  assert.equal((await book()).status, 409);

  const cancellation = await fetch(`${baseUrl}/api/appointments/${bookedAppointment._id}/status`, {
    method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${patientJwt}` },
    body: JSON.stringify({ status: "cancelled" })
  });
  assert.equal(cancellation.status, 200);
  assert.equal((await book()).status, 201);
  assert.ok(patientRecord);
});
