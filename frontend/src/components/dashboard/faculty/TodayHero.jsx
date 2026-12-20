import { CalendarCheck, Check, ChevronDown, ClipboardCheck, Clock, GraduationCap, UserX, X } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../../../hooks/useStore.js'
import { useToast } from '../../../context/NotificationContext.jsx'
import { attendanceService } from '../../../services/attendanceService.js'
import { leaveService } from '../../../services/leaveService.js'
import { maps, studentsByBatch } from '../../../lib/selectors.js'
import { fmtDate, greeting, to12 } from '../../../lib/utils.js'

const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six']
const TABS = [
  { key: 'absent', label: 'Absent', icon: UserX, cls: 'bg-rose-100/80 text-rose-600', active: 'bg-rose-600 text-white' },
  { key: 'leave', label: 'Leave', icon: CalendarCheck, cls: 'bg-amber-100 text-amber-700', active: 'bg-amber-500 text-white' },
  { key: 'od', label: 'Attendance (OD)', icon: ClipboardCheck, cls: 'bg-sky-50 text-sky-600', active: 'bg-sky-600 text-white' },
]

// Requests for one of today's classes, built from live attendance + leave data
export function classRequests(db, occ) {
  const M = maps(db)
  const rec = db.attendance.find((r) => r.sessionKey === occ.key)
  const roster = new Set((studentsByBatch(db)[occ.batchId] ?? []).map((s) => s.id))
  const absent = rec ? Object.entries(rec.marks).filter(([, v]) => v === 'A').map(([id]) => M.students[id]).filter(Boolean) : []
  const od = rec ? Object.entries(rec.marks).filter(([, v]) => v === 'O').map(([id]) => M.students[id]).filter(Boolean) : []
  const leave = db.leaves.filter((l) => l.applicantType === 'student' && roster.has(l.applicantId) && l.from <= occ.date && l.to >= occ.date && l.status !== 'Cancelled').map((l) => ({ ...l, student: M.students[l.applicantId] }))
  return { rec, absent, od, leave, pending: leave.filter((l) => l.status === 'Pending' || l.status === 'Info Requested').length }
}

function RequestRow({ occ }) {
  const db = useStore()
  const toast = useToast()
  const M = maps(db)
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState('absent')
  const r = classRequests(db, occ)
  const counts = { absent: r.absent.length, leave: r.leave.length, od: r.od.length }
  const list = r[tab]
  return (
    <div className="overflow-hidden rounded-2xl bg-white/90">
      <div className="flex flex-wrap items-center gap-4 p-3 pr-4">
        <div className="rounded-xl bg-[#e3f3ec] px-4 py-2 text-center"><p className="text-xl font-bold leading-tight text-pine">{occ.start}</p><p className="text-[12px] text-slate-500">{to12(occ.end)}</p></div>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-semibold text-pine">{occ.title === 'Clinical Posting' ? 'Class' : occ.title}</p>
          <div className="mt-1 flex flex-wrap gap-1.5 text-[13px] text-slate-700">
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5"><Clock size={13} />{to12(occ.start)} – {to12(occ.end)}</span>
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5"><GraduationCap size={13} />{M.batches[occ.batchId]?.code}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {TABS.map(({ key, label, icon: I, cls }) => <button key={key} onClick={() => { setTab(key); setOpen(true) }} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[14px] font-semibold transition hover:brightness-95 ${cls}`}><I size={15} />{label} <span>{counts[key]}</span></button>)}
          <button onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Toggle class requests" className="grid h-8 w-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"><ChevronDown size={18} className={`transition ${open ? 'rotate-180' : ''}`} /></button>
        </div>
      </div>
      {open && (
        <div className="animate-fade-up border-t border-slate-100 bg-white p-4">
          <div className="mb-3 flex flex-wrap gap-2">{TABS.map(({ key, label, active }) => <button key={key} onClick={() => setTab(key)} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${tab === key ? active : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{label} · {counts[key]}</button>)}</div>
          {!r.rec && tab !== 'leave' ? <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">Attendance not marked yet for this class.</p> : !list.length ? <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">No {tab === 'od' ? 'OD records' : tab === 'absent' ? 'absentees' : 'leave requests'} for this class.</p> : (
            <ul className="divide-y divide-slate-100">
              {list.map((x) => { const s = x.student ?? x; return (
                <li key={x.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-sm font-bold text-slate-600">{s.name[0]}</span>
                  <div className="min-w-0 flex-1"><p className="font-semibold text-pine">{s.name}</p><p className="text-xs text-slate-500">{s.roll}{x.reason && ` · ${x.type} · ${x.reason} · ${fmtDate(x.from, { day: 'numeric', month: 'short' })}${x.to !== x.from ? '–' + fmtDate(x.to, { day: 'numeric', month: 'short' }) : ''}`}</p></div>
                  {tab === 'absent' && <button onClick={async () => { await attendanceService.correct(r.rec.id, s.id, 'P', 'Marked present from dashboard'); toast.success(`${s.name} marked present`) }} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50">Mark present</button>}
                  {tab === 'leave' && (x.status === 'Pending' || x.status === 'Info Requested' ? (
                    <div className="flex gap-2">
                      <button onClick={async () => { await leaveService.rejectLeave(x.id, 'Rejected from dashboard'); toast.success('Leave rejected') }} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"><X size={14} />Reject</button>
                      <button onClick={async () => { await leaveService.approveLeave(x.id, 'Approved'); toast.success('Leave approved — student notified') }} className="inline-flex items-center gap-1 rounded-lg bg-pine px-3 py-1.5 text-sm font-semibold text-white hover:bg-pine-700"><Check size={14} />Approve</button>
                    </div>
                  ) : <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${x.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>{x.status}</span>)}
                </li>
              ) })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

function CountChip({ n, a, b, alert }) {
  return (
    <div className="flex flex-col items-start gap-1 rounded-2xl border border-white/80 bg-white/70 px-3 py-2.5 sm:min-w-[170px] sm:flex-row sm:items-center sm:gap-3 sm:px-4 sm:py-3">
      <span className={`text-[28px] font-bold leading-none ${alert ? 'text-[#c2410c]' : 'text-pine'}`}>{n}</span>
      <span className="text-[13px] leading-tight text-slate-600 sm:text-[15px]">{a}<br />{b}</span>
    </div>
  )
}

export default function TodayHero({ classes, pendingLeaves }) {
  const db = useStore()
  const reqs = classes.map((c) => classRequests(db, c))
  const absentees = reqs.reduce((a, r) => a + r.absent.length, 0)
  const pendingToday = reqs.reduce((a, r) => a + r.pending, 0)
  const needs = (absentees > 0 ? 1 : 0) + (pendingLeaves > 0 ? 1 : 0)
  return (
    <section className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(120deg,#d7eee3_0%,#dcefea_40%,#e4eef6_75%,#ece6f6_100%)] p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-10 -top-10 h-72 w-72 rounded-full bg-white/50 blur-3xl" />
      <p className="relative text-[15px] text-slate-600">{fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="relative mt-2 text-[28px] font-bold leading-[1.15] tracking-tight text-pine sm:text-[38px]">{greeting()}.<br />{needs ? `${words[needs]} thing${needs > 1 ? 's' : ''} need${needs > 1 ? '' : 's'} you.` : 'You’re all caught up.'}</h1>
      <div className="relative mt-7 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-3">
        <CountChip n={classes.length} a={classes.length === 1 ? 'class' : 'classes'} b="today" />
        <CountChip n={absentees} a="absentees" b="today" alert={absentees > 0} />
        <CountChip n={pendingLeaves} a="leave" b="pending" />
      </div>
      <div className="relative mt-7 flex items-center justify-between gap-3">
        <h2 className="text-[18px] font-bold text-pine">Today's student requests · my classes</h2>
        <span className={`shrink-0 rounded-full px-3 py-0.5 text-[13px] font-semibold ${pendingToday ? 'bg-slate-600/15 text-pine' : 'bg-emerald-100 text-emerald-700'}`}>{pendingToday ? `${pendingToday} pending` : 'All clear'}</span>
      </div>
      <div className="relative mt-3 space-y-3">
        {classes.length ? classes.map((c) => <RequestRow key={c.key} occ={c} />) : <p className="rounded-2xl bg-white/80 p-5 text-slate-600">No classes scheduled for you today.</p>}
      </div>
    </section>
  )
}
