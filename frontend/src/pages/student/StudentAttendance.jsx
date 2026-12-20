import { AlertTriangle, MessageSquareWarning } from 'lucide-react'
import { useMemo, useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Card from '../../components/common/Card.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Badge from '../../components/common/Badge.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import Modal from '../../components/common/Modal.jsx'
import Select from '../../components/common/Select.jsx'
import { AttendanceSummary, subjectAttendance } from '../shared/StudentProfile.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useStore } from '../../hooks/useStore.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { attendanceService, STATUS } from '../../services/attendanceService.js'
import { attendanceStats, maps, studentAttendanceRows } from '../../lib/selectors.js'
import { addDays, fmtDate, parseYmd, ymd } from '../../lib/utils.js'

const DOT = { P: 'bg-emerald-500', A: 'bg-rose-500', O: 'bg-sky-500', L: 'bg-teal-500', T: 'bg-amber-500' }

export default function StudentAttendance() {
  const db = useStore()
  const toast = useToast()
  const { profile: s } = useAuth()
  const M = maps(db)
  const a = attendanceStats(db)[s.id]
  const th = db.settings.attendanceThreshold
  const rows = studentAttendanceRows(db, s.id)
  const [tab, setTab] = useState('Subject-wise')
  const [status, setStatus] = useState('')
  const [req, setReq] = useState(null)
  const [reason, setReason] = useState('')
  const months = [...new Set(rows.map((r) => r.date.slice(0, 7)))]
  const [month, setMonth] = useState(months[0] ?? ymd(new Date()).slice(0, 7))
  const myRequests = db.correctionRequests.filter((r) => r.studentId === s.id)
  const byDate = useMemo(() => { const o = {}; rows.forEach((r) => (o[r.date] ??= []).push(r)); return o }, [rows])
  const first = parseYmd(`${month}-01`)
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i - first.getDay()))
  const need = Math.max(0, Math.ceil(((th / 100) * (a.total - a.leave) - a.present) / (1 - th / 100)))

  return (
    <>
      <PageHeader title="My attendance" subtitle="Your records are maintained by faculty. If something looks wrong, raise a correction request." />
      {a.pct < th && <div role="alert" className="mb-5 flex items-start gap-3 rounded-2xl bg-rose-50 p-4 text-rose-800"><AlertTriangle className="shrink-0" /><p><b>Below the {th}% eligibility requirement.</b> You need to attend about {need} more class{need === 1 ? '' : 'es'} in a row to get back above {th}%.</p></div>}
      <AttendanceSummary a={a} threshold={th} />
      <Tabs tabs={['Subject-wise', 'Monthly', 'History', { key: 'Requests', label: 'My correction requests', count: myRequests.length }]} value={tab} onChange={setTab} className="my-5" />
      {tab === 'Subject-wise' && <Card><DataTable rows={subjectAttendance(db, rows)} rowKey="subject" columns={[{ key: 'subject', label: 'Subject', primary: true }, { key: 'total', label: 'Classes' }, { key: 'present', label: 'Attended' }, { key: 'leave', label: 'Leave' }, { key: 'pct', label: 'Attendance', render: (r) => <span className="flex items-center gap-2"><span className="h-2 w-24 overflow-hidden rounded-full bg-slate-100"><span className={`block h-full ${r.pct < th ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${r.pct}%` }} /></span><span className={r.pct < th ? 'font-bold text-rose-600' : 'font-semibold'}>{r.pct}%</span></span> }]} /></Card>}
      {tab === 'Monthly' && <Card title={first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} action={<Select className="w-44" value={month} onChange={setMonth} options={months.map((m) => ({ value: m, label: parseYmd(`${m}-01`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) }))} />}>
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-slate-400">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="py-1">{d}</div>)}</div>
        <div className="grid grid-cols-7 gap-1">{cells.map((d) => { const recs = d.getMonth() === first.getMonth() ? byDate[ymd(d)] ?? [] : []; return (
          <div key={d.toDateString()} className={`min-h-16 rounded-xl p-1.5 ${d.getMonth() !== first.getMonth() ? 'opacity-30' : 'bg-slate-50'}`}><p className="text-xs font-bold text-pine">{d.getDate()}</p><div className="mt-1 flex flex-wrap gap-1">{recs.map((r) => <span key={r.id} title={`${M.subjects[r.subjectId]?.name}: ${STATUS[r.code]}`} className={`h-2.5 w-2.5 rounded-full ${DOT[r.code]}`} />)}</div></div>
        ) })}</div>
        <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-600">{Object.entries(STATUS).map(([c, l]) => <span key={c} className="inline-flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-full ${DOT[c]}`} />{l}</span>)}</div>
      </Card>}
      {tab === 'History' && <Card><DataTable rows={rows.filter((r) => !status || r.code === status)} pageSize={15} toolbar={<Select className="w-48" value={status} onChange={setStatus} placeholder="All statuses" options={Object.entries(STATUS).map(([v, l]) => ({ value: v, label: l }))} />} columns={[{ key: 'date', label: 'Date', primary: true, render: (r) => fmtDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' }) }, { key: 's', label: 'Subject', render: (r) => M.subjects[r.subjectId]?.name }, { key: 'f', label: 'Faculty', render: (r) => M.faculty[r.facultyId]?.name, mobile: false }, { key: 'code', label: 'Status', render: (r) => <Badge>{STATUS[r.code]}</Badge> }]}
        actions={(r) => r.code === 'A' && !myRequests.some((q) => q.recordId === r.id && q.status === 'Pending') ? <button className="btn-ghost btn-sm" onClick={() => { setReq(r); setReason('') }}><MessageSquareWarning size={14} /> Request correction</button> : myRequests.some((q) => q.recordId === r.id && q.status === 'Pending') ? <Badge>Pending</Badge> : null} /></Card>}
      {tab === 'Requests' && <Card><DataTable rows={myRequests} columns={[{ key: 'date', label: 'Class date', primary: true, render: (r) => fmtDate(r.date) }, { key: 'reason', label: 'Reason', wrap: true }, { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> }]} /></Card>}
      <Modal open={!!req} onClose={() => setReq(null)} title="Attendance correction request" subtitle={req && `${M.subjects[req.subjectId]?.name} · ${fmtDate(req.date)}`} size="sm" footer={<><button className="btn-ghost" onClick={() => setReq(null)}>Cancel</button><button className="btn-primary" disabled={!reason.trim()} onClick={async () => { await attendanceService.requestCorrection(s.id, req.id, reason); toast.success('Request sent to your faculty'); setReq(null) }}>Send request</button></>}>
        <p className="mb-3 text-sm text-slate-600">You cannot change attendance yourself. Explain what happened and your faculty will review it.</p>
        <label className="block"><span className="label">Reason</span><textarea className="input min-h-24" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. I was present but arrived during roll call; was on hospital duty (OD)" /></label>
      </Modal>
    </>
  )
}
