<p align="center">
  <img src="./client/public/images/bijlibuddy-logo.png" alt="BijliBuddy Logo" width="84" />
</p>

<h1 align="center">BijliBuddy — Community-Powered Electricity Outage Monitoring Platform</h1>

<p align="center">
  <strong>Know the outage. Track the issue. Stay informed.</strong>
</p>

---

## 1. Project Name & Description

**BijliBuddy** is a full-stack **MERN (MongoDB, Express.js, React.js, Node.js)** civic technology web application designed to help residential communities report electricity outages, confirm ongoing local issues, view affected areas on an interactive map, and track investigation and restoration progress published by administrators and field staff.

### Problem It Solves
During power cuts in Indian residential neighbourhoods, residents often rely on scattered WhatsApp messages or phone calls and still do not know:
- Whether an outage affects only their home or the entire locality.
- Whether neighbours have already reported the fault.
- Whether the problem involves a transformer, feeder, voltage fluctuation, or fallen wire hazard.
- Whether anyone is investigating or what the estimated restoration time is.

### How BijliBuddy Helps
BijliBuddy centralizes community outage reporting into structured, deduplicated incidents displayed on an interactive OpenStreetMap interface, with separate workflows for **Residents**, **Administrators**, and **Field Staff**.

> **Transparency Notice:** BijliBuddy clearly distinguishes between community-reported information and updates posted by platform administrators or field staff. It does not claim direct integration with official electricity utility smart meters or SCADA infrastructure. All restoration times are explicitly labelled as **estimates**.

---

## 2. Features & Functionality

### Public Features (No Login Required)
- **Editorial Landing Page:** Hero overview with live community incident preview, real-time MongoDB-backed platform statistics, 3-step explanation, community-powered reporting overview, recent incidents table, electrical safety advisory (`112` / `1912`), and FAQs.
- **Interactive Live Outage Map:** Powered by **React Leaflet** and **OpenStreetMap** tiles, displaying colour-coded incident markers (`Reported` / `Critical`, `Under Investigation` / `Work in Progress`, and `Resolved`), search by locality/ID/address, category filter, locality quick-jump, status toggles (`Active`, `Resolved`, `All`), and a synced incident detail panel.
- **Public Incident Details:** View incident metadata, embedded location map, 5-stage progression bar, chronological timeline updates, and resident-submitted evidence photos.

### Authentication & Role-Based Access Control
- **Resident Registration:** Validates full name, email format, phone number, city, locality, and password strength (`bcryptjs` hashing). Public registration always assigns the `resident` role.
- **JWT Login & Route Guards:** Returns signed 7-day JWTs, protects frontend routes (`ProtectedRoute.jsx`), and enforces backend role authorization (`protect` and `authorizeRoles` middleware).

### Resident Features
- **Resident Dashboard:** Displays welcome banner, current locality status summary (`No active community-reported outage`, `Active reported outage`, `Issue under investigation`, or `Restoration update received`) with last-updated timestamp, personal metrics, recent nearby incidents, and quick actions.
- **Multi-Step Issue Reporting:**
  1. **Category Selection:** `Complete power outage`, `Voltage fluctuation`, `Transformer problem`, `Fallen electricity wire`, `Electrical hazard`, or `Other electricity-related problem`, with an immediate high-voltage safety warning for hazards and fallen wires.
  2. **Location & Pin Picker:** City, locality selector, address/landmark input, and interactive Leaflet map click-to-pin coordinates.
  3. **Details & Evidence Upload:** Description validation and validated image upload (`JPG`, `JPEG`, `PNG`, `WEBP` up to `5 MB`) with live preview.
- **Automatic Incident Grouping:** Matches new reports against active incidents in the same city/locality (or within ~1.2 km) and category within 24 hours, linking duplicate reports into one shared incident automatically.
- **Community Confirmation:** Residents can confirm (`"I am also experiencing this issue"`) or remove their confirmation on active incidents; duplicate confirmations from the same user are blocked. Once an incident reaches 2+ confirmations, its status advances from `Reported` to `Community Confirmed`.
- **My Reports & Profile Settings:** Filterable personal report history with empty states, plus profile/locality updates.
- **Real-Time Notifications:** In-app notification feed with unread count badge, single/bulk mark-as-read actions, and live Socket.IO alerts (with graceful REST fallback).

### Administrator Features
- **Administrator Control Centre:** Overview KPIs (`Total reports`, `Active incidents`, `Pending verification`, `Resolved incidents`, `Average resolution duration`) and recent activity stream.
- **Incident Management:** Search, filter, verify incidents, assign field staff, publish status updates and restoration estimates, and **merge duplicate incidents** (re-linking reports, unique confirmations, timeline logs, and notifications).
- **Reports & Users Management:** Verify individual community reports and activate/deactivate user accounts.
- **Analytics Dashboard (Recharts):** Visualizes 7-day outage reports vs. resolutions, locality-wise incident counts, issue category distribution, active vs. resolved split, and resolution duration trends.
- **Operations Topology View:** Interactive locality network diagram backed by live MongoDB incident counts.

### Field Staff Features
- **Field Dispatch Console:** Displays incidents assigned specifically to the logged-in technician, including priority, coordinates, report descriptions, and resident-submitted site photos.
- **Field Progress Updates:** Allows assigned staff to log investigation notes, update status (`Under Investigation`, `Work in Progress`, `Resolved`), and publish estimated restoration times. Backend authorization prevents staff from modifying unassigned incidents.

---

## 3. Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js (v18), Vite, JavaScript (ES6+), Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts, React Leaflet, Leaflet, Socket.IO Client |
| **Backend** | Node.js, Express.js, JavaScript, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `multer`, Socket.IO, `cors`, `dotenv` |
| **Database** | MongoDB Atlas (cloud database) |
| **Testing & Tooling** | Node.js built-in test runner (`node --test`), Supertest, Postman (manual API testing), Chrome DevTools |

---

## 4. Application Architecture

BijliBuddy follows a clean **Client–Server–Database** MERN architecture:

```mermaid
flowchart LR
    User["Resident / Staff / Admin Browser"] --> React["React + Vite Client (Axios + Socket.IO Client + Leaflet + Recharts)"]
    React -->|REST API + JWT + Multipart Upload| Express["Express.js Server (Routes -> Controllers -> Middleware)"]
    React <-->|WebSocket Events| Socket["Socket.IO Server"]
    Express --> Mongoose["Mongoose ODM"]
    Mongoose --> MongoDB[("MongoDB Atlas")]
```

### Request & Data Flow
1. **Frontend (`client/`):** React pages call Axios (`client/src/services/api.js`), which attaches the JWT `Bearer` token automatically. `AuthContext.jsx` manages session state and listens to Socket.IO events (`notification:new`).
2. **Backend (`server/`):** Express routes delegate to focused controllers (`authController`, `reportController`, `incidentController`, `notificationController`, `adminController`) guarded by `protect` and `authorizeRoles` middleware, with centralized error handling (`errorMiddleware.js`) and Multer image validation (`uploadMiddleware.js`).
3. **Database (`MongoDB Atlas`):** Five Mongoose collections work together:
   - `users` — Resident, field staff, and administrator accounts (hashed passwords, city, locality, unit code).
   - `reports` — Individual resident submissions, coordinates, uploaded photo path, and linked `incident` reference.
   - `incidents` — Grouped locality incidents with `reports[]`, `confirmations[]`, `assignedStaff`, `priority`, `status`, `estimatedRestoration`, and `statusHistory`.
   - `incidentupdates` — Chronological timeline updates authored by residents, admins, or field staff.
   - `notifications` — User-specific unread/read alerts linked to incidents.

### Folder Structure
```text
BijliBuddy Project(MERN)/
├── client/
│   ├── public/
│   │   └── images/
│   │       ├── bijlibuddy-logo.png
│   │       ├── electrical-technician.jpg
│   │       ├── fallen-wire.jpg
│   │       ├── indian-neighbourhood.jpg
│   │       ├── substation-feeder.jpg
│   │       └── transformer-fault.jpg
│   ├── src/
│   │   ├── components/       # AppLayout, OutageMap, ProtectedRoute, StatusBadge
│   │   ├── context/          # AuthContext (JWT + Socket.IO)
│   │   ├── pages/            # Landing, Auth, Resident, Map, Report, Details, Admin, Staff, Operations
│   │   ├── services/         # Axios instance, constants, formatting helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/db.js          # MongoDB connection
│   ├── controllers/          # Business logic per domain
│   ├── middleware/           # Auth, role guard, multer upload, error handling
│   ├── models/               # User, Report, Incident, IncidentUpdate, Notification
│   ├── routes/               # Express route definitions
│   ├── scripts/seed.js       # Safe demo data seeder (Ludhiana localities)
│   ├── tests/api.test.js     # Automated backend integration tests
│   ├── uploads/              # Uploaded report evidence images
│   ├── .env.example
│   ├── package.json
│   └── server.js             # Express + Socket.IO entry point
├── .gitignore
├── package.json
└── README.md
```

---

## 5. Setup & Installation Instructions

### Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB Atlas** (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)

### 1. Clone the Repository
```bash
git clone https://github.com/<your-username>/bijlibuddy.git
cd bijlibuddy
```

### 2. Install Dependencies
From the project root, install both backend and frontend dependencies:
```bash
npm run install:all
```
*(Or manually: `npm --prefix server install && npm --prefix client install`)*

### 3. Configure Environment Variables

**Backend (`server/.env`):**
Copy `server/.env.example` to `server/.env` and update the values:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/bijlibuddy?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_strong_random_secret
CLIENT_URL=http://localhost:5173
```

**Frontend (`client/.env`):**
Copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

#### Quick MongoDB Atlas Checklist
1. Create a free **M0** cluster in MongoDB Atlas.
2. Under **Security → Database Access**, create a database user with **Read and write to any database**.
3. Under **Security → Network Access**, add your current IP address (or `0.0.0.0/0` for development).
4. Copy the Node.js driver URI, insert your password and `/bijlibuddy` before `?`, and paste it into `server/.env` as `MONGODB_URI`.

---

## 6. Instructions to Run the Application

### 1. Seed Demo Data (Recommended First Run)
Populates Ludhiana demo records (5 residents, 2 field staff, 1 admin, 8 incidents across all statuses, 12 grouped reports, timeline updates, and notifications):
```bash
npm run seed
```
*(The seeder skips automatically if records already exist. Run `npm --prefix server run seed -- --force` to reset and re-seed.)*

### 2. Start Backend & Frontend Servers
Run in two terminals from the project root:

**Terminal 1 — Express & Socket.IO Backend (`http://localhost:5000`):**
```bash
npm run dev:server
```

**Terminal 2 — Vite React Frontend (`http://localhost:5173`):**
```bash
npm run dev:client
```

### 3. Build & Automated Testing
- **Build production frontend bundle:**
  ```bash
  npm run build:client
  ```
- **Run backend API integration tests (10 automated tests via Node test runner + Supertest):**
  ```bash
  npm run test:server
  ```

---

## 7. Screenshots & Short Demonstration

### Suggested Walkthrough Demonstration (5-Minute Demo Flow)
1. **Public Landing Page (`/<img width="1917" height="910" alt="image" src="https://github.com/user-attachments/assets/2e659917-2cd9-4bd0-99c7-d7484f4de6b7" />
`):** Review live community-reported statistics, the interactive neighbourhood monitoring map, how-it-works steps, and safety advisories.
2. **Live Outage Map (`/<img width="1912" height="871" alt="image" src="https://github.com/user-attachments/assets/78678c70-8317-4f23-96fb-6e953ba77fd7" />
`):** Filter by locality (`Model Town`, `Sarabha Nagar`, `Dugri`, `Civil Lines`, `Ferozepur Road`), category, or status (`Active` / `Resolved`) and inspect marker popups.
3. **Resident Reporting & Grouping ( `/<img width="1917" height="906" alt="image" src="https://github.com/user-attachments/assets/2f3dc803-558e-4b7a-8fe0-083f2a56763d" />
` → `/<img width="1917" height="905" alt="image" src="https://github.com/user-attachments/assets/2fa55466-799b-4a8d-bceb-a4dea4379d93" />
`):** Log in as a resident, submit a 3-step outage report with a map pin and optional photo, and observe automatic grouping when matching an active incident in the same locality.
4. **Admin & Field Staff Operations (`/<img width="1917" height="913" alt="image" src="https://github.com/user-attachments/assets/53b742cf-c3eb-49e6-bccd-40f7637586b0" />
` → `/<img width="1917" height="906" alt="image" src="https://github.com/user-attachments/assets/424c22d9-eb1d-4745-835f-4cb3c668da1c" />
`):** Log in as Admin to assign a field technician, merge duplicate incidents, and inspect Recharts analytics; then log in as Field Staff to publish investigation notes and estimated restoration progress.

### Demo Accounts (After Running `npm run seed`)
Password for all seeded accounts: **`Password@123`**

| Role | Email | Locality / Unit |
| :--- | :--- | :--- |
| **Administrator** | `admin@bijlibuddy.in` | Civil Lines |
| **Field Staff** | `rajesh.staff@bijlibuddy.in` | Model Town (`LDH-E01`) |
| **Field Staff** | `gurpreet.staff@bijlibuddy.in` | Civil Lines (`LDH-W02`) |
| **Resident** | `ananya@bijlibuddy.in` | Model Town |
| **Resident** | `rohit@bijlibuddy.in` | Sarabha Nagar |
| **Resident** | `simran@bijlibuddy.in` | Dugri |
| **Resident** | `aman@bijlibuddy.in` | Civil Lines |
| **Resident** | `neha@bijlibuddy.in` | Ferozepur Road |

### Screenshots
*(Capture screenshots of your running app (connected to MongoDB Atlas) into a `docs/screenshots/` folder and reference them here before pushing to GitHub:)*

| View | Preview Path |
| :--- | :--- |
| Public Landing Page | `<img width="1917" height="910" alt="image" src="https://github.com/user-attachments/assets/57be81ea-93da-410a-bc98-cfc3f08d4df9" />
` |
| Live Outage Map | `docs/screenshots/live-outage-map.png` |
| Resident Dashboard | `<img width="1917" height="912" alt="image" src="https://github.com/user-attachments/assets/744273a1-e61e-4418-b281-c49d10fff628" />
` |
| Report an Issue (3-Step Form) | `d` |
| Incident Details & Timeline | `docs/screenshots/incident-details.png` |
| Administrator Dashboard & Analytics | `docs/screenshots/admin-analytics.png` |
| Field Staff Dispatch Console | `docs/screenshots/field-staff.png` |

---

## 8. API Overview

| Group | Endpoints | Access |
| :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile` | Public / Authenticated |
| **Reports** | `POST /api/reports` (multipart image), `GET /api/reports/my`, `GET /api/reports`, `GET /api/reports/:id` | Authenticated |
| **Incidents** | `GET /api/incidents/public-summary`, `GET /api/incidents`, `GET /api/incidents/nearby`, `GET /api/incidents/:id` | Public |
| **Confirmations** | `POST /api/incidents/:id/confirm`, `DELETE /api/incidents/:id/confirm` | Authenticated |
| **Staff / Admin Ops** | `GET /api/incidents/assigned/me`, `PATCH /api/incidents/:id/progress`, `POST /api/incidents/merge` | Field Staff / Admin |
| **Notifications** | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` | Authenticated |
| **Administration** | `GET /api/admin/stats`, `GET /api/admin/analytics`, `GET /api/admin/users`, `PATCH /api/admin/users/:id`, `PATCH /api/admin/reports/:id/verify`, `PATCH /api/admin/incidents/:id/assign` | Admin only |

---

## 9. AI Development Experience
 
The initial application was generated with **Antigravity** and its design was then refined with AI assistance. **Code0** (CodeZero), a VS Code extension, is the tool chosen to analyse, review and test the existing code, with each result verified independently.
 
**Current status:** Code0 is installed and the project is open in it. The first attempt could not run because GitHub Copilot CLI was not installed or not on the system PATH. The tasks below are **planned and not yet completed**.
 
---
 
## 10. Code0 Tasks
 
### Task 1: Architecture analysis (read-only)
- **Status:** Pending
- **Prompt:** "Analyse this MERN project without changing any files. Explain the routes, controllers, models, API flow and MongoDB integration, and list unused or duplicate code."
- **Code0 findings:** _To be added_
- **My verification:** _To be added (manual folder inspection and API flow tracing)_
 
### Task 2: Report API validation
- **Status:** Pending
- **Prompt:** "Review the POST /api/reports flow. Check input validation, MongoDB operations, error handling and HTTP status codes. Propose a plan before editing."
- **Files changed:** _To be added_
- **My verification:** _To be added (valid and invalid requests in Postman, records checked in MongoDB)_
 
### Task 3: Debugging and testing incident confirmation
- **Status:** Pending
- **Prompt:** "Investigate incident confirmation. Check authorization and duplicate confirmations, including simultaneous requests. Write tests and fix only real bugs."
- **Bugs found and fixed:** _To be added_
- **My verification:** _To be added (test results and database records)_
 
---
 
## 11. Known Limitations
 
- Data relies on residents, administrators and field staff, not live utility feeds.
- Grouping is rule-based, so some duplicates need a manual merge.
- Uploaded photos are stored on the server's local disk, not cloud storage.
 
---
 
<p align="center">Developed by <a href="https://github.com/abhishekdas2104">abhishekdas2104</a></p>
