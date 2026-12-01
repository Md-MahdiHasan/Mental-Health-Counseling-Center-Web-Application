# Serenade Space: Mental Health Counseling Center Web Application

> The Mental Health Counseling Center Web Application modernizes mental health services by bridging the gap caused by stigma and distance. Serving patients, counselors, and administrators, it centralizes appointment scheduling, secure record-keeping, and communication, streamlining workflows, ensuring privacy, and making quality care easily accessible.

A full-stack MERN (MongoDB, Express, React, Node.js) web application that puts **patients, counselors and administrators** on one platform. It covers patient management, request-based appointment scheduling, encrypted session records, payments, feedback and secure messaging, and replaces the Excel-based admin work described in the CSE299 project report.

It follows the architecture in the report (React + Redux + Tailwind on the front end; Node.js + Express REST API; MongoDB; Cloudinary for images) and builds on the team's existing code in `MERN_PROJECT_FOR_299-main` (same data models, field names, role numbers, Redux slice and "Serenade Space" branding).

---

## 1. Quick start

### Prerequisites
- **Node.js 18 or newer** (`node -v`)
- **MongoDB**, either:
  - a local install ([MongoDB Community Server](https://www.mongodb.com/try/download/community)), running on `mongodb://127.0.0.1:27017`, or
  - a free **MongoDB Atlas** cluster (copy its connection string).

### Steps
```bash
# 1. Install everything (root, server and client)
npm run install-all

# 2. Configure the server
cd server
cp .env.example .env        # (Windows: copy .env.example .env)
#    then edit .env: set MONGO_URI and JWT_SECRET (see section 4)
cd ..

# 3. Load demo data (admin, counselors, patients, appointments...)
npm run seed

# 4. Start the API (port 3000) and the React app (port 5173) together
npm run dev
```
Open **http://localhost:5173**.

### Demo accounts (created by `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Administrator | admin@serenade.com | Admin@1234 |
| Counselor | nusrat@serenade.com (also tanvir@, farhana@, arif@) | Counselor@123 |
| Patient | rahim@example.com (also ayesha@, karim@) | Patient@123 |

`sadia@serenade.com` is a **pending counselor application**. Approve it from *Admin → Counselors → Applications*.

To wipe the database and start over: `npm run seed:reset`.

### Production build
```bash
npm run build      # builds client/dist
npm start          # Express serves the API and the built React app on http://localhost:3000
```
Set `NODE_ENV=production` and `CLIENT_URL` to your domain when deploying (e.g. on Render, as in the report).

### Deploy a live demo (free: MongoDB Atlas + Render)
1. **MongoDB Atlas:** create a free M0 cluster and a database user, allow access from `0.0.0.0/0` (Network Access), and copy the connection string (add a database name, e.g. `.../counseling-center-db?retryWrites=true&w=majority`).
2. **Render:** sign in with GitHub, then **New → Blueprint**, and pick this repository. Render reads `render.yaml`.
3. When asked, paste the Atlas connection string as `MONGO_URI`. `JWT_SECRET` and `ENCRYPTION_KEY` are generated for you.
4. The first start loads the demo accounts automatically (`SEED_DEMO=true`). After that, you can set `SEED_DEMO` to `false`.

On the free plan the service sleeps when idle, so the first visit after a while takes about 30 to 50 seconds.

---

## 2. Features (mapped to the report's requirements)

### User management (4.1.1)
- Three roles with role-based access control: **patient (3), counselor (2), admin (1)**, same role numbers as the original models.
- One sign-in page for all roles. Passwords are hashed with bcrypt; sessions are JWTs in HTTP-only cookies.
- Patient multi-step registration (the original sign-up questionnaire: background, concerns, help areas).
- Counselor self-application (admin must approve), and admin can register counselors directly (report 7.13).
- **Forgot password** with a 6-digit emailed code (sequence diagram 5.3.4).
- **Two-factor authentication** (optional, per user) with an emailed one-time code (sequence diagram 5.3.5).
- Profile editing with photo upload (Cloudinary or local disk), password change, and account deletion for patients.

### Patient records & history (4.1.2)
- One **PatientRecord** per patient (priority 1-5, risk level, medical history, current condition).
- Many **SessionNotes** (visits) per record: mood score, condition update, private notes and recommendations.
- Clinical text is **encrypted at rest with AES-256-GCM**.
- Counselors can choose to share recommendations with the patient; patients see their visit timeline.

### Appointment management (4.1.3, 5.3.6 to 5.3.8)
- Patients browse counselors with **search and filters** (specialization, gender, fee, availability) and see live open slots.
- **Request-based scheduling**: patient requests a slot, counselor **or** admin approves or rejects with a note.
- Admin can **reassign** an appointment to another counselor/time; double booking is blocked by a database unique index.
- Counselors set working days, hours and session length, and can pause new requests.
- Cancel (patient, counselor or admin) frees the slot for others (report 7.7, 7.8). Counselors mark sessions completed.
- Stale pending requests are closed automatically once their date passes.

### Payment tracking (4.1.4)
- Pay for approved sessions by **bKash, Nagad, Rocket (MFS)** or **card**.
- MFS payments record the wallet number (last 4 digits only) and TrxID, and an **admin verifies** them. Card payments are validated (Luhn, expiry) in a demo gateway; card numbers are never stored.
- Patient payment history; admin can verify, reject or refund, and filter and export payments.

### Feedback (4.1.6)
- Patients rate completed sessions (1-5 stars + comment); ratings show on counselor profiles.
- Counselors can record private feedback about a patient (visible to counselors/admins only).

### Communication & notifications
- Secure **patient to counselor messaging** (allowed once an appointment is approved, or the patient is assigned).
- In-app **notification bell** for requests, decisions, reassignments, payments, messages (workflow "Send Notifications").

### Administration
- Dashboard: patients, counselors, pending requests, revenue, 6-month request trend, status breakdown, top-rated counselors.
- Manage counselors (approve applications, availability, deactivate, delete), patients (assign a counselor, deactivate, delete) and other admins.
- **CSV export** of patients, counselors, appointments and payments (opens in Excel), replacing the manual spreadsheet workflow.

### Non-functional requirements
| Report NFR | How it's handled |
|---|---|
| Security: encryption, authorized access only | bcrypt passwords, AES-256-GCM for clinical notes, RBAC middleware on every route, counselors only see their own patients, admins don't see clinical notes, rate-limited auth endpoints, HTTP-only cookies, security headers |
| Data management: delete outdated data every 30 days | Notifications auto-expire after 30 days (TTL index); a monthly job removes old cancelled/rejected requests; expired codes are removed automatically |
| Usability & accessibility | Responsive Tailwind UI, keyboard-accessible modals and controls, ARIA labels, skip-to-content links, visible focus rings |
| Maintainability | Clear `models / controllers / routes / middleware` layout, one central error handler |

---

## 3. Project structure
```
serenade-space/
├── package.json             # root scripts: install-all, dev, seed, build, start
├── server/                  # Node.js + Express REST API
│   ├── index.js             # app entry: middleware, routes, error handler, jobs
│   ├── seed.js              # demo data
│   ├── config/              # db.js (MongoDB), cloudinary.js
│   ├── models/              # User(patient), Counselor, Admin, Appointment, PatientRecord,
│   │                        # SessionNote, Payment, Feedback, Message, Notification, Otp
│   ├── controllers/         # auth, account, public, patient, counselor, admin, message, notification
│   ├── routes/              # one router per area (see API below)
│   ├── middleware/          # auth (JWT + RBAC), upload (multer/Cloudinary), rateLimit
│   ├── utils/               # crypto (AES), slots, mailer, notify, accounts, error
│   └── jobs/maintenance.js  # daily/monthly clean-up (node-cron)
└── client/                  # React 18 + Vite + Redux Toolkit + Tailwind CSS
    └── src/
        ├── App.jsx          # routes for public, /patient, /counselor, /admin
        ├── redux/           # store + userSlice (persisted)
        ├── components/      # layout, navbar, notification bell, UI kit, forms
        └── pages/           # public/, patient/, counselor/, admin/, shared/
```

---

## 4. Environment variables (`server/.env`)
| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string (local or Atlas) |
| `JWT_SECRET` | yes | Long random string used to sign login tokens |
| `ENCRYPTION_KEY` | recommended | 64 hex chars for AES-256 note encryption. Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. **Don't change it after data exists** or old notes can't be decrypted |
| `PORT` | no | API port (default 3000) |
| `CLIENT_URL` | no | Allowed front-end origin(s) for CORS, comma-separated (default `http://localhost:5173`) |
| `CLOUDINARY_*` | no | If set, profile photos go to Cloudinary; otherwise they're saved in `server/uploads` |
| `SMTP_*`, `MAIL_FROM` | no | If set, reset/2FA codes are emailed. If not, codes are **printed in the server console** and shown in a toast (development only) |
| `CURRENCY` | no | Currency label stored on payments (default BDT) |

---

## 5. REST API summary
All responses are JSON (`{ success, ... }` or `{ success:false, statusCode, message }`).

| Area | Endpoints |
|---|---|
| Auth `/api/auth` | `POST signup`, `POST counselor-apply`, `POST signin`, `POST verify-2fa`, `POST forgot-password`, `POST reset-password`, `POST signout`, `GET me` |
| Account `/api/account` | `GET /`, `PUT /` (multipart, profile + photo), `PUT /password`, `PUT /2fa`, `DELETE /` |
| Public `/api/counselors` | `GET /` (search/filter), `GET /specializations`, `GET /:id`, `GET /:id/slots?date=YYYY-MM-DD` |
| Patient `/api/patient` | `GET dashboard`, `POST appointments`, `GET appointments`, `PATCH appointments/:id/cancel`, `POST appointments/:id/pay`, `POST appointments/:id/feedback`, `GET payments`, `GET record` |
| Counselor `/api/counselor` | `GET dashboard`, `GET appointments`, `PATCH appointments/:id/decision`, `PATCH appointments/:id/complete`, `PATCH appointments/:id/cancel`, `GET patients`, `GET patients/:id`, `PUT patients/:id/record`, `POST patients/:id/notes`, `PUT notes/:noteId`, `POST patients/:id/feedback`, `GET feedback` |
| Admin `/api/admin` | `GET stats`; patients: `GET`, `GET /:id`, `PATCH /:id/assign`, `PATCH /:id/active`, `DELETE /:id`; counselors: `GET`, `POST` (multipart), `PATCH /:id/status`, `PATCH /:id/availability`, `PATCH /:id/active`, `DELETE /:id`; appointments: `GET`, `PATCH /:id/decision`, `PATCH /:id/reassign`, `PATCH /:id/cancel`; `GET payments`, `PATCH payments/:id`; `GET feedback`; `GET/POST admins`; `GET export/:type` (CSV) |
| Messages `/api/messages` | `GET contacts`, `GET /:otherId`, `POST /:otherId` |
| Notifications `/api/notifications` | `GET /`, `PATCH /read-all`, `PATCH /:id/read` |

---

## 6. What changed from the original code
- Merged the separate `client` and `admin` front ends into **one React app** with three role-based portals.
- Rebuilt the API around the report's class diagram (PatientRecord, SessionNotes, Payment, Feedback, ScheduleList → counselor schedule + slots).
- Fixed broken imports (wrong file-name casing, front end importing a back-end model), replaced the per-counselor `slots_booked` object with a database-enforced unique slot index, and removed unused Razorpay/Stripe code that would crash without keys.
- **Security:** the original `api/index.js` contained a hard-coded MongoDB Atlas username/password, the JWT secret was the literal `'299'`, and `api/config/firebase.config.js` contained a Firebase key. All secrets now come from `.env`. **If that Atlas user is still active, change its password in MongoDB Atlas**, since the old code (and any copy on GitHub) exposes it.
- Implemented features the report listed as not done (section 9): payments (MFS + card), change of counselor (admin reassign/assign), counselor-defined dynamic availability, plus 2FA and password reset from the sequence diagrams.

## 7. Testing
An automated end-to-end API test (`server/tests/api.e2e.mjs`, 80 checks) covers sign-in for all roles, role-based access, sign-up, booking and double-booking protection, approve/reject/reassign, cancellation freeing slots, MFS and card payments with admin verification, messaging permissions, encrypted records and session notes, feedback, counselor approval, CSV export, profile/schedule updates, 2FA, password reset and account deletion.
```bash
npm run seed:reset          # fresh demo data (the test expects it)
npm start                   # or npm run dev, in one terminal
npm run test:e2e --prefix server   # in another terminal
```

## 8. Known limitations
- Payments use a **demo gateway**: MFS transactions are verified manually by an admin, and card payments are validated but not charged. A real gateway (e.g. SSLCommerz, bKash PGW, Stripe) can replace the logic in `server/controllers/patient.controller.js → payAppointment`.
- Online sessions are flagged as "online" but no video-call link is generated.
- Messaging refreshes every 10 seconds (polling), not via WebSockets.
- Weekly backups (NFR-06) are an operations task: use MongoDB Atlas scheduled backups, or `mongodump` in a cron job.

## 9. License
Apache License 2.0. See [LICENSE](LICENSE).

## 10. Team
CSE299 Junior Project: Al-Amin Rabbi, Md Mahdi Hasan, Karima Akter Kanu. Instructor: Ms. Silvia Ahmed (SvA).
