import {
  BarChart3, BookOpen, Building2, CalendarCheck, CalendarDays, ClipboardCheck, ClipboardList, FileText, GraduationCap, IndianRupee, LayoutDashboard,
  LayoutGrid, Library, ListChecks, Megaphone, MessagesSquare, Newspaper, NotebookPen, ScrollText, Settings, ShieldCheck, UserCog, UserRound, Users, BookMarked, Award,
} from 'lucide-react'

// module = permission module required to see the item
export const ADMIN_NAV = [
  { group: 'Overview', items: [{ to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, module: 'dashboard' }] },
  { group: 'People', items: [
    { to: '/admin/students', label: 'Students', icon: GraduationCap, module: 'students' },
    { to: '/admin/faculty', label: 'Faculty', icon: Users, module: 'faculty' },
    { to: '/admin/users', label: 'Users', icon: UserCog, module: 'users' },
  ] },
  { group: 'Academics', items: [
    { to: '/admin/departments', label: 'Departments', icon: Building2, module: 'departments' },
    { to: '/admin/courses', label: 'Courses', icon: Library, module: 'courses' },
    { to: '/admin/subjects', label: 'Subjects & batches', icon: BookMarked, module: 'subjects' },
    { to: '/admin/timetable', label: 'Timetable', icon: CalendarDays, module: 'timetable' },
    { to: '/admin/attendance', label: 'Attendance', icon: ClipboardCheck, module: 'attendance' },
    { to: '/admin/leaves', label: 'Leaves', icon: CalendarCheck, module: 'leaves' },
    { to: '/admin/examinations', label: 'Examinations', icon: NotebookPen, module: 'examinations' },
    { to: '/admin/results', label: 'Results', icon: Award, module: 'results' },
  ] },
  { group: 'Operations', items: [
    { to: '/admin/fees', label: 'Fees', icon: IndianRupee, module: 'fees' },
    { to: '/admin/announcements', label: 'Announcements', icon: Megaphone, module: 'announcements' },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3, module: 'reports' },
  ] },
  { group: 'System', items: [
    { to: '/admin/roles', label: 'Roles & permissions', icon: ShieldCheck, module: 'roles' },
    { to: '/admin/activity-logs', label: 'Activity logs', icon: ScrollText, module: 'users' },
    { to: '/admin/settings', label: 'Settings', icon: Settings, module: 'settings' },
  ] },
]

export const FACULTY_TABS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/news', label: 'News', icon: Newspaper },
  { to: '/learnings', label: 'Learnings', icon: GraduationCap },
]
export const FACULTY_MOBILE = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/schedule', label: 'Schedule', icon: CalendarDays },
  { to: '/students', label: 'Students', icon: Users },
  { to: '/apps', label: 'Apps', icon: LayoutGrid },
  { to: '/profile', label: 'Profile', icon: UserRound },
]
export const STUDENT_TABS = [
  { to: '/student/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/student/timetable', label: 'Timetable', icon: CalendarDays },
  { to: '/student/learning', label: 'Learning', icon: BookOpen },
]
export const STUDENT_MOBILE = [
  { to: '/student/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/student/timetable', label: 'Timetable', icon: CalendarDays },
  { to: '/student/attendance', label: 'Attendance', icon: ClipboardCheck },
  { to: '/student/learning', label: 'Learning', icon: BookOpen },
  { to: '/student/apps', label: 'Apps', icon: LayoutGrid },
]
export const ADMIN_MOBILE = [
  { to: '/admin/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/admin/students', label: 'Students', icon: GraduationCap },
  { to: '/admin/timetable', label: 'Timetable', icon: CalendarDays },
  { to: '/admin/leaves', label: 'Leaves', icon: CalendarCheck },
  { to: '/admin/apps', label: 'Apps', icon: LayoutGrid },
]

// All-apps launcher, filtered by portal + permission
export const APPS = [
  { group: 'Workspace', name: 'Dashboard', desc: 'Your day at a glance', icon: LayoutDashboard, paths: { admin: '/admin/dashboard', faculty: '/dashboard', student: '/student/dashboard' } },
  { group: 'Workspace', name: 'Messages', desc: 'Chat with your team', icon: MessagesSquare, paths: { admin: '/admin/messages', faculty: '/messages', student: '/student/messages' }, module: 'messages' },
  { group: 'Workspace', name: 'News', desc: 'Announcements & notices', icon: Newspaper, paths: { admin: '/admin/announcements', faculty: '/news', student: '/student/news' } },
  { group: 'Workspace', name: 'Calendar', desc: 'Classes, exams & deadlines', icon: CalendarDays, paths: { admin: '/admin/calendar', faculty: '/calendar', student: '/student/calendar' } },
  { group: 'Workspace', name: 'Profile', desc: 'Personal & contact details', icon: UserRound, paths: { faculty: '/profile', student: '/student/profile' } },
  { group: 'Academic', name: 'Courses', desc: 'Course structure & materials', icon: Library, paths: { admin: '/admin/courses', faculty: '/courses' }, module: 'courses' },
  { group: 'Academic', name: 'Learning', desc: 'Courses & progress', icon: BookOpen, paths: { faculty: '/learnings', student: '/student/learning' } },
  { group: 'Academic', name: 'Chapters', desc: 'Chapter-wise progress', icon: ListChecks, paths: { faculty: '/chapters' } },
  { group: 'Academic', name: 'Timetable', desc: 'Schedules & postings', icon: CalendarDays, paths: { admin: '/admin/timetable', faculty: '/schedule', student: '/student/timetable' }, module: 'timetable' },
  { group: 'Academic', name: 'Attendance', desc: 'Records & corrections', icon: ClipboardCheck, paths: { admin: '/admin/attendance', faculty: '/attendance', student: '/student/attendance' }, module: 'attendance' },
  { group: 'Academic', name: 'Examinations', desc: 'Schedules & marks', icon: NotebookPen, paths: { admin: '/admin/examinations', faculty: '/examinations', student: '/student/examinations' }, module: 'examinations' },
  { group: 'Academic', name: 'Results', desc: 'Marks & grades', icon: Award, paths: { admin: '/admin/results', student: '/student/results' }, module: 'results' },
  { group: 'Academic', name: 'Assignments', desc: 'Tasks & submissions', icon: ClipboardList, paths: { faculty: '/assignments', student: '/student/assignments' }, module: 'assignments' },
  { group: 'Academic', name: 'Students', desc: 'Assigned students', icon: GraduationCap, paths: { faculty: '/students' }, module: 'students' },
  { group: 'Academic', name: 'Leaves', desc: 'Apply & approve leave', icon: CalendarCheck, paths: { admin: '/admin/leaves', faculty: '/leaves', student: '/student/leaves' }, module: 'leaves' },
  { group: 'Academic', name: 'Reports', desc: 'Downloadable reports', icon: FileText, paths: { admin: '/admin/reports', faculty: '/reports' }, module: 'reports' },
  { group: 'Admin', name: 'Student Management', desc: 'Admissions & records', icon: GraduationCap, paths: { admin: '/admin/students' }, module: 'students' },
  { group: 'Admin', name: 'Faculty Management', desc: 'Staff & assignments', icon: Users, paths: { admin: '/admin/faculty' }, module: 'faculty' },
  { group: 'Admin', name: 'Departments', desc: 'Departments & HODs', icon: Building2, paths: { admin: '/admin/departments' }, module: 'departments' },
  { group: 'Admin', name: 'Fees', desc: 'Structures & payments', icon: IndianRupee, paths: { admin: '/admin/fees' }, module: 'fees' },
  { group: 'Admin', name: 'Settings', desc: 'Institution settings', icon: Settings, paths: { admin: '/admin/settings' }, module: 'settings' },
]
