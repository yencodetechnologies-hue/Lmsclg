import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Modal from '../../components/common/Modal.jsx'
import Select from '../../components/common/Select.jsx'
import Badge from '../../components/common/Badge.jsx'
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { userService } from '../../services/userService.js'
import { ACTIONS, MODULES } from '../../data/permissions.js'

export default function Roles() {
  const db = useStore()
  const toast = useToast()
  const { can } = usePermissions()
  const [role, setRole] = useState('Faculty')
  const [form, setForm] = useState(null)
  const [del, setDel] = useState(false)
  const perms = db.permissions[role] ?? {}
  const locked = role === 'Super Admin' || !can('roles', 'edit')
  const meta = db.roles.find((r) => r.id === role)
  return (
    <>
      <PageHeader title="Roles & permissions" subtitle="Choose what each role can view, create, edit, delete, approve and export. These are front-end checks; the server must enforce them too."
        actions={can('roles', 'create') && <button className="btn-primary" onClick={() => setForm({ id: '', description: '', copyFrom: 'Faculty' })}><Plus size={17} /> Custom role</button>} />
      <div className="mb-5 flex flex-wrap gap-2">{db.roles.map((r) => <button key={r.id} onClick={() => setRole(r.id)} className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${role === r.id ? 'bg-pine text-white' : 'bg-white text-pine ring-1 ring-slate-200 hover:bg-slate-50'}`}>{r.id}{!r.system && ' ·'}{!r.system && <span className="ml-1 text-xs opacity-70">custom</span>}</button>)}</div>
      <div className="card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-lg font-bold text-pine">{role}</p><p className="text-sm text-slate-500">{meta?.description} · {db.users.filter((u) => u.role === role).length} users</p></div>{locked && role === 'Super Admin' && <Badge tone="slate">Always full access</Badge>}{meta && !meta.system && can('roles', 'delete') && <button className="btn-ghost text-rose-600" onClick={() => setDel(true)}><Trash2 size={15} /> Delete role</button>}</div>
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3 text-left">Module</th>{ACTIONS.map((a) => <th key={a} className="px-3 py-3 text-center">{a}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">{MODULES.map((m) => (
              <tr key={m}><td className="px-4 py-2.5 font-semibold capitalize text-pine">{m}</td>{ACTIONS.map((a) => { const on = perms[m]?.includes(a); return (
                <td key={a} className="px-3 py-2 text-center"><input type="checkbox" aria-label={`${role} ${m} ${a}`} checked={!!on} disabled={locked} onChange={async (e) => { await userService.setPermission(role, m, a, e.target.checked); toast.success(`${e.target.checked ? 'Granted' : 'Revoked'} ${m}.${a}`) }} className="h-4 w-4 accent-[#0b3a33]" /></td>
              ) })}</tr>
            ))}</tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">Department-level restriction: HOD and Faculty roles only see records in their assigned departments, batches and subjects.</p>
      </div>
      {form && <Modal open onClose={() => setForm(null)} title="Create custom role" size="sm" footer={<><button className="btn-ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" disabled={!form.id.trim()} onClick={async () => { try { await userService.createRole(form); toast.success('Role created'); setRole(form.id); setForm(null) } catch (e) { toast.error(e.message) } }}>Create</button></>}>
        <div className="space-y-4"><label className="block"><span className="label">Role name</span><input className="input" value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} placeholder="e.g. Exam Cell" /></label><label className="block"><span className="label">Description</span><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label><Select label="Copy permissions from" value={form.copyFrom} onChange={(x) => setForm({ ...form, copyFrom: x })} options={db.roles.map((r) => r.id)} /></div>
      </Modal>}
      <ConfirmDialog open={del} onClose={() => setDel(false)} danger title={`Delete role ${role}?`} message="Users with this role must be moved to another role first." confirmLabel="Delete" onConfirm={async () => { if (db.users.some((u) => u.role === role)) { toast.error('Move users out of this role first'); setDel(false); return } await userService.deleteRole(role); setRole('Faculty'); setDel(false); toast.success('Role deleted') }} />
    </>
  )
}
