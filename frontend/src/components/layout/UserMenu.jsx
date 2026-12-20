import { KeyRound, LogOut, RefreshCw, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../common/Avatar.jsx'
import Dropdown from '../common/Dropdown.jsx'
import Modal from '../common/Modal.jsx'
import Input from '../common/Input.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useStore } from '../../hooks/useStore.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { authService } from '../../services/authService.js'
import { DEMO_PASSWORDS } from '../../data/index.js'
import { portalFor } from '../../data/permissions.js'

const DEMO = [
  { label: 'Super Admin', email: 'admin@kims.edu', password: DEMO_PASSWORDS.admin },
  { label: 'Faculty', email: 'faculty@kims.edu', password: DEMO_PASSWORDS.faculty },
  { label: 'Student', email: 'student@kims.edu', password: DEMO_PASSWORDS.student },
]

export default function UserMenu() {
  const { session, profile, logout, login } = useAuth()
  const db = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [pw, setPw] = useState(null)
  const portal = portalFor(session.role)
  const switchTo = async (d) => { const r = await login(d.email, d.password, true); toast.info(`Switched to ${d.label} demo account`); nav(r.home) }
  const savePw = async () => {
    try { await authService.changePassword(session.userId, pw.current, pw.next); toast.success('Password changed'); setPw(null) } catch (e) { toast.error(e.message) }
  }
  return (
    <>
      <Dropdown label="Account menu" trigger={<span className="ml-1 cursor-pointer rounded-2xl ring-emerald-200 transition hover:ring-4"><Avatar name={session.name} photo={profile?.photo} size="md" className="bg-gradient-to-br from-emerald-300 to-teal-600" /></span>}
        items={[
          portal !== 'admin' && { label: 'My profile', icon: UserRound, onClick: () => nav(portal === 'student' ? '/student/profile' : '/profile') },
          { label: 'Change password', icon: KeyRound, onClick: () => setPw({ current: '', next: '' }) },
          ...(db.settings.demoMode ? DEMO.filter((d) => d.label !== session.role && !(d.label === 'Faculty' && portal === 'faculty' && session.refId === 'F001')).map((d) => ({ label: `Demo: switch to ${d.label}`, icon: RefreshCw, onClick: () => switchTo(d) })) : []),
          { label: 'Sign out', icon: LogOut, danger: true, onClick: () => { logout(); nav('/login') } },
        ]} />
      <Modal open={!!pw} onClose={() => setPw(null)} title="Change password" size="sm" footer={<><button className="btn-ghost" onClick={() => setPw(null)}>Cancel</button><button className="btn-primary" onClick={savePw}>Update password</button></>}>
        {pw && <div className="space-y-4"><Input label="Current password" type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" /><Input label="New password" type="password" hint="At least 8 characters" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" /></div>}
      </Modal>
    </>
  )
}
