import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AdminLayout from './components/layout/AdminLayout.jsx'
import FacultyLayout from './components/layout/FacultyLayout.jsx'
import StudentLayout from './components/layout/StudentLayout.jsx'
import { Can, ProtectedRoute, RoleGuard } from './components/layout/Guards.jsx'
import Loader from './components/common/Loader.jsx'
import { useAuth } from './hooks/useAuth.js'
import { homeFor } from './data/permissions.js'
import Login from './pages/auth/Login.jsx'
import ForgotPassword from './pages/auth/ForgotPassword.jsx'
import Unauthorized from './pages/shared/Unauthorized.jsx'
import NotFound from './pages/shared/NotFound.jsx'

// Shared
const AppsPage = lazy(() => import('./pages/shared/AppsPage.jsx'))
const MessagesPage = lazy(() => import('./pages/shared/MessagesPage.jsx'))
const NewsPage = lazy(() => import('./pages/shared/NewsPage.jsx'))
const NewsDetail = lazy(() => import('./pages/shared/NewsDetail.jsx'))
const CalendarPage = lazy(() => import('./pages/shared/CalendarPage.jsx'))
const SchedulePage = lazy(() => import('./pages/shared/SchedulePage.jsx'))
const StudentsList = lazy(() => import('./pages/shared/StudentsList.jsx'))
const StudentProfile = lazy(() => import('./pages/shared/StudentProfile.jsx'))
const LeavesPage = lazy(() => import('./pages/shared/LeavesPage.jsx'))
const AttendancePage = lazy(() => import('./pages/shared/AttendancePage.jsx'))
const ExamsPage = lazy(() => import('./pages/shared/ExamsPage.jsx'))
const CoursesPage = lazy(() => import('./pages/shared/CoursesPage.jsx'))
const CourseDetail = lazy(() => import('./pages/shared/CourseDetail.jsx'))
const ReportsPage = lazy(() => import('./pages/shared/ReportsPage.jsx'))
// Admin
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'))
const FacultyList = lazy(() => import('./pages/admin/FacultyList.jsx'))
const FacultyProfileAdmin = lazy(() => import('./pages/admin/FacultyDetail.jsx'))
const Departments = lazy(() => import('./pages/admin/Departments.jsx'))
const SubjectsBatches = lazy(() => import('./pages/admin/SubjectsBatches.jsx'))
const ResultsAdmin = lazy(() => import('./pages/admin/ResultsAdmin.jsx'))
const Fees = lazy(() => import('./pages/admin/Fees.jsx'))
const Announcements = lazy(() => import('./pages/admin/Announcements.jsx'))
const Users = lazy(() => import('./pages/admin/Users.jsx'))
const Roles = lazy(() => import('./pages/admin/Roles.jsx'))
const ActivityLogs = lazy(() => import('./pages/admin/ActivityLogs.jsx'))
const Settings = lazy(() => import('./pages/admin/Settings.jsx'))
// Faculty
const FacultyDashboard = lazy(() => import('./pages/faculty/FacultyDashboard.jsx'))
const FacultyProfile = lazy(() => import('./pages/faculty/FacultyProfile.jsx'))
const Learnings = lazy(() => import('./pages/faculty/Learnings.jsx'))
const Chapters = lazy(() => import('./pages/faculty/Chapters.jsx'))
const Assignments = lazy(() => import('./pages/faculty/Assignments.jsx'))
// Student
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard.jsx'))
const StudentSelfProfile = lazy(() => import('./pages/student/StudentProfilePage.jsx'))
const StudentAttendance = lazy(() => import('./pages/student/StudentAttendance.jsx'))
const StudentLearning = lazy(() => import('./pages/student/StudentLearning.jsx'))
const StudentCourse = lazy(() => import('./pages/student/StudentCourse.jsx'))
const StudentExams = lazy(() => import('./pages/student/StudentExams.jsx'))
const StudentResults = lazy(() => import('./pages/student/StudentResults.jsx'))
const StudentAssignments = lazy(() => import('./pages/student/StudentAssignments.jsx'))
const StudentLeaves = lazy(() => import('./pages/student/StudentLeaves.jsx'))

function Home() {
  const { session } = useAuth()
  return <Navigate to={session ? homeFor(session.role) : '/login'} replace />
}

export default function App() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl p-8"><Loader rows={5} /></div>}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/unauthorized" element={<Unauthorized />} />
        <Route index element={<Home />} />

        <Route element={<ProtectedRoute />}>
          {/* ADMIN */}
          <Route element={<RoleGuard portal="admin" />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="students" element={<Can module="students"><StudentsList scope="admin" /></Can>} />
              <Route path="students/:id" element={<Can module="students"><StudentProfile scope="admin" /></Can>} />
              <Route path="faculty" element={<Can module="faculty"><FacultyList /></Can>} />
              <Route path="faculty/:id" element={<Can module="faculty"><FacultyProfileAdmin /></Can>} />
              <Route path="departments" element={<Can module="departments"><Departments /></Can>} />
              <Route path="courses" element={<Can module="courses"><CoursesPage scope="admin" /></Can>} />
              <Route path="courses/:id" element={<Can module="courses"><CourseDetail scope="admin" /></Can>} />
              <Route path="subjects" element={<Can module="subjects"><SubjectsBatches /></Can>} />
              <Route path="timetable" element={<Can module="timetable"><SchedulePage scope="admin" /></Can>} />
              <Route path="attendance" element={<Can module="attendance"><AttendancePage scope="admin" /></Can>} />
              <Route path="leaves" element={<Can module="leaves"><LeavesPage scope="admin" /></Can>} />
              <Route path="examinations" element={<Can module="examinations"><ExamsPage scope="admin" /></Can>} />
              <Route path="results" element={<Can module="results"><ResultsAdmin /></Can>} />
              <Route path="fees" element={<Can module="fees"><Fees /></Can>} />
              <Route path="announcements" element={<Can module="announcements"><Announcements /></Can>} />
              <Route path="reports" element={<Can module="reports"><ReportsPage scope="admin" /></Can>} />
              <Route path="users" element={<Can module="users"><Users /></Can>} />
              <Route path="roles" element={<Can module="roles"><Roles /></Can>} />
              <Route path="activity-logs" element={<Can module="users"><ActivityLogs /></Can>} />
              <Route path="settings" element={<Can module="settings"><Settings /></Can>} />
              <Route path="messages" element={<MessagesPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="apps" element={<AppsPage />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>

          {/* STUDENT */}
          <Route element={<RoleGuard portal="student" />}>
            <Route path="/student" element={<StudentLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<StudentDashboard />} />
              <Route path="profile" element={<StudentSelfProfile />} />
              <Route path="timetable" element={<SchedulePage scope="student" />} />
              <Route path="attendance" element={<StudentAttendance />} />
              <Route path="learning" element={<StudentLearning />} />
              <Route path="learning/:id" element={<StudentCourse />} />
              <Route path="examinations" element={<StudentExams />} />
              <Route path="results" element={<StudentResults />} />
              <Route path="assignments" element={<StudentAssignments />} />
              <Route path="leaves" element={<StudentLeaves />} />
              <Route path="news" element={<NewsPage />} />
              <Route path="news/:id" element={<NewsDetail />} />
              <Route path="messages" element={<MessagesPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="apps" element={<AppsPage />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>

          {/* FACULTY */}
          <Route element={<RoleGuard portal="faculty" />}>
            <Route element={<FacultyLayout />}>
              <Route path="/dashboard" element={<FacultyDashboard />} />
              <Route path="/profile" element={<FacultyProfile />} />
              <Route path="/news" element={<NewsPage />} />
              <Route path="/news/:id" element={<NewsDetail />} />
              <Route path="/learnings" element={<Learnings />} />
              <Route path="/apps" element={<AppsPage />} />
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/schedule" element={<SchedulePage scope="faculty" />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/students" element={<StudentsList scope="faculty" />} />
              <Route path="/students/:id" element={<StudentProfile scope="faculty" />} />
              <Route path="/attendance" element={<AttendancePage scope="faculty" />} />
              <Route path="/leaves" element={<LeavesPage scope="faculty" />} />
              <Route path="/courses" element={<CoursesPage scope="faculty" />} />
              <Route path="/courses/:id" element={<CourseDetail scope="faculty" />} />
              <Route path="/chapters" element={<Chapters />} />
              <Route path="/examinations" element={<ExamsPage scope="faculty" />} />
              <Route path="/assignments" element={<Assignments />} />
              <Route path="/reports" element={<ReportsPage scope="faculty" />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
