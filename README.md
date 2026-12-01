# Smart Clinic Management CRM

A MERN clinic workspace with JWT authentication, role-aware navigation, appointment scheduling, patient profiles, clinician management, receptionist accounts, and consultation records.

## Requirements

- Node.js 20.19+ or 22.12+
- MongoDB Atlas URI or a local MongoDB instance

## Setup

1. Copy `server/.env.example` to `server/.env` without replacing an existing environment file:

   ```sh
   cp -n server/.env.example server/.env
   ```

2. Set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, and admin seed values in `server/.env`. Use a long, random JWT secret and keep the file out of source control.

3. Install and start the backend:

   ```sh
   cd server
   npm install
   npm run dev
   ```

4. In a second terminal, install and start the frontend:

   ```sh
   cd client
   npm install
   npm run dev
   ```

5. Open the Vite URL printed in the client terminal. The Vite development server proxies `/api` requests to `http://localhost:5000`. If port 5173 is occupied, Vite selects another port; same-origin proxy requests continue to work.

## First Admin

Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `server/.env`, then run once:

```sh
cd server
npm run seed:admin
```

The seed command creates an admin only when the configured email does not already exist. Never commit real environment values. Doctors can apply from the public registration page; their accounts stay inactive until an admin approves them from **Care team**.

To populate a demo clinician, set the `DEMO_DOCTOR_*` values in `server/.env` to a unique email and password, then run `npm run seed:demo-doctor`. This opt-in command creates one approved demo profile and refuses to change an existing account.

## Demo Flow

1. Sign in with the seeded admin account.
2. Add a doctor and configure at least one weekday and working-hours range, or submit a doctor application from the public registration page and approve it from **Care team**.
3. Add a receptionist account from **Receptionists**.
4. Register a patient from the public registration page.
5. As receptionist or admin, book an appointment for that patient. A patient can also request their own appointment.
6. Confirm the request from the appointment list, then sign in as the doctor to add symptoms, diagnosis, notes, a follow-up date, and prescriptions.
7. Sign in as the patient to review appointments, medical records, and update the patient profile.

## Available Client Workflows

- Public patient registration and login with persistent JWT session restoration.
- Role-aware workspace navigation for admin, receptionist, doctor, and patient accounts.
- Live dashboard data from appointment, doctor, and consultation APIs.
- Clinician directory, admin doctor creation/deactivation, and doctor availability setup.
- Admin receptionist creation and activation/deactivation.
- Admin clinic totals, seven-day appointment activity, and status analytics.
- Patient self-profile editing and searchable staff patient directory.
- Appointment booking, role-appropriate status actions, and live schedule refresh.
- Doctor consultation creation and editing with structured prescription entries; role-filtered history for patients and doctors.
- Date-filtered schedules and assignment-checked patient details for authorized staff and doctors.
- Persisted account settings, notification preferences, and event-generated in-app notifications.

The automated suite covers HTTP smoke behavior, authentication gates, and model validation. It also includes a MongoDB-backed workflow for patient and doctor registration, admin approval, appointment booking, duplicate-slot rejection, and slot release on cancellation. Set `MONGO_TEST_URI` to a dedicated database whose name includes `test` to run that workflow; it is skipped when the variable is absent. Review [API.md](API.md) for implemented contracts and authorization.

## Validation

```sh
cd client && npm run lint && npm run build
cd ../server && npm test && node --check src/server.js
```

Use the checklist in [API.md](API.md) for manual role and API verification. Appointment slot claims are protected by a unique MongoDB index and released when an appointment becomes inactive.

## Security Notes

- Passwords are hashed with bcrypt before storage.
- Private routes use bearer JWTs and role authorization.
- Patient profile routes resolve the current patient from the authenticated account.
- Doctors can read patient details only when an appointment links them to that patient.
- Keep `server/.env` private; frontend variables must not contain database credentials or signing secrets.
- Admin-created doctors must receive a unique password of at least eight characters. Do not use a shared default password for real deployments.
