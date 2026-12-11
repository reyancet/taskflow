# TaskFlow – Team Task Management Platform

TaskFlow is a full-stack portfolio MVP built with **React (Vite)**, **Node.js + Express**, **MongoDB + Mongoose**, **bcryptjs**, and **JWT Bearer-token authentication**.

---

## Architecture

```
taskflow/
├── backend/
│   ├── src/
│   │   ├── config/db.js             # Mongoose connection using MONGODB_URI
│   │   ├── middleware/
│   │   │   ├── auth.js              # JWT Bearer token verification
│   │   │   └── errorHandler.js      # Centralized error + 404 handling
│   │   ├── models/
│   │   │   ├── User.js              # name, unique lowercase email, passwordHash
│   │   │   ├── Project.js           # name, description, owner (User ref)
│   │   │   └── Task.js              # title, description, project, owner, assigneeName, status, priority, dueDate
│   │   ├── routes/
│   │   │   ├── auth.js              # /api/auth/register, /login, /me
│   │   │   ├── projects.js          # /api/projects CRUD + cascade delete
│   │   │   ├── tasks.js             # /api/tasks CRUD + search & filters
│   │   │   ├── dashboard.js         # /api/dashboard/summary counts & recent tasks
│   │   │   └── health.js            # /api/health
│   │   ├── utils/validators.js      # Input, enum, date, and ObjectId validation
│   │   ├── app.js                   # Express app, CORS, routes, error middleware
│   │   └── server.js                # Entrypoint
│   ├── tests/api.test.js            # End-to-end API integration tests
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/client.js            # Fetch wrapper using VITE_API_BASE_URL + Bearer token
│   │   ├── context/AuthContext.jsx  # Auth state & localStorage session persistence
│   │   ├── components/              # Layout, AuthPage, DashboardView, ProjectsView, TasksView, Modals
│   │   ├── utils/formatters.js      # Status/priority labels, UTC date & overdue helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css                # Responsive CSS3 styles
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
├── postman/
│   └── TaskFlow.postman_collection.json
├── .gitignore
└── README.md
```

---

## MVP Features

- **Authentication**: User registration and login with normalized lowercase emails, duplicate email prevention (`409 Conflict`), `bcryptjs` password hashing, and JWT Bearer-token auth (`passwordHash` is never returned in API responses).
- **Projects CRUD**: Create, list, view, edit, and delete projects scoped to the authenticated user. Deleting a project verifies ownership and cascades to delete all tasks inside that project.
- **Tasks CRUD**: Create, list, view, edit, and delete tasks with `title` (required), `description`, `projectId`, `assigneeName` (plain-text label), `status` (`todo`, `in_progress`, `completed`), `priority` (`low`, `medium`, `high`), and optional `dueDate`.
- **Search & Filtering**: Search tasks by title/description (`q`) and filter by `projectId`, `status`, and `priority`.
- **Dashboard Summary**: Real MongoDB counts for Total, To Do, In Progress, Completed, and Overdue tasks (`dueDate < start of today UTC` and `status !== 'completed'`), plus a Recent Tasks list with inline status updates.
- **Security**: Server derives `owner` strictly from the verified JWT (`req.user._id`), verifies ownership on every project and task operation, verifies project ownership before creating or moving a task, validates MongoDB ObjectIds/enums/string lengths, and exposes `GET /api/health`.

---

## Local Setup & Run Commands

### 1. Configure MongoDB (Local or Atlas)

#### Option A: Local MongoDB
1. Install [MongoDB Community Server](https://www.mongodb.com/try/download/community) and ensure the `mongod` service is running on port `27017`.
2. Use the connection string in `backend/.env`:
   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/taskflow
   ```

#### Option B: MongoDB Atlas (Cloud)
1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with read/write permissions and add your IP address (or `0.0.0.0/0` for development) under **Network Access**.
3. Copy your SRV connection string and set `MONGODB_URI` in `backend/.env`:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/taskflow?retryWrites=true&w=majority
   ```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit backend/.env to set MONGODB_URI and a strong JWT_SECRET
npm run dev
```

*(On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.)*

The API server starts on `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### 3. Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The Vite dev server starts on `http://localhost:5173`.

### 4. Automated Backend Tests

```bash
cd backend
npm test
```

---

## Sample API Requests

You can also import `postman/TaskFlow.postman_collection.json` directly into Postman.

### Register (`POST /api/auth/register`)
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alex Morgan",
    "email": "alex@example.com",
    "password": "Password123!"
  }'
```

### Login (`POST /api/auth/login`)
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alex@example.com",
    "password": "Password123!"
  }'
```

### Create Project (`POST /api/projects`)
```bash
curl -X POST http://localhost:5000/api/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>" \
  -d '{
    "name": "Website Redesign",
    "description": "Q4 marketing site refresh"
  }'
```

### Create Task (`POST /api/tasks`)
```bash
curl -X POST http://localhost:5000/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>" \
  -d '{
    "title": "Build responsive dashboard",
    "description": "Implement summary cards and recent tasks list",
    "projectId": "<PROJECT_ID>",
    "assigneeName": "Jordan Lee",
    "status": "in_progress",
    "priority": "high",
    "dueDate": "2026-12-20"
  }'
```

---

## Deploying to Vercel

TaskFlow is pre-configured for **Vercel** with two projects from this single repository:
- `backend/` uses `backend/api/index.js` + `backend/vercel.json` (Express wrapped as a Vercel Serverless Function with cached MongoDB connections).
- `frontend/` uses `frontend/vercel.json` (Vite static build with SPA fallback rewrites).

### Step 1: Prepare MongoDB Atlas
1. Create a cluster in [MongoDB Atlas](https://www.mongodb.com/atlas) (M0 free tier works).
2. In **Network Access**, allow `0.0.0.0/0` so Vercel's dynamic serverless IPs can connect.
3. Copy your `mongodb+srv://...` connection string.

### Step 2: Deploy the Backend Project on Vercel
1. Push this repository to GitHub.
2. In Vercel, click **Add New → Project**, select your GitHub repo, and set **Root Directory** to `backend`.
3. Add these **Environment Variables**:
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = a long random secret string
   - `CLIENT_ORIGIN` = `https://<your-frontend-project>.vercel.app` (you can update this after deploying the frontend)
4. Click **Deploy** and note your backend URL (e.g. `https://taskflow-api.vercel.app`). Verify `https://taskflow-api.vercel.app/api/health` returns `{"status":"ok","database":"connected",...}`.

### Step 3: Deploy the Frontend Project on Vercel
1. In Vercel, click **Add New → Project**, select the same GitHub repo, and set **Root Directory** to `frontend`.
2. Framework Preset should auto-detect **Vite** (`npm run build`, output directory `dist`).
3. Add this **Environment Variable**:
   - `VITE_API_BASE_URL` = `https://<your-backend-project>.vercel.app` (no trailing slash needed)
4. Click **Deploy**, copy your frontend URL (e.g. `https://taskflow-app.vercel.app`), and ensure `CLIENT_ORIGIN` in the backend Vercel project matches it (redeploy backend if you updated `CLIENT_ORIGIN`).

---

## Known MVP Limitations

- `assigneeName` is a plain-text label only, not linked to user accounts.
- Single-owner workspace model: no team invitations, shared project permissions, roles, or multi-user collaboration.
- No real-time WebSocket updates, chat, email/push notifications, file attachments, or billing/payment features.
- JWT token is stored in browser `localStorage` for MVP simplicity (no refresh-token rotation or HTTP-only cookie session).
