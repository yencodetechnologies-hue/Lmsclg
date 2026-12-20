import { Check, Download, MessageSquareMore, Plus, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import Select from '../../components/common/Select.jsx'
import Badge from '../../components/common/Badge.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import Modal from '../../components/common/Modal.jsx'
import StatCard from '../../components/common/StatCard.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePortal } from '../../hooks/usePortal.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { leaveService } from '../../services/leaveService.js'
import { facultyScope, maps } from '../../lib/selectors.js'
import { downloadCsv, fmtDate, fmtDateTime } from '../../lib/utils.js'
import { CalendarCheck, CalendarClock, CalendarX, Hourglass } from 'lucide-react'

const days = (l) => Math.round((new Date(l.to) - new Date(l.from)) / 86400000) + 1

export function LeaveDetail({ leave, onClose, canDecide }) {
  const db = useStore()
  const toast = useToast()
  const M = maps(db)
  const [remark, setRemark] = useState('')
  const who = leave.applicantType === 'student' ? M.students[leave.applicantId] : M.faculty[leave.applicantId]
  const act = async (fn, msg) => { await fn(leave.id, remark); toast.success(msg); onClose() }
  const open = ['Pending', 'Info Requested'].includes(leave.status)
  return (
    <Drawer open onClose={onClose} title={`${leave.type} leave`} subtitle={`${who?.name} · ${leave.applicantType === 'student' ? `${who?.roll} · ${M.batches[who?.batchId]?.code}` : M.departments[who?.departmentId]?.name}`}
      footer={canDecide && open && <><button className="btn-ghost" onClick={() => act(leaveService.requestInfo, 'Asked for more information')} disabled={!remark.trim()}><MessageSquareMore size={16} /> Request info</button><button className="btn-ghost text-rose-600" onClick={() => act(leaveService.rejectLeave, 'Leave rejected')}><X size={16} /> Reject</button><button className="btn-primary" onClick={() => act(leaveService.approveLeave, 'Leave approved')}><Check size={16} /> Approve</button></>}>
      <div className="space-y-5 p-5">
        <div className="flex flex-wrap gap-2"><Badge>{leave.status}</Badge><Badge tone="slate">{days(leave)} day{days(leave) > 1 ? 's' : ''}</Badge></div>
        <dl className="grid grid-cols-2 gap-3 text-sm">{[['From', fmtDate(leave.from)], ['To', fmtDate(leave.to)], ['Applied', fmtDateTime(leave.appliedAt)], ['Document', leave.document ?? 'None']].map(([l, v]) => <div key={l} className="rounded-2xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">{l}</dt><dd className="mt-0.5 font-semibold text-pine">{v}</dd></div>)}</dl>
        <div><p className="label">Reason</p><p className="rounded-2xl bg-slate-50 p-4 text-slate-700">{leave.reason}</p></div>
        <div><p className="label">Remarks</p>{leave.remarks.length ? <ul className="space-y-2">{leave.remarks.map((r, i) => <li key={i} className="rounded-2xl border border-slate-100 p-3 text-sm"><p className="text-slate-700">{r.text}</p><p className="mt-1 text-xs text-slate-400">{r.name ?? M.faculty[r.by]?.name ?? 'Administrator'} · {fmtDateTime(r.at)}</p></li>)}</ul> : <p className="text-sm text-slate-500">No remarks yet.</p>}</div>
        {canDecide && <label className="block"><span className="label">Add a remark</span><textarea className="input min-h-20" value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="Optional for approve/reject, required to request information" /></label>}
        {canDecide && !open && <button className="btn-ghost" disabled={!remark.trim()} onClick={async () => { await leaveService.addRemark(leave.id, remark); setRemark(''); toast.success('Remark added') }}>Add remark</button>}
      </div>
    </Drawer>
  )
}

export function ApplyLeaveModal({ applicantType, applicantId, onClose }) {
  const db = useStore()
  const toast = useToast()
  const [v, setV] = useState({ type: 'Casual', from: new Date().toISOString().slice(0, 10), to: new Date().toISOString().slice(0, 10), reason: '', document: null })
  const [errors, setErrors] = useState({})
  const fields = [
    { name: 'type', label: 'Leave type', type: 'select', options: db.settings.leaveTypes, required: true },
    { name: 'from', label: 'From', type: 'date', required: true },
    { name: 'to', label: 'To', type: 'date', required: true, validate: (x, all) => (x < all.from ? 'End date cannot be before start date' : null) },
    { name: 'reason', label: 'Reason', type: 'textarea', required: true, span: 2 },
    { name: 'document', label: 'Supporting document (optional)', type: 'file', accept: '.pdf,image/*', span: 2 },
  ]
  const submit = async () => { const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return; try { await leaveService.applyLeave({ applicantType, applicantId, ...v, document: v.document?.name ?? null }); toast.success('Leave application submitted'); onClose() } catch (ex) { toast.error(ex.message) } }
  return <Modal open onClose={onClose} title="Apply for leave" footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={submit}>Submit application</button></>}><FormFields fields={fields} values={v} onChange={setV} errors={errors} /></Modal>
}

export default function LeavesPage({ scope }) {
  const db = useStore()
  const { profile } = usePortal()
  const { can } = usePermissions()
  const M = maps(db)
  const [tab, setTab] = useState('Pending')
  const [role, setRole] = useState(scope === 'admin' ? '' : 'student')
  const [batch, setBatch] = useState('')
  const [open, setOpen] = useState(null)
  const [apply, setApply] = useState(false)
  const sc = scope === 'faculty' ? facultyScope(db, profile.id) : null
  const base = useMemo(() => db.leaves.filter((l) => {
    if (scope === 'faculty') return role === 'mine' ? l.applicantType === 'faculty' && l.applicantId === profile.id : l.applicantType === 'student' && sc.studentIds.has(l.applicantId)
    return !role || l.applicantType === role
  }), [db.leaves, scope, role, profile, sc])
  const rows = base.filter((l) => (tab === 'All' || (tab === 'Pending' ? ['Pending', 'Info Requested'].includes(l.status) : l.status === tab)) && (!batch || l.batchId === batch)).sort((a, b) => (a.appliedAt < b.appliedAt ? 1 : -1))
  const who = (l) => (l.applicantType === 'student' ? M.students[l.applicantId] : M.faculty[l.applicantId])
  const canDecide = (l) => can('leaves', 'approve') && !(scope === 'faculty' && l.applicantType === 'faculty') && (scope === 'admin' || l.applicantType === 'student')
  const count = (s) => base.filter((l) => (s === 'Pending' ? ['Pending', 'Info Requested'].includes(l.status) : l.status === s)).length

  return (
    <>
      <PageHeader title={scope === 'faculty' ? 'Leave approval' : 'Leave management'} subtitle={scope === 'faculty' ? 'Student leave requests for the batches you teach, and your own leave.' : 'Faculty and student leave across the institution.'}
        actions={<>
          {can('leaves', 'export') && <button className="btn-ghost" onClick={() => downloadCsv('leave-records', rows, [{ label: 'ID', key: 'id' }, { label: 'Applicant', value: (l) => who(l)?.name }, { label: 'Role', key: 'applicantType' }, { label: 'Type', key: 'type' }, { label: 'From', key: 'from' }, { label: 'To', key: 'to' }, { label: 'Days', value: days }, { label: 'Reason', key: 'reason' }, { label: 'Status', key: 'status' }, { label: 'Remarks', value: (l) => l.remarks.map((r) => r.text).join(' | ') }])}><Download size={16} /> Export</button>}
          {scope === 'faculty' && <button className="btn-primary" onClick={() => setApply(true)}><Plus size={16} /> Apply for my leave</button>}
        </>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Hourglass} value={count('Pending')} label="Pending" tone="yellow" onClick={() => setTab('Pending')} />
        <StatCard icon={CalendarCheck} value={count('Approved')} label="Approved" tone="green" onClick={() => setTab('Approved')} />
        <StatCard icon={CalendarX} value={count('Rejected')} label="Rejected" tone="pink" onClick={() => setTab('Rejected')} />
        <StatCard icon={CalendarClock} value={base.length} label="All applications" tone="blue" onClick={() => setTab('All')} />
      </div>
      <div className="card p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
          <Tabs tabs={['Pending', 'Approved', 'Rejected', 'Cancelled', 'All'].map((t) => ({ key: t, label: t, count: t === 'All' ? base.length : count(t) }))} value={tab} onChange={setTab} />
          <div className="flex flex-wrap gap-2 lg:ml-auto">
            {scope === 'admin' ? <Select className="w-40" value={role} onChange={setRole} placeholder="All roles" options={[{ value: 'student', label: 'Students' }, { value: 'faculty', label: 'Faculty' }]} /> : <Tabs tabs={[{ key: 'student', label: 'Student requests' }, { key: 'mine', label: 'My leave' }]} value={role} onChange={setRole} />}
            {role !== 'faculty' && role !== 'mine' && <Select className="w-40" value={batch} onChange={setBatch} placeholder="All batches" options={(sc ? db.batches.filter((b) => sc.batchIds.includes(b.id)) : db.batches).map((b) => ({ value: b.id, label: b.code }))} />}
          </div>
        </div>
        <DataTable rows={rows} search={(l) => `${who(l)?.name} ${who(l)?.roll ?? ''} ${l.reason} ${l.type}`} searchPlaceholder="Search applicant or reason" onRowClick={setOpen}
          columns={[
            { key: 'who', label: 'Applicant', primary: true, sort: (l) => who(l)?.name, render: (l) => <span><span className="block font-semibold text-pine">{who(l)?.name}</span><span className="block text-xs text-slate-500">{l.applicantType === 'student' ? `${who(l)?.roll} · ${M.batches[l.batchId]?.code}` : `Faculty · ${M.departments[who(l)?.departmentId]?.code}`}</span></span> },
            { key: 'type', label: 'Type' },
            { key: 'from', label: 'Dates', render: (l) => `${fmtDate(l.from, { day: 'numeric', month: 'short' })}${l.to !== l.from ? ' – ' + fmtDate(l.to, { day: 'numeric', month: 'short' }) : ''}` },
            { key: 'days', label: 'Days', sort: days, render: days },
            { key: 'reason', label: 'Reason', className: 'max-w-xs truncate', mobile: false },
            { key: 'status', label: 'Status', render: (l) => <Badge>{l.status}</Badge> },
          ]}
          actions={(l) => canDecide(l) && ['Pending', 'Info Requested'].includes(l.status) ? <QuickDecide leave={l} /> : <button className="btn-ghost btn-sm" onClick={() => setOpen(l)}>View</button>} />
      </div>
      {open && <LeaveDetail leave={db.leaves.find((x) => x.id === open.id)} canDecide={canDecide(open)} onClose={() => setOpen(null)} />}
      {apply && <ApplyLeaveModal applicantType="faculty" applicantId={profile.id} onClose={() => setApply(false)} />}
    </>
  )
}

function QuickDecide({ leave }) {
  const toast = useToast()
  return <>
    <button className="btn-ghost btn-sm text-rose-600" onClick={async () => { await leaveService.rejectLeave(leave.id, ''); toast.success('Leave rejected') }}><X size={14} /> Reject</button>
    <button className="btn-primary btn-sm" onClick={async () => { await leaveService.approveLeave(leave.id, ''); toast.success('Leave approved — applicant notified') }}><Check size={14} /> Approve</button>
  </>
}
