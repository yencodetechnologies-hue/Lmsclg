# Yencode LMS — Frontend

> Part of **Lmsclg**. See the root README for the full-stack setup. With `VITE_API_BASE_URL` set (default `http://localhost:5000`) this app uses the Express + MongoDB backend; with it empty it runs the stand-alone browser demo described below.

A three-portal web application for a medical college:

| Portal | Who | Start page |
|---|---|---|
| **Admin** | Super Admin, Admin, Principal, Non-teaching staff | `/#/admin/dashboard` |
| **Faculty** | Faculty, HOD | `/#/dashboard` |
| **Student** | MBBS students | `/#/student/dashboard` |

All three portals share one data model, so a change in one portal shows up in the others straight away (attendance, leave, results, timetable, announcements, messages).

> **Demo build.** Data lives in the browser's `localStorage`. Sign-in is simulated and is **not secure**. Do not use this as-is for real patient or student data — see *Production checklist* below.

---

## Tech stack

Vite · React 19 · React Router 7 (HashRouter) · Tailwind CSS 4 (`@tailwindcss/vite`) · lucide-react · Recharts · qrcode.react · Context API · Google Font *Outfit*

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build
npm run lint       # oxlint
```

Node 20+ recommended.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Super Admin | `admin@yencode.edu` | `Admin@123` |
| Faculty (Dr. Arjun Mehta, Pediatrics) | `faculty@yencode.edu` | `Faculty@123` |
| Student (Kavya S, 2024-3-CP(E)) | `student@yencode.edu` | `Student@123` |
| Principal | `principal@yencode.edu` | `Principal@123` |
| HOD Pediatrics | `hod@yencode.edu` | `Hod@123` |

* Every other faculty member signs in with their email and `Faculty@123`; every student with their email, student ID or roll number and `Student@123`.
* Accounts created from the Admin portal get `Student@123` / `Faculty@123` (shown in the confirmation message); staff users get `Welcome@123` unless you set one.
* The sign-in page shows one-tap demo buttons, and the account menu has a **role switcher**, while *Settings → Demo mode* is on.

## Role permissions (default)

Permissions are configured per role, per module and per action (view, create, edit, delete, approve, export) in **Admin → Roles & permissions**. Custom roles can be created by copying an existing one.

| Role | Highlights |
|---|---|
| Super Admin | Everything |
| Admin | Everything except editing roles |
| Principal | View all, approve leaves and results, reports |
| HOD | Department staff/students, approve leaves, publish results |
| Faculty | Assigned classes, batches and students only; attendance, marks, assignments, learning content. Cannot delete institutional records or publish results (requests publication instead) |
| Student | Own records only; apply for leave, submit assignments, request attendance corrections. Cannot edit attendance or results |

Route protection: `ProtectedRoute` (must be signed in), `RoleGuard` (portal), `Can` (module permission). Typing an admin URL as a student goes to `/unauthorized`. Faculty can only open students in their own batches.

## Sample data

Generated deterministically on first load (`src/data/index.js`):

* 456 students in 4 MBBS batches (Phase 1, Phase 2, Phase 3 Part 1, Phase 3 Part 2), 30 faculty, 19 departments, 19 subjects
* 84 weekly timetable slots (theory, practical, clinical postings) and 30 days of attendance
* Leaves, examinations with results, assignments with submissions, 20 learning courses with chapters and materials, fee structures and payments, announcements, notifications and conversations

### Persistence and reset

* Everything is saved to `localStorage` key `yencode.db.v4` (about 1 MB) and the session to `yencode.session`.
* **Reset:** Admin → Settings → *Reset demo data*, or run `localStorage.clear()` in the browser console.
* Data is per browser — it is **not** shared between devices or users.

## Project structure

```
src/
  App.jsx                    routes (public, admin, faculty, student)
  config/api.js              API base URL and fetch helper
  context/                   AuthContext, NotificationContext (toasts)
  hooks/                     useAuth, usePermissions, useStore, useLocalStorage, useNotifications, usePortal
  services/                  the ONLY code that reads/writes data
    store.js                 in-memory DB + localStorage persistence
    authService, studentService, facultyService, academicService, timetableService,
    attendanceService, leaveService, examService, courseService, assignmentService,
    feeService, announcementService, notificationService, messageService, userService,
    reportService, activityService
  data/                      seed builders (students, faculty, departments, timetable, attendance, …) and permissions
  lib/                       selectors (derived stats), schedule (recurrence + conflicts), utils, print, image
  components/
    common/                  Avatar, Badge, Button, Card, DataTable, Dropdown, EmptyState, FormFields, Input,
                             Loader, Modal, Drawer, ConfirmDialog, Pagination, SearchBar, Select, StatCard, Tabs, Ring, TrendChart
    layout/                  AppShell, AdminLayout, FacultyLayout, StudentLayout, Guards, NotificationsMenu, UserMenu, navConfig
    session/                 SessionCard, SessionActions (QR, attendance, venue check-in, photos, session report)
    dashboard/faculty/       TodayHero, ScheduleBoard (original faculty dashboard blocks)
  pages/
    auth/                    Login, ForgotPassword
    admin/                   Dashboard, Faculty, Departments, Subjects & batches, Results, Fees, Announcements, Users, Roles, Activity logs, Settings
    faculty/                 Dashboard, Profile, Learnings, Chapters, Assignments
    student/                 Dashboard, Profile, Attendance, Learning, Course, Examinations, Results, Assignments, Leaves
    shared/                  pages used by more than one portal with a `scope` prop: Students, Student profile, Schedule/Timetable,
                             Attendance, Leaves, Examinations, Courses, Course detail, Reports, News, Messages, Calendar, All apps
```

## Connecting a backend

The UI never touches `localStorage` directly — it calls services such as:

```js
studentService.getStudents()            studentService.createStudent(data)
attendanceService.markAttendance(occ, marks)
leaveService.approveLeave(id, remark)   examService.publish(examId)
```

To move to a real API (recommended: Node.js + Express + MongoDB, JWT auth):

1. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL`.
2. In each service, replace the store calls with `apiRequest()` from `src/config/api.js` (keep the same method names and return shapes).
3. Replace `authService.login` with your `/auth/login` endpoint and store the JWT; send it via `apiRequest(..., { token })`.
4. Swap `useStore()` reads for data fetched by the services (e.g. React Query) — components already receive data through props/selectors.

## Production checklist

* Server-side authentication (hashed passwords, JWT/refresh tokens) — the demo stores plain-text passwords in the browser.
* Enforce every permission on the server; the front-end checks only hide UI.
* QR attendance: generate signed, short-lived tokens on the server and verify the scanning student's session and location.
* Store uploaded files (photos, documents, materials) in cloud storage — the demo keeps file names only (photos are downscaled thumbnails).
* Server-side audit logs, backups and data-protection compliance.
* A real payment gateway for fees (the demo only simulates transactions).

## Deployment

`npm run build` creates static files in `dist/` (relative paths + HashRouter, so it works from any folder or static host).

**Nginx example**

```nginx
server {
  server_name erp.yencode.edu;
  root /var/www/yencode-lms/dist;
  location / { try_files $uri /index.html; }
}
```

To use clean URLs without `#`, switch `HashRouter` to `BrowserRouter` in `src/main.jsx` and keep the `try_files` rule.
