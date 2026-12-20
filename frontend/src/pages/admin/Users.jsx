import { KeyRound, Plus, UserCheck, UserX } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Select from '../../components/common/Select.jsx'
import Badge from '../../components/common/Badge.jsx'
import Modal from '../../components/common/Modal.jsx'
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { useStore } from '../../hooks/useStore.js'
import { useAuth } from '../../hooks/useAuth.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { userService } from '../../services/userService.js'
import { fmtDateTime } from '../../lib/utils.js'

export default function Users() {
  const db = useStore()
  const toast = useToast()
  const { session } = useAuth()
  const { can } = usePermissions()
  const [role, setRole] = useState('')
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [reset, setReset] = useState(null)
  const rows = db.users.filter((u) => !role || u.role === role)
  const fields = [{ name: 'name', label: 'Name', required: true }, { name: 'email', label: 'Email', type: 'email', required: true }, { name: 'role', label: 'Role', type: 'select', required: true, options: db.roles.filter((r) => !['Student', 'Faculty', 'HOD'].includes(r.id)).map((r) => r.id) }, { name: 'password', label: 'Initial password', hint: 'Leave blank for Welcome@123' }]
  const save = async () => { const e = validate(fields, form); setErrors(e); if (Object.keys(e).length) return; try { await userService.createStaffUser(form); toast.success('User created'); setForm(null) } catch (ex) { toast.error(ex.message) } }
  return (
    <>
      <PageHeader title="Users" subtitle="Sign-in accounts for staff, faculty and students. Change roles here; permissions are set per role." actions={can('users', 'create') && <button className="btn-primary" onClick={() => { setErrors({}); setForm({ role: 'Admin' }) }}><Plus size={17} /> Add staff user</button>} />
      <div className="card p-4 sm:p-5"><DataTable rows={rows} search={(u) => u.name + u.email} searchPlaceholder="Search name or email" pageSize={20} toolbar={<Select className="w-48" value={role} onChange={setRole} placeholder="All roles" options={db.roles.map((r) => r.id)} />} columns={[
        { key: 'name', label: 'Name', primary: true, render: (u) => <span className="font-semibold text-pine">{u.name}</span> }, { key: 'email', label: 'Email' },
        { key: 'role', label: 'Role', render: (u) => (can('users', 'edit') && u.id !== session.userId && u.refType !== 'student' ? <select className="input py-1 text-sm" aria-label={`Role for ${u.name}`} value={u.role} onChange={async (e) => { await userService.updateUser(u.id, { role: e.target.value }); toast.success(`${u.name} is now ${e.target.value}`) }}>{db.roles.filter((r) => r.id !== 'Student' && (u.refType === 'faculty' ? ['Faculty', 'HOD'].includes(r.id) || !r.system : u.refType !== 'faculty' && !['Faculty', 'HOD'].includes(r.id))).map((r) => <option key={r.id}>{r.id}</option>)}</select> : u.role) },
        { key: 'lastLogin', label: 'Last sign-in', render: (u) => (u.lastLogin ? fmtDateTime(u.lastLogin) : '—'), mobile: false }, { key: 'status', label: 'Status', render: (u) => <Badge>{u.status}</Badge> },
      ]} actions={can('users', 'edit') ? (u) => u.id !== session.userId && <><button className="btn-ghost btn-sm" onClick={() => setReset(u)} aria-label={`Reset password for ${u.name}`}><KeyRound size={14} /></button><button className="btn-ghost btn-sm" onClick={async () => { await userService.updateUser(u.id, { status: u.status === 'Active' ? 'Inactive' : 'Active' }); toast.success(u.status === 'Active' ? 'Account disabled' : 'Account enabled') }}>{u.status === 'Active' ? <><UserX size={14} /> Disable</> : <><UserCheck size={14} /> Enable</>}</button></> : undefined} /></div>
      {form && <Modal open onClose={() => setForm(null)} title="Add staff user" footer={<><button className="btn-ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" onClick={save}>Create user</button></>}><FormFields fields={fields} values={form} onChange={setForm} errors={errors} /></Modal>}
      <ConfirmDialog open={!!reset} onClose={() => setReset(null)} title="Reset password?" message={<>The password for <b>{reset?.email}</b> will be set to <code>Welcome@123</code>. Share it securely.</>} confirmLabel="Reset" onConfirm={async () => { await userService.resetPassword(reset.id); toast.success('Password reset to Welcome@123'); setReset(null) }} />
    </>
  )
}
