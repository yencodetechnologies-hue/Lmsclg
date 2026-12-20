import { Plus } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import Badge from '../../components/common/Badge.jsx'
import Modal from '../../components/common/Modal.jsx'
import Card from '../../components/common/Card.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { academicService } from '../../services/academicService.js'
import { maps } from '../../lib/selectors.js'

function SubjectForm({ subject, onClose }) {
  const db = useStore()
  const toast = useToast()
  const [v, setV] = useState(subject ?? { facultyIds: [], hours: 60, status: 'Active' })
  const [errors, setErrors] = useState({})
  const fields = [
    { name: 'name', label: 'Subject name', required: true }, { name: 'code', label: 'Code', required: true },
    { name: 'departmentId', label: 'Department', type: 'select', required: true, options: db.departments.filter((d) => d.status === 'Active').map((d) => ({ value: d.id, label: d.name })) },
    { name: 'phase', label: 'MBBS phase', type: 'select', required: true, options: db.settings.phases },
    { name: 'hours', label: 'Teaching hours', type: 'number', min: 1, required: true },
    { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Archived'], required: true },
    { name: 'facultyIds', label: 'Assigned faculty', type: 'multiselect', span: 2, options: db.faculty.filter((f) => !v.departmentId || f.departmentId === v.departmentId || v.facultyIds.includes(f.id)).map((f) => ({ value: f.id, label: f.name })) },
  ]
  const save = async () => { const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return; if (subject) await academicService.updateSubject(subject.id, { ...v, hours: +v.hours }); else { const s = await academicService.createSubject({ ...v, hours: +v.hours }); await academicService.updateSubject(s.id, { facultyIds: v.facultyIds }) } toast.success(subject ? 'Subject updated' : 'Subject created'); onClose() }
  return <Modal open onClose={onClose} title={subject ? 'Edit subject' : 'Create subject'} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>Save</button></>}><FormFields fields={fields} values={v} onChange={setV} errors={errors} /></Modal>
}

function BatchForm({ batch, onClose }) {
  const db = useStore()
  const toast = useToast()
  const [v, setV] = useState(batch ?? { year: new Date().getFullYear(), phase: db.settings.phases[0], status: 'Active' })
  const [errors, setErrors] = useState({})
  const fields = [{ name: 'code', label: 'Batch code', required: true, placeholder: '2026-1-CP(A)' }, { name: 'name', label: 'Name', required: true, placeholder: 'MBBS 2026 Batch' }, { name: 'year', label: 'Admission year', type: 'number', required: true }, { name: 'phase', label: 'Current MBBS phase', type: 'select', options: db.settings.phases, required: true, hint: 'Changing the phase moves every student in the batch' }, { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Graduated', 'Archived'], required: true }]
  const save = async () => { const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return; if (batch) await academicService.updateBatch(batch.id, { ...v, year: +v.year }); else await academicService.createBatch({ ...v, year: +v.year }); toast.success(batch ? 'Batch updated' : 'Batch created'); onClose() }
  return <Modal open onClose={onClose} title={batch ? 'Edit batch' : 'Create batch'} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>Save</button></>}><FormFields fields={fields} values={v} onChange={setV} errors={errors} /></Modal>
}

export default function SubjectsBatches() {
  const db = useStore()
  const { can } = usePermissions()
  const M = maps(db)
  const [tab, setTab] = useState('Subjects')
  const [sub, setSub] = useState(null)
  const [bat, setBat] = useState(null)
  return (
    <>
      <PageHeader title="Subjects & batches" subtitle="Course structure by MBBS phase, subjects per department and academic batches."
        actions={can('subjects', 'create') && (tab === 'Batches' ? <button className="btn-primary" onClick={() => setBat({})}><Plus size={17} /> Create batch</button> : <button className="btn-primary" onClick={() => setSub({})}><Plus size={17} /> Create subject</button>)} />
      <Tabs tabs={['Subjects', 'Batches', 'Course structure']} value={tab} onChange={setTab} className="mb-5 w-fit" />
      {tab === 'Subjects' && <div className="card p-4 sm:p-5"><DataTable rows={db.subjects} search={(s) => s.name + s.code} searchPlaceholder="Search subjects" pageSize={20} columns={[
        { key: 'name', label: 'Subject', primary: true, render: (s) => <span className="font-semibold text-pine">{s.name}</span> }, { key: 'code', label: 'Code' }, { key: 'dep', label: 'Department', render: (s) => M.departments[s.departmentId]?.name }, { key: 'phase', label: 'Phase' }, { key: 'hours', label: 'Hours' },
        { key: 'fac', label: 'Faculty', render: (s) => s.facultyIds.length, sort: (s) => s.facultyIds.length }, { key: 'status', label: 'Status', render: (s) => <Badge>{s.status}</Badge> },
      ]} actions={can('subjects', 'edit') ? (s) => <button className="btn-ghost btn-sm" onClick={() => setSub(s)}>Edit</button> : undefined} /></div>}
      {tab === 'Batches' && <div className="card p-4 sm:p-5"><DataTable rows={db.batches} columns={[
        { key: 'code', label: 'Batch', primary: true, render: (b) => <span className="font-semibold text-pine">{b.code}</span> }, { key: 'name', label: 'Name' }, { key: 'year', label: 'Admitted' }, { key: 'phase', label: 'Phase' },
        { key: 'n', label: 'Students', render: (b) => db.students.filter((s) => s.batchId === b.id && s.status === 'Active').length }, { key: 'status', label: 'Status', render: (b) => <Badge>{b.status}</Badge> },
      ]} actions={can('subjects', 'edit') ? (b) => <button className="btn-ghost btn-sm" onClick={() => setBat(b)}>Edit</button> : undefined} /></div>}
      {tab === 'Course structure' && <div className="grid gap-4 md:grid-cols-2">{db.settings.phases.map((p) => <Card key={p} title={p} subtitle={`${db.batches.filter((b) => b.phase === p).map((b) => b.code).join(', ') || 'No batch'} · ${db.subjects.filter((s) => s.phase === p).reduce((a, s) => a + s.hours, 0)} hours`}><ul className="divide-y divide-slate-100">{db.subjects.filter((s) => s.phase === p).map((s) => <li key={s.id} className="flex justify-between py-2"><span className="font-medium text-pine">{s.name}</span><span className="text-sm text-slate-500">{s.hours} h · {s.facultyIds.length} faculty</span></li>)}</ul></Card>)}<p className="text-sm text-slate-500 md:col-span-2">Rename or add phases in Settings → Academic structure.</p></div>}
      {sub && <SubjectForm subject={sub.id ? sub : null} onClose={() => setSub(null)} />}
      {bat && <BatchForm batch={bat.id ? bat : null} onClose={() => setBat(null)} />}
    </>
  )
}
