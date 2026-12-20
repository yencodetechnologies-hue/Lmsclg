import { BookOpen, Building2, GraduationCap, MapPin, UserRound } from 'lucide-react'
import { maps, occurrenceStatus } from '../../lib/selectors.js'
import { to12, toMins } from '../../lib/utils.js'
import { useStore } from '../../hooks/useStore.js'
import { SessionActionButtons } from './SessionActions.jsx'

export const TYPE_STYLE = {
  Clinical: { dot: 'bg-orange-500', text: 'text-orange-800', card: 'bg-p-peach border-p-peach-border' },
  Theory: { dot: 'bg-blue-500', text: 'text-blue-800', card: 'bg-p-blue border-p-blue-border' },
  Practical: { dot: 'bg-emerald-600', text: 'text-emerald-800', card: 'bg-p-green border-p-green-border' },
  Exam: { dot: 'bg-violet-500', text: 'text-violet-800', card: 'bg-violet-50 border-violet-200' },
}
const pill = { 'Live now': ['bg-rose-500 animate-pulse', 'Live'], Upcoming: ['bg-slate-400', 'Upcoming'], Finished: ['bg-emerald-600', 'Done'], Cancelled: ['bg-slate-400', 'Cancelled'] }

export default function SessionCard({ occ, onAction, onOpen, mine, showFaculty = true, attendance }) {
  const db = useStore()
  const M = maps(db)
  const st = occurrenceStatus(occ)
  const t = TYPE_STYLE[occ.type] ?? TYPE_STYLE.Theory
  const dur = (toMins(occ.end) - toMins(occ.start)) / 60
  const cancelled = occ.sessionStatus === 'Cancelled'
  return (
    <article className={`rounded-3xl border p-4 sm:p-5 ${t.card} ${cancelled ? 'opacity-70' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <button onClick={onOpen} className={`text-left text-[18px] font-bold tracking-tight text-pine sm:text-[19px] ${cancelled ? 'line-through' : ''} ${onOpen ? 'hover:underline' : ''}`} disabled={!onOpen}>
          {to12(occ.start)} – {to12(occ.end)} <span className="ml-1 text-[14px] font-medium text-slate-500 no-underline">{dur} h</span>
        </button>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[13px] font-semibold text-pine"><span className={`h-2 w-2 rounded-full ${pill[st][0]}`} />{pill[st][1]}</span>
      </div>
      {occ.sessionStatus === 'Rescheduled' && <p className="mt-1 text-xs font-semibold text-violet-700">Rescheduled{occ.reason ? ` · ${occ.reason}` : ''}</p>}
      {cancelled && <p className="mt-1 text-xs font-semibold text-rose-700">Cancelled{occ.reason ? ` · ${occ.reason}` : ''}</p>}
      <p className={`mt-2 flex items-center gap-1.5 text-[14px] font-semibold ${t.text}`}><span className={`h-2.5 w-2.5 rounded-[3px] ${t.dot}`} />{occ.type}</p>
      <h3 className="mt-1 text-[17px] font-bold text-pine">{occ.title}{mine && <span className="ml-2 align-middle text-[11px] font-bold text-emerald-700">· MY CLASS</span>}</h3>
      <div className="mt-2 flex flex-wrap gap-1.5 text-[13px] text-slate-700">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-white/70 px-2 py-0.5 ring-1 ring-black/5"><Building2 size={13} />{M.departments[M.subjects[occ.subjectId]?.departmentId]?.name}</span>
        <span className="inline-flex items-center gap-1.5 rounded-md bg-white/70 px-2 py-0.5 ring-1 ring-black/5"><BookOpen size={13} />{M.batches[occ.batchId]?.phase.toUpperCase().replaceAll(' ', '_')}</span>
        <span className="inline-flex items-center gap-1.5 rounded-md bg-white/70 px-2 py-0.5 ring-1 ring-black/5"><GraduationCap size={13} />{M.batches[occ.batchId]?.code}</span>
        <span className="inline-flex items-center gap-1.5 rounded-md bg-white/70 px-2 py-0.5 ring-1 ring-black/5"><MapPin size={13} />{occ.venue}</span>
        {showFaculty && <span className="inline-flex items-center gap-1.5 rounded-md bg-white/70 px-2 py-0.5 ring-1 ring-black/5"><UserRound size={13} />{M.faculty[occ.facultyId]?.name}</span>}
      </div>
      {attendance && <p className="mt-3 text-sm font-semibold">{attendance}</p>}
      {onAction && !cancelled && <div className="mt-4"><SessionActionButtons occ={occ} onAction={onAction} /></div>}
    </article>
  )
}
