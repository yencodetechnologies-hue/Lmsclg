import { Plus, Stethoscope } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import Select from '../../components/common/Select.jsx'
import Badge from '../../components/common/Badge.jsx'
import Modal from '../../components/common/Modal.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePortal } from '../../hooks/usePortal.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { courseService } from '../../services/courseService.js'
import { courseProgress, facultyScope, maps } from '../../lib/selectors.js'

export function CourseForm({ course, onClose, scope }) {
  const db = useStore()
  const toast = useToast()
  const { profile } = usePortal()
  const sc = scope === 'faculty' ? facultyScope(db, profile.id) : null
  const [v, setV] = useState(() => course ?? { batchIds: [], durationWeeks: 16, facultyId: sc ? profile.id : '', status: 'Active' })
  const [errors, setErrors] = useState({})
  const fields = [
    { name: 'name', label: 'Course name', required: true, span: 2 },
    { name: 'subjectId', label: 'Subject', type: 'select', required: true, options: (sc ? db.subjects.filter((s) => sc.subjectIds.includes(s.id)) : db.subjects).map((s) => ({ value: s.id, label: `${s.name} · ${s.phase}` })) },
    { name: 'facultyId', label: 'Course owner', type: 'select', required: true, disabled: !!sc, options: db.faculty.map((f) => ({ value: f.id, label: f.name })) },
    { name: 'batchIds', label: 'Batches', type: 'multiselect', required: true, span: 2, options: (sc ? db.batches.filter((b) => sc.batchIds.includes(b.id)) : db.batches).map((b) => ({ value: b.id, label: `${b.code} · ${b.phase}` })) },
    { name: 'durationWeeks', label: 'Duration (weeks)', type: 'number', min: 1, required: true },
    { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Draft', 'Archived'], required: true },
    { name: 'description', label: 'Description', type: 'textarea', span: 2 },
  ]
  const save = async () => { const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return; if (course) await courseService.updateCourse(course.id, { ...v, durationWeeks: +v.durationWeeks }); else await courseService.createCourse({ ...v, durationWeeks: +v.durationWeeks }); toast.success(course ? 'Course updated' : 'Course created'); onClose() }
  return <Modal open onClose={onClose} title={course ? 'Edit course' : 'Create course'} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>{course ? 'Save' : 'Create course'}</button></>}><FormFields fields={fields} values={v} onChange={setV} errors={errors} /></Modal>
}

export default function CoursesPage({ scope }) {
  const db = useStore()
  const { profile, to } = usePortal()
  const { can } = usePermissions()
  const M = maps(db)
  const sc = scope === 'faculty' ? facultyScope(db, profile.id) : null
  const [phase, setPhase] = useState('')
  const [q, setQ] = useState('')
  const [form, setForm] = useState(false)
  const list = (sc ? sc.courses : db.courses).filter((c) => (!phase || M.subjects[c.subjectId]?.phase === phase) && c.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <PageHeader title={scope === 'faculty' ? 'My courses' : 'Courses'} subtitle="Chapters, topics, learning materials and completion tracking."
        actions={can('courses', 'create') && <button className="btn-primary" onClick={() => setForm(true)}><Plus size={17} /> Create course</button>} />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row"><SearchBar value={q} onChange={setQ} placeholder="Search courses" className="sm:w-80" /><Select className="sm:w-52" value={phase} onChange={setPhase} placeholder="All MBBS phases" options={db.settings.phases} /></div>
      {!list.length ? <EmptyState title="No courses" /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((c) => { const p = courseProgress(db, c.id); const done = p.total ? Math.round(((p.completed + p.inProgress * 0.5) / p.total) * 100) : 0; return (
            <Link key={c.id} to={to(`/courses/${c.id}`)} className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-emerald-200">
              <div className="flex items-start gap-4 bg-p-trend p-5"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-white"><Stethoscope size={22} /></span><div className="min-w-0"><p className="font-bold text-pine group-hover:underline">{c.name}</p><p className="text-sm text-slate-500">{M.subjects[c.subjectId]?.phase} · {c.batchIds.map((b) => M.batches[b]?.code).join(', ')}</p></div></div>
              <div className="flex-1 p-5">
                <p className="text-sm text-slate-500">{M.faculty[c.facultyId]?.name} · {db.chapters.filter((x) => x.courseId === c.id).length} chapters · {p.materials} materials</p>
                <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-[#f9a8b4]"><div className="bg-emerald-500" style={{ width: `${p.total ? (p.completed / p.total) * 100 : 0}%` }} /><div className="bg-amber-400" style={{ width: `${p.total ? (p.inProgress / p.total) * 100 : 0}%` }} /></div>
                <p className="mt-2 flex justify-between text-xs text-slate-500"><span>{p.completed} completed · {p.inProgress} in progress · {p.notStarted} not started</span><span>{done}%</span></p>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><Badge>{c.status}</Badge><span className="text-sm font-semibold text-pine">Open →</span></div>
            </Link>
          ) })}
        </div>
      )}
      {form && <CourseForm scope={scope} onClose={() => setForm(false)} />}
    </>
  )
}
