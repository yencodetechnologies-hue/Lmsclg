import { Archive, ArchiveRestore, Building2, Plus } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Badge from '../../components/common/Badge.jsx'
import Modal from '../../components/common/Modal.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { academicService } from '../../services/academicService.js'
import { facultyService } from '../../services/facultyService.js'
import { courseService } from '../../services/courseService.js'
import { attendanceStats, examSummary, maps } from '../../lib/selectors.js'

export function DepartmentForm({ dep, onClose }) {
  const db = useStore()
  const toast = useToast()
  const [v, setV] = useState(dep ?? { group: 'Clinical' })
  const [errors, setErrors] = useState({})
  const fields = [
    { name: 'name', label: 'Department name', required: true }, { name: 'code', label: 'Code', required: true, placeholder: 'e.g. PED' },
    { name: 'group', label: 'Group', type: 'select', options: ['Pre-clinical', 'Para-clinical', 'Clinical'], required: true },
    { name: 'hodId', label: 'Head of department', type: 'select', options: db.faculty.filter((f) => !dep || f.departmentId === dep.id || !f.departmentId).map((f) => ({ value: f.id, label: f.name })) },
    { name: 'description', label: 'Description', type: 'textarea', span: 2 },
  ]
  const save = async () => { const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return; if (dep) await academicService.updateDepartment(dep.id, v); else await academicService.createDepartment(v); toast.success(dep ? 'Department updated' : 'Department created'); onClose() }
  return <Modal open onClose={onClose} title={dep ? `Edit ${dep.name}` : 'Create department'} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>{dep ? 'Save' : 'Create'}</button></>}><FormFields fields={fields} values={v} onChange={setV} errors={errors} /></Modal>
}

function DepartmentDrawer({ dep, onClose }) {
  const db = useStore()
  const toast = useToast()
  const { can } = usePermissions()
  const M = maps(db)
  const att = attendanceStats(db)
  const [tab, setTab] = useState('Overview')
  const [edit, setEdit] = useState(false)
  const faculty = db.faculty.filter((f) => f.departmentId === dep.id)
  const subjects = db.subjects.filter((s) => s.departmentId === dep.id)
  const courses = db.courses.filter((c) => subjects.some((s) => s.id === c.subjectId))
  const students = db.students.filter((s) => s.departmentId === dep.id && s.status === 'Active')
  const exams = db.exams.filter((e) => subjects.some((s) => s.id === e.subjectId) && e.status === 'Published')
  const others = db.faculty.filter((f) => f.departmentId !== dep.id)
  const [add, setAdd] = useState('')
  const [addCourse, setAddCourse] = useState('')
  return (
    <Drawer open onClose={onClose} title={dep.name} subtitle={`${dep.code} · ${dep.group} · HOD ${M.faculty[dep.hodId]?.name ?? 'not assigned'}`} footer={can('departments', 'edit') && <><button className="btn-ghost" onClick={async () => { await academicService.archiveDepartment(dep.id, dep.status !== 'Archived'); toast.success(dep.status === 'Archived' ? 'Department restored' : 'Department archived'); onClose() }}>{dep.status === 'Archived' ? <><ArchiveRestore size={16} /> Restore</> : <><Archive size={16} /> Archive</>}</button><button className="btn-primary" onClick={() => setEdit(true)}>Edit & assign HOD</button></>}>
      <div className="p-5">
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{[['Faculty', faculty.length], ['Subjects', subjects.length], ['Mentees', students.length], ['Avg exam score', exams.length ? `${Math.round(exams.reduce((a, e) => a + examSummary(db, e.id).avg, 0) / exams.length)}%` : '—']].map(([l, v]) => <div key={l} className="rounded-2xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{l}</p><p className="text-xl font-bold text-pine">{v}</p></div>)}</div>
        <Tabs tabs={['Overview', 'Faculty', 'Courses']} value={tab} onChange={setTab} className="mb-4" />
        {tab === 'Overview' && <div className="space-y-3 text-sm text-slate-700"><p>{dep.description}</p><p>Subjects: {subjects.map((s) => `${s.name} (${s.phase})`).join(', ') || '—'}</p><p>Mentee attendance average: {students.length ? `${Math.round(students.reduce((a, s) => a + att[s.id].pct, 0) / students.length * 10) / 10}%` : '—'}</p></div>}
        {tab === 'Faculty' && <><ul className="divide-y divide-slate-100">{faculty.map((f) => <li key={f.id} className="flex justify-between py-2.5"><span className="font-semibold text-pine">{f.name}{dep.hodId === f.id && <Badge tone="pine" className="ml-2">HOD</Badge>}</span><span className="text-sm text-slate-500">{f.designation}</span></li>)}</ul>
          {can('departments', 'edit') && <div className="mt-4 flex gap-2"><select className="input" value={add} onChange={(e) => setAdd(e.target.value)} aria-label="Faculty to assign"><option value="">Assign faculty from another department…</option>{others.map((f) => <option key={f.id} value={f.id}>{f.name} · {M.departments[f.departmentId]?.code}</option>)}</select><button className="btn-primary" disabled={!add} onClick={async () => { await facultyService.assign(add, { departmentId: dep.id }); setAdd(''); toast.success('Faculty moved to this department') }}>Assign</button></div>}</>}
        {tab === 'Courses' && <><ul className="divide-y divide-slate-100">{courses.map((c) => <li key={c.id} className="flex justify-between py-2.5"><span className="font-semibold text-pine">{c.name}</span><Badge>{c.status}</Badge></li>)}</ul>
          {can('courses', 'edit') && <div className="mt-4 flex gap-2"><select className="input" value={addCourse} onChange={(e) => setAddCourse(e.target.value)} aria-label="Course to assign"><option value="">Assign a course to this department…</option>{db.courses.filter((c) => !courses.includes(c)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><button className="btn-primary" disabled={!addCourse || !subjects.length} onClick={async () => { await courseService.updateCourse(addCourse, { subjectId: subjects[0].id }); setAddCourse(''); toast.success('Course assigned') }}>Assign</button></div>}</>}
      </div>
      {edit && <DepartmentForm dep={dep} onClose={() => setEdit(false)} />}
    </Drawer>
  )
}

export default function Departments() {
  const db = useStore()
  const { can } = usePermissions()
  const M = maps(db)
  const [show, setShow] = useState('Active')
  const [form, setForm] = useState(false)
  const [open, setOpen] = useState(null)
  const list = db.departments.filter((d) => show === 'All' || d.status === show)
  const groups = ['Pre-clinical', 'Para-clinical', 'Clinical']
  return (
    <>
      <PageHeader title="Departments" subtitle={`${db.departments.filter((d) => d.status === 'Active').length} active medical departments`} actions={can('departments', 'create') && <button className="btn-primary" onClick={() => setForm(true)}><Plus size={17} /> Create department</button>} />
      <Tabs tabs={['Active', 'Archived', 'All']} value={show} onChange={setShow} className="mb-5 w-fit" />
      {groups.map((g) => { const items = list.filter((d) => d.group === g); if (!items.length) return null; return (
        <section key={g} className="mb-7"><h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">{g}</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{items.map((d) => (
            <button key={d.id} onClick={() => setOpen(d.id)} className="card p-5 text-left transition hover:-translate-y-0.5 hover:border-emerald-200">
              <div className="flex items-start justify-between"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-pine-50 text-pine"><Building2 size={20} /></span><Badge>{d.status}</Badge></div>
              <p className="mt-3 font-bold text-pine">{d.name}</p><p className="text-sm text-slate-500">{d.code} · HOD {M.faculty[d.hodId]?.name ?? '—'}</p>
              <p className="mt-2 text-sm text-slate-600">{db.faculty.filter((f) => f.departmentId === d.id).length} faculty · {db.subjects.filter((s) => s.departmentId === d.id).length} subjects</p>
            </button>
          ))}</div>
        </section>
      ) })}
      {form && <DepartmentForm onClose={() => setForm(false)} />}
      {open && <DepartmentDrawer dep={db.departments.find((d) => d.id === open)} onClose={() => setOpen(null)} />}
    </>
  )
}
