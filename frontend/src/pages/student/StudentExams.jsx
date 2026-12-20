import { CalendarClock, MapPin } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import Card from '../../components/common/Card.jsx'
import Badge from '../../components/common/Badge.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Modal from '../../components/common/Modal.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useStore } from '../../hooks/useStore.js'
import { maps } from '../../lib/selectors.js'
import { fmtDate, today, ymd } from '../../lib/utils.js'

export default function StudentExams() {
  const db = useStore()
  const { profile: s } = useAuth()
  const M = maps(db)
  const [open, setOpen] = useState(null)
  const mine = db.exams.filter((e) => e.batchIds.includes(s.batchId))
  const upcoming = mine.filter((e) => e.status === 'Scheduled' && e.date >= ymd(today())).sort((a, b) => (a.date > b.date ? 1 : -1))
  const past = mine.filter((e) => !upcoming.includes(e)).sort((a, b) => (a.date < b.date ? 1 : -1))
  const days = (d) => Math.round((new Date(d) - today()) / 86400000)
  return (
    <>
      <PageHeader title="Examinations" subtitle="Your examination timetable and instructions." actions={<Link to="/student/results" className="btn-primary">View results</Link>} />
      <Card title="Upcoming examinations" className="mb-5">
        {upcoming.length ? <div className="grid gap-3 md:grid-cols-2">{upcoming.map((e) => (
          <button key={e.id} onClick={() => setOpen(e)} className="flex gap-4 rounded-2xl bg-violet-50 p-4 text-left transition hover:bg-violet-100">
            <div className="w-16 shrink-0 rounded-xl bg-white py-2 text-center"><p className="text-xs font-bold text-violet-700">{fmtDate(e.date, { month: 'short' }).toUpperCase()}</p><p className="text-2xl font-bold text-pine">{fmtDate(e.date, { day: 'numeric' })}</p></div>
            <div className="min-w-0"><p className="font-bold text-pine">{e.name}</p><p className="text-sm text-slate-600">{e.category} · {M.subjects[e.subjectId]?.name}</p><p className="mt-1 flex flex-wrap gap-x-3 text-sm text-slate-500"><span className="inline-flex items-center gap-1"><CalendarClock size={13} />{e.start} · {e.duration} min</span><span className="inline-flex items-center gap-1"><MapPin size={13} />{e.venue}</span></p><p className="mt-1 text-xs font-semibold text-violet-700">{days(e.date) === 0 ? 'Today' : `In ${days(e.date)} day${days(e.date) > 1 ? 's' : ''}`} · Max {e.maxMarks} marks</p></div>
          </button>
        ))}</div> : <EmptyState title="No upcoming examinations" />}
      </Card>
      <Card title="Past examinations">{past.length ? <ul className="divide-y divide-slate-100">{past.map((e) => <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><span className="block font-semibold text-pine">{e.name}</span><span className="text-sm text-slate-500">{fmtDate(e.date)} · {e.category}</span></span><Badge>{e.status === 'Published' ? 'Result published' : 'Result awaited'}</Badge></li>)}</ul> : <EmptyState title="No past examinations" />}</Card>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.name} subtitle={open && `${fmtDate(open.date, { weekday: 'long', day: 'numeric', month: 'long' })} · ${open.start} · ${open.venue}`} size="sm">
        {open && <div className="space-y-3"><p className="label">Instructions</p><p className="whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-slate-700">{open.instructions || 'No instructions.'}</p><p className="text-sm text-slate-500">Duration {open.duration} minutes · Maximum {open.maxMarks} · Pass {open.passMarks}</p></div>}
      </Modal>
    </>
  )
}
