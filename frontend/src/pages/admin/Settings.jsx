import { Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Card from '../../components/common/Card.jsx'
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { academicService } from '../../services/academicService.js'
import { useNavigate } from 'react-router-dom'
import { API_BASE_URL, USE_API } from '../../config/api.js'

export default function Settings() {
  const db = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const { logout } = useAuth()
  const { can } = usePermissions()
  const [v, setV] = useState({ institution: db.settings.institution, academicYear: db.settings.academicYear, attendanceThreshold: db.settings.attendanceThreshold, demoMode: db.settings.demoMode })
  const [phases, setPhases] = useState(db.settings.phases)
  const [types, setTypes] = useState(db.settings.leaveTypes.join(', '))
  const [reset, setReset] = useState(false)
  const edit = can('settings', 'edit')
  const save = async () => { if (v.attendanceThreshold < 0 || v.attendanceThreshold > 100) return toast.error('Threshold must be 0–100'); await academicService.updateSettings({ ...v, attendanceThreshold: +v.attendanceThreshold, phases: phases.filter(Boolean), leaveTypes: types.split(',').map((x) => x.trim()).filter(Boolean) }); toast.success('Settings saved') }
  return (
    <>
      <PageHeader title="Settings" subtitle="Institution details, attendance eligibility and academic structure." actions={edit && <button className="btn-primary" onClick={save}>Save settings</button>} />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Institution">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2"><span className="label">Institution name</span><input className="input" disabled={!edit} value={v.institution} onChange={(e) => setV({ ...v, institution: e.target.value })} /></label>
            <label><span className="label">Academic year</span><input className="input" disabled={!edit} value={v.academicYear} onChange={(e) => setV({ ...v, academicYear: e.target.value })} /></label>
            <label><span className="label">Attendance eligibility (%)</span><input type="number" min="0" max="100" className="input" disabled={!edit} value={v.attendanceThreshold} onChange={(e) => setV({ ...v, attendanceThreshold: e.target.value })} /></label>
            <label className="sm:col-span-2"><span className="label">Leave types</span><input className="input" disabled={!edit} value={types} onChange={(e) => setTypes(e.target.value)} /></label>
            <label className="flex items-center gap-2.5 sm:col-span-2"><input type="checkbox" disabled={!edit} checked={v.demoMode} onChange={(e) => setV({ ...v, demoMode: e.target.checked })} /> Demo mode — show demo accounts on the sign-in page and the role switcher</label>
          </div>
        </Card>
        <Card title="Academic structure" subtitle="MBBS phases used by batches, subjects and courses">
          <ul className="space-y-2">{phases.map((p, i) => <li key={i} className="flex gap-2"><input className="input" aria-label={`Phase ${i + 1}`} disabled={!edit} value={p} onChange={(e) => setPhases(phases.map((x, j) => (j === i ? e.target.value : x)))} />{edit && <button className="btn-ghost" aria-label="Remove phase" disabled={db.batches.some((b) => b.phase === p) || db.subjects.some((s) => s.phase === p)} title="Phases in use cannot be removed" onClick={() => setPhases(phases.filter((_, j) => j !== i))}><Trash2 size={15} /></button>}</li>)}</ul>
          {edit && <button className="btn-soft btn-sm mt-3" onClick={() => setPhases([...phases, ''])}><Plus size={14} /> Add phase</button>}
          <p className="mt-3 text-xs text-slate-500">Renaming a phase here does not rename it on existing batches and subjects — edit those in Subjects & batches.</p>
        </Card>
        <Card title="Backend connection">
          {USE_API ? <p className="text-sm text-slate-600">Connected to the Express + MongoDB backend at <code className="rounded bg-slate-100 px-1">{API_BASE_URL}</code>. Every change is checked against your role and saved on the server.</p>
            : <><p className="text-sm text-slate-600">This build runs on demo data stored in your browser. To use the Express + MongoDB backend, set <code className="rounded bg-slate-100 px-1">VITE_API_BASE_URL</code> in <code className="rounded bg-slate-100 px-1">frontend/.env</code> and restart. See README.</p><p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Demo sign-in is not secure — use the backend for real data.</p></>}
        </Card>
        {can('settings', 'delete') && <Card title="Demo data"><p className="text-sm text-slate-600">Restore all 456 students, 30 faculty and every other demo record to their original state. Your changes in this browser will be lost and everyone is signed out.</p><button className="btn-danger mt-4" onClick={() => setReset(true)}><RotateCcw size={16} /> Reset demo data</button></Card>}
      </div>
      <ConfirmDialog open={reset} onClose={() => setReset(false)} danger title="Reset all demo data?" message="Every change made in this browser will be discarded and you will be signed out." confirmLabel="Reset" onConfirm={async () => { try { await academicService.resetDemoData(); logout(); toast.success('Demo data restored'); nav('/login') } catch (e) { toast.error(e.message) } }} />
    </>
  )
}
