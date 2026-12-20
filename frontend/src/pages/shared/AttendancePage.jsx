import { ClipboardCheck, Download, History, UserX, Users, Percent } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts'
import PageHeader from '../../components/common/PageHeader.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import Select from '../../components/common/Select.jsx'
import Badge from '../../components/common/Badge.jsx'
import Card from '../../components/common/Card.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import Modal from '../../components/common/Modal.jsx'
import StatCard from '../../components/common/StatCard.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import { AttendanceDialog } from '../../components/session/SessionActions.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePortal } from '../../hooks/usePortal.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { attendanceService, STATUS } from '../../services/attendanceService.js'
import { attendanceStats, dailyAttendance, facultyScope, maps, occurrencesForDay, studentsByBatch } from '../../lib/selectors.js'
import { addDays, downloadCsv, fmtDate, fmtDateTime, pct, today, ymd } from '../../lib/utils.js'

function RecordDrawer({ rec, onClose, canEdit }) {
  const db = useStore()
  const toast = useToast()
  const M = maps(db)
  const roster = studentsByBatch(db)[rec.batchId] ?? []
  const [edit, setEdit] = useState(null)
  const [reason, setReason] = useState('')
  const [code, setCode] = useState('P')
  return (
    <Drawer open onClose={onClose} title={M.subjects[rec.subjectId]?.name} subtitle={`${fmtDate(rec.date, { weekday: 'long', day: 'numeric', month: 'long' })} · ${M.batches[rec.batchId]?.code} · ${M.faculty[rec.facultyId]?.name}`}>
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap gap-2">{Object.entries(STATUS).map(([c, l]) => <Badge key={c}>{`${l} ${c === 'P' ? roster.length - Object.keys(rec.marks).length : Object.values(rec.marks).filter((x) => x === c).length}`}</Badge>)}</div>
        {rec.history.length > 0 && <details className="rounded-2xl bg-slate-50 p-4"><summary className="cursor-pointer font-semibold text-pine"><History size={15} className="mr-1 inline" />Audit history ({rec.history.length})</summary><ul className="mt-2 space-y-1.5 text-sm text-slate-600">{rec.history.map((h, i) => <li key={i}>{fmtDateTime(h.at)} · {h.by} · {h.studentId ? `${M.students[h.studentId]?.name}: ${STATUS[h.from]} → ${STATUS[h.to]} (${h.reason})` : h.change}</li>)}</ul></details>}
        <ul className="divide-y divide-slate-100">
          {roster.map((s) => { const c = rec.marks[s.id] ?? 'P'; return (
            <li key={s.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1"><p className="truncate font-semibold text-pine">{s.name}</p><p className="text-xs text-slate-500">{s.roll}</p></div>
              <Badge>{STATUS[c]}</Badge>
              {canEdit && <button className="btn-ghost btn-sm" onClick={() => { setEdit(s); setCode(c); setReason('') }}>Correct</button>}
            </li>
          ) })}
        </ul>
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={`Correct · ${edit?.name}`} size="sm" footer={<><button className="btn-ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn-primary" disabled={!reason.trim()} onClick={async () => { await attendanceService.correct(rec.id, edit.id, code, reason); toast.success('Corrected — change recorded in audit history'); setEdit(null) }}>Save</button></>}>
        <div className="flex flex-wrap gap-2">{Object.entries(STATUS).map(([c, l]) => <button key={c} onClick={() => setCode(c)} className={`rounded-lg px-3 py-2 text-sm font-semibold ${code === c ? 'bg-pine text-white' : 'bg-slate-100 text-slate-600'}`}>{l}</button>)}</div>
        <label className="mt-4 block"><span className="label">Reason</span><textarea className="input min-h-20" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
      </Modal>
    </Drawer>
  )
}

export default function AttendancePage({ scope }) {
  const db = useStore()
  const toast = useToast()
  const { profile } = usePortal()
  const { can } = usePermissions()
  const M = maps(db)
  const att = attendanceStats(db)
  const th = db.settings.attendanceThreshold
  const sc = scope === 'faculty' ? facultyScope(db, profile.id) : null
  const [tab, setTab] = useState(scope === 'faculty' ? 'Today' : 'Overview')
  const [f, setF] = useState({ batchId: '', facultyId: '', subjectId: '', departmentId: '', range: '30' })
  const [open, setOpen] = useState(null)
  const [take, setTake] = useState(null)
  const from = ymd(addDays(today(), -(+f.range) + 1))
  const records = useMemo(() => db.attendance.filter((r) => r.date >= from && (!sc || r.facultyId === profile.id) && (!f.batchId || r.batchId === f.batchId) && (!f.facultyId || r.facultyId === f.facultyId) && (!f.subjectId || r.subjectId === f.subjectId) && (!f.departmentId || M.subjects[r.subjectId]?.departmentId === f.departmentId)).sort((a, b) => (a.date === b.date ? (a.sessionKey < b.sessionKey ? 1 : -1) : a.date < b.date ? 1 : -1)), [db.attendance, from, sc, profile, f, M.subjects])
  const students = (sc ? sc.students : db.students.filter((s) => s.status === 'Active')).filter((s) => !f.batchId || s.batchId === f.batchId)
  const trend = dailyAttendance(db, +f.range, { batchId: f.batchId || undefined, facultyId: sc ? profile.id : f.facultyId || undefined, subjectId: f.subjectId || undefined })
  const rosterSize = (r) => (studentsByBatch(db)[r.batchId] ?? []).length
  const absentCount = (r) => Object.values(r.marks).filter((x) => x === 'A').length
  const presentPct = (r) => pct(rosterSize(r) - Object.values(r.marks).filter((x) => x === 'A' || x === 'L').length, rosterSize(r) - Object.values(r.marks).filter((x) => x === 'L').length)
  const todayAbsent = db.attendance.filter((r) => r.date === ymd(today()) && (!sc || r.facultyId === profile.id)).flatMap((r) => Object.entries(r.marks).filter(([, v]) => v === 'A').map(([id]) => ({ id: `${r.id}-${id}`, student: M.students[id], rec: r }))).filter((x) => x.student)
  const below = students.filter((s) => att[s.id].pct < th)
  const overall = students.length ? Math.round(students.reduce((a, s) => a + att[s.id].pct, 0) / students.length * 10) / 10 : 0
  const requests = db.correctionRequests.filter((r) => r.status === 'Pending' && (!sc || r.facultyId === profile.id))
  const myToday = sc ? occurrencesForDay(db, today(), { facultyId: profile.id }).filter((o) => o.sessionStatus !== 'Cancelled') : []
  const tabs = [...(sc ? ['Today'] : []), 'Overview', 'Sessions', 'Students', 'Absent today', { key: 'Corrections', label: 'Correction requests', count: requests.length }]
  const exportSessions = () => downloadCsv('attendance-sessions', records, [{ label: 'Date', key: 'date' }, { label: 'Subject', value: (r) => M.subjects[r.subjectId]?.name }, { label: 'Batch', value: (r) => M.batches[r.batchId]?.code }, { label: 'Faculty', value: (r) => M.faculty[r.facultyId]?.name }, { label: 'Students', value: rosterSize }, { label: 'Absent', value: absentCount }, { label: 'OD', value: (r) => Object.values(r.marks).filter((x) => x === 'O').length }, { label: 'Leave', value: (r) => Object.values(r.marks).filter((x) => x === 'L').length }, { label: 'Late', value: (r) => Object.values(r.marks).filter((x) => x === 'T').length }, { label: 'Present %', value: presentPct }])
  const exportStudents = () => downloadCsv('attendance-students', students, [{ label: 'Roll', key: 'roll' }, { label: 'Name', key: 'name' }, { label: 'Batch', value: (s) => M.batches[s.batchId]?.code }, { label: 'Classes', value: (s) => att[s.id].total }, { label: 'Present', value: (s) => att[s.id].present }, { label: 'Absent', value: (s) => att[s.id].absent }, { label: 'OD', value: (s) => att[s.id].od }, { label: 'Leave', value: (s) => att[s.id].leave }, { label: 'Late', value: (s) => att[s.id].late }, { label: 'Attendance %', value: (s) => att[s.id].pct }])

  return (
    <>
      <PageHeader title="Attendance" subtitle={scope === 'faculty' ? 'Mark attendance for your classes and review history.' : `Institution attendance · eligibility threshold ${th}%`}
        actions={can('attendance', 'export') && <><button className="btn-ghost" onClick={exportSessions}><Download size={16} /> Sessions CSV</button><button className="btn-ghost" onClick={exportStudents}><Download size={16} /> Students CSV</button></>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Percent} value={`${overall}%`} label="Average attendance" tone="green" />
        <StatCard icon={ClipboardCheck} value={records.length} label={`Sessions (${f.range} days)`} tone="blue" onClick={() => setTab('Sessions')} />
        <StatCard icon={UserX} value={todayAbsent.length} label="Absent today" tone="pink" onClick={() => setTab('Absent today')} />
        <StatCard icon={Users} value={below.length} label={`Below ${th}%`} tone="yellow" onClick={() => setTab('Students')} />
      </div>
      <div className="card mb-5 flex flex-col gap-3 p-4 xl:flex-row xl:items-center">
        <Tabs tabs={tabs} value={tab} onChange={setTab} />
        <div className="flex flex-wrap gap-2 xl:ml-auto">
          <Select className="w-36" value={f.range} onChange={(x) => setF({ ...f, range: x })} options={[{ value: '1', label: 'Today' }, { value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }]} />
          <Select className="w-40" value={f.batchId} onChange={(x) => setF({ ...f, batchId: x })} placeholder="All batches" options={(sc ? db.batches.filter((b) => sc.batchIds.includes(b.id)) : db.batches).map((b) => ({ value: b.id, label: b.code }))} />
          {scope === 'admin' && <>
            <Select className="w-44" value={f.departmentId} onChange={(x) => setF({ ...f, departmentId: x })} placeholder="All departments" options={db.departments.map((d) => ({ value: d.id, label: d.name }))} />
            <Select className="w-44" value={f.subjectId} onChange={(x) => setF({ ...f, subjectId: x })} placeholder="All subjects" options={db.subjects.map((s) => ({ value: s.id, label: s.name }))} />
            <Select className="w-48" value={f.facultyId} onChange={(x) => setF({ ...f, facultyId: x })} placeholder="All faculty" options={db.faculty.map((x) => ({ value: x.id, label: x.name }))} />
          </>}
        </div>
      </div>

      {tab === 'Today' && (myToday.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{myToday.map((o) => { const rec = db.attendance.find((r) => r.sessionKey === o.key); return (
        <div key={o.key} className="card p-5"><p className="text-lg font-bold text-pine">{o.start}–{o.end} · {o.title}</p><p className="text-sm text-slate-500">{M.batches[o.batchId]?.code} · {o.venue}</p>
          <p className="mt-3">{rec ? <Badge tone="green">{`Marked · ${absentCount(rec)} absent`}</Badge> : <Badge tone="amber">Not marked</Badge>}</p>
          <button className="btn-primary mt-4 w-full" onClick={() => setTake(o)}>{rec ? 'Update attendance' : 'Mark attendance'}</button></div>
      ) })}</div> : <EmptyState title="No classes today" text="Open the Schedule to mark attendance for another day." />)}

      {tab === 'Overview' && <Card title="Daily attendance">{trend.length ? <div className="h-72"><ResponsiveContainer><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 12 }} /><YAxis domain={[60, 100]} unit="%" tick={{ fontSize: 12 }} /><Tooltip formatter={(v) => `${v}%`} /><ReferenceLine y={th} stroke="#e11d48" strokeDasharray="4 4" label={{ value: `Threshold ${th}%`, fontSize: 11, fill: '#e11d48', position: 'insideBottomRight' }} /><Line dataKey="pct" name="Present" stroke="#0f766e" strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer></div> : <EmptyState title="No attendance in this period" />}
        {scope === 'admin' && <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{db.batches.map((b) => { const list = (studentsByBatch(db)[b.id] ?? []); const avg = list.length ? Math.round(list.reduce((a, s) => a + att[s.id].pct, 0) / list.length * 10) / 10 : 0; return <button key={b.id} onClick={() => { setF({ ...f, batchId: b.id }); setTab('Students') }} className="rounded-2xl bg-slate-50 p-4 text-left hover:bg-pine-50"><p className="text-sm text-slate-500">{b.code} · {b.phase}</p><p className="text-2xl font-bold text-pine">{avg}%</p><p className="text-xs text-slate-500">{list.filter((s) => att[s.id].pct < th).length} below threshold</p></button> })}</div>}
      </Card>}

      {tab === 'Sessions' && <div className="card p-4 sm:p-5"><DataTable rows={records} pageSize={15} onRowClick={setOpen} search={(r) => `${M.subjects[r.subjectId]?.name} ${M.batches[r.batchId]?.code} ${M.faculty[r.facultyId]?.name}`} columns={[
        { key: 'date', label: 'Date', primary: true, render: (r) => fmtDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' }) },
        { key: 'sub', label: 'Subject', sort: (r) => M.subjects[r.subjectId]?.name, render: (r) => M.subjects[r.subjectId]?.name },
        { key: 'batch', label: 'Batch', render: (r) => M.batches[r.batchId]?.code },
        ...(scope === 'admin' ? [{ key: 'fac', label: 'Faculty', render: (r) => M.faculty[r.facultyId]?.name, mobile: false }] : []),
        { key: 'abs', label: 'Absent', sort: absentCount, render: absentCount },
        { key: 'pct', label: 'Present', sort: presentPct, render: (r) => `${presentPct(r)}%` },
      ]} /></div>}

      {tab === 'Students' && <div className="card p-4 sm:p-5"><DataTable rows={students} pageSize={20} initialSort={{ key: 'pct', dir: 'asc' }} search={(s) => s.name + s.roll} searchPlaceholder="Search student" columns={[
        { key: 'name', label: 'Student', primary: true, render: (s) => <span className="font-semibold text-pine">{s.name}</span> },
        { key: 'roll', label: 'Roll' }, { key: 'batch', label: 'Batch', render: (s) => M.batches[s.batchId]?.code },
        { key: 'total', label: 'Classes', sort: (s) => att[s.id].total, render: (s) => att[s.id].total }, { key: 'absent', label: 'Absent', sort: (s) => att[s.id].absent, render: (s) => att[s.id].absent },
        { key: 'od', label: 'OD', render: (s) => att[s.id].od, mobile: false }, { key: 'leave', label: 'Leave', render: (s) => att[s.id].leave, mobile: false },
        { key: 'pct', label: 'Attendance', sort: (s) => att[s.id].pct, render: (s) => <span className={att[s.id].pct < th ? 'font-bold text-rose-600' : 'font-semibold'}>{att[s.id].pct}%</span> },
      ]} /></div>}

      {tab === 'Absent today' && <div className="card p-4 sm:p-5"><DataTable rows={todayAbsent} search={(x) => `${x.student.name} ${x.student.roll} ${M.batches[x.student.batchId]?.code}`} searchPlaceholder="Search absentees" empty={<EmptyState title="No absentees recorded today" />} columns={[
        { key: 'name', label: 'Student', primary: true, render: (x) => <span className="font-semibold text-pine">{x.student.name}</span> }, { key: 'roll', label: 'Roll', render: (x) => x.student.roll }, { key: 'batch', label: 'Batch', render: (x) => M.batches[x.student.batchId]?.code }, { key: 'sub', label: 'Class', render: (x) => M.subjects[x.rec.subjectId]?.name }, { key: 'phone', label: 'Guardian', render: (x) => x.student.guardianPhone },
      ]} actions={can('attendance', 'edit') ? (x) => <button className="btn-ghost btn-sm" onClick={async () => { await attendanceService.correct(x.rec.id, x.student.id, 'P', 'Marked present (arrived late / error)'); toast.success('Marked present') }}>Mark present</button> : undefined} /></div>}

      {tab === 'Corrections' && <div className="card p-4 sm:p-5"><DataTable rows={requests} empty={<EmptyState title="No pending correction requests" />} columns={[
        { key: 's', label: 'Student', primary: true, render: (r) => <span className="font-semibold text-pine">{M.students[r.studentId]?.name}</span> }, { key: 'date', label: 'Class date', render: (r) => fmtDate(r.date) }, { key: 'reason', label: 'Reason', wrap: true }, { key: 'at', label: 'Requested', render: (r) => fmtDateTime(r.at) },
      ]} actions={(r) => <><button className="btn-ghost btn-sm text-rose-600" onClick={async () => { await attendanceService.resolveCorrection(r.id, false); toast.info('Request declined') }}>Decline</button><button className="btn-primary btn-sm" onClick={async () => { await attendanceService.resolveCorrection(r.id, true, 'P'); toast.success('Corrected to Present') }}>Mark present</button><button className="btn-ghost btn-sm" onClick={async () => { await attendanceService.resolveCorrection(r.id, true, 'O'); toast.success('Corrected to On Duty') }}>Mark OD</button></>} /></div>}

      {open && <RecordDrawer rec={db.attendance.find((r) => r.id === open.id)} canEdit={can('attendance', 'edit')} onClose={() => setOpen(null)} />}
      {take && <Modal open onClose={() => setTake(null)} title={`Mark attendance · ${take.title}`} subtitle={`${M.batches[take.batchId]?.code} · ${take.start}–${take.end}`}><AttendanceDialog occ={take} onDone={() => setTake(null)} /></Modal>}
    </>
  )
}
