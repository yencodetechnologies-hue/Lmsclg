import { Camera, ClipboardCheck, ClipboardList, History, ImagePlus, LocateFixed, MapPin, QrCode, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useMemo, useState } from 'react'
import Modal from '../common/Modal.jsx'
import Badge from '../common/Badge.jsx'
import SearchBar from '../common/SearchBar.jsx'
import { useStore } from '../../hooks/useStore.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { attendanceService, STATUS } from '../../services/attendanceService.js'
import { timetableService } from '../../services/timetableService.js'
import { maps, studentsByBatch } from '../../lib/selectors.js'
import { fmtDate, fmtDateTime, toMins } from '../../lib/utils.js'
import { shrinkImage } from '../../lib/image.js'

const CODES = [['P', 'P', 'bg-emerald-600'], ['A', 'A', 'bg-rose-500'], ['O', 'OD', 'bg-sky-600'], ['L', 'L', 'bg-teal-600'], ['T', 'Late', 'bg-amber-500']]

function QrDialog({ occ }) {
  const [tick, setTick] = useState(0)
  const [left, setLeft] = useState(30)
  useEffect(() => { const t = setInterval(() => setLeft((l) => { if (l <= 1) { setTick((x) => x + 1); return 30 } return l - 1 }), 1000); return () => clearInterval(t) }, [])
  const payload = useMemo(() => JSON.stringify({ s: occ.key, t: Math.random().toString(36).slice(2, 10), n: tick, exp: Date.now() + 30000 }), [occ.key, tick])
  return (
    <div className="text-center">
      <div className="mx-auto inline-block rounded-2xl bg-white p-4 ring-1 ring-slate-200"><QRCodeSVG value={payload} size={240} fgColor="#003a6f" level="M" /></div>
      <p className="mt-4 font-semibold text-pine">Students scan this code to mark attendance</p>
      <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-slate-500"><RefreshCw size={14} /> New code in {left}s</p>
      <p className="mx-auto mt-4 flex max-w-md items-start gap-2 rounded-xl bg-amber-50 p-3 text-left text-xs text-amber-800"><ShieldAlert size={16} className="shrink-0" />Demo mode: the code rotates every 30 seconds but is not verified. Production QR attendance needs a backend that checks the token, its expiry and the student's session.</p>
    </div>
  )
}

export function AttendanceDialog({ occ, onDone }) {
  const db = useStore()
  const toast = useToast()
  const roster = studentsByBatch(db)[occ.batchId] ?? []
  const rec = db.attendance.find((r) => r.sessionKey === occ.key)
  const approvedLeave = useMemo(() => new Set(db.leaves.filter((l) => l.applicantType === 'student' && l.status === 'Approved' && l.from <= occ.date && l.to >= occ.date).map((l) => l.applicantId)), [db.leaves, occ.date])
  const [marks, setMarks] = useState(() => Object.fromEntries(roster.map((s) => [s.id, rec?.marks[s.id] ?? (approvedLeave.has(s.id) ? 'L' : 'P')])))
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const count = (c) => Object.values(marks).filter((v) => v === c).length
  const list = roster.filter((s) => (s.name + s.roll).toLowerCase().includes(q.toLowerCase()))
  const save = async () => { setBusy(true); await attendanceService.markAttendance(occ, marks); setBusy(false); toast.success(`Attendance saved · ${count('P') + count('T') + count('O')}/${roster.length} present`); onDone?.() }
  return (
    <div>
      {rec && <p className="mb-3 flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500"><History size={14} />Last saved {fmtDateTime(rec.savedAt)}{rec.history.length ? ` · edited ${rec.history.length} time(s)` : ''}</p>}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Badge tone="green">Present {count('P')}</Badge><Badge tone="red">Absent {count('A')}</Badge><Badge tone="blue">OD {count('O')}</Badge><Badge tone="teal">Leave {count('L')}</Badge><Badge tone="amber">Late {count('T')}</Badge>
        <button onClick={() => setMarks(Object.fromEntries(roster.map((s) => [s.id, approvedLeave.has(s.id) ? 'L' : 'P'])))} className="ml-auto text-sm font-semibold text-pine hover:underline">Mark all present</button>
      </div>
      <SearchBar value={q} onChange={setQ} placeholder="Find a student" />
      <ul className="mt-2 divide-y divide-slate-100">
        {list.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 py-2">
            <div className="min-w-0 flex-1"><p className="truncate font-semibold text-pine">{s.name}</p><p className="text-xs text-slate-500">{s.roll}{approvedLeave.has(s.id) && ' · on approved leave'}</p></div>
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-[13px] font-semibold" role="radiogroup" aria-label={`Attendance for ${s.name}`}>
              {CODES.map(([c, l, on]) => (
                <button key={c} role="radio" aria-checked={marks[s.id] === c} aria-label={STATUS[c]} onClick={() => setMarks({ ...marks, [s.id]: c })} className={`h-8 min-w-9 rounded-md px-2 transition ${marks[s.id] === c ? `${on} text-white` : 'text-slate-500 hover:text-pine'}`}>{l}</button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <div className="sticky bottom-0 -mx-5 mt-3 border-t border-slate-100 bg-white px-5 pt-3 sm:-mx-6 sm:px-6">
        <button onClick={save} disabled={busy} className="btn-primary w-full">{busy ? 'Saving…' : rec ? 'Update attendance' : 'Save attendance'}</button>
      </div>
    </div>
  )
}

function LocationDialog({ occ, log }) {
  const toast = useToast()
  const [venue, setVenue] = useState(log?.venue ?? occ.venue)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const locate = () => {
    if (!navigator.geolocation) return setErr('Location is not available in this browser.')
    setBusy(true)
    navigator.geolocation.getCurrentPosition(async (p) => { await timetableService.saveSessionLog(occ.key, { venue, checkIn: { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy), at: new Date().toISOString() } }); setBusy(false); toast.success('Checked in at this location') }, () => { setBusy(false); setErr('Location permission was denied. You can still record the venue.') }, { timeout: 10000 })
  }
  return (
    <div className="space-y-4">
      <label className="block"><span className="label">Venue</span><input className="input" value={venue} onChange={(e) => setVenue(e.target.value)} /></label>
      <button className="btn-ghost w-full" onClick={async () => { await timetableService.saveSessionLog(occ.key, { venue }); toast.success('Venue recorded') }}><MapPin size={16} /> Record venue</button>
      {log?.checkIn && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Checked in {fmtDateTime(log.checkIn.at)} · {log.checkIn.lat.toFixed(5)}, {log.checkIn.lng.toFixed(5)} (±{log.checkIn.acc} m)</p>}
      {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{err}</p>}
      <button onClick={locate} disabled={busy} className="btn-primary w-full"><LocateFixed size={16} /> {busy ? 'Getting location…' : 'Check in with my location'}</button>
    </div>
  )
}

function PhotoDialog({ occ, log }) {
  const toast = useToast()
  const photos = log?.photos ?? []
  const add = async (files) => {
    const shrunk = await Promise.all([...files].slice(0, 6).map(async (f) => ({ id: Math.random().toString(36).slice(2), name: f.name, src: await shrinkImage(f) })))
    await timetableService.saveSessionLog(occ.key, { photos: [...photos, ...shrunk].slice(-12) })
    toast.success(`${shrunk.length} photo${shrunk.length > 1 ? 's' : ''} added`)
  }
  return (
    <div>
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center hover:border-emerald-300 hover:bg-emerald-50/40">
        <ImagePlus className="text-pine" /><span className="font-semibold text-pine">Add class photos</span><span className="text-sm text-slate-500">Take a photo or choose from your device (up to 12 kept)</span>
        <input type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => e.target.files?.length && add(e.target.files)} />
      </label>
      {!!photos.length && <div className="mt-4 grid grid-cols-3 gap-2">{photos.map((p) => (
        <div key={p.id} className="group relative"><img src={p.src} alt={p.name} className="aspect-square w-full rounded-xl object-cover" />
          <button aria-label={`Remove ${p.name}`} onClick={() => timetableService.saveSessionLog(occ.key, { photos: photos.filter((x) => x.id !== p.id) })} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-lg bg-white/90 text-rose-600 opacity-0 transition group-hover:opacity-100 focus:opacity-100"><Trash2 size={14} /></button></div>
      ))}</div>}
    </div>
  )
}

function ReportDialog({ occ, log, onDone }) {
  const db = useStore()
  const toast = useToast()
  const [notes, setNotes] = useState(log?.remarks ?? '')
  const rec = db.attendance.find((r) => r.sessionKey === occ.key)
  const roster = studentsByBatch(db)[occ.batchId] ?? []
  const absent = rec ? Object.values(rec.marks).filter((v) => v === 'A').length : null
  const dur = (toMins(occ.end) - toMins(occ.start)) / 60
  const M = maps(db)
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Duration', `${dur} h`], ['Batch', M.batches[occ.batchId]?.code], ['Present', rec ? `${roster.length - absent}/${roster.length}` : 'Not marked'], ['Venue', log?.venue ?? occ.venue]].map(([l, v]) => (
          <div key={l} className="min-w-0 rounded-2xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{l}</p><p className="mt-1 truncate text-sm font-bold text-pine">{v}</p></div>
        ))}
      </div>
      <label className="block"><span className="label">Topics covered / session remarks</span><textarea className="input min-h-28" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Examined 4 cases of bronchiolitis; discussed oxygen therapy criteria." /></label>
      <button onClick={async () => { await timetableService.saveSessionLog(occ.key, { remarks: notes }); toast.success('Session report saved'); onDone?.() }} className="btn-primary w-full">Save report</button>
    </div>
  )
}

export const SESSION_ACTIONS = [
  { key: 'qr', label: 'Attendance QR', icon: QrCode, dark: false },
  { key: 'att', label: 'Mark attendance', icon: ClipboardCheck, dark: true },
  { key: 'loc', label: 'Venue & check-in', icon: MapPin, dark: false },
  { key: 'cam', label: 'Class photos', icon: Camera, dark: false },
  { key: 'rep', label: 'Session report', icon: ClipboardList, dark: true },
]

export function SessionActionButtons({ occ, onAction, disabled }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {SESSION_ACTIONS.map(({ key, label, icon: I, dark }) => (
        <button key={key} disabled={disabled} onClick={() => onAction(key, occ)} aria-label={label} title={label}
          className={`grid h-11 w-11 place-items-center rounded-xl transition hover:-translate-y-0.5 disabled:opacity-40 ${dark ? 'bg-pine text-white hover:bg-pine-700' : 'bg-white text-pine ring-1 ring-black/5 hover:bg-slate-50'}`}><I size={19} /></button>
      ))}
    </div>
  )
}

export default function SessionActionModal({ action, onClose }) {
  const db = useStore()
  if (!action) return null
  const { key, occ } = action
  const log = db.sessionLogs?.[occ.key]
  const meta = SESSION_ACTIONS.find((a) => a.key === key)
  return (
    <Modal open onClose={onClose} title={`${meta.label} · ${occ.title}`} subtitle={`${fmtDate(occ.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${occ.start}–${occ.end} · ${maps(db).batches[occ.batchId]?.code}`} size={key === 'att' ? 'md' : 'sm'}>
      {key === 'qr' && <QrDialog occ={occ} />}
      {key === 'att' && <AttendanceDialog occ={occ} onDone={onClose} />}
      {key === 'loc' && <LocationDialog occ={occ} log={log} />}
      {key === 'cam' && <PhotoDialog occ={occ} log={log} />}
      {key === 'rep' && <ReportDialog occ={occ} log={log} onDone={onClose} />}
    </Modal>
  )
}
