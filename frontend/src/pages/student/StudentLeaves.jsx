import { Plus } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Badge from '../../components/common/Badge.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx'
import { ApplyLeaveModal } from '../shared/LeavesPage.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useStore } from '../../hooks/useStore.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { leaveService } from '../../services/leaveService.js'
import { maps } from '../../lib/selectors.js'
import { fmtDate, fmtDateTime } from '../../lib/utils.js'

export default function StudentLeaves() {
  const db = useStore()
  const toast = useToast()
  const { profile: s } = useAuth()
  const M = maps(db)
  const [apply, setApply] = useState(false)
  const [withdraw, setWithdraw] = useState(null)
  const [reply, setReply] = useState({})
  const list = db.leaves.filter((l) => l.applicantType === 'student' && l.applicantId === s.id).sort((a, b) => (a.appliedAt < b.appliedAt ? 1 : -1))
  return (
    <>
      <PageHeader title="Leave applications" subtitle="Apply for leave and follow its approval." actions={<button className="btn-primary" onClick={() => setApply(true)}><Plus size={17} /> Apply for leave</button>} />
      {!list.length ? <EmptyState title="No leave applications" action={<button className="btn-primary" onClick={() => setApply(true)}>Apply for leave</button>} /> : <div className="space-y-4">{list.map((l) => (
        <article key={l.id} className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-lg font-bold text-pine">{l.type} leave · {fmtDate(l.from)}{l.to !== l.from ? ` – ${fmtDate(l.to)}` : ''}</p><p className="text-sm text-slate-500">Applied {fmtDateTime(l.appliedAt)}{l.document ? ` · ${l.document}` : ''}</p></div>
            <Badge>{l.status}</Badge>
          </div>
          <p className="mt-3 text-slate-700">{l.reason}</p>
          {l.remarks.length > 0 && <ul className="mt-3 space-y-2">{l.remarks.map((r, i) => <li key={i} className="rounded-2xl bg-slate-50 p-3 text-sm"><p className="text-slate-700">{r.text}</p><p className="mt-1 text-xs text-slate-400">{r.name ?? M.faculty[r.by]?.name ?? 'Administration'} · {fmtDateTime(r.at)}</p></li>)}</ul>}
          {l.status === 'Info Requested' && <form className="mt-3 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!reply[l.id]) return; await leaveService.addRemark(l.id, reply[l.id]); setReply({ ...reply, [l.id]: '' }); toast.success('Reply sent — application is pending again') }}><input className="input" placeholder="Reply with the requested information" value={reply[l.id] ?? ''} onChange={(e) => setReply({ ...reply, [l.id]: e.target.value })} /><button className="btn-primary">Send</button></form>}
          {['Pending', 'Info Requested'].includes(l.status) && <button className="btn-ghost btn-sm mt-3 text-rose-600" onClick={() => setWithdraw(l)}>Withdraw application</button>}
        </article>
      ))}</div>}
      {apply && <ApplyLeaveModal applicantType="student" applicantId={s.id} onClose={() => setApply(false)} />}
      <ConfirmDialog open={!!withdraw} onClose={() => setWithdraw(null)} title="Withdraw this application?" message="Your faculty will no longer see it as pending." confirmLabel="Withdraw" danger onConfirm={async () => { await leaveService.withdraw(withdraw.id); toast.success('Application withdrawn'); setWithdraw(null) }} />
    </>
  )
}
