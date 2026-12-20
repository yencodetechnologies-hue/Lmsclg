import { ArrowLeft, CheckCircle2, Circle, ExternalLink, FileText } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Card from '../../components/common/Card.jsx'
import Badge from '../../components/common/Badge.jsx'
import Modal from '../../components/common/Modal.jsx'
import Ring from '../../components/common/Ring.jsx'
import Avatar from '../../components/common/Avatar.jsx'
import { MAT_ICON } from '../shared/CourseDetail.jsx'
import { myCourseProgress } from './StudentLearning.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useStore } from '../../hooks/useStore.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { courseService } from '../../services/courseService.js'
import { maps } from '../../lib/selectors.js'
import { assignmentStatus } from '../../lib/assignments.js'
import { fmtDate, hm } from '../../lib/utils.js'
import NotFound from '../shared/NotFound.jsx'

function MaterialViewer({ m, s, done, onClose }) {
  const toast = useToast()
  const opened = useRef(Date.now())
  useEffect(() => () => { const mins = Math.max(1, Math.round((Date.now() - opened.current) / 60000)); courseService.logTime(s.id, m.id, mins) }, [m.id, s.id])
  const I = MAT_ICON[m.type] ?? FileText
  return (
    <Modal open onClose={onClose} title={m.title} subtitle={`${m.type} · about ${m.minutes} minutes`} footer={<><button className="btn-ghost" onClick={onClose}>Close</button>{done ? <button className="btn-ghost" onClick={async () => { await courseService.completeMaterial(s.id, m.id, 0, false); toast.info('Marked as not completed') }}>Mark as not done</button> : <button className="btn-primary" onClick={async () => { await courseService.completeMaterial(s.id, m.id, m.minutes); toast.success('Completed — progress updated'); onClose() }}><CheckCircle2 size={16} /> Mark as completed</button>}</>}>
      <div className="rounded-2xl bg-slate-50 p-6 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-pine ring-1 ring-slate-200"><I size={26} /></span>
        {m.type === 'Note' ? <p className="mt-4 whitespace-pre-line text-left text-slate-700">{m.notes}</p> : m.type === 'Video' ? <a href={m.url} target="_blank" rel="noreferrer" className="btn-primary mt-4"><ExternalLink size={16} /> Open video</a> : <p className="mt-4 text-slate-600">{m.fileName || `${m.title}.${m.type === 'PDF' ? 'pdf' : 'pptx'}`}<br /><span className="text-sm text-slate-500">Demo: the document is not stored. In production this opens from cloud storage.</span></p>}
      </div>
    </Modal>
  )
}

export default function StudentCourse() {
  const { id } = useParams()
  const db = useStore()
  const { profile: s } = useAuth()
  const M = maps(db)
  const c = M.courses[id]
  const [open, setOpen] = useState(null)
  if (!c || !c.batchIds.includes(s.batchId)) return <NotFound />
  const p = myCourseProgress(db, s, c)
  const prog = db.progress[s.id] ?? {}
  const chapters = db.chapters.filter((x) => x.courseId === id).sort((a, b) => a.order - b.order)
  const f = M.faculty[c.facultyId]
  const asg = db.assignments.filter((a) => a.courseId === id && a.batchIds.includes(s.batchId))
  return (
    <>
      <Link to="/student/learning" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"><ArrowLeft size={16} /> My courses</Link>
      <section className="card mb-5 flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <Ring value={p.pct} size={76} />
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h1 className="text-[26px] font-bold tracking-tight text-pine sm:text-[30px]">{c.name}</h1><Badge>{p.status}</Badge></div><p className="text-slate-500">{M.subjects[c.subjectId]?.name} · {c.durationWeeks} weeks · {p.done}/{p.mats.length} materials · {hm(p.minutes)} spent</p>{c.description && <p className="mt-1 text-sm text-slate-600">{c.description}</p>}</div>
        <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3"><Avatar name={f?.name} size="sm" /><div><p className="text-xs text-slate-500">Faculty</p><p className="font-semibold text-pine">{f?.name}</p><p className="text-xs text-slate-500">{f?.designation}</p></div></div>
      </section>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-4">{chapters.map((ch) => { const mats = p.mats.filter((m) => m.chapterId === ch.id); const done = mats.filter((m) => prog[m.id] && !prog[m.id].timeOnly).length; return (
          <Card key={ch.id} title={ch.title} subtitle={`${done}/${mats.length} completed · ${db.topics.filter((t) => t.chapterId === ch.id).map((t) => t.title).join(' · ')}`}>
            <ul className="space-y-2">{mats.map((m) => { const I = MAT_ICON[m.type] ?? FileText; const isDone = prog[m.id] && !prog[m.id].timeOnly; return (
              <li key={m.id}><button onClick={() => setOpen(m)} className="flex w-full items-center gap-3 rounded-2xl bg-slate-50 p-3 text-left transition hover:bg-pine-50">{isDone ? <CheckCircle2 className="shrink-0 text-emerald-600" size={20} /> : <Circle className="shrink-0 text-slate-300" size={20} />}<I size={17} className="shrink-0 text-pine" /><span className="min-w-0 flex-1 truncate font-medium text-pine">{m.title}</span><span className="text-xs text-slate-500">{m.type} · {m.minutes}m</span></button></li>
            ) })}{!mats.length && <li className="text-sm text-slate-500">No materials yet.</li>}</ul>
          </Card>
        ) })}</div>
        <div className="space-y-5">
          <Card title="Progress tracker"><div className="space-y-3">{chapters.map((ch) => { const mats = p.mats.filter((m) => m.chapterId === ch.id); const d = mats.filter((m) => prog[m.id] && !prog[m.id].timeOnly).length; const pc = mats.length ? (d / mats.length) * 100 : 0; return <div key={ch.id}><p className="flex justify-between text-sm"><span className="truncate pr-2 text-slate-700">{ch.title}</span><span className="font-semibold text-pine">{Math.round(pc)}%</span></p><div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${pc}%` }} /></div></div> })}</div></Card>
          <Card title="Assignments">{asg.length ? <ul className="space-y-2">{asg.map((a) => <li key={a.id}><Link to="/student/assignments" className="block rounded-2xl bg-slate-50 p-3 hover:bg-pine-50"><p className="font-semibold text-pine">{a.title}</p><p className="flex items-center justify-between text-sm text-slate-500">Due {fmtDate(a.dueDate)}<Badge>{assignmentStatus(a, db.submissions.find((x) => x.assignmentId === a.id && x.studentId === s.id))}</Badge></p></Link></li>)}</ul> : <p className="text-sm text-slate-500">No assignments for this course.</p>}</Card>
        </div>
      </div>
      {open && <MaterialViewer m={open} s={s} done={!!(prog[open.id] && !prog[open.id].timeOnly)} onClose={() => setOpen(null)} />}
    </>
  )
}
