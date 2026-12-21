import { ArrowLeft, FileText, Mail, Pencil, Phone, Upload } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Avatar from '../../components/common/Avatar.jsx'
import Badge from '../../components/common/Badge.jsx'
import Card from '../../components/common/Card.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Ring from '../../components/common/Ring.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import Modal from '../../components/common/Modal.jsx'
import StudentForm from './StudentForm.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePortal } from '../../hooks/usePortal.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { attendanceService, STATUS } from '../../services/attendanceService.js'
import { studentService } from '../../services/studentService.js'
import { attendanceStats, courseProgress, facultyScope, feeStatus, learningStats, maps, studentAttendanceRows, studentResults } from '../../lib/selectors.js'
import { fmtDate, fmtDateTime, hm, inr, pct } from '../../lib/utils.js'
import NotFound from './NotFound.jsx'

const TABS = ['Overview', 'Attendance', 'Academic Performance', 'Examinations', 'Courses', 'Learning Progress', 'Leave History', 'Fee Details', 'Documents', 'Activity History']

export function Info({ items, cols = 'sm:grid-cols-2 lg:grid-cols-3' }) {
  return <dl className={`grid gap-3 ${cols}`}>{items.map(([l, v]) => <div key={l} className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50/60 p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{l}</dt><dd className={`mt-1 break-words font-semibold ${v ? 'text-pine' : 'text-slate-300'}`}>{v || 'Not added'}</dd></div>)}</dl>
}

export function AttendanceSummary({ a, threshold }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {[['Attendance', `${a.pct}%`, a.pct < threshold ? 'text-rose-600' : 'text-pine'], ['Classes', a.total], ['Present', a.present], ['Absent', a.absent], ['On duty', a.od], ['Approved leave', a.leave]].map(([l, v, c]) => (
        <div key={l} className="rounded-2xl bg-slate-50 p-4"><p className="text-xs text-slate-500">{l}</p><p className={`text-2xl font-bold ${c ?? 'text-pine'}`}>{v}</p></div>
      ))}
    </div>
  )
}

export function subjectAttendance(db, rows) {
  const M = maps(db), out = {}
  rows.forEach((r) => { const k = r.subjectId; const o = (out[k] ??= { subject: M.subjects[k]?.name, total: 0, present: 0, leave: 0 }); o.total++; if (r.code === 'L') o.leave++; else if (r.code !== 'A') o.present++ })
  return Object.values(out).map((o) => ({ ...o, pct: pct(o.present, o.total - o.leave) })).sort((a, b) => a.subject.localeCompare(b.subject))
}

function CorrectModal({ rec, student, onClose }) {
  const toast = useToast()
  const [code, setCode] = useState(rec.code)
  const [reason, setReason] = useState('')
  return (
    <Modal open onClose={onClose} title="Correct attendance" subtitle={`${student.name} · ${fmtDate(rec.date)}`} size="sm" footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={!reason.trim() || code === rec.code} onClick={async () => { await attendanceService.correct(rec.id, student.id, code, reason); toast.success('Attendance corrected and logged'); onClose() }}>Save correction</button></>}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">{Object.entries(STATUS).map(([c, l]) => <button key={c} onClick={() => setCode(c)} className={`rounded-lg px-3 py-2 text-sm font-semibold ${code === c ? 'bg-pine text-white' : 'bg-slate-100 text-slate-600'}`}>{l}</button>)}</div>
        <label className="block"><span className="label">Reason (kept in the audit history)</span><textarea className="input min-h-20" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
      </div>
    </Modal>
  )
}

export default function StudentProfile({ scope }) {
  const { id } = useParams()
  const db = useStore()
  const toast = useToast()
  const { profile, to } = usePortal()
  const { can } = usePermissions()
  const [tab, setTab] = useState('Overview')
  const [edit, setEdit] = useState(false)
  const [correct, setCorrect] = useState(null)
  const M = maps(db)
  const s = M.students[id]
  const allowed = s && (scope === 'admin' || facultyScope(db, profile.id).studentIds.has(s.id))
  const rows = useMemo(() => (s ? studentAttendanceRows(db, s.id) : []), [db, s])
  if (!s) return <NotFound />
  if (!allowed) return <EmptyState title="Not one of your students" text="You can only view students in the batches you teach." action={<Link to={to('/students')} className="btn-primary">Back to my students</Link>} />
  const a = attendanceStats(db)[s.id], L = learningStats(db)[s.id], fee = feeStatus(db)[s.id]
  const results = studentResults(db, s.id, false)
  const bySubject = Object.values(results.reduce((acc, r) => { const k = M.subjects[r.exam.subjectId]?.name ?? '—'; (acc[k] ??= { subject: k, total: 0, n: 0 }); acc[k].total += r.pct; acc[k].n++; return acc }, {})).map((x) => ({ subject: x.subject, avg: Math.round(x.total / x.n) }))
  const courses = db.courses.filter((c) => c.batchIds.includes(s.batchId) && c.status !== 'Archived')
  const leaves = db.leaves.filter((l) => l.applicantType === 'student' && l.applicantId === s.id)
  const payments = db.payments.filter((p) => p.studentId === s.id)
  const activity = db.activity.filter((x) => x.detail?.includes(s.studentId) || x.detail?.includes(s.id) || x.detail?.includes(s.name))
  const prog = db.progress[s.id] ?? {}
  const tabs = TABS.filter((t) => t !== 'Fee Details' || can('fees'))

  return (
    <>
      <Link to={to('/students')} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"><ArrowLeft size={16} /> {scope === 'admin' ? 'All students' : 'My students'}</Link>
      <section className="card mb-5 flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <Avatar name={s.name} photo={s.photo} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-[26px] font-bold tracking-tight text-pine sm:text-[30px]">{s.name}</h1><Badge>{s.status}</Badge></div>
          <p className="text-slate-500">{s.studentId} · Roll {s.roll} · {M.batches[s.batchId]?.code} · {s.phase}</p>
          <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-600"><span className="inline-flex items-center gap-1.5"><Mail size={14} />{s.email}</span><span className="inline-flex items-center gap-1.5"><Phone size={14} />{s.mobile}</span></div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-center"><Ring value={a.pct} size={64} stroke={a.pct < db.settings.attendanceThreshold ? '#e11d48' : '#0e9f6e'} /><p className="mt-1 text-xs text-slate-500">Attendance</p></div>
          <div className="text-center"><Ring value={L.pct} size={64} /><p className="mt-1 text-xs text-slate-500">Learning</p></div>
          {scope === 'admin' && can('students', 'edit') && <button className="btn-primary" onClick={() => setEdit(true)}><Pencil size={16} /> Edit</button>}
        </div>
      </section>
      <Tabs tabs={tabs} value={tab} onChange={setTab} className="mb-5" />

      {tab === 'Overview' && <div className="space-y-5">
        <Card title="Academic"><Info items={[['Course', s.programme], ['Department', M.departments[s.departmentId]?.name], ['Batch', M.batches[s.batchId]?.code], ['MBBS phase', s.phase], ['Admission no', s.admissionNo], ['Admission date', fmtDate(s.admissionDate)], ['Mentor', M.faculty[s.mentorId]?.name]]} /></Card>
        <Card title="Personal & contact"><Info items={[['Gender', s.gender], ['Date of birth', fmtDate(s.dob)], ['Blood group', s.bloodGroup], ['Mobile', s.mobile], ['Email', s.email], ['Address', [s.address, s.city, s.postalCode].filter(Boolean).join(', ')], ['Parent / guardian', s.guardianName], ['Parent contact', s.guardianPhone], ['Emergency contact', s.emergencyContact]]} /></Card>
      </div>}

      {tab === 'Attendance' && <div className="space-y-5">
        <AttendanceSummary a={a} threshold={db.settings.attendanceThreshold} />
        <Card title="Subject-wise"><DataTable rows={subjectAttendance(db, rows)} rowKey="subject" pageSize={20} columns={[{ key: 'subject', label: 'Subject', primary: true }, { key: 'total', label: 'Classes' }, { key: 'present', label: 'Attended' }, { key: 'leave', label: 'Leave' }, { key: 'pct', label: 'Attendance', render: (r) => <span className={r.pct < db.settings.attendanceThreshold ? 'font-bold text-rose-600' : 'font-semibold'}>{r.pct}%</span> }]} /></Card>
        <Card title="Date-wise records"><DataTable rows={rows} pageSize={12} columns={[{ key: 'date', label: 'Date', primary: true, render: (r) => fmtDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' }) }, { key: 'subject', label: 'Subject', render: (r) => M.subjects[r.subjectId]?.name }, { key: 'faculty', label: 'Faculty', render: (r) => M.faculty[r.facultyId]?.name, mobile: false }, { key: 'code', label: 'Status', render: (r) => <Badge>{STATUS[r.code]}</Badge> }]}
          actions={can('attendance', 'edit') ? (r) => <button className="btn-ghost btn-sm" onClick={() => setCorrect(r)}>Correct</button> : undefined} /></Card>
      </div>}

      {tab === 'Academic Performance' && <Card title="Average score by subject">{bySubject.length ? <div className="h-72"><ResponsiveContainer><BarChart data={bySubject}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="subject" tick={{ fontSize: 12 }} /><YAxis domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" /><Tooltip /><Bar dataKey="avg" name="Average %" fill="#0284c7" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div> : <EmptyState title="No marks recorded yet" />}</Card>}

      {tab === 'Examinations' && <Card title="Examinations & results"><DataTable rows={results} pageSize={12} columns={[{ key: 'exam', label: 'Examination', primary: true, render: (r) => r.exam.name }, { key: 'cat', label: 'Category', render: (r) => r.exam.category }, { key: 'date', label: 'Date', render: (r) => fmtDate(r.exam.date) }, { key: 'marks', label: 'Marks', render: (r) => `${r.marks}/${r.exam.maxMarks}` }, { key: 'pct', label: '%', render: (r) => `${r.pct}%` }, { key: 'grade', label: 'Grade' }, { key: 'pass', label: 'Result', render: (r) => <Badge>{r.pass ? 'Pass' : 'Fail'}</Badge> }, { key: 'status', label: 'Status', render: (r) => <Badge>{r.exam.status}</Badge> }]} /></Card>}

      {tab === 'Courses' && <div className="grid gap-4 md:grid-cols-2">{courses.map((c) => { const mats = db.materials.filter((m) => m.courseId === c.id); const done = mats.filter((m) => prog[m.id] && !prog[m.id].timeOnly).length; const p = mats.length ? Math.round((done / mats.length) * 100) : 0; return (
        <div key={c.id} className="card flex items-center gap-4 p-5"><Ring value={p} size={56} /><div className="min-w-0"><p className="font-bold text-pine">{c.name}</p><p className="text-sm text-slate-500">{M.faculty[c.facultyId]?.name} · {done}/{mats.length} materials · class average {courseProgress(db, c.id).completed} completed</p></div></div>
      ) })}</div>}

      {tab === 'Learning Progress' && <Card title={`${L.done} of ${L.total} materials completed · ${hm(L.minutes)} spent`}>
        <DataTable rows={db.materials.filter((m) => courses.some((c) => c.id === m.courseId))} pageSize={12} columns={[{ key: 'title', label: 'Material', primary: true }, { key: 'course', label: 'Course', render: (m) => M.courses[m.courseId]?.name }, { key: 'type', label: 'Type' }, { key: 'done', label: 'Status', sort: (m) => !!prog[m.id], render: (m) => <Badge>{prog[m.id] && !prog[m.id].timeOnly ? 'Completed' : 'Not Started'}</Badge> }, { key: 'at', label: 'Completed on', render: (m) => (prog[m.id] ? fmtDate(prog[m.id].at) : '—') }]} />
      </Card>}

      {tab === 'Leave History' && <Card title="Leave history"><DataTable rows={leaves} columns={[{ key: 'type', label: 'Type', primary: true }, { key: 'from', label: 'From', render: (l) => fmtDate(l.from) }, { key: 'to', label: 'To', render: (l) => fmtDate(l.to) }, { key: 'reason', label: 'Reason' }, { key: 'status', label: 'Status', render: (l) => <Badge>{l.status}</Badge> }]} empty={<EmptyState title="No leave applications" />} /></Card>}

      {tab === 'Fee Details' && <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[['Total fee', inr(fee.due)], ['Paid', inr(fee.paid)], ['Balance', inr(fee.balance)], ['Status', fee.status]].map(([l, v]) => <div key={l} className="rounded-2xl bg-slate-50 p-4"><p className="text-xs text-slate-500">{l}</p><p className="text-xl font-bold text-pine">{v}</p></div>)}</div>
        <Card title="Payments"><DataTable rows={payments} columns={[{ key: 'receiptNo', label: 'Receipt', primary: true }, { key: 'date', label: 'Date', render: (p) => fmtDate(p.date) }, { key: 'method', label: 'Method' }, { key: 'amount', label: 'Amount', render: (p) => inr(p.amount) }, { key: 'note', label: 'Note' }]} empty={<EmptyState title="No payments recorded" />} /></Card>
      </div>}

      {tab === 'Documents' && <Card title="Documents" action={scope === 'admin' && can('students', 'edit') && <label className="btn-ghost cursor-pointer"><Upload size={16} /> Upload<input type="file" hidden onChange={async (e) => { const f = e.target.files[0]; if (!f) return; await studentService.addDocument(s.id, { id: Math.random().toString(36).slice(2), name: f.name, uploadedAt: new Date().toISOString().slice(0, 10) }); toast.success('Document added (file name recorded in demo)') }} /></label>}>
        {s.documents?.length ? <ul className="divide-y divide-slate-100">{s.documents.map((d) => <li key={d.id} className="flex items-center gap-3 py-3"><FileText size={18} className="text-slate-400" /><span className="flex-1 font-semibold text-pine">{d.name}</span><span className="text-sm text-slate-500">{fmtDate(d.uploadedAt)}</span></li>)}</ul> : <EmptyState title="No documents" />}
      </Card>}

      {tab === 'Activity History' && <Card title="Activity history">{activity.length ? <ul className="divide-y divide-slate-100">{activity.slice(0, 50).map((x) => <li key={x.id} className="py-3"><p className="font-semibold text-pine">{x.module} · {x.action}</p><p className="text-sm text-slate-500">{x.detail} · {x.userName} · {fmtDateTime(x.at)}</p></li>)}</ul> : <EmptyState title="No recorded activity yet" text="Changes made to this student's records will appear here." />}</Card>}

      {edit && <StudentForm student={s} onClose={() => setEdit(false)} />}
      {correct && <CorrectModal rec={correct} student={s} onClose={() => setCorrect(null)} />}
    </>
  )
}
