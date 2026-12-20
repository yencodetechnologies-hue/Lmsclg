import { CheckCircle2, Search } from 'lucide-react'
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import PageHeader from '../../components/common/PageHeader.jsx'
import Card from '../../components/common/Card.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Badge from '../../components/common/Badge.jsx'
import Select from '../../components/common/Select.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import { ExamDrawer } from '../shared/ExamsPage.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { examService } from '../../services/examService.js'
import { examSummary, maps, studentResults } from '../../lib/selectors.js'
import { fmtDate } from '../../lib/utils.js'

export default function ResultsAdmin() {
  const db = useStore()
  const toast = useToast()
  const { can } = usePermissions()
  const M = maps(db)
  const [tab, setTab] = useState('Publish queue')
  const [open, setOpen] = useState(null)
  const [batch, setBatch] = useState('')
  const [q, setQ] = useState('')
  const queue = db.exams.filter((e) => e.status === 'Completed').sort((a, b) => (b.publishRequested ? 1 : 0) - (a.publishRequested ? 1 : 0))
  const published = db.exams.filter((e) => e.status === 'Published' && (!batch || e.batchIds.includes(batch)))
  const bySubject = Object.values(published.reduce((acc, e) => { const k = M.subjects[e.subjectId]?.name; const s = examSummary(db, e.id); (acc[k] ??= { subject: k, avg: 0, pass: 0, n: 0 }); acc[k].avg += s.avg; acc[k].pass += s.passRate; acc[k].n++; return acc }, {})).map((x) => ({ subject: x.subject, avg: Math.round(x.avg / x.n), pass: Math.round(x.pass / x.n) }))
  const found = q.length > 1 ? db.students.filter((s) => (s.name + s.roll + s.studentId).toLowerCase().includes(q.toLowerCase())).slice(0, 8) : []
  return (
    <>
      <PageHeader title="Results" subtitle="Publish results, review batch and subject performance, and look up individual students." />
      <Tabs tabs={[{ key: 'Publish queue', label: 'Publish queue', count: queue.length }, 'Batch-wise', 'Subject-wise', 'Individual']} value={tab} onChange={setTab} className="mb-5" />
      {tab === 'Publish queue' && <Card title="Completed examinations awaiting publication">{queue.length ? <DataTable rows={queue} onRowClick={(e) => setOpen(e.id)} columns={[
        { key: 'name', label: 'Examination', primary: true, render: (e) => <span className="font-semibold text-pine">{e.name}</span> }, { key: 'sub', label: 'Subject', render: (e) => M.subjects[e.subjectId]?.name }, { key: 'date', label: 'Date', render: (e) => fmtDate(e.date) },
        { key: 'cnt', label: 'Marks entered', render: (e) => examSummary(db, e.id).count }, { key: 'avg', label: 'Average', render: (e) => `${examSummary(db, e.id).avg}%` }, { key: 'req', label: 'Request', render: (e) => (e.publishRequested ? <Badge tone="violet">Requested by faculty</Badge> : '—') },
      ]} actions={can('results', 'approve') ? (e) => <button className="btn-primary btn-sm" onClick={async () => { await examService.publish(e.id, true); toast.success('Published — students notified') }}><CheckCircle2 size={14} /> Publish</button> : undefined} /> : <EmptyState title="Nothing waiting to be published" />}</Card>}
      {tab === 'Batch-wise' && <Card title="Published results" action={<Select className="w-44" value={batch} onChange={setBatch} placeholder="All batches" options={db.batches.map((b) => ({ value: b.id, label: b.code }))} />}>
        <DataTable rows={published} onRowClick={(e) => setOpen(e.id)} columns={[{ key: 'name', label: 'Examination', primary: true }, { key: 'b', label: 'Batch', render: (e) => e.batchIds.map((b) => M.batches[b]?.code).join(', ') }, { key: 'date', label: 'Date', render: (e) => fmtDate(e.date) }, { key: 'n', label: 'Students', render: (e) => examSummary(db, e.id).count }, { key: 'avg', label: 'Average', sort: (e) => examSummary(db, e.id).avg, render: (e) => `${examSummary(db, e.id).avg}%` }, { key: 'pass', label: 'Pass rate', sort: (e) => examSummary(db, e.id).passRate, render: (e) => `${examSummary(db, e.id).passRate}%` }]} />
      </Card>}
      {tab === 'Subject-wise' && <Card title="Average score and pass rate by subject">{bySubject.length ? <div className="h-80"><ResponsiveContainer><BarChart data={bySubject}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="subject" tick={{ fontSize: 11 }} interval={0} angle={-25} textAnchor="end" height={70} /><YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="avg" name="Average %" fill="#0f766e" radius={[6, 6, 0, 0]} /><Bar dataKey="pass" name="Pass rate %" fill="#94eadb" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div> : <EmptyState title="No published results" />}</Card>}
      {tab === 'Individual' && <Card title="Find a student">
        <SearchBar value={q} onChange={setQ} placeholder="Name, roll or student ID" className="max-w-md" />
        <div className="mt-4 space-y-4">{found.map((s) => { const r = studentResults(db, s.id, false); return (
          <div key={s.id} className="rounded-2xl border border-slate-100 p-4"><p className="font-bold text-pine">{s.name} <span className="font-normal text-slate-500">· {s.roll} · {M.batches[s.batchId]?.code}</span></p>
            {r.length ? <ul className="mt-2 divide-y divide-slate-100 text-sm">{r.map((x) => <li key={x.id} className="flex flex-wrap justify-between gap-2 py-2"><span>{x.exam.name}</span><span className="font-semibold">{x.marks}/{x.exam.maxMarks} · {x.grade} · <Badge>{x.exam.status}</Badge></span></li>)}</ul> : <p className="mt-2 text-sm text-slate-500">No results yet.</p>}
          </div>
        ) })}{q.length > 1 && !found.length && <EmptyState icon={Search} title="No students found" />}</div>
      </Card>}
      {open && <ExamDrawer key={open} examId={open} scope="admin" onClose={() => setOpen(null)} />}
    </>
  )
}
