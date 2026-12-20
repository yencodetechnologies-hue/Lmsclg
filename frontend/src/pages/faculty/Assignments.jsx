import { ClipboardList, Plus } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Badge from '../../components/common/Badge.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import Modal from '../../components/common/Modal.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { useStore } from '../../hooks/useStore.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { assignmentService } from '../../services/assignmentService.js'
import { facultyScope, maps, studentsByBatch } from '../../lib/selectors.js'
import { assignmentStatus } from '../../lib/assignments.js'
import { addDays, fmtDate, fmtDateTime, ymd } from '../../lib/utils.js'

function AssignmentForm({ onClose, initial }) {
  const db = useStore()
  const toast = useToast()
  const { profile } = useAuth()
  const sc = facultyScope(db, profile.id)
  const [v, setV] = useState(initial ?? { dueDate: ymd(addDays(new Date(), 7)), maxMarks: 10, allowResubmit: true, batchIds: [] })
  const [errors, setErrors] = useState({})
  const fields = [
    { name: 'title', label: 'Title', required: true, span: 2 },
    { name: 'courseId', label: 'Course', type: 'select', required: true, options: sc.courses.map((c) => ({ value: c.id, label: c.name })) },
    { name: 'dueDate', label: 'Due date', type: 'date', required: true },
    { name: 'batchIds', label: 'Batches', type: 'multiselect', required: true, span: 2, options: db.batches.filter((b) => sc.batchIds.includes(b.id)).map((b) => ({ value: b.id, label: b.code })) },
    { name: 'maxMarks', label: 'Maximum marks', type: 'number', min: 1, required: true },
    { name: 'allowResubmit', label: 'Resubmission', type: 'checkbox', checkLabel: 'Allow students to resubmit' },
    { name: 'instructions', label: 'Instructions', type: 'textarea', required: true, span: 2 },
  ]
  const save = async () => {
    const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return
    const subjectId = db.courses.find((c) => c.id === v.courseId)?.subjectId
    if (initial) await assignmentService.update(initial.id, { ...v, subjectId, maxMarks: +v.maxMarks }); else await assignmentService.create({ ...v, subjectId })
    toast.success(initial ? 'Assignment updated' : 'Assignment created — students notified'); onClose()
  }
  return <Modal open onClose={onClose} title={initial ? 'Edit assignment' : 'Create assignment'} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>{initial ? 'Save' : 'Create'}</button></>}><FormFields fields={fields} values={v} onChange={setV} errors={errors} /></Modal>
}

function EvaluateModal({ sub, a, onClose }) {
  const db = useStore()
  const toast = useToast()
  const [marks, setMarks] = useState(sub.marks ?? '')
  const [fb, setFb] = useState(sub.feedback ?? '')
  return (
    <Modal open onClose={onClose} title={`Evaluate · ${maps(db).students[sub.studentId]?.name}`} subtitle={a.title} size="sm" footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={marks === '' || +marks > a.maxMarks || +marks < 0} onClick={async () => { await assignmentService.evaluate(sub.id, marks, fb); toast.success('Evaluated — student notified'); onClose() }}>Save evaluation</button></>}>
      <div className="space-y-4">
        <div className="rounded-2xl bg-slate-50 p-4 text-sm"><p className="font-semibold text-pine">{sub.fileName || 'Text answer'}</p>{sub.text && <p className="mt-2 whitespace-pre-line text-slate-700">{sub.text}</p>}<p className="mt-1 text-xs text-slate-500">Submitted {sub.submittedAt ? fmtDateTime(sub.submittedAt) : '—'}{sub.attempts > 1 ? ` · attempt ${sub.attempts}` : ''}</p></div>
        <label className="block"><span className="label">Marks (out of {a.maxMarks})</span><input type="number" min="0" max={a.maxMarks} className="input" value={marks} onChange={(e) => setMarks(e.target.value)} /></label>
        <label className="block"><span className="label">Feedback</span><textarea className="input min-h-24" value={fb} onChange={(e) => setFb(e.target.value)} /></label>
      </div>
    </Modal>
  )
}

export default function Assignments() {
  const db = useStore()
  const toast = useToast()
  const { profile } = useAuth()
  const M = maps(db)
  const [form, setForm] = useState(null)
  const [open, setOpen] = useState(null)
  const [evalSub, setEvalSub] = useState(null)
  const [tab, setTab] = useState('All')
  const [del, setDel] = useState(null)
  const list = db.assignments.filter((a) => a.facultyId === profile.id)
  const a = open ? db.assignments.find((x) => x.id === open) : null
  const roster = a ? a.batchIds.flatMap((b) => studentsByBatch(db)[b] ?? []) : []
  const rows = roster.map((s) => { const sub = db.submissions.find((x) => x.assignmentId === a.id && x.studentId === s.id); return { id: s.id, s, sub, status: assignmentStatus(a, sub) } }).filter((r) => tab === 'All' || r.status === tab)
  const stat = (as, k) => { const r = as.batchIds.flatMap((b) => studentsByBatch(db)[b] ?? []); const subs = db.submissions.filter((x) => x.assignmentId === as.id); return k === 'roster' ? r.length : subs.filter((x) => x.status === k).length }
  return (
    <>
      <PageHeader title="Assignments" subtitle="Create tasks, review submissions and give feedback." actions={<button className="btn-primary" onClick={() => setForm({})}><Plus size={17} /> Create assignment</button>} />
      {!list.length ? <EmptyState icon={ClipboardList} title="No assignments yet" action={<button className="btn-primary" onClick={() => setForm({})}>Create one</button>} /> : (
        <div className="card p-4 sm:p-5"><DataTable rows={list} onRowClick={(x) => setOpen(x.id)} columns={[
          { key: 'title', label: 'Assignment', primary: true, render: (x) => <span><span className="block font-semibold text-pine">{x.title}</span><span className="block text-xs text-slate-500">{M.courses[x.courseId]?.name}</span></span> },
          { key: 'due', label: 'Due', sort: (x) => x.dueDate, render: (x) => <span className={x.dueDate < ymd(new Date()) ? 'text-rose-600' : ''}>{fmtDate(x.dueDate)}</span> },
          { key: 'batches', label: 'Batches', render: (x) => x.batchIds.map((b) => M.batches[b]?.code).join(', ') },
          { key: 'sub', label: 'Submitted', render: (x) => `${stat(x, 'Submitted') + stat(x, 'Under Review') + stat(x, 'Evaluated')}/${stat(x, 'roster')}` },
          { key: 'eval', label: 'Evaluated', render: (x) => stat(x, 'Evaluated') },
          { key: 'max', label: 'Marks', render: (x) => x.maxMarks },
        ]} actions={(x) => <><button className="btn-ghost btn-sm" onClick={() => setForm(x)}>Edit</button><button className="btn-ghost btn-sm text-rose-600" onClick={() => setDel(x)}>Delete</button></>} /></div>
      )}
      {a && <Drawer open onClose={() => setOpen(null)} width="max-w-3xl" title={a.title} subtitle={`Due ${fmtDate(a.dueDate)} · ${a.maxMarks} marks · ${a.allowResubmit ? 'Resubmission allowed' : 'No resubmission'}`}>
        <div className="p-5">
          <p className="mb-4 whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">{a.instructions}</p>
          <Tabs tabs={['All', 'Submitted', 'Under Review', 'Evaluated', 'In Progress', 'Not Started', 'Overdue']} value={tab} onChange={setTab} className="mb-4" />
          <DataTable rows={rows} pageSize={20} dense columns={[{ key: 'n', label: 'Student', primary: true, render: (r) => <span className="font-semibold text-pine">{r.s.name}</span> }, { key: 'roll', label: 'Roll', render: (r) => r.s.roll }, { key: 'st', label: 'Status', sort: (r) => r.status, render: (r) => <Badge>{r.status}</Badge> }, { key: 'm', label: 'Marks', render: (r) => (r.sub?.marks != null ? `${r.sub.marks}/${a.maxMarks}` : '—') }]}
            actions={(r) => r.sub && ['Submitted', 'Under Review', 'Evaluated'].includes(r.sub.status) ? <>{r.sub.status === 'Submitted' && <button className="btn-ghost btn-sm" onClick={async () => { await assignmentService.markUnderReview(r.sub.id); toast.info('Marked under review') }}>Review</button>}<button className="btn-primary btn-sm" onClick={() => setEvalSub(r.sub)}>{r.sub.status === 'Evaluated' ? 'Re-grade' : 'Evaluate'}</button></> : null} />
        </div>
      </Drawer>}
      {form && <AssignmentForm initial={form.id ? form : null} onClose={() => setForm(null)} />}
      {evalSub && <EvaluateModal sub={evalSub} a={db.assignments.find((x) => x.id === evalSub.assignmentId)} onClose={() => setEvalSub(null)} />}
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} danger title="Delete assignment?" message="Student submissions for it will also be removed." confirmLabel="Delete" onConfirm={async () => { await assignmentService.remove(del.id); toast.success('Assignment deleted'); setDel(null) }} />
    </>
  )
}
