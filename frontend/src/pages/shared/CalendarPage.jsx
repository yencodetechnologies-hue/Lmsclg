import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Card from '../../components/common/Card.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePortal } from '../../hooks/usePortal.js'
import { facultyScope, maps, occurrencesForDay, visibleAnnouncements } from '../../lib/selectors.js'
import { addDays, fmtDate, sameDay, today, ymd } from '../../lib/utils.js'

const KIND = {
  Class: 'bg-sky-500', 'Clinical posting': 'bg-orange-500', Exam: 'bg-violet-500', Assignment: 'bg-amber-500', Event: 'bg-pink-500', Leave: 'bg-teal-500',
}

// Shared calendar: classes, clinical postings, exams, assignment deadlines, events and leave
export default function CalendarPage() {
  const db = useStore()
  const { portal, profile, session } = usePortal()
  const M = maps(db)
  const [month, setMonth] = useState(() => new Date(today().getFullYear(), today().getMonth(), 1))
  const [sel, setSel] = useState(today())
  const scope = useMemo(() => {
    if (portal === 'student') return { batchIds: [profile.batchId], occ: { batchId: profile.batchId } }
    if (portal === 'faculty') { const sc = facultyScope(db, profile.id); return { batchIds: sc.batchIds, occ: { facultyId: profile.id } } }
    return { batchIds: null, occ: {} }
  }, [portal, profile, db])
  const eventsOn = (d) => {
    const date = ymd(d), out = []
    if (portal !== 'admin') occurrencesForDay(db, d, scope.occ).filter((o) => o.sessionStatus !== 'Cancelled').forEach((o) => out.push({ kind: o.type === 'Clinical' ? 'Clinical posting' : 'Class', title: o.title, time: `${o.start}–${o.end}`, sub: `${M.batches[o.batchId]?.code} · ${o.venue}` }))
    db.exams.filter((e) => e.date === date && (!scope.batchIds || e.batchIds.some((b) => scope.batchIds.includes(b)))).forEach((e) => out.push({ kind: 'Exam', title: e.name, time: e.start, sub: e.venue }))
    db.assignments.filter((a) => a.dueDate === date && (!scope.batchIds || a.batchIds.some((b) => scope.batchIds.includes(b)))).forEach((a) => out.push({ kind: 'Assignment', title: `Due: ${a.title}`, time: '', sub: M.courses[a.courseId]?.name }))
    visibleAnnouncements(db, session, profile).filter((a) => a.category === 'Events' && a.publishAt.slice(0, 10) === date).forEach((a) => out.push({ kind: 'Event', title: a.title, time: '', sub: a.category }))
    db.leaves.filter((l) => l.status === 'Approved' && l.from <= date && l.to >= date && (portal === 'admin' ? l.applicantType === 'faculty' : l.applicantId === profile.id)).forEach((l) => out.push({ kind: 'Leave', title: `${l.type} leave${portal === 'admin' ? ` · ${M.faculty[l.applicantId]?.name}` : ''}`, time: '', sub: l.reason }))
    return out
  }
  const start = addDays(month, -month.getDay())
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i))
  const list = eventsOn(sel)
  return (
    <>
      <PageHeader title="Calendar" subtitle={portal === 'admin' ? 'Examinations, deadlines, events and faculty leave. Use Timetable for classes.' : 'Classes, clinical postings, exams, deadlines and events.'} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title={month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} action={<><button className="btn-ghost btn-sm" onClick={() => { setMonth(new Date(today().getFullYear(), today().getMonth(), 1)); setSel(today()) }}>Today</button><button className="btn-ghost btn-sm" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={16} /></button><button className="btn-ghost btn-sm" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={16} /></button></>}>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-slate-400">{['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => <div key={d} className="py-2">{d}</div>)}</div>
          <div className="grid grid-cols-7 gap-1">{cells.map((d) => { const ev = d.getMonth() === month.getMonth() ? eventsOn(d) : []; const kinds = [...new Set(ev.map((e) => e.kind))]; return (
            <button key={d.toDateString()} onClick={() => setSel(d)} aria-pressed={sameDay(d, sel)} className={`min-h-16 rounded-xl p-1.5 text-left transition sm:min-h-20 sm:p-2 ${d.getMonth() !== month.getMonth() ? 'opacity-30' : ''} ${sameDay(d, sel) ? 'bg-pine text-white' : sameDay(d, today()) ? 'bg-pine-50 ring-2 ring-emerald-300' : d.getDay() === 0 ? 'bg-rose-50' : 'bg-slate-50 hover:bg-slate-100'}`}>
              <span className="text-sm font-bold">{d.getDate()}</span>
              <span className="mt-1 flex flex-wrap gap-1">{kinds.map((k) => <span key={k} className={`h-2 w-2 rounded-full ${KIND[k]}`} />)}</span>
              {ev.length > 0 && <span className={`mt-0.5 hidden text-[11px] sm:block ${sameDay(d, sel) ? 'text-emerald-100' : 'text-slate-500'}`}>{ev.length} item{ev.length > 1 ? 's' : ''}</span>}
            </button>
          ) })}</div>
          <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-600">{Object.entries(KIND).map(([k, c]) => <span key={k} className="inline-flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${c}`} />{k}</span>)}</div>
        </Card>
        <Card title={fmtDate(sel, { weekday: 'long', day: 'numeric', month: 'long' })} subtitle={`${list.length} item${list.length === 1 ? '' : 's'}`}>
          {list.length ? <ul className="space-y-2">{list.map((e, i) => <li key={i} className="flex gap-3 rounded-2xl bg-slate-50 p-3"><span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${KIND[e.kind]}`} /><div className="min-w-0"><p className="font-semibold text-pine">{e.title}</p><p className="text-sm text-slate-500">{[e.kind, e.time, e.sub].filter(Boolean).join(' · ')}</p></div></li>)}</ul> : <EmptyState title="Nothing scheduled" />}
        </Card>
      </div>
    </>
  )
}
