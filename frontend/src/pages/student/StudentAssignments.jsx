import { Paperclip, Upload } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import Badge from '../../components/common/Badge.jsx'
import Modal from '../../components/common/Modal.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useStore } from '../../hooks/useStore.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { assignmentService } from '../../services/assignmentService.js'
import { maps } from '../../lib/selectors.js'
import { assignmentStatus } from '../../lib/assignments.js'
import { fmtDate, fmtDateTime } from '../../lib/utils.js'

function SubmitModal({ a, sub, s, onClose }) {
  const toast = useToast()
  const [file, setFile] = useState(sub?.fileName ?? '')
  const [text, setText] = useState(sub?.text ?? '')
  const locked = sub && ['Submitted', 'Under Review', 'Evaluated'].includes(sub.status) && !a.allowResubmit
  const save = async (submit) => { try { await assignmentService.saveSubmission(a.id, s.id, { fileName: file, text }, submit); toast.success(submit ? 'Submitted — your faculty has been notified' : 'Draft saved'); onClose() } catch (e) { toast.error(e.message) } }
  return (
    <Modal open onClose={onClose} title={a.title} subtitle={`Due ${fmtDate(a.dueDate)} · ${a.maxMarks} marks${a.allowResubmit ? ' · resubmission allowed' : ''}`}
      footer={!locked && <><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-ghost" onClick={() => save(false)} disabled={!file && !text}>Save draft</button><button className="btn-primary" onClick={() => save(true)} disabled={!file && !text}>{sub && ['Submitted', 'Under Review', 'Evaluated'].includes(sub.status) ? 'Resubmit' : 'Submit'}</button></>}>
      <div className="space-y-4">
        <div><p className="label">Instructions</p><p className="whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-slate-700">{a.instructions}</p></div>
        {sub?.status === 'Evaluated' && <div className="rounded-2xl bg-emerald-50 p-4"><p className="font-bold text-emerald-800">Marks: {sub.marks}/{a.maxMarks}</p>{sub.feedback && <p className="mt-1 text-emerald-900">“{sub.feedback}”</p>}</div>}
        {sub?.submittedAt && <p className="text-sm text-slate-500">Last submitted {fmtDateTime(sub.submittedAt)}{sub.attempts > 1 ? ` · attempt ${sub.attempts}` : ''}</p>}
        {locked ? <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">Submitted. Resubmission is not allowed for this assignment.</p> : <>
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 p-4 hover:border-emerald-300"><Upload className="text-pine" /><span className="flex-1"><span className="block font-semibold text-pine">{file || 'Upload PDF or document'}</span><span className="text-sm text-slate-500">PDF, DOC or DOCX</span></span><input type="file" accept=".pdf,.doc,.docx" hidden onChange={(e) => e.target.files[0] && setFile(e.target.files[0].name)} /></label>
          <label className="block"><span className="label">Answer (optional)</span><textarea className="input min-h-28" value={text} onChange={(e) => setText(e.target.value)} /></label>
          <p className="text-xs text-slate-500">Demo: only the file name is stored. Connect cloud storage in production.</p>
        </>}
      </div>
    </Modal>
  )
}

export default function StudentAssignments() {
  const db = useStore()
  const { profile: s } = useAuth()
  const M = maps(db)
  const [tab, setTab] = useState('All')
  const [open, setOpen] = useState(null)
  const list = db.assignments.filter((a) => a.batchIds.includes(s.batchId)).map((a) => { const sub = db.submissions.find((x) => x.assignmentId === a.id && x.studentId === s.id); return { a, sub, st: assignmentStatus(a, sub) } }).sort((x, y) => (x.a.dueDate < y.a.dueDate ? 1 : -1))
  const shown = list.filter((x) => tab === 'All' || x.st === tab)
  const tabs = ['All', 'Not Started', 'In Progress', 'Submitted', 'Under Review', 'Evaluated', 'Overdue']
  return (
    <>
      <PageHeader title="Assignments" subtitle="Read the instructions, upload your work and see feedback." />
      <Tabs tabs={tabs.map((t) => ({ key: t, label: t, count: t === 'All' ? list.length : list.filter((x) => x.st === t).length }))} value={tab} onChange={setTab} className="mb-5" />
      {!shown.length ? <EmptyState title="No assignments here" /> : <div className="grid gap-4 md:grid-cols-2">{shown.map(({ a, sub, st }) => (
        <button key={a.id} onClick={() => setOpen(a.id)} className="card flex flex-col p-5 text-left transition hover:-translate-y-0.5 hover:border-emerald-200">
          <div className="flex items-start justify-between gap-3"><p className="text-lg font-bold text-pine">{a.title}</p><Badge>{st}</Badge></div>
          <p className="mt-1 text-sm text-slate-500">{M.courses[a.courseId]?.name} · {M.faculty[a.facultyId]?.name}</p>
          <p className="mt-2 line-clamp-2 text-sm text-slate-600">{a.instructions}</p>
          <div className="mt-4 flex items-center justify-between text-sm"><span className={st === 'Overdue' ? 'font-semibold text-rose-600' : 'text-slate-500'}>Due {fmtDate(a.dueDate)}</span>{sub?.marks != null ? <span className="font-bold text-pine">{sub.marks}/{a.maxMarks}</span> : sub?.fileName ? <span className="inline-flex items-center gap-1 text-slate-500"><Paperclip size={13} />{sub.fileName}</span> : <span className="text-slate-400">{a.maxMarks} marks</span>}</div>
        </button>
      ))}</div>}
      {open && (() => { const x = list.find((y) => y.a.id === open); return <SubmitModal a={x.a} sub={x.sub} s={s} onClose={() => setOpen(null)} /> })()}
    </>
  )
}
