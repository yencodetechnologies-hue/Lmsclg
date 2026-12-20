import { Building2, CalendarCheck, CalendarPlus, ClipboardCheck, FileBarChart, GraduationCap, IndianRupee, Layers, Library, NotebookPen, School, UserPlus, Users, Wallet, BookPlus, FilePlus2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import StatCard from '../../components/common/StatCard.jsx'
import Card from '../../components/common/Card.jsx'
import Badge from '../../components/common/Badge.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import StudentForm from '../shared/StudentForm.jsx'
import { FacultyForm } from './FacultyList.jsx'
import { SessionForm } from '../shared/SchedulePage.jsx'
import { ExamForm } from '../shared/ExamsPage.jsx'
import { CourseForm } from '../shared/CoursesPage.jsx'
import { DepartmentForm } from './Departments.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { attendanceStats, dailyAttendance, examSummary, feeStatus, maps, occurrencesForDay } from '../../lib/selectors.js'
import { fmtDate, fmtDateTime, greeting, inr, inrShort, today, ymd } from '../../lib/utils.js'

const COLORS = ['#0f766e', '#14a39a', '#57d8c5', '#94eadb', '#4f7be8', '#a5b4fc', '#f59e0b', '#fb923c']

export default function AdminDashboard() {
  const db = useStore()
  const nav = useNavigate()
  const { can } = usePermissions()
  const M = maps(db)
  const [modal, setModal] = useState(null)
  const att = attendanceStats(db), fees = feeStatus(db)
  const active = db.students.filter((s) => s.status === 'Active')
  const t = today()
  const todays = occurrencesForDay(db, t).filter((o) => o.sessionStatus !== 'Cancelled')
  const todayRecs = db.attendance.filter((r) => r.date === ymd(t))
  const todayTotal = todayRecs.reduce((a, r) => a + active.filter((s) => s.batchId === r.batchId).length, 0)
  const todayAbsent = todayRecs.reduce((a, r) => a + Object.values(r.marks).filter((x) => x === 'A').length, 0)
  const todayPct = todayTotal ? Math.round(((todayTotal - todayAbsent) / todayTotal) * 1000) / 10 : null
  const pendF = db.leaves.filter((l) => l.applicantType === 'faculty' && l.status === 'Pending')
  const pendS = db.leaves.filter((l) => l.applicantType === 'student' && ['Pending', 'Info Requested'].includes(l.status))
  const upcomingExams = db.exams.filter((e) => e.status === 'Scheduled' && e.date >= ymd(t)).sort((a, b) => (a.date > b.date ? 1 : -1))
  const collected = db.payments.reduce((a, p) => a + p.amount, 0)
  const outstanding = Object.values(fees).reduce((a, f) => a + f.balance, 0)
  const recentAdmissions = [...db.students].sort((a, b) => (a.admissionDate < b.admissionDate ? 1 : a.admissionDate > b.admissionDate ? -1 : b.id.localeCompare(a.id))).slice(0, 5)
  const enrollment = db.batches.map((b) => ({ name: b.code, students: active.filter((s) => s.batchId === b.id).length, phase: b.phase }))
  const daily = dailyAttendance(db, 30)
  const monthly = Object.values(daily.reduce((acc, d) => { const k = d.date.slice(0, 7); (acc[k] ??= { month: new Date(d.date).toLocaleDateString('en-IN', { month: 'short' }), p: 0, n: 0 }); acc[k].p += d.present; acc[k].n += d.total; return acc }, {})).map((x) => ({ month: x.month, pct: Math.round((x.p / x.n) * 1000) / 10 }))
  const byDept = Object.entries(active.reduce((acc, s) => { const k = M.departments[s.departmentId]?.name ?? 'Other'; acc[k] = (acc[k] ?? 0) + 1; return acc }, {})).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  const deptTop = [...byDept.slice(0, 7), ...(byDept.length > 7 ? [{ name: 'Others', value: byDept.slice(7).reduce((a, x) => a + x.value, 0) }] : [])]
  const facPerf = db.faculty.filter((f) => db.attendance.some((r) => r.facultyId === f.id)).map((f) => { const recs = db.attendance.filter((r) => r.facultyId === f.id); const ex = db.exams.filter((e) => e.examinerIds.includes(f.id) && e.status === 'Published'); return { name: `${f.firstName} ${f.lastName[0]}.`, classes: recs.length, score: ex.length ? Math.round(ex.reduce((a, e) => a + examSummary(db, e.id).avg, 0) / ex.length) : 0 } }).sort((a, b) => b.classes - a.classes).slice(0, 8)
  const perf = db.batches.map((b) => { const ex = db.exams.filter((e) => e.status === 'Published' && e.batchIds.includes(b.id)); return { name: b.code, avg: ex.length ? Math.round(ex.reduce((a, e) => a + examSummary(db, e.id).avg, 0) / ex.length) : 0, pass: ex.length ? Math.round(ex.reduce((a, e) => a + examSummary(db, e.id).passRate, 0) / ex.length) : 0 } })
  const approvals = [
    ...pendF.map((l) => ({ id: l.id, title: `${M.faculty[l.applicantId]?.name} — ${l.type} leave`, sub: `${fmtDate(l.from)} · ${l.reason}`, to: '/admin/leaves' })),
    ...db.exams.filter((e) => e.publishRequested && e.status === 'Completed').map((e) => ({ id: e.id, title: `Publish results: ${e.name}`, sub: 'Requested by faculty', to: '/admin/results' })),
    ...db.faculty.filter((f) => f.pendingChanges).map((f) => ({ id: f.id, title: `${f.name} — profile change`, sub: 'Official details', to: `/admin/faculty/${f.id}` })),
    ...db.correctionRequests.filter((r) => r.status === 'Pending').map((r) => ({ id: r.id, title: `Attendance correction · ${M.students[r.studentId]?.name}`, sub: fmtDate(r.date), to: '/admin/attendance' })),
  ]
  const actions = [
    ['Add Student', UserPlus, 'student', can('students', 'create')], ['Add Faculty', Users, 'faculty', can('faculty', 'create')], ['Create Department', Building2, 'department', can('departments', 'create')],
    ['Create Course', BookPlus, 'course', can('courses', 'create')], ['Schedule Class', CalendarPlus, 'class', can('timetable', 'create')], ['Create Examination', FilePlus2, 'exam', can('examinations', 'create')], ['Generate Report', FileBarChart, 'report', can('reports')],
  ].filter((a) => a[3])

  return (
    <div className="space-y-6">
      <section className="hero-panel">
        <p className="text-[15px] text-slate-600">{fmtDate(t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Academic year {db.settings.academicYear}</p>
        <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-tight text-pine sm:text-[36px]">{greeting()}. {approvals.length + pendS.length ? `${approvals.length + pendS.length} items are waiting for decisions.` : 'Everything is up to date.'}</h1>
        <div className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">{actions.map(([l, I, k]) => <button key={k} onClick={() => (k === 'report' ? nav('/admin/reports') : setModal(k))} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/80 px-3 py-2.5 text-[14px] font-semibold text-pine ring-1 ring-white transition hover:bg-white hover:shadow sm:justify-start sm:px-4 sm:text-[15px]"><I size={16} className="shrink-0" /><span className="truncate">{l}</span></button>)}</div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-6">
        <StatCard icon={GraduationCap} value={active.length} label="Total Students" tone="blue" onClick={() => nav('/admin/students')} />
        <StatCard icon={Users} value={db.faculty.filter((f) => f.status === 'Active').length} label="Total Faculty" tone="green" onClick={() => nav('/admin/faculty')} />
        <StatCard icon={Building2} value={db.departments.filter((d) => d.status === 'Active').length} label="Departments" tone="yellow" onClick={() => nav('/admin/departments')} />
        <StatCard icon={Library} value={db.courses.filter((c) => c.status === 'Active').length} label="Courses" tone="peach" onClick={() => nav('/admin/courses')} />
        <StatCard icon={School} value={todays.length} label="Active classes today" tone="blue" onClick={() => nav('/admin/timetable')} />
        <StatCard icon={ClipboardCheck} value={todayPct == null ? '—' : `${todayPct}%`} label="Today's attendance" tone="green" hint={todayRecs.length ? `${todayRecs.length} sessions marked` : 'No sessions marked yet'} onClick={() => nav('/admin/attendance')} />
        <StatCard icon={CalendarCheck} value={pendF.length} label="Pending faculty leaves" tone="pink" onClick={() => nav('/admin/leaves')} />
        <StatCard icon={CalendarCheck} value={pendS.length} label="Pending student leaves" tone="yellow" onClick={() => nav('/admin/leaves')} />
        <StatCard icon={NotebookPen} value={upcomingExams.length} label="Upcoming examinations" tone="blue" onClick={() => nav('/admin/examinations')} />
        <StatCard icon={Layers} value={db.batches.filter((b) => b.status === 'Active').length} label="Active batches" tone="green" onClick={() => nav('/admin/subjects')} />
        <StatCard icon={IndianRupee} value={inrShort(collected)} label="Fees collected" tone="peach" onClick={() => nav('/admin/fees')} />
        <StatCard icon={Wallet} value={inrShort(outstanding)} label="Outstanding fees" tone="pink" onClick={() => nav('/admin/fees')} />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card title="Daily attendance" subtitle="All batches, last 30 days"><div className="h-64"><ResponsiveContainer><LineChart data={daily}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis domain={[80, 100]} unit="%" tick={{ fontSize: 11 }} /><Tooltip formatter={(v) => `${v}%`} /><Line dataKey="pct" name="Present" stroke="#0f766e" strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer></div>
          <div className="mt-3 flex flex-wrap gap-3">{monthly.map((m) => <span key={m.month} className="rounded-xl bg-slate-50 px-3 py-1.5 text-sm"><b className="text-pine">{m.month}</b> · {m.pct}%</span>)}</div></Card>
        <Card title="Pending approvals" subtitle={`${approvals.length + pendS.length} waiting`}>
          {approvals.length || pendS.length ? <ul className="space-y-2">{approvals.slice(0, 6).map((a) => <li key={a.id}><Link to={a.to} className="block rounded-2xl bg-amber-50 p-3 transition hover:bg-amber-100"><p className="font-semibold text-pine">{a.title}</p><p className="text-sm text-slate-600">{a.sub}</p></Link></li>)}{pendS.length > 0 && <li><Link to="/admin/leaves" className="block rounded-2xl bg-slate-50 p-3 hover:bg-slate-100"><p className="font-semibold text-pine">{pendS.length} student leave request{pendS.length > 1 ? 's' : ''}</p><p className="text-sm text-slate-600">Usually decided by class faculty</p></Link></li>}</ul> : <EmptyState title="No pending approvals" />}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
        <Card title="Student enrollment by batch"><div className="h-64"><ResponsiveContainer><BarChart data={enrollment}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="students" fill="#0f766e" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
        <Card title="Students by department"><div className="h-64"><ResponsiveContainer><PieChart><Pie data={deptTop} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>{deptTop.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} /></PieChart></ResponsiveContainer></div></Card>
        <Card title="Academic performance by batch" subtitle="Published examinations"><div className="h-64"><ResponsiveContainer><BarChart data={perf}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 11 }} /><Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} /><Bar dataKey="avg" name="Average %" fill="#0f766e" radius={[6, 6, 0, 0]} /><Bar dataKey="pass" name="Pass rate %" fill="#94eadb" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
        <Card title="Faculty performance" subtitle="Classes conducted (30 days) and average exam score" className="2xl:col-span-2"><div className="h-64"><ResponsiveContainer><BarChart data={facPerf}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} /><Bar dataKey="classes" name="Classes" fill="#4f7be8" radius={[6, 6, 0, 0]} /><Bar dataKey="score" name="Avg score %" fill="#f59e0b" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
        <Card title="Fee collection"><div className="space-y-3">{db.batches.map((b) => { const list = db.students.filter((s) => s.batchId === b.id); const due = list.reduce((a, s) => a + fees[s.id].due, 0); const paid = list.reduce((a, s) => a + Math.min(fees[s.id].paid, fees[s.id].due), 0); const p = due ? (paid / due) * 100 : 0; return <div key={b.id}><p className="flex justify-between text-sm"><span className="font-semibold text-pine">{b.code}</span><span className="text-slate-500">{inr(paid)} of {inr(due)}</span></p><div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${p}%` }} /></div></div> })}</div></Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Recent admissions" action={<Link to="/admin/students" className="text-sm font-semibold text-pine hover:underline">All →</Link>}><ul className="divide-y divide-slate-100">{recentAdmissions.map((s) => <li key={s.id}><Link to={`/admin/students/${s.id}`} className="flex justify-between gap-3 py-2.5 hover:underline"><span className="min-w-0 truncate font-semibold text-pine">{s.name}</span><span className="shrink-0 text-sm text-slate-500">{M.batches[s.batchId]?.code} · {fmtDate(s.admissionDate)}</span></Link></li>)}</ul></Card>
        <Card title="Upcoming examinations" action={<Link to="/admin/examinations" className="text-sm font-semibold text-pine hover:underline">All →</Link>}>{upcomingExams.length ? <ul className="divide-y divide-slate-100">{upcomingExams.slice(0, 5).map((e) => <li key={e.id} className="py-2.5"><p className="font-semibold text-pine">{e.name}</p><p className="text-sm text-slate-500">{fmtDate(e.date)} · {e.batchIds.map((b) => M.batches[b]?.code).join(', ')}</p></li>)}</ul> : <EmptyState title="None scheduled" />}</Card>
        <Card title="Recent activity" action={<Link to="/admin/activity-logs" className="text-sm font-semibold text-pine hover:underline">All →</Link>}><ul className="divide-y divide-slate-100">{db.activity.slice(0, 6).map((a) => <li key={a.id} className="py-2.5"><p className="text-sm"><b className="text-pine">{a.userName}</b> · {a.module} · {a.action}</p><p className="truncate text-xs text-slate-500">{a.detail} · {fmtDateTime(a.at)}</p></li>)}</ul></Card>
      </div>

      <p className="text-center text-xs text-slate-400">Students below {db.settings.attendanceThreshold}% attendance: {active.filter((s) => att[s.id].pct < db.settings.attendanceThreshold).length} · <Badge tone="amber">Demo data</Badge></p>

      {modal === 'student' && <StudentForm onClose={() => setModal(null)} onCreated={(s) => nav(`/admin/students/${s.id}`)} />}
      {modal === 'faculty' && <FacultyForm onClose={() => setModal(null)} onCreated={(f) => nav(`/admin/faculty/${f.id}`)} />}
      {modal === 'department' && <DepartmentForm onClose={() => setModal(null)} />}
      {modal === 'course' && <CourseForm scope="admin" onClose={() => setModal(null)} />}
      {modal === 'class' && <SessionForm onClose={() => setModal(null)} />}
      {modal === 'exam' && <ExamForm scope="admin" onClose={() => setModal(null)} />}
    </div>
  )
}
