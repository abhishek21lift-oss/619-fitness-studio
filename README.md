# 🏋️ 619 Fitness Studio — Attendance Management System

A production-ready, full-stack gym attendance management system with Admin, Trainer, and Member roles.

---

## 🚀 QUICK DEPLOY (10 minutes to live)

### Prerequisites
- Node.js 18+
- Git account
- [Railway.app](https://railway.app) account (free)
- [Vercel.com](https://vercel.com) account (free)

---

## STEP 1 — Push to GitHub

```bash
cd 619-fitness
git init
git add .
git commit -m "619 Fitness Studio - Initial commit"
# Create a new repo on github.com, then:
git remote add origin https://github.com/YOUR_USERNAME/619-fitness.git
git push -u origin main
```

---

## STEP 2 — Deploy Backend on Railway

1. Go to [railway.app](https://railway.app) → **New Project**
2. Click **"Deploy from GitHub repo"** → select your repo
3. Set **Root Directory** to `backend`
4. Railway will auto-detect Node.js

### Add PostgreSQL Database:
- In your project → **+ New** → **Database** → **PostgreSQL**
- Railway auto-injects `DATABASE_URL`

### Add Environment Variables (Settings → Variables):
```
JWT_SECRET=your-super-secret-key-min-32-characters-change-this
FRONTEND_URL=https://YOUR-VERCEL-APP.vercel.app
NODE_ENV=production
PORT=5000
```

### Run Database Setup:
In Railway dashboard → your service → **Shell**:
```bash
npm run db:generate
npm run db:push
npm run db:seed
```

Your backend URL will be: `https://619-fitness-backend.up.railway.app`

---

## STEP 3 — Deploy Frontend on Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project**
2. Import your GitHub repo
3. Set **Root Directory** to `frontend`
4. Add Environment Variables:
```
VITE_API_URL=https://YOUR-RAILWAY-BACKEND-URL.up.railway.app/api
```
5. Click **Deploy** ✅

---

## 🔐 Demo Login Credentials (after seed)

| Role    | Email                       | Password    |
|---------|-----------------------------|-------------|
| Admin   | admin@619fitness.com        | admin123    |
| Trainer | rajat@619fitness.com        | trainer123  |
| Member  | rahul@gmail.com             | member123   |

---

## 💻 LOCAL DEVELOPMENT

### Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your local PostgreSQL connection string
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
# Runs on http://localhost:5000
```

### Frontend
```bash
cd frontend
cp .env.example .env
# .env already points to localhost:5000
npm install
npm run dev
# Runs on http://localhost:5173
```

---

## 🏗️ Architecture

```
619-fitness/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma          # Full DB schema (12 tables)
│   ├── src/
│   │   ├── index.js               # Express app entry
│   │   ├── middleware/
│   │   │   ├── auth.js            # JWT + RBAC middleware
│   │   │   ├── auditLogger.js     # Action audit trail
│   │   │   └── errorHandler.js    # Global error handler
│   │   ├── routes/
│   │   │   ├── auth.js            # Login, /me, change-password
│   │   │   ├── trainers.js        # Full CRUD for trainers
│   │   │   ├── members.js         # Full CRUD for members
│   │   │   ├── attendance.js      # Mark, bulk, summary, list
│   │   │   ├── classes.js         # Schedule management
│   │   │   ├── dashboard.js       # Role-specific dashboard data
│   │   │   ├── reports.js         # Attendance reports
│   │   │   ├── requests.js        # Leave/pause/correction
│   │   │   ├── notifications.js   # Notifications
│   │   │   └── users.js           # User profile, audit logs
│   │   └── utils/
│   │       └── seed.js            # Demo data seeder
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── contexts/
    │   │   └── AuthContext.jsx    # Auth state + JWT management
    │   ├── components/
    │   │   ├── Layout.jsx         # Sidebar + topbar shell
    │   │   ├── UI.jsx             # Reusable components library
    │   │   ├── NotificationPanel.jsx
    │   │   └── QuickCheckinModal.jsx
    │   ├── pages/
    │   │   ├── Login.jsx          # Login with quick demo buttons
    │   │   ├── Dashboard.jsx      # Role-specific dashboards
    │   │   ├── Trainers.jsx       # Add/edit/delete trainers
    │   │   ├── Members.jsx        # Full member management
    │   │   ├── MemberProfile.jsx  # Profile with calendar heatmap
    │   │   ├── Attendance.jsx     # Mark attendance + records
    │   │   ├── Schedule.jsx       # Class schedule management
    │   │   ├── Reports.jsx        # Analytics + export
    │   │   ├── Requests.jsx       # Leave/pause requests
    │   │   └── Settings.jsx       # Profile + system settings
    │   ├── utils/
    │   │   └── api.js             # Axios with JWT interceptors
    │   └── App.jsx                # Router + protected routes
    └── package.json
```

---

## 📡 API Reference

### Auth
```
POST /api/auth/login              { email, password } → { token, user }
GET  /api/auth/me                 → current user profile
POST /api/auth/change-password    { currentPassword, newPassword }
```

### Trainers (Admin only for write)
```
GET    /api/trainers              → list all trainers
GET    /api/trainers/:id          → trainer details
POST   /api/trainers              { name, email, password, specialization, ... }
PUT    /api/trainers/:id          update trainer
DELETE /api/trainers/:id          soft delete (deactivate)
GET    /api/trainers/:id/stats    → member/class/session counts
```

### Members (Admin + Trainer)
```
GET    /api/members               → list (with search, status, trainerId filters)
GET    /api/members/:id           → full profile with attendance
POST   /api/members               { name, email, password, planType, trainerId, ... }
PUT    /api/members/:id           update member
DELETE /api/members/:id           soft delete
```

### Attendance
```
GET  /api/attendance              list with filters (date, status, memberId)
POST /api/attendance              mark single { memberId, classId, status, date }
POST /api/attendance/bulk         bulk mark { classId, date, records[] }
GET  /api/attendance/summary/:id  { PRESENT, ABSENT, LATE, total, percentage }
DELETE /api/attendance/:id        (Admin only)
```

### Dashboard
```
GET /api/dashboard                role-based response (Admin/Trainer/Member)
```

### Requests
```
GET   /api/requests               list all pending (Admin/Trainer)
POST  /api/requests/pause         member pause request
POST  /api/requests/leave         trainer leave request
POST  /api/requests/correction    attendance correction
PATCH /api/requests/:type/:id     approve/reject { action: 'APPROVED'|'REJECTED' }
```

---

## 🔒 Security Features
- JWT authentication (7-day expiry)
- bcrypt password hashing (10 rounds)
- Role-based access control on every route
- Rate limiting: 200 req/15min global, 20 req/15min for login
- Helmet.js security headers
- CORS configured for frontend URL only
- Audit log for all mutating actions
- Soft deletes (data preserved)

---

## 📈 Scaling to Multi-Branch SaaS

To scale to multiple gym branches:

1. Add `gymId` (tenant ID) to every table
2. Add middleware to extract `gymId` from JWT
3. Filter all queries by `gymId`
4. Add a `Gym` table with subscription/billing
5. Add subdomain routing: `branch1.619fitness.com`

```prisma
model Gym {
  id      String @id @default(uuid())
  name    String
  slug    String @unique
  plan    String // "starter", "pro", "enterprise"
  users   User[]
  members MemberProfile[]
}
```

SaaS pricing suggestion:
- Starter (1 branch, 50 members): ₹999/month
- Pro (3 branches, 200 members): ₹2,999/month  
- Enterprise (unlimited): ₹7,999/month
