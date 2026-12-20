import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import SessionCard, { TYPE_STYLE } from '../../session/SessionCard.jsx'
import SessionActionModal from '../../session/SessionActions.jsx'
import { useStore } from '../../../hooks/useStore.js'
import { occurrencesForDay, occurrenceStatus } from '../../../lib/selectors.js'
import { addDays, fmtDate, parseYmd, sameDay, today } from '../../../lib/utils.js'

const windowStart = (d) => addDays(d, -d.getDay())

// The calendar strip + session cards block from the original faculty dashboard
export default function ScheduleBoard({ faculty }) {
  const db = useStore()
  const t = today()
  const [selected, setSelected] = useState(t)
  const [anchor, setAnchor] = useState(() => windowStart(t))
  const [scope, setScope] = useState('mine')
  const [filter, setFilter] = useState('All')
  const [action, setAction] = useState(null)
  const picker = useRef(null)
  const f = scope === 'mine' ? { facultyId: faculty.id } : { departmentId: faculty.departmentId }
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(anchor, i)), [anchor])
  const list = occurrencesForDay(db, selected, f).map((o) => ({ ...o, st: occurrenceStatus(o) }))
  const types = [...new Set(list.map((s) => s.type))]
  const shown = list.filter((s) => filter === 'All' || s.st === filter || s.type === filter)
  const end = days[13]
  const select = (d) => { setSelected(d); setFilter('All') }
  const jump = (d) => { select(d); setAnchor(windowStart(d)) }
  const shift = (n) => { setAnchor(addDays(anchor, n * 14)); select(addDays(selected, n * 14)) }

  return (
    <section id="schedule" className="scroll-mt-24 rounded-[28px] border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div><h2 className="text-[24px] font-bold leading-tight text-pine sm:text-[26px]">{fmtDate(selected, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h2><p className="text-[16px] text-slate-600">{list.length} session{list.length === 1 ? '' : 's'}</p></div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex rounded-xl bg-slate-100 p-1">{[['all', 'All Classes'], ['mine', 'My Classes']].map(([k, l]) => <button key={k} onClick={() => { setScope(k); setFilter('All') }} className={`rounded-lg px-4 py-2 text-[15px] font-semibold transition ${scope === k ? 'bg-white text-pine shadow-sm' : 'text-slate-500 hover:text-pine'}`}>{l}</button>)}</div>
          <button onClick={() => jump(t)} className="rounded-xl border border-slate-200 px-4 py-2 text-[15px] font-semibold text-pine hover:bg-slate-50">Today</button>
          <button onClick={() => shift(-1)} aria-label="Previous two weeks" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100"><ChevronLeft size={18} /></button>
          <button onClick={() => picker.current?.showPicker?.()} className="relative inline-flex items-center gap-2 rounded-lg px-2 py-2 text-[15px] font-semibold text-pine hover:bg-slate-50">
            <CalendarDays size={17} />{fmtDate(anchor, { month: 'short' })} {anchor.getDate()} – {anchor.getMonth() === end.getMonth() ? '' : `${fmtDate(end, { month: 'short' })} `}{end.getDate()}, {end.getFullYear()}
            <input ref={picker} type="date" aria-label="Jump to date" className="pointer-events-none absolute inset-0 opacity-0" onChange={(e) => e.target.value && jump(parseYmd(e.target.value))} />
          </button>
          <button onClick={() => shift(1)} aria-label="Next two weeks" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className="-mx-1 mt-5 grid auto-cols-[64px] grid-flow-col gap-3 overflow-x-auto px-1 pb-4 lg:auto-cols-fr">
        {days.map((d) => { const sun = d.getDay() === 0, sel = sameDay(d, selected), n = Math.min(3, occurrencesForDay(db, d, f).length); return (
          <button key={d.toDateString()} onClick={() => select(d)} aria-pressed={sel} aria-label={fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}
            className={`relative flex flex-col items-center rounded-2xl py-3 transition ${sel ? 'bg-pine text-white shadow-md' : sun ? 'bg-[#fde3e6] text-rose-600 hover:bg-rose-100' : 'bg-slate-50 text-pine hover:bg-slate-100'} ${sameDay(d, t) && !sel ? 'ring-2 ring-emerald-300' : ''}`}>
            <span className={`text-[13px] font-medium ${sel ? 'text-white' : sun ? 'text-rose-600' : 'text-slate-600'}`}>{fmtDate(d, { weekday: 'short' }).toUpperCase()}</span>
            <span className="text-[22px] font-semibold leading-tight">{d.getDate()}</span>
            <span className="mt-0.5 flex h-2 gap-1">{Array.from({ length: n }, (_, i) => <span key={i} className={`h-1.5 w-1.5 rounded-full ${sel ? 'bg-white' : 'bg-pine'}`} />)}</span>
            {sel && <span className="absolute -bottom-2.5 h-0 w-0 border-x-[7px] border-t-[8px] border-x-transparent border-t-emerald-500" />}
          </button>
        ) })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        {['All', 'Live now', 'Upcoming', 'Finished'].map((x) => { const n = x === 'All' ? list.length : list.filter((s) => s.st === x).length; const dot = { 'Live now': 'bg-rose-500 ring-2 ring-rose-200', Upcoming: 'bg-slate-500', Finished: 'bg-emerald-700' }[x]; return (
          <button key={x} onClick={() => setFilter(x)} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[15px] font-semibold transition ${filter === x ? 'bg-pine text-white' : 'bg-slate-100 text-pine hover:bg-slate-200'}`}>{dot && <span className={`h-2 w-2 rounded-full ${dot}`} />}{x}<span className={filter === x ? 'text-white/70' : 'text-slate-400'}>{n}</span></button>
        ) })}
        {!!types.length && <span className="mx-1 h-7 w-px bg-slate-200" />}
        {types.map((x) => <button key={x} onClick={() => setFilter(filter === x ? 'All' : x)} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[15px] font-semibold transition ${filter === x ? 'bg-pine text-white' : 'bg-slate-100 text-pine hover:bg-slate-200'}`}><span className={`h-2.5 w-2.5 rounded-[3px] ${TYPE_STYLE[x].dot}`} />{x}<span className={filter === x ? 'text-white/70' : 'text-slate-400'}>{list.filter((s) => s.type === x).length}</span></button>)}
        <span className="ml-auto text-[15px] text-slate-500">Showing {shown.length} of {list.length}</span>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((o) => <SessionCard key={o.key} occ={o} mine={o.facultyId === faculty.id} onAction={o.facultyId === faculty.id ? (k, occ) => setAction({ key: k, occ }) : undefined} />)}
      </div>
      {!shown.length && <div className="mt-4 rounded-2xl bg-slate-50 p-8 text-center text-slate-500">{selected.getDay() === 0 ? 'Sunday — no sessions scheduled.' : list.length ? 'No sessions match this filter.' : scope === 'mine' ? 'You have no classes on this day.' : 'No sessions on this day.'}</div>}
      <SessionActionModal action={action} onClose={() => setAction(null)} />
    </section>
  )
}
