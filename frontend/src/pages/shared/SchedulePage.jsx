import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Pencil, RotateCcw, Trash2, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import Select from '../../components/common/Select.jsx'
import Modal from '../../components/common/Modal.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import Badge from '../../components/common/Badge.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import SessionCard, { TYPE_STYLE } from '../../components/session/SessionCard.jsx'
import SessionActionModal from '../../components/session/SessionActions.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePortal } from '../../hooks/usePortal.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { timetableService } from '../../services/timetableService.js'
import { maps, occurrencesForDay, occurrenceStatus } from '../../lib/selectors.js'
import { STATUS } from '../../services/attendanceService.js'
import { addDays, fmtDate, sameDay, today, ymd, parseYmd } from '../../lib/utils.js'

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const startOfWeek = (d) => addDays(d, -d.getDay())

export function SessionForm({ initial, onClose }) {
  const db = useStore()
  const toast = useToast()
  const [v, setV] = useState(() => initial ?? { title: '', type: 'Theory', subjectId: '', facultyId: '', batchId: '', venueType: 'Lecture Hall', venue: '', recurrence: 'weekly', days: [1], date: ymd(new Date()), start: '09:00', end: '10:00', startDate: ymd(new Date()), endDate: ymd(addDays(new Date(), 120)) })
  const [errors, setErrors] = useState({})
  const [conflicts, setConflicts] = useState(null)
  const fields = [
    { name: 'title', label: 'Title', required: true, span: 2, placeholder: 'e.g. Pediatrics Lecture' },
    { name: 'type', label: 'Session type', type: 'select', options: ['Theory', 'Practical', 'Clinical'], required: true },
    { name: 'subjectId', label: 'Subject', type: 'select', required: true, options: db.subjects.filter((s) => s.status !== 'Archived').map((s) => ({ value: s.id, label: `${s.name} (${s.phase})` })) },
    { name: 'facultyId', label: 'Faculty', type: 'select', required: true, options: db.faculty.filter((f) => f.status === 'Active').sort((a, b) => (a.departmentId === db.subjects.find((s) => s.id === v.subjectId)?.departmentId ? -1 : 1) - (b.departmentId === db.subjects.find((s) => s.id === v.subjectId)?.departmentId ? -1 : 1)).map((f) => ({ value: f.id, label: `${f.name} · ${maps(db).departments[f.departmentId]?.code}` })) },
    { name: 'batchId', label: 'Batch', type: 'select', required: true, options: db.batches.map((b) => ({ value: b.id, label: `${b.code} · ${b.phase}` })) },
    { name: 'venueType', label: 'Venue type', type: 'select', options: ['Lecture Hall', 'Classroom', 'Laboratory', 'Clinical posting'], required: true },
    { name: 'venue', label: 'Classroom / hall / posting location', required: true, placeholder: 'e.g. Lecture Hall 3 or Pediatrics Ward, Block B' },
    { name: 'recurrence', label: 'Repeats', type: 'select', options: [{ value: 'weekly', label: 'Every week' }, { value: 'once', label: 'One-time class' }], required: true },
    { name: 'days', label: 'Days', type: 'multiselect', options: DOW.map((d, i) => ({ value: i, label: d })), required: true, hidden: (x) => x.recurrence !== 'weekly' },
    { name: 'date', label: 'Date', type: 'date', required: true, hidden: (x) => x.recurrence !== 'once' },
    { name: 'start', label: 'Start time', type: 'time', required: true },
    { name: 'end', label: 'End time', type: 'time', required: true, validate: (val, x) => (val <= x.start ? 'End time must be after start time' : null) },
    { name: 'startDate', label: 'From', type: 'date', required: true, hidden: (x) => x.recurrence !== 'weekly' },
    { name: 'endDate', label: 'Until', type: 'date', required: true, hidden: (x) => x.recurrence !== 'weekly' },
  ]
  const draft = () => ({ title: v.title, type: v.type, subjectId: v.subjectId, facultyId: v.facultyId, batchId: v.batchId, venueType: v.venueType, venue: v.venue, start: v.start, end: v.end, days: v.recurrence === 'weekly' ? v.days.map(Number) : [], date: v.recurrence === 'once' ? v.date : null, startDate: v.recurrence === 'weekly' ? v.startDate : v.date, endDate: v.recurrence === 'weekly' ? v.endDate : v.date })
  const save = async (force = false) => {
    const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return
    try {
      if (initial?.id) await timetableService.updateSession(initial.id, draft(), { force })
      else await timetableService.createSession(draft(), { force })
      toast.success(initial?.id ? 'Class updated' : 'Class scheduled — faculty and students notified'); onClose()
    } catch (ex) { if (ex.conflicts) setConflicts(ex.conflicts); else toast.error(ex.message) }
  }
  const M = maps(db)
  return (
    <Modal open onClose={onClose} title={initial?.id ? 'Edit class' : 'Schedule a class'} size="md"
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button>{conflicts && <button className="btn-danger" onClick={() => save(true)}>Save anyway</button>}<button className="btn-primary" onClick={() => save(false)}>{initial?.id ? 'Save changes' : 'Schedule class'}</button></>}>
      {conflicts && (
        <div role="alert" className="mb-4 rounded-2xl bg-rose-50 p-4 text-sm text-rose-800">
          <p className="font-bold">{conflicts.length} conflict{conflicts.length > 1 ? 's' : ''} found</p>
          <ul className="mt-1 list-disc pl-5">{conflicts.slice(0, 6).map((c, i) => <li key={i}><b>{c.type}</b> already booked: {c.with.title} · {c.with.date ? fmtDate(c.with.date) : c.with.days.map((d) => DOW[d]).join(', ')} {c.with.start}–{c.with.end} · {M.batches[c.with.batchId]?.code} · {M.faculty[c.with.facultyId]?.name} · {c.with.venue}</li>)}</ul>
          <p className="mt-2">Change the time, faculty or venue, or save anyway.</p>
        </div>
      )}
      <FormFields fields={fields} values={v} onChange={(x) => { setV(x); setConflicts(null) }} errors={errors} />
    </Modal>
  )
}

function OccurrenceDrawer({ occ, scope, onClose, onAction, onEditSeries }) {
  const db = useStore()
  const toast = useToast()
  const { profile } = usePortal()
  const { can } = usePermissions()
  const M = maps(db)
  const [mode, setMode] = useState(null)
  const [r, setR] = useState({ start: occ.start, end: occ.end, venue: occ.venue, reason: '' })
  const rec = db.attendance.find((a) => a.sessionKey === occ.key)
  const log = db.sessionLogs?.[occ.key]
  const st = occurrenceStatus(occ)
  const manage = scope === 'admin' && can('timetable', 'edit')
  const myCode = scope === 'student' && rec ? rec.marks[profile.id] ?? 'P' : null
  const reschedule = async () => { if (r.end <= r.start) return toast.error('End time must be after start time'); await timetableService.rescheduleOccurrence(occ, r); toast.success('Class rescheduled — people notified'); onClose() }
  return (
    <Drawer open onClose={onClose} title={occ.title} subtitle={`${fmtDate(occ.date, { weekday: 'long', day: 'numeric', month: 'long' })} · ${occ.start}–${occ.end}`}>
      <div className="space-y-5 p-5">
        <div className="flex flex-wrap gap-2"><Badge>{st}</Badge><Badge tone="slate">{occ.type}</Badge>{occ.sessionStatus === 'Rescheduled' && <Badge>Rescheduled</Badge>}</div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          {[['Subject', M.subjects[occ.subjectId]?.name], ['Faculty', M.faculty[occ.facultyId]?.name], ['Batch', `${M.batches[occ.batchId]?.code} · ${M.batches[occ.batchId]?.phase}`], ['Venue', `${occ.venue} (${occ.venueType})`], ['Repeats', occ.date ? 'One-time' : `Weekly · ${occ.days.map((d) => DOW[d]).join(', ')}`], ['Attendance', rec ? `${Object.values(rec.marks).filter((x) => x === 'A').length} absent` : 'Not marked']].map(([l, val]) => (
            <div key={l} className="rounded-2xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">{l}</dt><dd className="mt-0.5 font-semibold text-pine">{val}</dd></div>
          ))}
        </dl>
        {myCode && <p className="rounded-2xl bg-pine-50 p-4 font-semibold text-pine">Your attendance: <Badge>{STATUS[myCode]}</Badge></p>}
        {log?.remarks && <div className="rounded-2xl border border-slate-100 p-4"><p className="label">Session report</p><p className="text-sm text-slate-700">{log.remarks}</p></div>}
        {scope === 'faculty' && occ.facultyId === profile.id && occ.sessionStatus !== 'Cancelled' && (
          <div className="flex flex-wrap gap-2">{['att', 'qr', 'loc', 'cam', 'rep'].map((k) => <button key={k} className={k === 'att' ? 'btn-primary' : 'btn-ghost'} onClick={() => onAction(k, occ)}>{{ att: 'Mark attendance', qr: 'Show QR', loc: 'Venue & check-in', cam: 'Photos', rep: 'Session report' }[k]}</button>)}</div>
        )}
        {manage && (
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <p className="label">Manage this class</p>
            <div className="flex flex-wrap gap-2">
              {occ.sessionStatus === 'Scheduled' ? <>
                <button className="btn-ghost" onClick={() => setMode('reschedule')}><CalendarDays size={16} /> Reschedule</button>
                <button className="btn-ghost text-rose-600" onClick={() => setMode('cancel')}><X size={16} /> Cancel this class</button>
              </> : <button className="btn-ghost" onClick={async () => { await timetableService.restoreOccurrence(occ); toast.success('Class restored'); onClose() }}><RotateCcw size={16} /> Restore original</button>}
              <button className="btn-ghost" onClick={() => onEditSeries(occ)}><Pencil size={16} /> Edit series</button>
              <button className="btn-ghost text-rose-600" onClick={() => setMode('remove')}><Trash2 size={16} /> Remove series</button>
            </div>
            {mode === 'reschedule' && (
              <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2">
                <label><span className="label">Start</span><input type="time" className="input" value={r.start} onChange={(e) => setR({ ...r, start: e.target.value })} /></label>
                <label><span className="label">End</span><input type="time" className="input" value={r.end} onChange={(e) => setR({ ...r, end: e.target.value })} /></label>
                <label className="sm:col-span-2"><span className="label">Venue</span><input className="input" value={r.venue} onChange={(e) => setR({ ...r, venue: e.target.value })} /></label>
                <label className="sm:col-span-2"><span className="label">Reason</span><input className="input" value={r.reason} onChange={(e) => setR({ ...r, reason: e.target.value })} /></label>
                <button className="btn-primary sm:col-span-2" onClick={reschedule}>Save new time</button>
              </div>
            )}
          </div>
        )}
      </div>
      <ConfirmDialog open={mode === 'cancel'} onClose={() => setMode(null)} title="Cancel this class?" message="Faculty and students in the batch will be notified." confirmLabel="Cancel class" danger requireReason onConfirm={async (reason) => { await timetableService.cancelOccurrence(occ, reason); toast.success('Class cancelled'); onClose() }} />
      <ConfirmDialog open={mode === 'remove'} onClose={() => setMode(null)} title="Remove the whole series?" message="All future occurrences of this class will be removed from the timetable. Saved attendance stays." confirmLabel="Remove series" danger onConfirm={async () => { await timetableService.archiveSession(occ.templateId); toast.success('Series removed'); onClose() }} />
    </Drawer>
  )
}

export default function SchedulePage({ scope }) {
  const db = useStore()
  const { profile } = usePortal()
  const { can } = usePermissions()
  const M = maps(db)
  const [view, setView] = useState('day')
  const [date, setDate] = useState(today())
  const [filter, setFilter] = useState({ batchId: '', facultyId: '', departmentId: '', mine: scope === 'faculty' ? 'mine' : 'all', type: '' })
  const [open, setOpen] = useState(null)
  const [action, setAction] = useState(null)
  const [form, setForm] = useState(null)
  const picker = useRef(null)

  const f = useMemo(() => {
    if (scope === 'student') return { batchId: profile.batchId }
    if (scope === 'faculty') return filter.mine === 'mine' ? { facultyId: profile.id } : { departmentId: profile.departmentId }
    return { batchId: filter.batchId || undefined, facultyId: filter.facultyId || undefined, departmentId: filter.departmentId || undefined }
  }, [scope, filter, profile])
  const dayList = (d) => occurrencesForDay(db, d, f).filter((o) => !filter.type || o.type === filter.type)

  const shift = (n) => setDate(view === 'day' ? addDays(date, n) : view === 'week' ? addDays(date, n * 7) : new Date(date.getFullYear(), date.getMonth() + n, 1))
  const label = view === 'day' ? fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : view === 'week' ? `${fmtDate(startOfWeek(date), { day: 'numeric', month: 'short' })} – ${fmtDate(addDays(startOfWeek(date), 6), { day: 'numeric', month: 'short', year: 'numeric' })}` : date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  const editSeries = (occ) => { const t = db.timetable.find((x) => x.id === occ.templateId); setOpen(null); setForm({ ...t, recurrence: t.date ? 'once' : 'weekly', date: t.date ?? ymd(new Date()) }) }

  const days = dayList(date)
  return (
    <>
      <PageHeader title={scope === 'student' ? 'My timetable' : scope === 'faculty' ? 'My schedule' : 'Timetable'}
        subtitle={scope === 'student' ? `${M.batches[profile.batchId]?.code} · ${profile.phase}` : scope === 'faculty' ? 'Your classes, clinical postings and practicals. Switch to see your department.' : 'Create, reschedule and cancel classes. Conflicts are checked for faculty, batch and room.'}
        actions={scope === 'admin' && can('timetable', 'create') && <button className="btn-primary" onClick={() => setForm({})}><CalendarPlus size={17} /> Schedule class</button>} />

      <div className="card mb-5 flex flex-col gap-3 p-4 xl:flex-row xl:items-center">
        <Tabs tabs={[{ key: 'day', label: 'Day' }, { key: 'week', label: 'Week' }, { key: 'month', label: 'Month' }]} value={view} onChange={setView} />
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn-ghost btn-sm" onClick={() => setDate(today())}>Today</button>
          <button className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100" onClick={() => shift(-1)} aria-label="Previous"><ChevronLeft size={18} /></button>
          <button className="relative inline-flex items-center gap-2 rounded-lg px-2 py-1.5 font-semibold text-pine hover:bg-slate-50" onClick={() => picker.current?.showPicker?.()}>
            <CalendarDays size={16} />{label}
            <input ref={picker} type="date" aria-label="Jump to date" className="pointer-events-none absolute inset-0 opacity-0" onChange={(e) => e.target.value && setDate(parseYmd(e.target.value))} />
          </button>
          <button className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100" onClick={() => shift(1)} aria-label="Next"><ChevronRight size={18} /></button>
        </div>
        <div className="flex flex-wrap gap-2 xl:ml-auto">
          {scope === 'faculty' && <Tabs tabs={[{ key: 'mine', label: 'My classes' }, { key: 'all', label: 'My department' }]} value={filter.mine} onChange={(m) => setFilter({ ...filter, mine: m })} />}
          {scope === 'admin' && <>
            <Select className="w-44" value={filter.batchId} onChange={(x) => setFilter({ ...filter, batchId: x })} placeholder="All batches" options={db.batches.map((b) => ({ value: b.id, label: b.code }))} />
            <Select className="w-52" value={filter.departmentId} onChange={(x) => setFilter({ ...filter, departmentId: x })} placeholder="All departments" options={db.departments.map((d) => ({ value: d.id, label: d.name }))} />
            <Select className="w-52" value={filter.facultyId} onChange={(x) => setFilter({ ...filter, facultyId: x })} placeholder="All faculty" options={db.faculty.map((x) => ({ value: x.id, label: x.name }))} />
          </>}
          <Select className="w-40" value={filter.type} onChange={(x) => setFilter({ ...filter, type: x })} placeholder="All types" options={['Theory', 'Practical', 'Clinical']} />
        </div>
      </div>

      {view === 'day' && (
        <>
          <p className="mb-3 text-slate-500">{days.length} session{days.length === 1 ? '' : 's'}{days.some((d) => d.sessionStatus !== 'Scheduled') ? ` · ${days.filter((d) => d.sessionStatus !== 'Scheduled').length} changed` : ''}</p>
          {!days.length ? <EmptyState title={date.getDay() === 0 ? 'Sunday — no classes' : 'No classes on this day'} /> : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {days.map((o) => {
                const code = scope === 'student' ? db.attendance.find((a) => a.sessionKey === o.key)?.marks[profile.id] ?? (db.attendance.some((a) => a.sessionKey === o.key) ? 'P' : null) : null
                return <SessionCard key={o.key} occ={o} mine={scope === 'faculty' && o.facultyId === profile.id} onOpen={() => setOpen(o)} onAction={scope === 'faculty' && o.facultyId === profile.id ? (k, occ) => setAction({ key: k, occ }) : undefined} attendance={code ? `Your attendance: ${STATUS[code]}` : null} />
              })}
            </div>
          )}
        </>
      )}

      {view === 'week' && (
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="grid min-w-[880px] grid-cols-7 gap-2">
            {Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(date), i)).map((d) => (
              <div key={d.toDateString()} className={`min-h-64 rounded-2xl p-2 ${d.getDay() === 0 ? 'bg-rose-50/60' : 'bg-white ring-1 ring-slate-200'} ${sameDay(d, today()) ? 'ring-2 ring-emerald-400' : ''}`}>
                <button onClick={() => { setDate(d); setView('day') }} className="mb-2 w-full rounded-xl px-2 py-1 text-left hover:bg-slate-50"><span className="text-xs font-semibold text-slate-500">{DOW[d.getDay()].toUpperCase()}</span><span className="block text-lg font-bold text-pine">{d.getDate()}</span></button>
                <div className="space-y-1.5">
                  {dayList(d).map((o) => (
                    <button key={o.key} onClick={() => setOpen(o)} className={`block w-full rounded-xl border p-2 text-left text-xs transition hover:shadow ${TYPE_STYLE[o.type].card} ${o.sessionStatus === 'Cancelled' ? 'opacity-60 line-through' : ''}`}>
                      <span className="font-bold text-pine">{o.start}–{o.end}</span><span className="block truncate font-semibold">{o.title}</span><span className="block truncate text-slate-500">{M.batches[o.batchId]?.code}{scope !== 'faculty' ? ` · ${M.faculty[o.facultyId]?.lastName}` : ''}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'month' && (() => {
        const first = new Date(date.getFullYear(), date.getMonth(), 1)
        const cells = Array.from({ length: 42 }, (_, i) => addDays(startOfWeek(first), i))
        return (
          <div className="card overflow-hidden p-2 sm:p-3">
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-slate-400">{DOW.map((d) => <div key={d} className="py-2">{d.toUpperCase()}</div>)}</div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((d) => { const list = d.getMonth() === date.getMonth() ? dayList(d) : []; return (
                <button key={d.toDateString()} onClick={() => { setDate(d); setView('day') }} className={`min-h-20 rounded-xl p-1.5 text-left transition hover:bg-pine-50 sm:min-h-24 sm:p-2 ${d.getMonth() !== date.getMonth() ? 'opacity-35' : ''} ${sameDay(d, today()) ? 'bg-pine text-white hover:bg-pine-700' : d.getDay() === 0 ? 'bg-rose-50' : 'bg-slate-50'}`}>
                  <span className="text-sm font-bold">{d.getDate()}</span>
                  {list.length > 0 && <span className={`mt-1 block text-[11px] font-semibold ${sameDay(d, today()) ? 'text-emerald-100' : 'text-slate-500'}`}>{list.length} class{list.length > 1 ? 'es' : ''}</span>}
                  <span className="mt-1 hidden flex-wrap gap-0.5 sm:flex">{list.slice(0, 6).map((o) => <span key={o.key} className={`h-1.5 w-1.5 rounded-full ${TYPE_STYLE[o.type].dot}`} />)}</span>
                </button>
              ) })}
            </div>
          </div>
        )
      })()}

      {open && <OccurrenceDrawer occ={open} scope={scope} onClose={() => setOpen(null)} onAction={(k, o) => { setOpen(null); setAction({ key: k, occ: o }) }} onEditSeries={editSeries} />}
      <SessionActionModal action={action} onClose={() => setAction(null)} />
      {form && <SessionForm initial={form.id ? form : null} onClose={() => setForm(null)} />}
    </>
  )
}
