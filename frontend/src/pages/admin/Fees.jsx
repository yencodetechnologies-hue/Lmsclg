import { Download, Plus, Printer, Receipt, Trash2 } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import Badge from '../../components/common/Badge.jsx'
import Modal from '../../components/common/Modal.jsx'
import Select from '../../components/common/Select.jsx'
import Card from '../../components/common/Card.jsx'
import StatCard from '../../components/common/StatCard.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { feeService } from '../../services/feeService.js'
import { feeStatus, maps } from '../../lib/selectors.js'
import { downloadCsv, fmtDate, inr, inrShort, ymd } from '../../lib/utils.js'
import { printTable } from '../../lib/print.js'
import { IndianRupee, Wallet, Users, CircleAlert } from 'lucide-react'

function PaymentForm({ student, onClose }) {
  const db = useStore()
  const toast = useToast()
  const fees = feeStatus(db)
  const [v, setV] = useState({ studentId: student?.id ?? '', amount: student ? fees[student.id].balance : '', method: 'UPI', date: ymd(new Date()), note: '' })
  const [errors, setErrors] = useState({})
  const [receipt, setReceipt] = useState(null)
  const fields = [
    { name: 'studentId', label: 'Student', type: 'select', required: true, options: db.students.filter((s) => fees[s.id].balance > 0 || s.id === v.studentId).map((s) => ({ value: s.id, label: `${s.name} · ${s.roll} · due ${inr(fees[s.id].balance)}` })), span: 2 },
    { name: 'amount', label: 'Amount (₹)', type: 'number', min: 1, required: true }, { name: 'method', label: 'Payment method', type: 'select', options: ['UPI', 'Bank transfer', 'Card', 'Cash', 'Demand draft'], required: true },
    { name: 'date', label: 'Payment date', type: 'date', required: true }, { name: 'note', label: 'Note' },
  ]
  const save = async () => { const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return; const s = db.students.find((x) => x.id === v.studentId); const r = await feeService.recordPayment({ ...v, structureId: `FS-${s.batchId.slice(2)}` }); setReceipt(r); toast.success(`Payment recorded · ${r.receiptNo}`) }
  if (receipt) { const s = db.students.find((x) => x.id === receipt.studentId); return (
    <Modal open onClose={onClose} title="Receipt" size="sm" footer={<><button className="btn-ghost" onClick={onClose}>Close</button><button className="btn-primary" onClick={() => printTable(`Fee receipt ${receipt.receiptNo}`, [{ label: 'Field', key: 'k' }, { label: 'Value', key: 'v' }], [{ k: 'Student', v: `${s.name} (${s.studentId})` }, { k: 'Amount', v: inr(receipt.amount) }, { k: 'Method', v: receipt.method }, { k: 'Date', v: fmtDate(receipt.date) }, { k: 'Note', v: receipt.note }], 'Simulated transaction — demo') || toast.error('Allow pop-ups to print')}><Printer size={16} /> Print</button></>}>
      <div className="rounded-2xl border-2 border-dashed border-slate-200 p-5 text-center"><Receipt className="mx-auto text-pine" /><p className="mt-2 text-sm text-slate-500">{receipt.receiptNo}</p><p className="text-3xl font-bold text-pine">{inr(receipt.amount)}</p><p className="mt-1 text-slate-600">{s.name} · {receipt.method} · {fmtDate(receipt.date)}</p><p className="mt-3 text-xs text-amber-700">Simulated payment — no gateway involved.</p></div>
    </Modal>) }
  return <Modal open onClose={onClose} title="Record payment" subtitle="Simulated transaction — no payment gateway" footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>Record payment</button></>}><FormFields fields={fields} values={v} onChange={setV} errors={errors} /></Modal>
}

function StructureForm({ structure, onClose }) {
  const db = useStore()
  const toast = useToast()
  const [v, setV] = useState(structure ? { ...structure } : { name: '', batchId: '', dueDate: ymd(new Date()), components: [{ label: 'Tuition fee', amount: 0 }] })
  const total = v.components.reduce((a, c) => a + +c.amount, 0)
  const save = async () => { if (!v.name || !v.batchId) return toast.error('Name and batch are required'); const data = { ...v, components: v.components.filter((c) => c.label).map((c) => ({ label: c.label, amount: +c.amount })) }; if (structure) await feeService.updateStructure(structure.id, data); else await feeService.createStructure(data); toast.success('Fee structure saved'); onClose() }
  return (
    <Modal open onClose={onClose} title={structure ? 'Edit fee structure' : 'Define fee structure'} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>Save</button></>}>
      <div className="grid gap-4 sm:grid-cols-2"><label className="sm:col-span-2"><span className="label">Name</span><input className="input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label><Select label="Assign to batch" value={v.batchId} onChange={(x) => setV({ ...v, batchId: x })} placeholder="Select…" options={db.batches.map((b) => ({ value: b.id, label: b.code }))} /><label><span className="label">Due date</span><input type="date" className="input" value={v.dueDate} onChange={(e) => setV({ ...v, dueDate: e.target.value })} /></label></div>
      <p className="label mt-5">Components</p>
      <div className="space-y-2">{v.components.map((c, i) => <div key={i} className="flex gap-2"><input className="input" aria-label="Component" value={c.label} onChange={(e) => setV({ ...v, components: v.components.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} /><input className="input w-40" type="number" aria-label="Amount" value={c.amount} onChange={(e) => setV({ ...v, components: v.components.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)) })} /><button className="btn-ghost" aria-label="Remove component" onClick={() => setV({ ...v, components: v.components.filter((_, j) => j !== i) })}><Trash2 size={15} /></button></div>)}</div>
      <div className="mt-3 flex items-center justify-between"><button className="btn-soft btn-sm" onClick={() => setV({ ...v, components: [...v.components, { label: '', amount: 0 }] })}><Plus size={14} /> Add component</button><p className="font-bold text-pine">Total {inr(total)}</p></div>
    </Modal>
  )
}

export default function Fees() {
  const db = useStore()
  const { can } = usePermissions()
  const M = maps(db)
  const fees = feeStatus(db)
  const [tab, setTab] = useState('Students')
  const [status, setStatus] = useState('')
  const [batch, setBatch] = useState('')
  const [pay, setPay] = useState(null)
  const [struct, setStruct] = useState(null)
  const collected = db.payments.reduce((a, p) => a + p.amount, 0)
  const outstanding = Object.values(fees).reduce((a, f) => a + f.balance, 0)
  const rows = db.students.filter((s) => (!status || fees[s.id].status === status) && (!batch || s.batchId === batch))
  return (
    <>
      <PageHeader title="Fees" subtitle="Fee structures, payments and collection. Transactions are simulated in this demo." actions={can('fees', 'create') && <button className="btn-primary" onClick={() => setPay({})}><Plus size={17} /> Record payment</button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={IndianRupee} value={inrShort(collected)} label="Collected" tone="green" />
        <StatCard icon={Wallet} value={inrShort(outstanding)} label="Outstanding" tone="pink" />
        <StatCard icon={Users} value={Object.values(fees).filter((f) => f.status === 'Paid').length} label="Fully paid" tone="blue" onClick={() => { setTab('Students'); setStatus('Paid') }} />
        <StatCard icon={CircleAlert} value={Object.values(fees).filter((f) => f.status !== 'Paid').length} label="Pending payment" tone="yellow" onClick={() => { setTab('Students'); setStatus('Unpaid') }} />
      </div>
      <Tabs tabs={['Students', 'Transactions', 'Structures', 'Collection']} value={tab} onChange={setTab} className="mb-5 w-fit" />
      {tab === 'Students' && <div className="card p-4 sm:p-5"><DataTable rows={rows} search={(s) => s.name + s.roll + s.studentId} searchPlaceholder="Search student"
        toolbar={<><Select className="w-40" value={batch} onChange={setBatch} placeholder="All batches" options={db.batches.map((b) => ({ value: b.id, label: b.code }))} /><Select className="w-36" value={status} onChange={setStatus} placeholder="Any status" options={['Paid', 'Partial', 'Unpaid']} /><button className="btn-ghost" onClick={() => downloadCsv('fee-status', rows, [{ label: 'Student ID', key: 'studentId' }, { label: 'Name', key: 'name' }, { label: 'Batch', value: (s) => M.batches[s.batchId]?.code }, { label: 'Due', value: (s) => fees[s.id].due }, { label: 'Paid', value: (s) => fees[s.id].paid }, { label: 'Balance', value: (s) => fees[s.id].balance }, { label: 'Status', value: (s) => fees[s.id].status }])}><Download size={16} /> CSV</button></>}
        columns={[{ key: 'name', label: 'Student', primary: true, render: (s) => <span className="font-semibold text-pine">{s.name}</span> }, { key: 'roll', label: 'Roll' }, { key: 'b', label: 'Batch', render: (s) => M.batches[s.batchId]?.code }, { key: 'due', label: 'Fee', sort: (s) => fees[s.id].due, render: (s) => inr(fees[s.id].due) }, { key: 'paid', label: 'Paid', sort: (s) => fees[s.id].paid, render: (s) => inr(fees[s.id].paid) }, { key: 'bal', label: 'Balance', sort: (s) => fees[s.id].balance, render: (s) => inr(fees[s.id].balance) }, { key: 'st', label: 'Status', render: (s) => <Badge>{fees[s.id].status}</Badge> }]}
        actions={can('fees', 'create') ? (s) => fees[s.id].balance > 0 && <button className="btn-primary btn-sm" onClick={() => setPay(s)}>Record payment</button> : undefined} /></div>}
      {tab === 'Transactions' && <div className="card p-4 sm:p-5"><DataTable rows={[...db.payments].sort((a, b) => (a.date < b.date ? 1 : -1))} search={(p) => p.receiptNo + M.students[p.studentId]?.name} searchPlaceholder="Receipt or student" toolbar={<button className="btn-ghost" onClick={() => downloadCsv('fee-transactions', db.payments, [{ label: 'Receipt', key: 'receiptNo' }, { label: 'Date', key: 'date' }, { label: 'Student', value: (p) => M.students[p.studentId]?.name }, { label: 'Amount', key: 'amount' }, { label: 'Method', key: 'method' }, { label: 'Note', key: 'note' }])}><Download size={16} /> CSV</button>}
        columns={[{ key: 'receiptNo', label: 'Receipt', primary: true }, { key: 'date', label: 'Date', render: (p) => fmtDate(p.date) }, { key: 's', label: 'Student', render: (p) => M.students[p.studentId]?.name ?? '—' }, { key: 'amount', label: 'Amount', render: (p) => inr(p.amount) }, { key: 'method', label: 'Method' }, { key: 'note', label: 'Note', mobile: false }]} /></div>}
      {tab === 'Structures' && <div className="grid gap-4 md:grid-cols-2">{db.feeStructures.map((f) => <Card key={f.id} title={f.name} subtitle={`${M.batches[f.batchId]?.code} · due ${fmtDate(f.dueDate)}`} action={can('fees', 'edit') && <button className="btn-ghost btn-sm" onClick={() => setStruct(f)}>Edit</button>}><ul className="divide-y divide-slate-100">{f.components.map((c) => <li key={c.label} className="flex justify-between py-2"><span>{c.label}</span><span className="font-semibold">{inr(c.amount)}</span></li>)}<li className="flex justify-between py-2 font-bold text-pine"><span>Total</span><span>{inr(f.components.reduce((a, c) => a + +c.amount, 0))}</span></li></ul></Card>)}{can('fees', 'create') && <button className="card grid min-h-40 place-items-center border-dashed text-pine hover:bg-slate-50" onClick={() => setStruct({})}><span className="inline-flex items-center gap-2 font-semibold"><Plus size={18} /> Define fee structure</span></button>}</div>}
      {tab === 'Collection' && <Card title="Collection report by batch" action={<button className="btn-ghost" onClick={() => downloadCsv('collection-report', db.batches.map((b) => { const l = db.students.filter((s) => s.batchId === b.id); return { batch: b.code, students: l.length, due: l.reduce((a, s) => a + fees[s.id].due, 0), paid: l.reduce((a, s) => a + fees[s.id].paid, 0), balance: l.reduce((a, s) => a + fees[s.id].balance, 0) } }))}><Download size={16} /> CSV</button>}>
        <DataTable rows={db.batches} columns={[{ key: 'code', label: 'Batch', primary: true }, { key: 'n', label: 'Students', render: (b) => db.students.filter((s) => s.batchId === b.id).length }, { key: 'due', label: 'Billed', render: (b) => inr(db.students.filter((s) => s.batchId === b.id).reduce((a, s) => a + fees[s.id].due, 0)) }, { key: 'paid', label: 'Collected', render: (b) => inr(db.students.filter((s) => s.batchId === b.id).reduce((a, s) => a + fees[s.id].paid, 0)) }, { key: 'bal', label: 'Outstanding', render: (b) => inr(db.students.filter((s) => s.batchId === b.id).reduce((a, s) => a + fees[s.id].balance, 0)) }]} />
      </Card>}
      {pay && <PaymentForm student={pay.id ? pay : null} onClose={() => setPay(null)} />}
      {struct && <StructureForm structure={struct.id ? struct : null} onClose={() => setStruct(null)} />}
    </>
  )
}
