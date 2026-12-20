import { Download, Printer } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Card from '../../components/common/Card.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Badge from '../../components/common/Badge.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Ring from '../../components/common/Ring.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useStore } from '../../hooks/useStore.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { maps, studentResults } from '../../lib/selectors.js'
import { gradeFor } from '../../data/examinations.js'
import { downloadCsv, fmtDate } from '../../lib/utils.js'
import { printTable } from '../../lib/print.js'

const GROUP = { 'Internal Assessment': 'Internal', 'Model Examination': 'Theory', 'Theory Examination': 'Theory', 'University Examination': 'Theory', 'Practical Examination': 'Practical', 'Clinical Assessment': 'Practical', Viva: 'Viva' }

export default function StudentResults() {
  const db = useStore()
  const toast = useToast()
  const { profile: s } = useAuth()
  const M = maps(db)
  const rows = studentResults(db, s.id) // published only
  const totalMax = rows.reduce((a, r) => a + r.exam.maxMarks, 0), totalGot = rows.reduce((a, r) => a + r.marks, 0)
  const overall = totalMax ? Math.round((totalGot / totalMax) * 1000) / 10 : 0
  const bySubject = Object.values(rows.reduce((acc, r) => { const k = r.exam.subjectId; const o = (acc[k] ??= { subject: M.subjects[k]?.name, Internal: null, Theory: null, Practical: null, Viva: null, got: 0, max: 0 }); const g = GROUP[r.exam.category]; o[g] = `${(o[g] ? +o[g].split('/')[0] : 0) + r.marks}/${(o[g] ? +o[g].split('/')[1] : 0) + r.exam.maxMarks}`; o.got += r.marks; o.max += r.exam.maxMarks; return acc }, {})).map((o) => ({ ...o, pct: Math.round((o.got / o.max) * 1000) / 10, grade: gradeFor((o.got / o.max) * 100) }))
  const cols = [{ label: 'Examination', value: (r) => r.exam.name }, { label: 'Category', value: (r) => r.exam.category }, { label: 'Date', value: (r) => r.exam.date }, { label: 'Marks', value: (r) => `${r.marks}/${r.exam.maxMarks}` }, { label: '%', key: 'pct' }, { label: 'Grade', key: 'grade' }, { label: 'Result', value: (r) => (r.pass ? 'Pass' : 'Fail') }, { label: 'Remarks', key: 'remarks' }]
  return (
    <>
      <PageHeader title="Results" subtitle="Only results published by the examination cell are shown."
        actions={rows.length > 0 && <><button className="btn-ghost" onClick={() => downloadCsv(`marksheet-${s.roll}`, rows, cols)}><Download size={16} /> Mark sheet CSV</button><button className="btn-primary" onClick={() => printTable(`Mark sheet — ${s.name}`, cols, rows, `${s.studentId} · Roll ${s.roll} · ${M.batches[s.batchId]?.code} · Overall ${overall}%`) || toast.error('Allow pop-ups to print')}><Printer size={16} /> Print mark sheet</button></>} />
      {!rows.length ? <EmptyState title="No published results yet" /> : <>
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="card flex items-center gap-4 p-5"><Ring value={overall} size={60} /><div><p className="text-sm text-slate-500">Overall</p><p className="text-2xl font-bold text-pine">{overall}%</p></div></div>
          {[['Grade', gradeFor(overall)], ['Exams', rows.length], ['Passed', `${rows.filter((r) => r.pass).length}/${rows.length}`]].map(([l, v]) => <div key={l} className="card p-5"><p className="text-sm text-slate-500">{l}</p><p className="text-2xl font-bold text-pine">{v}</p></div>)}
        </div>
        <Card title="Subject-wise marks" className="mb-5"><DataTable rows={bySubject} rowKey="subject" columns={[{ key: 'subject', label: 'Subject', primary: true }, { key: 'Internal', label: 'Internal', render: (o) => o.Internal ?? '—' }, { key: 'Theory', label: 'Theory', render: (o) => o.Theory ?? '—' }, { key: 'Practical', label: 'Practical', render: (o) => o.Practical ?? '—' }, { key: 'Viva', label: 'Viva', render: (o) => o.Viva ?? '—' }, { key: 'pct', label: 'Percentage', render: (o) => `${o.pct}%` }, { key: 'grade', label: 'Grade', render: (o) => <Badge>{o.grade}</Badge> }]} /></Card>
        <Card title="All published results"><DataTable rows={rows} columns={[{ key: 'n', label: 'Examination', primary: true, render: (r) => r.exam.name }, { key: 'c', label: 'Category', render: (r) => r.exam.category }, { key: 'd', label: 'Date', render: (r) => fmtDate(r.exam.date) }, { key: 'm', label: 'Marks', render: (r) => `${r.marks}/${r.exam.maxMarks}` }, { key: 'pct', label: '%' }, { key: 'grade', label: 'Grade' }, { key: 'p', label: 'Result', render: (r) => <Badge>{r.pass ? 'Pass' : 'Fail'}</Badge> }, { key: 'remarks', label: 'Remarks', mobile: false }]} /></Card>
      </>}
    </>
  )
}
