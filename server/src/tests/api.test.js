import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, test } from "node:test";
import app from "../app.js";
import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import User from "../models/User.js";

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (!server) return;
  server.close();
  await once(server, "close");
});

test("health route is available without a database connection", async () => {
  const response = await fetch(`${baseUrl}/`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.match(body.message, /API is running/);
});

test("private routes reject requests without a JWT", async () => {
  const paths = [
    "/api/analytics",
    "/api/notifications",
    "/api/settings",
    "/api/staff/receptionists",
    "/api/patients/me"
  ];

  for (const path of paths) {
    const response = await fetch(`${baseUrl}${path}`);
    const body = await response.json();
    assert.equal(response.status, 401, `${path} should require authentication`);
    assert.equal(body.message, "Authentication required");
  }
});

test("registration validates before attempting database writes", async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "", email: "not-an-email", password: "short" })
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.match(body.message, /valid email/);
});

test("login rejects missing credentials before database access", async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({})
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.message, "Email and password are required");
});

test("login rejects unsupported role values before database access", async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "doctor@example.invalid",
      password: "doctor123",
      role: "owner"
    })
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.message, "Selected account role is invalid");
});

test("user schema rejects unsupported roles", async () => {
  const user = new User({
    name: "Test User",
    email: "test@example.invalid",
    password: "hashed-value",
    role: "superuser"
  });

  await assert.rejects(user.validate(), (error) => Boolean(error.errors.role));
});

test("appointment schema rejects malformed time slots", async () => {
  const appointment = new Appointment({
    patient: new User()._id,
    doctor: new Doctor()._id,
    appointmentDate: new Date(),
    timeSlot: "25:90",
    reason: "Test appointment"
  });

  await assert.rejects(appointment.validate(), (error) => Boolean(error.errors.timeSlot));
});

test("doctor schema rejects negative consultation fees", async () => {
  const doctor = new Doctor({
    user: new User()._id,
    specialization: "General practice",
    qualification: "MD",
    consultationFee: -1
  });

  await assert.rejects(doctor.validate(), (error) => Boolean(error.errors.consultationFee));
});