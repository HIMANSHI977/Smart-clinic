# API Reference

Base URL: `http://localhost:5000/api`

Private routes require `Authorization: Bearer <JWT>`. The token is issued by login and expires after seven days. Role names are `admin`, `receptionist`, `doctor`, and `patient`.

## Authentication

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Create a patient account and profile |
| POST | `/auth/login` | Public | Return JWT and public user data |
| GET | `/auth/me` | Any signed-in user | Return current user |

Register body: `{ "name": "Avery Lee", "email": "avery@example.com", "password": "at-least-8-chars", "phone": "555-0100" }`.

Login body: `{ "email": "avery@example.com", "password": "at-least-8-chars", "role": "admin" }`. The `role` field is optional for API clients, but when supplied it must match the role stored on the account; it never grants that role. The web login form requires users to select their account type. Admin accounts must first be created with the documented `npm run seed:admin` setup.

## Staff

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/staff/receptionists` | Admin | List receptionist accounts |
| POST | `/staff/receptionists` | Admin | Create a receptionist account |
| PUT | `/staff/receptionists/:id` | Admin | Update receptionist name and phone |
| PATCH | `/staff/receptionists/:id/status` | Admin | Activate/deactivate an account |

Create body: `{ "name": "Jordan Rivera", "email": "jordan@example.com", "password": "at-least-8-chars", "phone": "555-0101" }`.

Status body: `{ "isActive": false }`.

## Doctors

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/doctors` | Any signed-in user | List clinicians |
| GET | `/doctors/:id` | Any signed-in user | Get clinician details |
| POST | `/doctors` | Admin | Create doctor user/profile |
| PUT | `/doctors/:id` | Admin | Update doctor profile |
| DELETE | `/doctors/:id` | Admin | Deactivate doctor account and remove profile |

Create body requires `name`, `email`, `password`, `specialization`, `qualification`; optional fields include `phone`, `experience`, `consultationFee`, and `availability`. Availability entries use `{ "day": "Monday", "startTime": "09:00", "endTime": "17:00" }`. Admin updates may change `name`, `phone`, `specialization`, `qualification`, `experience`, `consultationFee`, `availability`, and `isAvailable`. Admins may also supply an optional `password` of at least eight characters to reset a doctor's credentials; it is bcrypt-hashed before storage. Omit it to preserve the current password. Email and role are not updated by this route.

## Patients

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/patients` | Admin, receptionist | List patient profiles |
| GET | `/patients/me` | Patient | Get own profile |
| PUT | `/patients/me` | Patient | Update own profile |
| GET | `/patients/:id` | Admin, receptionist, assigned doctor, owning patient | Get patient profile |
| PUT | `/patients/:id` | Admin, receptionist, owning patient | Update patient profile |
| DELETE | `/patients/:id` | Admin, receptionist | Deactivate account and remove patient profile |

Profile fields include `name`, `phone`, `dateOfBirth`, `gender`, `bloodGroup`, `address`, `emergencyContact`, `allergies`, and `medicalHistory`. `gender` is `male`, `female`, `other`, or `prefer_not_to_say`.

## Appointments

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/appointments` | Admin, receptionist, patient | Book a visit |
| GET | `/appointments` | Any signed-in user | List appointments scoped to patient/doctor where applicable |
| GET | `/appointments/:id` | Any signed-in user; patient/doctor ownership checked | Get appointment details |
| PATCH | `/appointments/:id/status` | Any signed-in user; permitted transitions checked | Confirm, reject, cancel, or complete |

Create body: `{ "patientId": "...", "doctorId": "...", "appointmentDate": "YYYY-MM-DD", "timeSlot": "14:30", "reason": "Annual checkup" }`. Patient accounts do not need to send `patientId`; the server uses the authenticated patient profile.

Status body: `{ "status": "confirmed" }`. Patients may cancel their own appointments; doctors may complete assigned visits; receptionists may confirm, reject, or cancel; admins may set any allowed status. Final statuses cannot be changed.

Optional list filters: `?date=YYYY-MM-DD` and `?status=pending`.

## Consultations

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/consultations` | Any signed-in user; patient/doctor results are scoped | List consultation history |
| GET | `/consultations/:id` | Any signed-in user; patient/doctor ownership checked | Get consultation details |
| POST | `/consultations` | Doctor assigned to the appointment | Create visit note and prescription |
| PUT | `/consultations/:id` | Owning doctor | Update consultation fields |

Create body requires `appointmentId`, `symptoms`, and `diagnosis`. Optional fields: `doctorNotes`, `followUpDate`, and a `prescription` array. Each prescription item may include `medicine`, `dosage`, `frequency`, `duration`, and `instructions`.

## Analytics

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/analytics` | Admin | Return clinic totals, seven-day appointment activity, and appointment status counts |

The endpoint returns `totals`, `activityByDay`, and `appointmentsByStatus`, computed from MongoDB records.

## Settings

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/settings` | Any signed-in user | Return the current user's profile and preferences |
| PUT | `/settings` | Any signed-in user | Update the current user's name, phone, and notification preferences |

Update body accepts `name`, `phone`, and `preferences.notifications.appointments` / `preferences.notifications.consultations` boolean values. Email and role are read-only through this endpoint.

## Notifications

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/notifications` | Any signed-in user | List the current user's newest 50 notifications and unread count |
| PATCH | `/notifications/:id/read` | Notification recipient | Mark one notification as read |
| PATCH | `/notifications/read-all` | Any signed-in user | Mark the current user's unread notifications as read |

Appointment requests/status changes and newly created consultations generate in-app notifications. Users' saved preferences control whether each category is recorded.

## Health Check

`GET /` returns a JSON message indicating the Express API is running. MongoDB connectivity is established during server startup; the process exits if the connection fails.

## Manual Test Checklist

- Register with missing, malformed, duplicate, and valid inputs; verify validation and duplicate handling.
- Log in with valid and invalid credentials; verify the token is not included in public user data except the login response.
- Call a private endpoint without a token and with an expired token; expect 401.
- Call admin endpoints as patient/receptionist/doctor; expect 403.
- Verify a patient can read/update `/patients/me` but cannot read or update another patient's ID.
- Verify a doctor can access only patients with a linked appointment.
- Book an appointment within a doctor's configured weekday/hours, then test past date, out-of-hours, and occupied slots.
- Verify patient cancellation, receptionist confirmation/rejection, and doctor completion behavior.
- Create a consultation for an assigned confirmed appointment; verify prescriptions appear in patient history.
- Update an existing consultation as its doctor; verify another doctor receives 404 for the same update.
- Update notification preferences and verify disabled categories do not create notifications.
- From the repository root, run `cd client && npm run lint && npm run build` and `cd ../server && npm test && node --check src/server.js`.