# VivaStream 🎓
**University Viva Scheduling & Project Management System**

A full-stack Next.js 14 + MongoDB application for automating university viva scheduling across multiple courses, semesters, sections and 3 evaluation phases.

---

## 🚀 Quick Start (5 Steps)

### Step 1 — Prerequisites

Make sure you have installed:
- **Node.js** v18 or higher → https://nodejs.org
- **MongoDB** (choose one):
  - **Local**: Download MongoDB Community Server → https://www.mongodb.com/try/download/community
  - **Cloud**: Create a free Atlas cluster → https://cloud.mongodb.com

### Step 2 — Install Dependencies

Open a terminal inside the `vivastream/` folder and run:

```bash
npm install
```

### Step 3 — Configure Environment

The `.env.local` file is already created. If using **MongoDB Atlas**, open `.env.local` and replace the connection string:

```env
# Local MongoDB (default — works if MongoDB is running locally)
MONGODB_URI=mongodb://localhost:27017/vivastream

# OR MongoDB Atlas (replace with your connection string)
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/vivastream
```

### Step 4 — Seed the Database

This creates demo users, courses, teams, and evaluations:

```bash
npm run seed
```

You will see:
```
✅ Seed complete!
─────────────────────────────────────────
Demo Login Credentials:
  Admin:   admin@vivastream.edu    / admin123
  Faculty: faculty@vivastream.edu  / faculty123
  Student: student@vivastream.edu  / student123
─────────────────────────────────────────
```

### Step 5 — Run the App

```bash
npm run dev
```

Open → **http://localhost:3000**

---

## 🔑 Login Credentials (After Seeding)

| Role    | Email                       | Password    |
|---------|----------------------------|-------------|
| Admin   | admin@vivastream.edu        | admin123    |
| Faculty | faculty@vivastream.edu      | faculty123  |
| Student | student@vivastream.edu      | student123  |
| Faculty | priya@vivastream.edu        | faculty123  |
| Faculty | neha@vivastream.edu         | faculty123  |
| Student | ravi@vivastream.edu         | student123  |

---

## 📁 Project Structure

```
vivastream/
├── src/
│   ├── app/
│   │   ├── api/                    # All backend API routes
│   │   │   ├── auth/               # login, signup, logout, me
│   │   │   ├── admin/              # stats, courses, teams, users, import, assign-evaluators, vivas
│   │   │   ├── faculty/            # mentored-teams, approvals, vivas, slots, grading
│   │   │   └── student/            # team, book-slot, submit-files, queue, grades
│   │   ├── admin/                  # Admin dashboard pages
│   │   ├── faculty/                # Faculty dashboard pages
│   │   ├── student/                # Student dashboard pages
│   │   ├── login/                  # Login page
│   │   └── signup/                 # Signup page
│   ├── components/
│   │   ├── shared/                 # Sidebar, Topbar
│   │   └── ui/                     # Reusable UI components
│   ├── lib/
│   │   ├── db.ts                   # MongoDB connection
│   │   ├── jwt.ts                  # JWT sign/verify
│   │   ├── auth-helper.ts          # Auth middleware helpers
│   │   ├── api-helpers.ts          # Response helpers
│   │   └── team-id.ts              # Team ID generator
│   ├── models/                     # Mongoose schemas
│   │   ├── User.ts
│   │   ├── Course.ts
│   │   ├── Team.ts
│   │   ├── Project.ts
│   │   ├── Evaluation.ts
│   │   └── VivaSlot.ts
│   └── middleware.ts               # Next.js route protection
├── scripts/
│   └── seed.js                     # Database seeder
├── public/uploads/                 # File uploads stored here
├── .env.local                      # Environment variables
└── package.json
```

---

## 🏗️ Architecture

- **Frontend**: Next.js 14 App Router · Tailwind CSS · Custom UI components
- **Backend**: Next.js API Routes (no separate server needed)
- **Database**: MongoDB via Mongoose
- **Auth**: JWT (stored in HttpOnly cookie) + RBAC middleware
- **File Storage**: Local filesystem (`public/uploads/`)

---

## ✨ Features

### 🛡️ Admin
- Dashboard with phase progress per course
- Create courses with semester (I–VIII), academic year, department
- Create teams (3–4 members) with auto-generated IDs like `FS-VI-T156-2026`
- Add/remove users (students & faculty)
- **CSV import** from Google Forms export — bulk-create teams & students
- **Auto-assign evaluators** randomly (enforces mentor ≠ evaluator constraint)
- Manual reassignment for rescheduling
- Full viva status overview with filters

### 👨‍🏫 Faculty (Two Modes)
**Mentoring Mode:**
- View all mentored teams and their phase progress
- Review submitted reports (PDF + PPT)
- Approve or disapprove with written remarks
- Disapproved → student can resubmit; Approved → locked

**Evaluation Mode:**
- View assigned viva queue per phase
- See **previous evaluator's remarks** before grading
- Start/complete viva status control
- Individual grading per student (marks + remarks)
- Remarks are passed to next-phase evaluator

### 👨‍💻 Student
- Dashboard with team info, phase progress, mentor details
- Submit PDF report + PPTX presentation per phase
- View report approval status (pending / approved / disapproved)
- Book available viva slots (first-come-first-served with atomic booking)
- Live queue status with estimated wait time
- View grades per phase with evaluator remarks

---

## 🔒 Key Business Rules

| Rule | Implementation |
|------|---------------|
| Mentor ≠ Evaluator for same team | Enforced in auto-assign + manual assign API |
| Teams: 3 or 4 members | Validated on team creation |
| 3 evaluation phases per semester | Schema + phase advance logic |
| Atomic slot booking | `findOneAndUpdate` with `status: 'available'` condition |
| Report resubmission | Allowed only if not approved; blocked after approval |
| Individual grading | Each student gets separate marks + remarks |
| Previous phase remarks visible | Fetched and shown to next evaluator |
| Team ID format | `{CODE}-{SEM_ROMAN}-T{NUM}-{YEAR}` auto-generated |

---

## 📊 MongoDB Collections

| Collection   | Purpose |
|-------------|---------|
| `users`     | Students, Faculty, Admins with RBAC |
| `courses`   | Subject + semester + year records |
| `teams`     | 3–4 student groups with mentor assignment |
| `projects`  | Per-team project with phase-wise file submissions |
| `evaluations` | Phase evaluations with individual grades + remarks |
| `vivaslots` | Faculty availability slots with atomic booking |

---

## 🐛 Troubleshooting

**MongoDB connection error:**
- Make sure MongoDB is running: `mongod` (local) or check Atlas network access
- Verify MONGODB_URI in `.env.local`

**`npm run seed` fails:**
- Ensure MongoDB is running before seeding
- Run `npm install` first

**Port 3000 in use:**
```bash
npm run dev -- -p 3001
```

**Uploads not saving:**
The `public/uploads/` directory is auto-created on first upload. No manual setup needed.

---

## 📝 CSV Import Format

Download the template from Admin → Import CSV, or use this format:

```csv
team_name,member_name,email,roll_no,section,course_code,course_name,semester_num,academic_year,department,mentor_email
WebForge,Ravi Kumar,ravi@uni.edu,2200156,A,FS,Full Stack Development,6,2026,CSE,priya@vivastream.edu
WebForge,Sneha Patel,sneha@uni.edu,2200157,A,FS,Full Stack Development,6,2026,CSE,priya@vivastream.edu
```

**Rules:**
- One row per team member
- Rows with same `team_name + course_code + academic_year` = one team
- Mentor email must exist as a faculty user in the system
- Default student password = their roll number
