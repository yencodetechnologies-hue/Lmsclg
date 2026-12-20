import { AlertTriangle, CalendarCheck2, CalendarX2, ChevronRight, ClipboardList, Clock, GraduationCap, NotebookPen, Percent, School } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import StatCard from '../../components/common/StatCard.jsx'
import Card from '../../components/common/Card.jsx'
import Badge from '../../components/common/Badge.jsx'
import Ring from '../../components/common/Ring.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import { TYPE_STYLE } from '../../components/session/SessionCard.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useStore } from '../../hooks/useStore.js'
import { useNotifications } from '../../hooks/useNotifications.js'
import { attendanceStats, learningStats, maps, occurrencesForDay, occurrenceStatus, studentAttendanceRows, studentResults, visibleAnnouncements } from '../../lib/selectors.js'
import { assignmentStatus } from '../../lib/assignments.js'
import { addDays, fmtDate, fmtDateTime, greeting, hm, pct, today, ymd } from '../../lib/utils.js'
import { STATUS } from '../../services/attendanceService.js'

export default function StudentDashboard() {
  const db = useStore()
  const { profile: s, session } = useAuth()
  const { unread } = useNotifications()
  const M = maps(db)
  const a = attendanceStats(db)[s.id], L = learningStats(db)[s.id]
  const th = db.settings.attendanceThreshold
  const t = today()
  const todays = occurrencesForDay(db, t, { batchId: s.batchId })
  const upcoming = [1, 2, 3].flatMap((i) => occurrencesForDay(db, addDays(t, i), { batchId: s.batchId }).map((o) => o)).filter((o) => o.sessionStatus !== 'Cancelled').slice(0, 5)
  const exams = db.exams.filter((e) => e.batchIds.includes(s.batchId) && e.status === 'Scheduled' && e.date >= ymd(t)).sort((x, y) => (x.date > y.date ? 1 : -1))
  const results = studentResults(db, s.id).slice(0, 4)
  const asg = db.assignments.filter((x) => x.batchIds.includes(s.batchId)).map((x) => ({ ...x, st: assignmentStatus(x, db.submissions.find((y) => y.assignmentId === x.id && y.studentId === s.id)) }))
  const pendingAsg = asg.filter((x) => ['Not Started', 'In Progress', 'Overdue'].includes(x.st))
  const news = visibleAnnouncements(db, session, s).slice(0, 3)
  const courses = db.courses.filter((c) => c.batchIds.includes(s.batchId) && c.status === 'Active')
  const prog = db.progress[s.id] ?? {}
  const rows = studentAttendanceRows(db, s.id)
  const trend = Array.from({ length: 30 }, (_, i) => ymd(addDays(t, -29 + i))).map((d) => { const r = rows.filter((x) => x.date === d); if (!r.length) return null; const present = r.filter((x) => x.code !== 'A' && x.code !== 'L').length; return { label: d.slice(8) + '/' + d.slice(5, 7), pct: pct(present, r.filter((x) => x.code !== 'L').length) } }).filter(Boolean)

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(120deg,#d7eee3_0%,#dcefea_40%,#e4eef6_75%,#ece6f6_100%)] p-6 sm:p-8">
        <p className="text-[15px] text-slate-600">{fmtDate(t, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-tight text-pine sm:text-[36px]">{greeting()}, {s.name.split(' ')[0].charAt(0) + s.name.split(' ')[0].slice(1).toLowerCase()}!</h1>
        <p className="mt-1 text-slate-600">{todays.filter((o) => o.sessionStatus !== 'Cancelled').length ? `You have ${todays.filter((o) => o.sessionStatus !== 'Cancelled').length} class${todays.length > 1 ? 'es' : ''} today.` : 'No classes today.'}{pendingAsg.length ? ` ${pendingAsg.length} assignment${pendingAsg.length > 1 ? 's' : ''} pending.` : ''}</p>
        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
          {[['Student ID', s.studentId], ['Roll number', s.roll], ['Course', s.programme], ['Department', M.departments[s.departmentId]?.name], ['Batch', M.batches[s.batchId]?.code], ['MBBS phase', s.phase], ['Mentor', M.faculty[s.mentorId]?.name ?? '—']].map(([l, v]) => <div key={l} className="min-w-0 rounded-2xl bg-white/70 px-3 py-2.5"><dt className="text-xs text-slate-500">{l}</dt><dd className="truncate font-semibold text-pine">{v}</dd></div>)}
        </dl>
      </section>

      {a.pct < th && <div role="alert" className="flex items-start gap-3 rounded-2xl bg-rose-50 p-4 text-rose-800"><AlertTriangle className="shrink-0" /><p><b>Attendance below {th}%.</b> Your attendance is {a.pct}%. You may not be eligible for examinations — talk to your mentor.</p></div>}

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Link to="/student/attendance" className="contents"><StatCard icon={Percent} value={`${a.pct}%`} label="Overall attendance" tone={a.pct < th ? 'pink' : 'green'} hint={a.pct < th ? 'Below threshold' : undefined} /></Link>
        <StatCard icon={School} value={a.total} label="Total classes" tone="blue" />
        <StatCard icon={CalendarCheck2} value={a.present} label="Classes attended" tone="green" />
        <StatCard icon={CalendarX2} value={a.absent} label="Classes missed" tone="pink" />
        <StatCard icon={NotebookPen} value={exams.length} label="Upcoming exams" tone="yellow" />
        <StatCard icon={GraduationCap} value={`${L.pct}%`} label="Course completion" tone="blue" />
        <StatCard icon={ClipboardList} value={pendingAsg.length} label="Pending assignments" tone="peach" />
        <StatCard icon={Clock} value={hm(L.minutes)} label="Learning hours" tone="yellow" />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card title="Today's timetable" action={<Link to="/student/timetable" className="text-sm font-semibold text-pine hover:underline">Full timetable →</Link>}>
          {todays.length ? <ul className="space-y-3">{todays.map((o) => { const st = occurrenceStatus(o); const rec = db.attendance.find((r) => r.sessionKey === o.key); return (
            <li key={o.key} className={`flex flex-wrap items-center gap-4 rounded-2xl border p-3 ${TYPE_STYLE[o.type].card}`}>
              <div className="w-20 rounded-xl bg-white/80 px-2 py-1.5 text-center"><p className="font-bold text-pine">{o.start}</p><p className="text-xs text-slate-500">{o.end}</p></div>
              <div className="min-w-0 flex-1"><p className="font-semibold text-pine">{o.title}</p><p className="text-sm text-slate-600">{M.faculty[o.facultyId]?.name} · {o.venue}</p></div>
              <div className="flex gap-2">{o.sessionStatus !== 'Scheduled' && <Badge>{o.sessionStatus}</Badge>}{rec ? <Badge>{STATUS[rec.marks[s.id] ?? 'P']}</Badge> : <Badge>{st}</Badge>}</div>
            </li>
          ) })}</ul> : <EmptyState title="No classes today" />}
          {upcoming.length > 0 && <><p className="label mt-5">Upcoming classes</p><ul className="divide-y divide-slate-100">{upcoming.map((o) => <li key={o.key} className="flex justify-between gap-3 py-2 text-sm"><span className="min-w-0 truncate font-semibold text-pine">{o.title}</span><span className="shrink-0 text-slate-500">{fmtDate(o.date, { weekday: 'short', day: 'numeric' })} · {o.start}</span></li>)}</ul></>}
        </Card>
        <Card title="Notifications" action={<span className="text-sm text-slate-500">{unread.length} unread</span>}>
          {unread.length ? <ul className="space-y-2">{unread.slice(0, 5).map((n) => <li key={n.id} className="rounded-2xl bg-pine-50 p-3"><p className="font-semibold text-pine">{n.title}</p><p className="text-sm text-slate-600">{n.text}</p><p className="text-xs text-slate-400">{fmtDateTime(n.at)}</p></li>)}</ul> : <EmptyState title="You're all caught up" />}
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Attendance trend" subtitle="Daily attendance, last 30 days">
          {trend.length ? <div className="h-56"><ResponsiveContainer><AreaChart data={trend}><defs><linearGradient id="st" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#14a39a" stopOpacity={0.35} /><stop offset="1" stopColor="#14a39a" stopOpacity={0.03} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} /><Tooltip formatter={(v) => `${v}%`} /><Area dataKey="pct" name="Attendance" stroke="#14a39a" strokeWidth={2.5} fill="url(#st)" /></AreaChart></ResponsiveContainer></div> : <EmptyState title="No attendance yet" />}
        </Card>
        <Card title="Learning progress" action={<Link to="/student/learning" className="text-sm font-semibold text-pine hover:underline">All courses →</Link>}>
          <ul className="space-y-3">{courses.map((c) => { const mats = db.materials.filter((m) => m.courseId === c.id); const done = mats.filter((m) => prog[m.id] && !prog[m.id].timeOnly).length; return (
            <li key={c.id}><Link to={`/student/learning/${c.id}`} className="flex items-center gap-4 rounded-2xl bg-slate-50 p-3 hover:bg-pine-50"><Ring value={mats.length ? (done / mats.length) * 100 : 0} size={48} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold text-pine">{c.name}</span><span className="text-sm text-slate-500">{done}/{mats.length} materials</span></span><ChevronRight size={18} className="text-slate-400" /></Link></li>
          ) })}</ul>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Upcoming exams" action={<Link to="/student/examinations" className="text-sm font-semibold text-pine hover:underline">View →</Link>}>{exams.length ? <ul className="space-y-2">{exams.slice(0, 4).map((e) => <li key={e.id} className="rounded-2xl bg-violet-50 p-3"><p className="font-semibold text-pine">{e.name}</p><p className="text-sm text-slate-600">{fmtDate(e.date, { weekday: 'short', day: 'numeric', month: 'short' })} · {e.start} · {e.venue}</p></li>)}</ul> : <EmptyState title="No upcoming exams" />}</Card>
        <Card title="Recent results" action={<Link to="/student/results" className="text-sm font-semibold text-pine hover:underline">View →</Link>}>{results.length ? <ul className="divide-y divide-slate-100">{results.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 py-2.5"><span className="min-w-0"><span className="block truncate font-semibold text-pine">{r.exam.name}</span><span className="text-xs text-slate-500">{fmtDate(r.exam.date)}</span></span><span className="shrink-0 text-right"><span className="block font-bold text-pine">{r.marks}/{r.exam.maxMarks}</span><Badge>{r.grade}</Badge></span></li>)}</ul> : <EmptyState title="No published results" />}</Card>
        <Card title="Pending assignments" action={<Link to="/student/assignments" className="text-sm font-semibold text-pine hover:underline">View →</Link>}>{pendingAsg.length ? <ul className="space-y-2">{pendingAsg.map((x) => <li key={x.id}><Link to="/student/assignments" className="block rounded-2xl bg-amber-50 p-3 hover:bg-amber-100"><p className="font-semibold text-pine">{x.title}</p><p className="flex items-center justify-between text-sm text-slate-600">Due {fmtDate(x.dueDate)} <Badge>{x.st}</Badge></p></Link></li>)}</ul> : <EmptyState title="Nothing pending" />}</Card>
      </div>

      <Card title="Latest announcements" action={<Link to="/student/news" className="text-sm font-semibold text-pine hover:underline">All news →</Link>}>
        <div className="grid gap-3 md:grid-cols-3">{news.map((n) => <Link key={n.id} to={`/student/news/${n.id}`} className="group flex gap-3 rounded-2xl bg-slate-50 p-3 hover:bg-pine-50"><span className={`h-14 w-14 shrink-0 rounded-xl bg-gradient-to-br ${n.banner}`} /><span className="min-w-0"><span className="block font-semibold leading-snug text-pine group-hover:underline">{n.title}</span><span className="text-xs text-slate-500">{n.category} · {fmtDate(n.publishAt)}</span></span></Link>)}</div>
      </Card>
    </div>
  )
}
