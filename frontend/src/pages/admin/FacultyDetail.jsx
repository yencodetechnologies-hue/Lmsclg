import { ArrowLeft, Check, Mail, Pencil, Phone, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Avatar from '../../components/common/Avatar.jsx'
import Badge from '../../components/common/Badge.jsx'
import Card from '../../components/common/Card.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import { Info } from '../shared/StudentProfile.jsx'
import { FacultyForm } from './FacultyList.jsx'
import { useStore } from '../../hooks/useStore.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { facultyService } from '../../services/facultyService.js'
import { courseProgress, examSummary, maps } from '../../lib/selectors.js'
import { addDays, fmtDate, fmtDateTime, today, ymd } from '../../lib/utils.js'
import NotFound from '../shared/NotFound.jsx'

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const TABS = ['Overview', 'Assigned Classes', 'Timetable', 'Attendance', 'Student Performance', 'Leave History', 'Course Reports', 'Documents']

export default function FacultyDetail() {
  const { id } = useParams()
  const db = useStore()
  const toast = useToast()
  const M = maps(db)
  const [tab, setTab] = useState('Overview')
  const [edit, setEdit] = useState(false)
  const f = M.faculty[id]
  if (!f) return <NotFound />
  const tpl = db.timetable.filter((t) => t.facultyId === f.id && t.status !== 'Archived')
  const since = ymd(addDays(today(), -30))
  const conducted = db.attendance.filter((r) => r.facultyId === f.id && r.date >= since)
  const expected = db.attendance.filter((r) => r.date >= since).length ? tpl.reduce((a, t) => a + (t.days.length || 1), 0) * 4 : 0
  const exams = db.exams.filter((e) => e.examinerIds.includes(f.id) || f.subjectIds.includes(e.subjectId))
  const leaves = db.leaves.filter((l) => l.applicantType === 'faculty' && l.applicantId === f.id)
  const courses = db.courses.filter((c) => c.facultyId === f.id)
  const hours = tpl.reduce((a, t) => { const [h1, m1] = t.start.split(':').map(Number); const [h2, m2] = t.end.split(':').map(Number); return a + ((h2 * 60 + m2 - h1 * 60 - m1) / 60) * (t.days.length || 1) }, 0)
  return (
    <>
      <Link to="/admin/faculty" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"><ArrowLeft size={16} /> All faculty</Link>
      {f.pendingChanges && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex-1 text-sm text-amber-900"><b>Profile change request</b> · {Object.entries(f.pendingChanges).filter(([k]) => k !== 'requestedAt').map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' · ')}</div>
          <div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={async () => { await facultyService.resolveProfileChange(f.id, false); toast.info('Request declined') }}><X size={14} /> Decline</button><button className="btn-primary btn-sm" onClick={async () => { await facultyService.resolveProfileChange(f.id, true); toast.success('Changes approved') }}><Check size={14} /> Approve</button></div>
        </div>
      )}
      <section className="card mb-5 flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <Avatar name={f.name} photo={f.photo} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-[26px] font-bold tracking-tight text-pine sm:text-[30px]">{f.name}</h1><Badge>{f.status}</Badge></div>
          <p className="text-slate-500">{f.designation} · {M.departments[f.departmentId]?.name} · {f.employeeId}</p>
          <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-600"><span className="inline-flex items-center gap-1.5"><Mail size={14} />{f.email}</span><span className="inline-flex items-center gap-1.5"><Phone size={14} />{f.mobile}</span></div>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          {[['Weekly classes', tpl.reduce((a, t) => a + (t.days.length || 1), 0)], ['Weekly hours', hours.toFixed(1)], ['Batches', f.batchIds.length]].map(([l, v]) => <div key={l} className="rounded-2xl bg-slate-50 px-3 py-2"><p className="text-xl font-bold text-pine">{v}</p><p className="text-xs text-slate-500">{l}</p></div>)}
        </div>
        <button className="btn-primary" onClick={() => setEdit(true)}><Pencil size={16} /> Edit & assign</button>
      </section>
      <Tabs tabs={TABS} value={tab} onChange={setTab} className="mb-5" />

      {tab === 'Overview' && <Card><Info items={[['Employee ID', f.employeeId], ['Designation', f.designation], ['Department', M.departments[f.departmentId]?.name], ['Qualifications', f.qualifications.join(', ')], ['Medical registration no.', f.registrationNo], ['Specialization', f.specialization], ['Joining date', fmtDate(f.joiningDate)], ['Assigned subjects', f.subjectIds.map((s) => M.subjects[s]?.name).join(', ')], ['Assigned batches', f.batchIds.map((b) => M.batches[b]?.code).join(', ')], ['Email', f.email], ['Mobile', f.mobile], ['Employment status', f.status]]} /></Card>}
      {tab === 'Assigned Classes' && <Card title={`${tpl.length} recurring classes`}><DataTable rows={tpl} columns={[{ key: 'title', label: 'Class', primary: true }, { key: 'type', label: 'Type' }, { key: 'sub', label: 'Subject', render: (t) => M.subjects[t.subjectId]?.name }, { key: 'batch', label: 'Batch', render: (t) => M.batches[t.batchId]?.code }, { key: 'when', label: 'When', render: (t) => `${t.date ? fmtDate(t.date) : t.days.map((d) => DOW[d]).join(', ')} · ${t.start}–${t.end}` }, { key: 'venue', label: 'Venue' }]} /></Card>}
      {tab === 'Timetable' && <Card title="Weekly timetable"><div className="-mx-1 overflow-x-auto px-1"><div className="grid min-w-[760px] grid-cols-6 gap-2">{[1, 2, 3, 4, 5, 6].map((d) => <div key={d} className="rounded-2xl bg-slate-50 p-2"><p className="mb-2 px-1 text-xs font-bold text-slate-500">{DOW[d].toUpperCase()}</p>{tpl.filter((t) => t.days.includes(d)).sort((a, b) => a.start.localeCompare(b.start)).map((t) => <div key={t.id} className="mb-1.5 rounded-xl bg-white p-2 text-xs ring-1 ring-slate-200"><p className="font-bold text-pine">{t.start}–{t.end}</p><p className="truncate">{t.title}</p><p className="truncate text-slate-500">{M.batches[t.batchId]?.code}</p></div>)}</div>)}</div></div></Card>}
      {tab === 'Attendance' && <div className="space-y-5"><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{[['Classes conducted (30 days)', conducted.length], ['Expected (approx.)', expected], ['Attendance marking rate', expected ? `${Math.min(100, Math.round((conducted.length / expected) * 100))}%` : '—']].map(([l, v]) => <div key={l} className="rounded-2xl bg-slate-50 p-4"><p className="text-xs text-slate-500">{l}</p><p className="text-2xl font-bold text-pine">{v}</p></div>)}</div>
        <Card title="Recent classes with attendance"><DataTable rows={[...conducted].sort((a, b) => (a.date < b.date ? 1 : -1))} pageSize={10} columns={[{ key: 'date', label: 'Date', primary: true, render: (r) => fmtDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' }) }, { key: 'sub', label: 'Subject', render: (r) => M.subjects[r.subjectId]?.name }, { key: 'batch', label: 'Batch', render: (r) => M.batches[r.batchId]?.code }, { key: 'abs', label: 'Absent', render: (r) => Object.values(r.marks).filter((x) => x === 'A').length }, { key: 'saved', label: 'Saved', render: (r) => fmtDateTime(r.savedAt) }]} /></Card></div>}
      {tab === 'Student Performance' && <Card title="Examinations for assigned subjects"><DataTable rows={exams} columns={[{ key: 'name', label: 'Examination', primary: true }, { key: 'date', label: 'Date', render: (e) => fmtDate(e.date) }, { key: 'status', label: 'Status', render: (e) => <Badge>{e.status}</Badge> }, { key: 'avg', label: 'Average', render: (e) => (e.status === 'Scheduled' ? '—' : `${examSummary(db, e.id).avg}%`) }, { key: 'pass', label: 'Pass rate', render: (e) => (e.status === 'Scheduled' ? '—' : `${examSummary(db, e.id).passRate}%`) }]} /></Card>}
      {tab === 'Leave History' && <Card title="Leave history">{leaves.length ? <DataTable rows={leaves} columns={[{ key: 'type', label: 'Type', primary: true }, { key: 'from', label: 'From', render: (l) => fmtDate(l.from) }, { key: 'to', label: 'To', render: (l) => fmtDate(l.to) }, { key: 'reason', label: 'Reason' }, { key: 'status', label: 'Status', render: (l) => <Badge>{l.status}</Badge> }]} /> : <EmptyState title="No leave applications" />}</Card>}
      {tab === 'Course Reports' && <Card title="Courses">{courses.length ? <DataTable rows={courses} columns={[{ key: 'name', label: 'Course', primary: true, render: (c) => <Link className="font-semibold text-pine hover:underline" to={`/admin/courses/${c.id}`}>{c.name}</Link> }, { key: 'st', label: 'Students', render: (c) => courseProgress(db, c.id).total }, { key: 'c', label: 'Completed', render: (c) => courseProgress(db, c.id).completed }, { key: 'ip', label: 'In progress', render: (c) => courseProgress(db, c.id).inProgress }, { key: 'm', label: 'Materials', render: (c) => courseProgress(db, c.id).materials }]} /> : <EmptyState title="No courses owned" />}</Card>}
      {tab === 'Documents' && <Card title="Documents"><ul className="divide-y divide-slate-100">{['Appointment order.pdf', 'Medical registration certificate.pdf', `${f.qualifications.at(-1) ?? 'Degree'} certificate.pdf`].map((d) => <li key={d} className="py-3 font-semibold text-pine">{d}</li>)}</ul></Card>}
      {edit && <FacultyForm faculty={f} onClose={() => setEdit(false)} />}
    </>
  )
}
