import { Download, MoreHorizontal, UserCheck, UserPlus, UserX } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Select from '../../components/common/Select.jsx'
import Badge from '../../components/common/Badge.jsx'
import Avatar from '../../components/common/Avatar.jsx'
import Dropdown from '../../components/common/Dropdown.jsx'
import Modal from '../../components/common/Modal.jsx'
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { facultyService } from '../../services/facultyService.js'
import { maps } from '../../lib/selectors.js'
import { downloadCsv } from '../../lib/utils.js'
import { shrinkImage } from '../../lib/image.js'

export function FacultyForm({ faculty, onClose, onCreated }) {
  const db = useStore()
  const toast = useToast()
  const isNew = !faculty
  const [v, setV] = useState(() => faculty ? { ...faculty, name: faculty.name.replace(/^Dr\.\s*/, ''), qualifications: faculty.qualifications.join(', '), photo: null } : { status: 'Active', joiningDate: new Date().toISOString().slice(0, 10), designation: 'Assistant Professor', subjectIds: [], batchIds: [] })
  const [errors, setErrors] = useState({})
  const fields = [
    { name: 'name', label: 'Name (without Dr.)', required: true },
    { name: 'employeeId', label: 'Employee ID', hint: isNew ? 'Leave blank to generate' : undefined },
    { name: 'designation', label: 'Designation', type: 'select', required: true, options: ['Professor', 'Associate Professor', 'Assistant Professor', 'Senior Resident', 'Junior Resident', 'Tutor', 'Consultant Pediatrician & Associate Professor'] },
    { name: 'departmentId', label: 'Department', type: 'select', required: true, options: db.departments.filter((d) => d.status === 'Active').map((d) => ({ value: d.id, label: d.name })) },
    { name: 'email', label: 'Email', type: 'email', required: true },
    { name: 'mobile', label: 'Mobile', type: 'tel', required: true },
    { name: 'qualifications', label: 'Qualifications', placeholder: 'MBBS, MD', required: true },
    { name: 'registrationNo', label: 'Medical registration number', required: true },
    { name: 'joiningDate', label: 'Joining date', type: 'date', required: true },
    { name: 'specialization', label: 'Specialization' },
    { name: 'subjectIds', label: 'Assigned subjects', type: 'multiselect', span: 2, options: db.subjects.map((s) => ({ value: s.id, label: s.name })) },
    { name: 'batchIds', label: 'Assigned batches', type: 'multiselect', span: 2, options: db.batches.map((b) => ({ value: b.id, label: `${b.code} · ${b.phase}` })) },
    { name: 'status', label: 'Employment status', type: 'select', required: true, options: ['Active', 'On leave', 'Inactive'] },
    { name: 'photo', label: 'Profile picture', type: 'file', accept: 'image/*' },
  ]
  const save = async () => {
    const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return
    const data = { ...v, qualifications: v.qualifications.split(',').map((x) => x.trim()).filter(Boolean) }
    if (v.photo instanceof File) data.photo = await shrinkImage(v.photo, 240); else delete data.photo
    try {
      if (isNew) {
        const { subjectIds, batchIds, ...rest } = data
        const r = await facultyService.createFaculty(rest)
        await facultyService.assign(r.faculty.id, { subjectIds, batchIds })
        toast.success(`Faculty added · password ${r.password}`); onCreated?.(r.faculty)
      } else {
        const { subjectIds, batchIds, ...rest } = data
        await facultyService.updateFaculty(faculty.id, { ...rest, name: `Dr. ${rest.name}`, firstName: rest.name.split(' ')[0], lastName: rest.name.split(' ').slice(1).join(' ') })
        await facultyService.assign(faculty.id, { subjectIds, batchIds })
        toast.success('Faculty updated')
      }
      onClose()
    } catch (ex) { toast.error(ex.message) }
  }
  return <Modal open onClose={onClose} title={isNew ? 'Add faculty' : `Edit ${faculty.name}`} size="lg" footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>{isNew ? 'Add faculty' : 'Save changes'}</button></>}><FormFields fields={fields} values={v} onChange={setV} errors={errors} /></Modal>
}

export default function FacultyList() {
  const db = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const { can } = usePermissions()
  const M = maps(db)
  const [dep, setDep] = useState('')
  const [status, setStatus] = useState('')
  const [form, setForm] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const rows = db.faculty.filter((f) => (!dep || f.departmentId === dep) && (!status || f.status === status))
  const weekly = (f) => db.timetable.filter((t) => t.facultyId === f.id && t.status !== 'Archived').reduce((a, t) => a + (t.days.length || 1), 0)
  return (
    <>
      <PageHeader title="Faculty" subtitle={`${db.faculty.length} faculty across ${db.departments.length} departments`} actions={<>
        <button className="btn-ghost" onClick={() => downloadCsv('faculty', rows, [{ label: 'Employee ID', key: 'employeeId' }, { label: 'Name', key: 'name' }, { label: 'Designation', key: 'designation' }, { label: 'Department', value: (f) => M.departments[f.departmentId]?.name }, { label: 'Email', key: 'email' }, { label: 'Mobile', key: 'mobile' }, { label: 'Registration', key: 'registrationNo' }, { label: 'Joined', key: 'joiningDate' }, { label: 'Status', key: 'status' }])}><Download size={16} /> Export</button>
        {can('faculty', 'create') && <button className="btn-primary" onClick={() => setForm({})}><UserPlus size={17} /> Add faculty</button>}
      </>} />
      <div className="card p-4 sm:p-5">
        <DataTable rows={rows} search={(f) => `${f.name} ${f.employeeId} ${f.email} ${f.specialization}`} searchPlaceholder="Search faculty" onRowClick={(f) => nav(`/admin/faculty/${f.id}`)}
          toolbar={<><Select className="w-52" value={dep} onChange={setDep} placeholder="All departments" options={db.departments.map((d) => ({ value: d.id, label: d.name }))} /><Select className="w-40" value={status} onChange={setStatus} placeholder="Any status" options={['Active', 'On leave', 'Inactive']} /></>}
          columns={[
            { key: 'name', label: 'Faculty', primary: true, render: (f) => <span className="flex items-center gap-3"><Avatar name={f.name} photo={f.photo} size="xs" /><span><span className="block font-semibold text-pine">{f.name}{f.pendingChanges && <span className="ml-2 rounded bg-amber-100 px-1.5 text-[11px] font-bold text-amber-800">CHANGE REQUEST</span>}</span><span className="block text-xs text-slate-500">{f.employeeId}</span></span></span> },
            { key: 'designation', label: 'Designation' },
            { key: 'dep', label: 'Department', sort: (f) => M.departments[f.departmentId]?.name, render: (f) => M.departments[f.departmentId]?.name },
            { key: 'subjects', label: 'Subjects', sort: (f) => f.subjectIds.length, render: (f) => f.subjectIds.map((s) => M.subjects[s]?.name).join(', ') || '—', mobile: false },
            { key: 'load', label: 'Weekly classes', sort: weekly, render: weekly },
            { key: 'status', label: 'Status', render: (f) => <Badge>{f.status}</Badge> },
          ]}
          actions={can('faculty', 'edit') ? (f) => <>
            <button className="btn-ghost btn-sm" onClick={() => setForm(f)}>Edit</button>
            <Dropdown label={`More actions for ${f.name}`} trigger={<span className="btn-ghost btn-sm cursor-pointer"><MoreHorizontal size={16} /></span>} items={[
              f.status === 'Active' ? { label: 'Deactivate', icon: UserX, onClick: () => setConfirm(f) } : { label: 'Activate', icon: UserCheck, onClick: async () => { await facultyService.updateFaculty(f.id, { status: 'Active' }); toast.success('Faculty reactivated') } },
            ]} />
          </> : undefined} />
      </div>
      {form && <FacultyForm faculty={form.id ? form : null} onClose={() => setForm(null)} onCreated={(f) => nav(`/admin/faculty/${f.id}`)} />}
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} danger title="Deactivate faculty?" message={<><b>{confirm?.name}</b> will not be able to sign in. Their timetable entries stay until you reassign them.</>} confirmLabel="Deactivate" onConfirm={async () => { await facultyService.updateFaculty(confirm.id, { status: 'Inactive' }); toast.success('Faculty deactivated'); setConfirm(null) }} />
    </>
  )
}
