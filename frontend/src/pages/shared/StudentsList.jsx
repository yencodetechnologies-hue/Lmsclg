import { Download, MoreHorizontal, Trash2, Upload, UserCheck, UserPlus, UserX } from 'lucide-react'
import Dropdown from '../../components/common/Dropdown.jsx'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Select from '../../components/common/Select.jsx'
import Badge from '../../components/common/Badge.jsx'
import Avatar from '../../components/common/Avatar.jsx'
import Modal from '../../components/common/Modal.jsx'
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx'
import StudentForm from './StudentForm.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePortal } from '../../hooks/usePortal.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { studentService } from '../../services/studentService.js'
import { attendanceStats, facultyScope, learningStats, maps } from '../../lib/selectors.js'
import { downloadCsv, parseCsv } from '../../lib/utils.js'

function ImportModal({ onClose }) {
  const toast = useToast()
  const [rows, setRows] = useState(null)
  const [result, setResult] = useState(null)
  const sample = 'name,email,mobile,gender,dob,batch,department,guardianName,guardianPhone,bloodGroup\nPriya K,priya.k@students.yencode.edu,9876500011,Female,2007-04-12,2025-1-CP(A),Anatomy,Kumar R,9876500012,B+'
  const read = async (f) => setRows(parseCsv(await f.text()))
  const run = async () => { const r = await studentService.importStudents(rows); setResult(r); if (r.created) toast.success(`${r.created} students imported`) }
  return (
    <Modal open onClose={onClose} title="Import students from CSV" footer={<><button className="btn-ghost" onClick={onClose}>Close</button>{rows && !result && <button className="btn-primary" onClick={run}>Import {rows.length} rows</button>}</>}>
      <p className="text-sm text-slate-600">Columns: <code className="rounded bg-slate-100 px-1">name, email, mobile, gender, dob, batch, department, guardianName, guardianPhone, bloodGroup</code>. Batch uses the batch code (for example 2025-1-CP(A)).</p>
      <button className="btn-ghost btn-sm mt-3" onClick={() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([sample], { type: 'text/csv' })); a.download = 'student-import-template.csv'; a.click() }}><Download size={14} /> Download template</button>
      <input type="file" accept=".csv,text/csv" className="mt-4 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:font-semibold file:text-pine" onChange={(e) => e.target.files[0] && read(e.target.files[0])} aria-label="CSV file" />
      {rows && !result && <p className="mt-3 text-sm font-semibold text-pine">{rows.length} rows ready to import.</p>}
      {result && <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm"><p className="font-bold text-pine">{result.created} created · {result.errors.length} errors</p>{result.errors.length > 0 && <ul className="mt-2 list-disc pl-5 text-rose-700">{result.errors.slice(0, 10).map((e) => <li key={e}>{e}</li>)}</ul>}</div>}
    </Modal>
  )
}

export default function StudentsList({ scope }) {
  const db = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const { profile, to } = usePortal()
  const { can } = usePermissions()
  const M = maps(db), att = attendanceStats(db), L = learningStats(db)
  const [f, setF] = useState({ departmentId: '', batchId: '', year: '', phase: '', status: '' })
  const [form, setForm] = useState(null)
  const [importing, setImporting] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [selected, setSelected] = useState(new Set())
  const base = scope === 'faculty' ? facultyScope(db, profile.id).students : db.students
  const rows = useMemo(() => base.filter((s) => (!f.departmentId || s.departmentId === f.departmentId) && (!f.batchId || s.batchId === f.batchId) && (!f.year || String(M.batches[s.batchId]?.year) === f.year) && (!f.phase || s.phase === f.phase) && (!f.status || s.status === f.status)), [base, f, M.batches])
  const batches = scope === 'faculty' ? db.batches.filter((b) => facultyScope(db, profile.id).batchIds.includes(b.id)) : db.batches
  const exportRows = (list) => downloadCsv(`students-${new Date().toISOString().slice(0, 10)}`, list, [
    { label: 'Student ID', key: 'studentId' }, { label: 'Roll no', key: 'roll' }, { label: 'Admission no', key: 'admissionNo' }, { label: 'Name', key: 'name' }, { label: 'Email', key: 'email' }, { label: 'Mobile', key: 'mobile' }, { label: 'Gender', key: 'gender' }, { label: 'DOB', key: 'dob' }, { label: 'Blood group', key: 'bloodGroup' },
    { label: 'Batch', value: (s) => M.batches[s.batchId]?.code }, { label: 'Phase', key: 'phase' }, { label: 'Department', value: (s) => M.departments[s.departmentId]?.name }, { label: 'Guardian', key: 'guardianName' }, { label: 'Guardian phone', key: 'guardianPhone' }, { label: 'Attendance %', value: (s) => att[s.id]?.pct }, { label: 'Status', key: 'status' }])
  const onSelect = (ids, on) => setSelected((s) => { const n = new Set(s); ids.forEach((id) => (on ? n.add(id) : n.delete(id))); return n })

  return (
    <>
      <PageHeader title={scope === 'faculty' ? 'My students' : 'Students'} subtitle={scope === 'faculty' ? 'Students in the batches you teach. You can view records but not delete them.' : `${db.students.length} students across ${db.batches.length} batches`}
        actions={<>
          {can('students', 'export') && <button className="btn-ghost" onClick={() => exportRows(selected.size ? rows.filter((r) => selected.has(r.id)) : rows)}><Download size={16} /> Export{selected.size ? ` (${selected.size})` : ''}</button>}
          {scope === 'admin' && can('students', 'create') && <><button className="btn-ghost" onClick={() => setImporting(true)}><Upload size={16} /> Import CSV</button><button className="btn-primary" onClick={() => setForm({})}><UserPlus size={17} /> Add student</button></>}
        </>} />
      <div className="card p-4 sm:p-5">
        <DataTable rows={rows} search={(s) => `${s.name} ${s.roll} ${s.studentId} ${s.email} ${s.mobile}`} searchPlaceholder="Search name, ID, roll, email…" onRowClick={(s) => nav(to(`/students/${s.id}`))}
          selectable={scope === 'admin'} selected={selected} onSelect={onSelect} initialSort={{ key: 'roll', dir: 'asc' }}
          toolbar={<>
            {scope === 'admin' && <Select className="w-44" value={f.departmentId} onChange={(x) => setF({ ...f, departmentId: x })} placeholder="All departments" options={db.departments.map((d) => ({ value: d.id, label: d.name }))} />}
            <Select className="w-40" value={f.batchId} onChange={(x) => setF({ ...f, batchId: x })} placeholder="All batches" options={batches.map((b) => ({ value: b.id, label: b.code }))} />
            {scope === 'admin' && <Select className="w-36" value={f.year} onChange={(x) => setF({ ...f, year: x })} placeholder="Any year" options={[...new Set(db.batches.map((b) => String(b.year)))].map((y) => ({ value: y, label: `Admitted ${y}` }))} />}
            <Select className="w-40" value={f.phase} onChange={(x) => setF({ ...f, phase: x })} placeholder="All phases" options={db.settings.phases} />
            {scope === 'admin' && <Select className="w-36" value={f.status} onChange={(x) => setF({ ...f, status: x })} placeholder="Any status" options={['Active', 'Inactive', 'Suspended', 'Graduated']} />}
          </>}
          columns={[
            { key: 'name', label: 'Student', primary: true, render: (s) => <span className="flex items-center gap-3"><Avatar name={s.name} photo={s.photo} size="xs" /><span className="min-w-0"><span className="block truncate font-semibold text-pine">{s.name}</span><span className="block text-xs text-slate-500">{s.studentId}</span></span></span> },
            { key: 'roll', label: 'Roll no' },
            { key: 'batch', label: 'Batch', sort: (s) => M.batches[s.batchId]?.code, render: (s) => M.batches[s.batchId]?.code },
            { key: 'phase', label: 'Phase' },
            { key: 'att', label: 'Attendance', sort: (s) => att[s.id]?.pct, render: (s) => <span className={att[s.id]?.pct < db.settings.attendanceThreshold ? 'font-bold text-rose-600' : ''}>{att[s.id]?.pct}%</span> },
            { key: 'prog', label: 'Learning', sort: (s) => L[s.id]?.pct, render: (s) => `${L[s.id]?.pct}%`, mobile: false },
            { key: 'status', label: 'Status', render: (s) => <Badge>{s.status}</Badge> },
          ]}
          actions={scope === 'admin' && can('students', 'edit') ? (s) => <>
            <button className="btn-ghost btn-sm" onClick={() => setForm(s)}>Edit</button>
            <Dropdown label={`More actions for ${s.name}`} trigger={<span className="btn-ghost btn-sm cursor-pointer"><MoreHorizontal size={16} /></span>} items={[
              s.status === 'Active' ? { label: 'Deactivate', icon: UserX, onClick: () => setConfirm({ s, kind: 'deactivate' }) } : { label: 'Activate', icon: UserCheck, onClick: async () => { await studentService.updateStudent(s.id, { status: 'Active' }); toast.success('Student reactivated') } },
              can('students', 'delete') && { label: 'Delete permanently', icon: Trash2, danger: true, onClick: () => setConfirm({ s, kind: 'delete' }) },
            ]} />
          </> : undefined} />
      </div>
      {form && <StudentForm student={form.id ? form : null} onClose={() => setForm(null)} onCreated={(s) => nav(to(`/students/${s.id}`))} />}
      {importing && <ImportModal onClose={() => setImporting(false)} />}
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} danger
        title={confirm?.kind === 'delete' ? 'Delete student permanently?' : 'Deactivate student?'}
        message={confirm?.kind === 'delete' ? <>This removes <b>{confirm?.s.name}</b> and their sign-in account. Attendance and results already recorded remain in reports. This cannot be undone.</> : <><b>{confirm?.s.name}</b> will no longer be able to sign in and will be left out of rosters. You can reactivate them later.</>}
        confirmLabel={confirm?.kind === 'delete' ? 'Delete' : 'Deactivate'}
        onConfirm={async () => { if (confirm.kind === 'delete') await studentService.deleteStudent(confirm.s.id); else await studentService.deactivateStudent(confirm.s.id); toast.success(confirm.kind === 'delete' ? 'Student deleted' : 'Student deactivated'); setConfirm(null) }} />
    </>
  )
}
