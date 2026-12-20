import { CalendarClock, CheckCircle2, Download, FileSpreadsheet, NotebookPen, Plus, Printer, Send, Trash2, Upload } from 'lucide-react'
import { useMemo, useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import Select from '../../components/common/Select.jsx'
import Badge from '../../components/common/Badge.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import Modal from '../../components/common/Modal.jsx'
import StatCard from '../../components/common/StatCard.jsx'
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePortal } from '../../hooks/usePortal.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { examService } from '../../services/examService.js'
import { EXAM_CATEGORIES, gradeFor } from '../../data/examinations.js'
import { examSummary, facultyScope, maps, resultRows, studentsByBatch } from '../../lib/selectors.js'
import { downloadCsv, fmtDate, parseCsv, pct, today, ymd } from '../../lib/utils.js'
import { printTable } from '../../lib/print.js'

export function ExamForm({ exam, onClose, scope }) {
  const db = useStore()
  const toast = useToast()
  const { profile } = usePortal()
  const sc = scope === 'faculty' ? facultyScope(db, profile.id) : null
  const [v, setV] = useState(() => exam ? { ...exam } : { category: 'Internal Assessment', date: ymd(today()), start: '10:00', duration: 120, maxMarks: 50, passMarks: 25, venue: 'Examination Hall A', batchIds: [], examinerIds: sc ? [profile.id] : [], instructions: 'Bring your ID card. Reach the hall 15 minutes early. Mobile phones are not allowed.' })
  const [errors, setErrors] = useState({})
  const fields = [
    { name: 'name', label: 'Examination name', required: true, span: 2 },
    { name: 'category', label: 'Category', type: 'select', options: EXAM_CATEGORIES, required: true },
    { name: 'subjectId', label: 'Subject', type: 'select', required: true, options: (sc ? db.subjects.filter((s) => sc.subjectIds.includes(s.id)) : db.subjects).map((s) => ({ value: s.id, label: s.name })) },
    { name: 'batchIds', label: 'Batches', type: 'multiselect', required: true, span: 2, options: (sc ? db.batches.filter((b) => sc.batchIds.includes(b.id)) : db.batches).map((b) => ({ value: b.id, label: `${b.code} · ${b.phase}` })) },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'start', label: 'Start time', type: 'time', required: true },
    { name: 'duration', label: 'Duration (minutes)', type: 'number', min: 10, required: true },
    { name: 'venue', label: 'Venue', required: true },
    { name: 'maxMarks', label: 'Maximum marks', type: 'number', min: 1, required: true },
    { name: 'passMarks', label: 'Passing marks', type: 'number', min: 0, required: true, validate: (x, all) => (+x > +all.maxMarks ? 'Cannot exceed maximum marks' : null) },
    { name: 'examinerIds', label: 'Examiners', type: 'multiselect', required: true, span: 2, options: db.faculty.filter((f) => !v.subjectId || f.departmentId === db.subjects.find((s) => s.id === v.subjectId)?.departmentId || v.examinerIds?.includes(f.id)).map((f) => ({ value: f.id, label: f.name })) },
    { name: 'instructions', label: 'Instructions for students', type: 'textarea', span: 2 },
  ]
  const save = async () => {
    const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return
    if (exam) await examService.updateExam(exam.id, { ...v, duration: +v.duration }); else await examService.createExam({ ...v, duration: +v.duration })
    toast.success(exam ? 'Examination updated' : 'Examination created — students notified'); onClose()
  }
  return <Modal open onClose={onClose} title={exam ? 'Edit examination' : 'Create examination'} size="lg" footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>{exam ? 'Save' : 'Create examination'}</button></>}><FormFields fields={fields} values={v} onChange={setV} errors={errors} /></Modal>
}

export function ExamDrawer({ examId, onClose, scope }) {
  const db = useStore()
  const toast = useToast()
  const { can } = usePermissions()
  const M = maps(db)
  const e = M.exams[examId]
  const [tab, setTab] = useState('Marks')
  const roster = useMemo(() => (e ? e.batchIds.flatMap((b) => studentsByBatch(db)[b] ?? []) : []), [db, e])
  const existing = Object.fromEntries(db.results.filter((r) => r.examId === examId).map((r) => [r.studentId, r]))
  const [marks, setMarks] = useState(() => Object.fromEntries(roster.map((s) => [s.id, { marks: existing[s.id]?.marks ?? '', remarks: existing[s.id]?.remarks ?? '' }])))
  const [q, setQ] = useState({ text: '', marks: '' })
  const [edit, setEdit] = useState(false)
  const [del, setDel] = useState(false)
  if (!e) return null
  const locked = e.status === 'Published'
  const canPublish = can('results', 'approve')
  const canEnter = can('results', 'create') || can('results', 'edit')
  const summary = examSummary(db, examId)
  const rows = resultRows(db, examId)
  const sheetCols = [{ label: 'Roll', value: (r) => M.students[r.studentId]?.roll }, { label: 'Name', value: (r) => M.students[r.studentId]?.name }, { label: 'Marks', value: (r) => `${r.marks}/${e.maxMarks}` }, { label: '%', value: (r) => r.pct }, { label: 'Grade', key: 'grade' }, { label: 'Result', value: (r) => (r.pass ? 'Pass' : 'Fail') }, { label: 'Remarks', key: 'remarks' }]
  const sorted = [...rows].sort((a, b) => (M.students[a.studentId]?.roll > M.students[b.studentId]?.roll ? 1 : -1))
  const save = async () => { try { await examService.enterMarks(examId, marks); toast.success('Marks saved') } catch (ex) { toast.error(ex.message) } }
  const imp = async (file) => { const r = await examService.importMarks(examId, parseCsv(await file.text())); toast.success(`${r.imported} marks imported${r.errors.length ? ` · ${r.errors.length} errors` : ''}`); setMarks(Object.fromEntries(roster.map((s) => [s.id, { marks: db.results.find((x) => x.examId === examId && x.studentId === s.id)?.marks ?? marks[s.id]?.marks ?? '', remarks: '' }]))) }
  const questions = e.questions ?? []
  return (
    <Drawer open onClose={onClose} width="max-w-3xl" title={e.name} subtitle={`${e.category} · ${M.subjects[e.subjectId]?.name} · ${e.batchIds.map((b) => M.batches[b]?.code).join(', ')} · ${fmtDate(e.date)} ${e.start}`}
      footer={<>
        {can('examinations', 'edit') && !locked && <button className="btn-ghost" onClick={() => setEdit(true)}>Edit details</button>}
        {can('examinations', 'delete') && <button className="btn-ghost text-rose-600" onClick={() => setDel(true)}><Trash2 size={15} /> Delete</button>}
        {e.status !== 'Scheduled' && (canPublish
          ? (locked ? <button className="btn-ghost" onClick={async () => { await examService.publish(examId, false); toast.info('Results unpublished — hidden from students') }}>Unpublish</button> : <button className="btn-primary" disabled={!rows.length} onClick={async () => { await examService.publish(examId, true); toast.success('Results published — students notified') }}><CheckCircle2 size={16} /> Publish results</button>)
          : !locked && <button className="btn-primary" disabled={!rows.length || e.publishRequested} onClick={async () => { await examService.requestPublish(examId); toast.success('Sent to the administration for publishing') }}><Send size={16} /> {e.publishRequested ? 'Awaiting publication' : 'Request publication'}</button>)}
      </>}>
      <div className="p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2"><Badge>{e.status}</Badge>{e.publishRequested && !locked && <Badge tone="violet">Publish requested</Badge>}<span className="text-sm text-slate-500">Max {e.maxMarks} · Pass {e.passMarks} · {e.venue}</span></div>
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{[['Marks entered', `${summary.count}/${roster.length}`], ['Average', `${summary.avg}%`], ['Pass rate', `${summary.passRate}%`], ['Top score', `${summary.top}%`]].map(([l, v]) => <div key={l} className="rounded-2xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{l}</p><p className="text-xl font-bold text-pine">{v}</p></div>)}</div>
        <Tabs tabs={['Marks', 'Results', 'Questions', 'Instructions']} value={tab} onChange={setTab} className="mb-4" />
        {tab === 'Marks' && (canEnter ? <>
          {locked && <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Results are published. Unpublish to change marks.</p>}
          <div className="mb-3 flex flex-wrap gap-2">
            <label className={`btn-ghost btn-sm cursor-pointer ${locked ? 'pointer-events-none opacity-50' : ''}`}><Upload size={14} /> Import CSV (roll, marks, remarks)<input type="file" accept=".csv" hidden onChange={(ev) => ev.target.files[0] && imp(ev.target.files[0])} /></label>
            <button className="btn-ghost btn-sm" onClick={() => downloadCsv(`${e.name}-marks-template`, roster, [{ label: 'roll', key: 'roll' }, { label: 'name', key: 'name' }, { label: 'marks', value: (s) => marks[s.id]?.marks ?? '' }, { label: 'remarks', value: (s) => marks[s.id]?.remarks ?? '' }])}><Download size={14} /> Template</button>
          </div>
          <ul className="divide-y divide-slate-100">
            {roster.map((s) => { const m = marks[s.id] ?? { marks: '', remarks: '' }; const p = m.marks === '' ? null : pct(+m.marks, e.maxMarks); return (
              <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_88px] items-center gap-2 py-2 sm:grid-cols-[minmax(0,1fr)_88px_minmax(0,1fr)_60px]">
                <div className="min-w-0"><p className="truncate font-semibold text-pine">{s.name}</p><p className="text-xs text-slate-500">{s.roll}</p></div>
                <input aria-label={`Marks for ${s.name}`} type="number" min="0" max={e.maxMarks} disabled={locked} className="input py-1.5" value={m.marks} onChange={(ev) => setMarks({ ...marks, [s.id]: { ...m, marks: ev.target.value } })} />
                <input aria-label={`Remarks for ${s.name}`} disabled={locked} className="input hidden py-1.5 sm:block" placeholder="Remarks" value={m.remarks} onChange={(ev) => setMarks({ ...marks, [s.id]: { ...m, remarks: ev.target.value } })} />
                <span className="hidden text-right text-sm font-semibold sm:block">{p == null ? '—' : <span className={+m.marks < e.passMarks ? 'text-rose-600' : 'text-pine'}>{gradeFor(p)}</span>}</span>
              </li>
            ) })}
          </ul>
          {!locked && <div className="sticky bottom-0 -mx-5 mt-3 border-t border-slate-100 bg-white px-5 py-3"><button className="btn-primary w-full" onClick={save}>Save marks</button></div>}
        </> : <p className="text-slate-500">You can view results but not enter marks.</p>)}
        {tab === 'Results' && <>
          <div className="mb-3 flex flex-wrap gap-2"><button className="btn-ghost btn-sm" onClick={() => downloadCsv(`${e.name}-mark-sheet`, sorted, sheetCols)}><FileSpreadsheet size={14} /> Mark sheet CSV</button><button className="btn-ghost btn-sm" onClick={() => printTable(`${e.name} — Mark sheet`, sheetCols, sorted, `${M.subjects[e.subjectId]?.name} · ${fmtDate(e.date)} · Max ${e.maxMarks}`) || toast.error('Allow pop-ups to print')}><Printer size={14} /> Print mark sheet</button></div>
          <DataTable rows={sorted} pageSize={20} dense columns={[{ key: 'n', label: 'Student', primary: true, render: (r) => M.students[r.studentId]?.name }, { key: 'roll', label: 'Roll', render: (r) => M.students[r.studentId]?.roll }, { key: 'marks', label: 'Marks', render: (r) => `${r.marks}/${e.maxMarks}` }, { key: 'pct', label: '%' }, { key: 'grade', label: 'Grade' }, { key: 'pass', label: 'Result', render: (r) => <Badge>{r.pass ? 'Pass' : 'Fail'}</Badge> }]} />
        </>}
        {tab === 'Questions' && <div>
          {questions.length ? <ol className="mb-4 space-y-2">{questions.map((x, i) => <li key={i} className="flex gap-3 rounded-2xl bg-slate-50 p-3"><span className="font-bold text-pine">Q{i + 1}.</span><span className="flex-1">{x.text}</span><span className="text-sm font-semibold text-slate-500">{x.marks} marks</span>{can('examinations', 'edit') && !locked && <button aria-label="Remove question" className="text-rose-600" onClick={() => examService.updateExam(examId, { questions: questions.filter((_, j) => j !== i) })}><Trash2 size={15} /></button>}</li>)}</ol> : <p className="mb-4 text-sm text-slate-500">No questions added yet.</p>}
          <p className="mb-3 text-sm text-slate-500">Total {questions.reduce((a, x) => a + +x.marks, 0)} of {e.maxMarks} marks</p>
          {can('examinations', 'edit') && !locked && <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_100px_auto]"><input className="input" placeholder="Question text" value={q.text} onChange={(ev) => setQ({ ...q, text: ev.target.value })} /><input className="input" type="number" placeholder="Marks" value={q.marks} onChange={(ev) => setQ({ ...q, marks: ev.target.value })} /><button className="btn-primary" disabled={!q.text || !q.marks} onClick={async () => { await examService.updateExam(examId, { questions: [...questions, { text: q.text, marks: +q.marks }] }); setQ({ text: '', marks: '' }); toast.success('Question added') }}><Plus size={16} /> Add</button></div>}
        </div>}
        {tab === 'Instructions' && <p className="whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-slate-700">{e.instructions || 'No instructions.'}</p>}
      </div>
      {edit && <ExamForm exam={e} scope={scope} onClose={() => setEdit(false)} />}
      <ConfirmDialog open={del} onClose={() => setDel(false)} danger title="Delete examination?" message="The examination and all its marks will be removed." confirmLabel="Delete" onConfirm={async () => { await examService.deleteExam(examId); toast.success('Examination deleted'); onClose() }} />
    </Drawer>
  )
}

export default function ExamsPage({ scope }) {
  const db = useStore()
  const { profile } = usePortal()
  const { can } = usePermissions()
  const M = maps(db)
  const sc = scope === 'faculty' ? facultyScope(db, profile.id) : null
  const [tab, setTab] = useState('All')
  const [f, setF] = useState({ category: '', subjectId: '', batchId: '' })
  const [form, setForm] = useState(false)
  const [open, setOpen] = useState(null)
  const base = db.exams.filter((e) => !sc || sc.subjectIds.includes(e.subjectId) || e.examinerIds.includes(profile.id))
  const rows = base.filter((e) => (tab === 'All' || e.status === tab) && (!f.category || e.category === f.category) && (!f.subjectId || e.subjectId === f.subjectId) && (!f.batchId || e.batchIds.includes(f.batchId))).sort((a, b) => (a.date < b.date ? 1 : -1))
  const c = (s) => base.filter((e) => e.status === s).length
  return (
    <>
      <PageHeader title="Examinations" subtitle={scope === 'faculty' ? 'Create assessments for your subjects, enter marks and request publication.' : 'Schedule examinations, enter or import marks and publish results.'}
        actions={<>
          <button className="btn-ghost" onClick={() => downloadCsv('examinations', rows, [{ label: 'Name', key: 'name' }, { label: 'Category', key: 'category' }, { label: 'Subject', value: (e) => M.subjects[e.subjectId]?.name }, { label: 'Batches', value: (e) => e.batchIds.map((b) => M.batches[b]?.code).join(' ') }, { label: 'Date', key: 'date' }, { label: 'Max', key: 'maxMarks' }, { label: 'Pass', key: 'passMarks' }, { label: 'Status', key: 'status' }, { label: 'Average %', value: (e) => examSummary(db, e.id).avg }])}><Download size={16} /> Export</button>
          {can('examinations', 'create') && <button className="btn-primary" onClick={() => setForm(true)}><Plus size={17} /> Create examination</button>}
        </>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={CalendarClock} value={c('Scheduled')} label="Upcoming" tone="blue" onClick={() => setTab('Scheduled')} />
        <StatCard icon={NotebookPen} value={c('Completed')} label="Awaiting results" tone="yellow" onClick={() => setTab('Completed')} />
        <StatCard icon={CheckCircle2} value={c('Published')} label="Published" tone="green" onClick={() => setTab('Published')} />
        <StatCard icon={Send} value={base.filter((e) => e.publishRequested && e.status !== 'Published').length} label="Publish requests" tone="peach" onClick={() => setTab('Completed')} />
      </div>
      <div className="card p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center">
          <Tabs tabs={['All', 'Scheduled', 'Completed', 'Published'].map((t) => ({ key: t, label: t === 'Scheduled' ? 'Upcoming' : t, count: t === 'All' ? base.length : c(t) }))} value={tab} onChange={setTab} />
          <div className="flex flex-wrap gap-2 xl:ml-auto">
            <Select className="w-48" value={f.category} onChange={(x) => setF({ ...f, category: x })} placeholder="All categories" options={EXAM_CATEGORIES} />
            <Select className="w-44" value={f.subjectId} onChange={(x) => setF({ ...f, subjectId: x })} placeholder="All subjects" options={(sc ? db.subjects.filter((s) => sc.subjectIds.includes(s.id)) : db.subjects).map((s) => ({ value: s.id, label: s.name }))} />
            <Select className="w-40" value={f.batchId} onChange={(x) => setF({ ...f, batchId: x })} placeholder="All batches" options={db.batches.map((b) => ({ value: b.id, label: b.code }))} />
          </div>
        </div>
        <DataTable rows={rows} onRowClick={(e) => setOpen(e.id)} search={(e) => e.name + M.subjects[e.subjectId]?.name} searchPlaceholder="Search examinations" columns={[
          { key: 'name', label: 'Examination', primary: true, render: (e) => <span><span className="block font-semibold text-pine">{e.name}</span><span className="block text-xs text-slate-500">{e.category}</span></span> },
          { key: 'sub', label: 'Subject', render: (e) => M.subjects[e.subjectId]?.name },
          { key: 'batch', label: 'Batches', render: (e) => e.batchIds.map((b) => M.batches[b]?.code).join(', ') },
          { key: 'date', label: 'Date', render: (e) => `${fmtDate(e.date)} · ${e.start}` },
          { key: 'avg', label: 'Average', sort: (e) => examSummary(db, e.id).avg, render: (e) => (e.status === 'Scheduled' ? '—' : `${examSummary(db, e.id).avg}%`) },
          { key: 'status', label: 'Status', render: (e) => <span className="flex gap-1"><Badge>{e.status}</Badge>{e.publishRequested && e.status !== 'Published' && <Badge tone="violet">Requested</Badge>}</span> },
        ]} />
      </div>
      {form && <ExamForm scope={scope} onClose={() => setForm(false)} />}
      {open && <ExamDrawer key={open} examId={open} scope={scope} onClose={() => setOpen(null)} />}
    </>
  )
}
