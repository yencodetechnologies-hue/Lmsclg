import { CalendarCheck, CalendarDays, ChartColumn, ChevronDown, ChevronRight, ChevronsUpDown, CircleCheck, CircleX, ClipboardList, Clock, Download, ExternalLink, Eye, Stethoscope, TrendingUp, Users } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import StatCard from '../../components/common/StatCard.jsx'
import Ring from '../../components/common/Ring.jsx'
import Badge from '../../components/common/Badge.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import TrendChart from '../../components/common/TrendChart.jsx'
import TodayHero from '../../components/dashboard/faculty/TodayHero.jsx'
import ScheduleBoard from '../../components/dashboard/faculty/ScheduleBoard.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useStore } from '../../hooks/useStore.js'
import { chapterProgress, examSummary, facultyScope, learningStats, maps, occurrencesForDay, timeTrend, visibleAnnouncements } from '../../lib/selectors.js'
import { downloadCsv, fmtDate, hm, today } from '../../lib/utils.js'

const SORTS = {
  'Last Access (New-Old)': (a, b, L) => (L[b.id].lastAccess > L[a.id].lastAccess ? 1 : -1),
  'Last Access (Old-New)': (a, b, L) => (L[a.id].lastAccess > L[b.id].lastAccess ? 1 : -1),
  'Name (A-Z)': (a, b) => a.name.localeCompare(b.name),
  'Progress (High-Low)': (a, b, L) => L[b.id].pct - L[a.id].pct,
  'Time Spent (High-Low)': (a, b, L) => L[b.id].minutes - L[a.id].minutes,
}

function SortMenu({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => { const c = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false); document.addEventListener('mousedown', c); return () => document.removeEventListener('mousedown', c) }, [])
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-[15px] text-slate-700 hover:bg-slate-50">{value} <ChevronDown size={15} /></button>
      {open && <ul className="animate-fade-up absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">{Object.keys(SORTS).map((k) => <li key={k}><button onClick={() => { onChange(k); setOpen(false) }} className={`w-full px-4 py-2 text-left text-sm hover:bg-slate-50 ${k === value ? 'font-bold text-pine' : 'text-slate-700'}`}>{k}</button></li>)}</ul>}
    </div>
  )
}

export default function FacultyDashboard() {
  const db = useStore()
  const { profile, session } = useAuth()
  const nav = useNavigate()
  const M = maps(db)
  const sc = facultyScope(db, profile.id)
  const L = learningStats(db)
  const [drawer, setDrawer] = useState(null)
  const [sort, setSort] = useState('Last Access (New-Old)')
  const [showAll, setShowAll] = useState(false)

  const classes = occurrencesForDay(db, today(), { facultyId: profile.id }).filter((o) => o.sessionStatus !== 'Cancelled')
  const pendingLeaves = db.leaves.filter((l) => l.applicantType === 'student' && ['Pending', 'Info Requested'].includes(l.status) && sc.studentIds.has(l.applicantId)).length
  const st = sc.students
  const count = (s) => st.filter((x) => L[x.id].status === s).length
  const avg = st.length ? st.reduce((a, x) => a + L[x.id].pct, 0) / st.length : 0
  const avgMin = st.length ? st.reduce((a, x) => a + L[x.id].minutes, 0) / st.length : 0
  const trend = timeTrend(db, st.map((x) => x.id), 30)
  const total = trend.reduce((a, d) => a + d.minutes, 0)
  const busiest = trend.reduce((a, b) => (b.minutes > a.minutes ? b : a), trend[0])
  const chapters = useMemo(() => db.chapters.filter((c) => sc.courses.some((k) => k.id === c.courseId)).map((c) => chapterProgress(db, c.id)).sort((a, b) => b.completed + b.inProgress - (a.completed + a.inProgress)).slice(0, 2), [db, sc.courses])
  const exams = db.exams.filter((e) => sc.subjectIds.includes(e.subjectId) && e.status !== 'Scheduled').sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 4)
  const news = visibleAnnouncements(db, session, profile).slice(0, 3)
  const rows = [...st].sort((a, b) => SORTS[sort](a, b, L))
  const shown = showAll ? rows : rows.slice(0, 10)

  const stats = [
    { key: 'total', icon: Users, value: st.length, label: 'Total Students', tone: 'blue' },
    { key: 'Completed', icon: CircleCheck, value: count('Completed'), label: 'Completed', tone: 'green' },
    { key: 'In Progress', icon: Clock, value: count('In Progress'), label: 'In Progress', tone: 'yellow' },
    { key: 'Not Started', icon: CircleX, value: count('Not Started'), label: 'Not Started', tone: 'pink' },
    { key: 'avg', icon: TrendingUp, value: `${avg.toFixed(2)}%`, label: 'Avg Completion', tone: 'blue' },
    { key: 'time', icon: Clock, value: hm(avgMin), label: 'Avg Time Spent', tone: 'yellow' },
  ]
  const drawerRows = drawer ? (['total', 'avg', 'time'].includes(drawer) ? st : st.filter((x) => L[x.id].status === drawer)) : []
  const quick = [
    { title: 'Schedule Attendance', sub: 'Schedule-wise attendance', icon: CalendarDays, tint: 'bg-violet-100 text-violet-700', to: '/attendance' },
    { title: 'Exam Reports', sub: 'Exam performance', icon: ClipboardList, tint: 'bg-amber-100 text-amber-800', to: '/examinations' },
    { title: 'Course Reports', sub: 'Course analytics', icon: ChartColumn, tint: 'bg-white text-pine', to: '/reports' },
    { title: 'Leave Approval', sub: 'Review leave requests', icon: CalendarCheck, tint: 'bg-amber-100 text-amber-800', to: '/leaves', badge: pendingLeaves },
  ]

  return (
    <div className="space-y-6">
      <TodayHero classes={classes} pendingLeaves={pendingLeaves} />
      <section className="grid grid-cols-2 gap-3 pt-1 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6">
        {stats.map((s) => <StatCard key={s.key} {...s} onClick={() => setDrawer(s.key)} />)}
      </section>
      <ScheduleBoard faculty={profile} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <section className="min-w-0 rounded-[28px] bg-p-trend p-5 sm:p-8">
          <div className="flex items-start justify-between"><h2 className="text-[24px] font-bold tracking-tight text-pine">Time Spent Trend</h2><Link to="/reports" className="inline-flex items-center gap-1 font-semibold text-pine hover:underline">View all <ChevronRight size={16} /></Link></div>
          <div className="mt-3 flex flex-wrap gap-8"><div><p className="text-[28px] font-bold text-pine">{hm(total)}</p><p className="text-[15px] text-slate-600">Total in this period</p></div><div><p className="text-[28px] font-bold text-pine">{hm(busiest.minutes)}</p><p className="text-[15px] text-slate-600">Busiest day · {fmtDate(busiest.date, { day: '2-digit', month: 'short' })}</p></div></div>
          <div className="mt-6"><TrendChart data={trend} /></div>
        </section>
        <section className="rounded-[28px] bg-[#fbe5d6] p-5 sm:p-8">
          <h2 className="mb-4 text-[24px] font-bold tracking-tight text-pine">Quick Links</h2>
          <ul className="space-y-1">{quick.map(({ title, sub, icon: I, tint, to, badge }) => (
            <li key={title}><Link to={to} className="group flex items-center gap-4 rounded-2xl p-3 transition hover:bg-white/60">
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${tint}`}><I size={20} /></span>
              <span className="min-w-0 flex-1"><span className="flex items-center gap-2 text-[18px] font-bold text-pine">{title}{badge > 0 && <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] text-white">{badge}</span>}</span><span className="block text-[15px] text-slate-600">{sub}</span></span>
              <ChevronRight size={18} className="text-slate-600 transition group-hover:translate-x-1" />
            </Link></li>
          ))}</ul>
        </section>
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-[24px] font-bold tracking-tight text-pine">Courses</h2><Link to="/courses" className="inline-flex items-center gap-1 font-semibold text-pine hover:underline">View all <ChevronRight size={16} /></Link></div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {sc.courses.slice(0, 4).map((c) => (
            <div key={c.id} className="overflow-hidden rounded-3xl bg-p-trend">
              <div className="flex items-start gap-4 p-5 pb-6"><span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-white shadow-sm"><Stethoscope size={24} /></span><div className="min-w-0 pt-1"><p className="text-[17px] font-semibold text-pine">{c.name}</p><p className="text-sm text-slate-500">{c.batchIds.map((b) => M.batches[b]?.code).join(', ')}</p></div></div>
              <Link to={`/courses/${c.id}`} className="flex w-full items-center justify-center gap-2.5 border-t border-white/80 py-4 text-[17px] font-semibold text-pine transition hover:bg-white/50"><Eye size={18} /> View Report</Link>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="rounded-[28px] border border-slate-200/80 bg-white p-5 sm:p-8">
          <div className="mb-5 flex items-center justify-between"><h2 className="text-[24px] font-bold tracking-tight text-pine">Chapter-Wise Progress</h2><Link to="/chapters" className="inline-flex items-center gap-1 font-semibold text-pine hover:underline">View all <ChevronRight size={16} /></Link></div>
          <div className="grid gap-4 lg:grid-cols-2">{chapters.map((ch) => <ChapterCard key={ch.id} ch={ch} />)}</div>
        </section>
        <section className="rounded-[28px] border border-slate-200/80 bg-white p-5 sm:p-8">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-[22px] font-bold tracking-tight text-pine">News</h2><Link to="/news" className="inline-flex items-center gap-1 font-semibold text-pine hover:underline">View all <ChevronRight size={16} /></Link></div>
          <ul className="divide-y divide-slate-100">{news.map((n) => <li key={n.id}><Link to={`/news/${n.id}`} className="group flex items-center gap-3 py-3"><span className={`h-12 w-12 shrink-0 rounded-xl bg-gradient-to-br ${n.banner}`} /><span className="min-w-0"><span className="block truncate font-semibold text-pine group-hover:underline">{n.title}</span><span className="text-xs text-slate-500">{n.category} · {fmtDate(n.publishAt)}</span></span></Link></li>)}</ul>
        </section>
      </div>

      <section id="exams" className="scroll-mt-24 rounded-[28px] border border-slate-200/80 bg-white p-5 sm:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-[24px] font-bold tracking-tight text-pine">Recent Exams</h2><Link to="/examinations" className="btn-primary"><ExternalLink size={17} /> View All Exams</Link></div>
        {!exams.length ? <p className="py-12 text-center text-[17px] text-slate-500">No recent exams found</p> : (
          <div className="grid gap-3 md:grid-cols-2">{exams.map((e) => { const s = examSummary(db, e.id); return (
            <Link key={e.id} to="/examinations" className="flex items-center gap-4 rounded-2xl bg-slate-50 p-4 transition hover:bg-pine-50"><Ring value={s.avg} size={52} /><div className="min-w-0 flex-1"><p className="truncate font-semibold text-pine">{e.name}</p><p className="text-sm text-slate-500">{fmtDate(e.date)} · {s.count} students · pass {s.passRate}%</p></div><Badge>{e.status}</Badge></Link>
          ) })}</div>
        )}
      </section>

      <section className="rounded-[28px] border border-slate-200/80 bg-white p-5 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[24px] font-bold tracking-tight text-pine">Student Progress</h2>
          <div className="flex gap-2.5">
            <SortMenu value={sort} onChange={setSort} />
            <button className="btn-primary" onClick={() => downloadCsv(`student-progress-${new Date().toISOString().slice(0, 10)}`, rows, [{ label: 'Name', key: 'name' }, { label: 'Roll No', key: 'roll' }, { label: 'Batch', value: (s) => M.batches[s.batchId]?.code }, { label: 'Status', value: (s) => L[s.id].status }, { label: 'Progress %', value: (s) => L[s.id].pct }, { label: 'Time spent', value: (s) => hm(L[s.id].minutes) }, { label: 'Last access', value: (s) => L[s.id].lastAccess || '—' }])}><Download size={17} /> Export</button>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((s) => (
            <button key={s.id} onClick={() => nav(`/students/${s.id}`)} className="group flex items-start gap-4 rounded-3xl bg-slate-50 p-5 text-left transition hover:bg-pine-50">
              <Ring value={L[s.id].pct} />
              <span className="min-w-0 flex-1"><span className="block truncate text-[17px] font-bold uppercase text-pine">{s.name}</span><span className="block text-[15px] text-slate-600">{s.roll} · {hm(L[s.id].minutes)}</span><span className="mt-1.5 inline-block rounded-md bg-[#c9d6a3] px-2 py-0.5 text-[14px] font-semibold text-pine">{sc.courses.find((c) => c.batchIds.includes(s.batchId))?.name ?? M.batches[s.batchId]?.code}</span></span>
              <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-pine shadow-sm transition group-hover:translate-x-0.5"><ChevronRight size={16} /></span>
            </button>
          ))}
        </div>
        {rows.length > 10 && <div className="mt-6 flex justify-center"><button onClick={() => setShowAll(!showAll)} className="inline-flex items-center gap-3 rounded-xl border border-slate-200 px-6 py-3 text-[17px] font-medium text-pine hover:bg-slate-50"><ChevronsUpDown size={17} /> {showAll ? 'Show Less' : `Show All (${rows.length})`}</button></div>}
      </section>

      <Drawer open={!!drawer} onClose={() => setDrawer(null)} title={stats.find((s) => s.key === drawer)?.label} subtitle={drawer === 'avg' ? `Average completion ${avg.toFixed(2)}%` : drawer === 'time' ? `Average time spent ${hm(avgMin)}` : `${drawerRows.length} students`}>
        <div className="p-4">
          <DataTable rows={drawer === 'time' ? [...drawerRows].sort((a, b) => L[b.id].minutes - L[a.id].minutes) : drawer === 'avg' ? [...drawerRows].sort((a, b) => L[b.id].pct - L[a.id].pct) : drawerRows} pageSize={25} search={(s) => s.name + s.roll} searchPlaceholder="Search students" onRowClick={(s) => nav(`/students/${s.id}`)} dense
            columns={[{ key: 'name', label: 'Student', primary: true, render: (s) => <span className="font-semibold uppercase">{s.name}</span> }, { key: 'roll', label: 'Roll no' }, { key: 'pct', label: 'Progress', sort: (s) => L[s.id].pct, render: (s) => `${L[s.id].pct}%` }, { key: 'time', label: 'Time', sort: (s) => L[s.id].minutes, render: (s) => hm(L[s.id].minutes) }, { key: 'status', label: 'Status', sort: (s) => L[s.id].status, render: (s) => <Badge>{L[s.id].status}</Badge> }]} />
        </div>
      </Drawer>
    </div>
  )
}

export function ChapterCard({ ch }) {
  const p = (n) => (ch.total ? +((n / ch.total) * 100).toFixed(2) : 0)
  return (
    <div className="rounded-3xl bg-slate-50 p-5">
      <div className="flex items-start gap-4"><Ring value={p(ch.completed)} /><p className="pt-2 text-[16px] font-semibold text-pine">{ch.title}</p></div>
      <div className="mt-5 flex h-2 overflow-hidden rounded-full bg-[#f9a8b4]"><div className="bg-emerald-500" style={{ width: `${p(ch.completed)}%` }} /><div className="bg-amber-400" style={{ width: `${p(ch.inProgress)}%` }} /></div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Completed', ch.completed], ['In Progress', ch.inProgress], ['Not Started', ch.notStarted]].map(([l, n]) => <div key={l}><p className="text-[14px] text-slate-500">{l}</p><p className="text-[15px] text-slate-700"><b className="text-pine">{n}</b> ({p(n)}%)</p></div>)}
        <div><p className="text-[14px] text-slate-500">Avg Time Spent</p><p className="text-[15px] font-bold text-pine">{hm(ch.avgMinutes)}</p></div>
      </div>
    </div>
  )
}
