import { ArrowLeft, ExternalLink, FileText, Pencil, Plus, Presentation, StickyNote, Trash2, Video } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Card from '../../components/common/Card.jsx'
import Badge from '../../components/common/Badge.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import Modal from '../../components/common/Modal.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Ring from '../../components/common/Ring.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { ChapterCard } from '../faculty/FacultyDashboard.jsx'
import { CourseForm } from './CoursesPage.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePortal } from '../../hooks/usePortal.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { courseService } from '../../services/courseService.js'
import { chapterProgress, courseProgress, maps, studentsByBatch } from '../../lib/selectors.js'
import { fmtDate, hm } from '../../lib/utils.js'
import NotFound from './NotFound.jsx'

export const MAT_ICON = { PDF: FileText, Presentation, Video, Note: StickyNote }

function MaterialForm({ course, chapters, onClose, initialChapter }) {
  const toast = useToast()
  const db = useStore()
  const [v, setV] = useState({ chapterId: initialChapter ?? chapters[0]?.id ?? '', type: 'PDF', minutes: 15, batchIds: course.batchIds, title: '', url: '', file: null, notes: '' })
  const [errors, setErrors] = useState({})
  const fields = [
    { name: 'title', label: 'Title', required: true, span: 2 },
    { name: 'chapterId', label: 'Chapter', type: 'select', required: true, options: chapters.map((c) => ({ value: c.id, label: c.title })) },
    { name: 'type', label: 'Type', type: 'select', options: ['PDF', 'Presentation', 'Video', 'Note'], required: true },
    { name: 'file', label: 'Upload file', type: 'file', accept: '.pdf,.ppt,.pptx,.doc,.docx', hidden: (x) => !['PDF', 'Presentation'].includes(x.type), hint: 'Demo keeps the file name only; connect cloud storage for real files.' },
    { name: 'url', label: 'Video link', type: 'url', hidden: (x) => x.type !== 'Video', required: true },
    { name: 'notes', label: 'Learning notes', type: 'textarea', span: 2, hidden: (x) => x.type !== 'Note', required: true },
    { name: 'minutes', label: 'Estimated minutes', type: 'number', min: 1, required: true },
    { name: 'batchIds', label: 'Assign to batches', type: 'multiselect', span: 2, required: true, options: course.batchIds.map((b) => ({ value: b, label: maps(db).batches[b]?.code })) },
  ]
  const save = async () => { const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return; await courseService.addMaterial({ courseId: course.id, chapterId: v.chapterId, title: v.title, type: v.type, url: v.url, fileName: v.file?.name ?? '', notes: v.notes, minutes: +v.minutes, batchIds: v.batchIds }); toast.success('Material added — students notified'); onClose() }
  return <Modal open onClose={onClose} title="Add learning material" footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>Add material</button></>}><FormFields fields={fields} values={v} onChange={setV} errors={errors} /></Modal>
}

export default function CourseDetail({ scope }) {
  const { id } = useParams()
  const db = useStore()
  const toast = useToast()
  const { to } = usePortal()
  const { can } = usePermissions()
  const M = maps(db)
  const c = M.courses[id]
  const [tab, setTab] = useState('Chapters')
  const [mat, setMat] = useState(null)
  const [edit, setEdit] = useState(false)
  const [newCh, setNewCh] = useState('')
  const [newTopic, setNewTopic] = useState({})
  if (!c) return <NotFound />
  const canEdit = can('courses', 'edit') || can('learning', 'edit')
  const chapters = db.chapters.filter((x) => x.courseId === id).sort((a, b) => a.order - b.order)
  const p = courseProgress(db, id)
  const roster = c.batchIds.flatMap((b) => studentsByBatch(db)[b] ?? [])
  const mats = db.materials.filter((m) => m.courseId === id)
  return (
    <>
      <Link to={to('/courses')} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"><ArrowLeft size={16} /> Courses</Link>
      <section className="card mb-5 flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <Ring value={p.total ? (p.completed / p.total) * 100 : 0} size={72} />
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h1 className="text-[26px] font-bold tracking-tight text-pine sm:text-[30px]">{c.name}</h1><Badge>{c.status}</Badge></div><p className="text-slate-500">{M.subjects[c.subjectId]?.name} · {M.subjects[c.subjectId]?.phase} · {c.batchIds.map((b) => M.batches[b]?.code).join(', ')} · {c.durationWeeks} weeks · {M.faculty[c.facultyId]?.name}</p>{c.description && <p className="mt-1 text-sm text-slate-600">{c.description}</p>}</div>
        <div className="grid grid-cols-3 gap-2 text-center">{[['Completed', p.completed], ['In progress', p.inProgress], ['Not started', p.notStarted]].map(([l, v]) => <div key={l} className="rounded-2xl bg-slate-50 px-3 py-2"><p className="text-xl font-bold text-pine">{v}</p><p className="text-xs text-slate-500">{l}</p></div>)}</div>
        {canEdit && <button className="btn-ghost" onClick={() => setEdit(true)}><Pencil size={16} /> Edit</button>}
      </section>
      <Tabs tabs={['Chapters', 'Materials', 'Progress', 'Students']} value={tab} onChange={setTab} className="mb-5" />

      {tab === 'Chapters' && <div className="space-y-4">
        {chapters.map((ch) => { const topics = db.topics.filter((t) => t.chapterId === ch.id); const cm = mats.filter((m) => m.chapterId === ch.id); return (
          <Card key={ch.id} title={ch.title} action={canEdit && <><button className="btn-ghost btn-sm" onClick={() => setMat(ch.id)}><Plus size={14} /> Material</button><button className="btn-ghost btn-sm text-rose-600" onClick={async () => { await courseService.deleteChapter(ch.id); toast.success('Chapter removed') }} aria-label={`Delete ${ch.title}`}><Trash2 size={14} /></button></>}>
            <div className="grid gap-4 lg:grid-cols-2">
              <div><p className="label">Topics</p><ul className="space-y-1.5">{topics.map((t) => <li key={t.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span>{t.title}</span>{canEdit && <button aria-label={`Remove topic ${t.title}`} className="text-slate-400 hover:text-rose-600" onClick={() => courseService.deleteTopic(t.id)}><Trash2 size={13} /></button>}</li>)}</ul>
                {canEdit && <form className="mt-2 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!newTopic[ch.id]) return; await courseService.createTopic(ch.id, newTopic[ch.id]); setNewTopic({ ...newTopic, [ch.id]: '' }) }}><input className="input py-1.5 text-sm" placeholder="Add a topic" value={newTopic[ch.id] ?? ''} onChange={(e) => setNewTopic({ ...newTopic, [ch.id]: e.target.value })} /><button className="btn-soft btn-sm">Add</button></form>}
              </div>
              <div><p className="label">Materials</p>{cm.length ? <ul className="space-y-1.5">{cm.map((m) => { const I = MAT_ICON[m.type] ?? FileText; return <li key={m.id} className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2 text-sm"><I size={15} className="shrink-0 text-pine" /><span className="min-w-0 flex-1 truncate">{m.title}</span><span className="text-xs text-slate-400">{m.minutes}m</span>{m.url && <a href={m.url} target="_blank" rel="noreferrer" aria-label="Open link" className="text-slate-500"><ExternalLink size={13} /></a>}{canEdit && <button aria-label={`Delete ${m.title}`} className="text-slate-400 hover:text-rose-600" onClick={() => courseService.deleteMaterial(m.id)}><Trash2 size={13} /></button>}</li> })}</ul> : <p className="text-sm text-slate-500">No materials yet.</p>}</div>
            </div>
          </Card>
        ) })}
        {!chapters.length && <EmptyState title="No chapters yet" />}
        {canEdit && <form className="card flex flex-col gap-2 p-4 sm:flex-row" onSubmit={async (e) => { e.preventDefault(); if (!newCh.trim()) return; await courseService.createChapter(id, newCh.trim()); setNewCh(''); toast.success('Chapter added') }}><input className="input" placeholder={`${chapters.length + 1}. New chapter title`} value={newCh} onChange={(e) => setNewCh(e.target.value)} /><button className="btn-primary"><Plus size={16} /> Add chapter</button></form>}
      </div>}

      {tab === 'Materials' && <Card title={`${mats.length} materials`} action={canEdit && chapters.length > 0 && <button className="btn-primary" onClick={() => setMat(chapters[0].id)}><Plus size={16} /> Add material</button>}>
        <DataTable rows={mats} columns={[{ key: 'title', label: 'Title', primary: true }, { key: 'ch', label: 'Chapter', render: (m) => chapters.find((x) => x.id === m.chapterId)?.title, mobile: false }, { key: 'type', label: 'Type' }, { key: 'minutes', label: 'Minutes' }, { key: 'done', label: 'Completed by', sort: (m) => roster.filter((s) => db.progress[s.id]?.[m.id]).length, render: (m) => `${roster.filter((s) => db.progress[s.id]?.[m.id] && !db.progress[s.id][m.id].timeOnly).length}/${roster.length}` }, { key: 'createdAt', label: 'Added', render: (m) => fmtDate(m.createdAt) }]} />
      </Card>}

      {tab === 'Progress' && <div className="grid gap-4 lg:grid-cols-2">{chapters.map((ch) => <ChapterCard key={ch.id} ch={chapterProgress(db, ch.id)} />)}</div>}

      {tab === 'Students' && <Card title="Individual progress"><DataTable rows={roster} pageSize={15} search={(s) => s.name + s.roll} searchPlaceholder="Search student" columns={[
        { key: 'name', label: 'Student', primary: true, render: (s) => <Link to={to(`/students/${s.id}`)} className="font-semibold text-pine hover:underline">{s.name}</Link> }, { key: 'roll', label: 'Roll' },
        { key: 'done', label: 'Materials', sort: (s) => mats.filter((m) => db.progress[s.id]?.[m.id]).length, render: (s) => `${mats.filter((m) => db.progress[s.id]?.[m.id] && !db.progress[s.id][m.id].timeOnly).length}/${mats.length}` },
        { key: 'time', label: 'Time', sort: (s) => mats.reduce((a, m) => a + (db.progress[s.id]?.[m.id]?.minutes ?? 0), 0), render: (s) => hm(mats.reduce((a, m) => a + (db.progress[s.id]?.[m.id]?.minutes ?? 0), 0)) },
      ]} /></Card>}

      {mat && <MaterialForm course={c} chapters={chapters} initialChapter={mat} onClose={() => setMat(null)} />}
      {edit && <CourseForm course={c} scope={scope} onClose={() => setEdit(false)} />}
    </>
  )
}
