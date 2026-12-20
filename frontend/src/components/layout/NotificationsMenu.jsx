import { Bell, CheckCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNotifications } from '../../hooks/useNotifications.js'
import { useAuth } from '../../hooks/useAuth.js'
import { portalFor } from '../../data/permissions.js'
import { fmtDateTime } from '../../lib/utils.js'

// Notification links are stored portal-neutral; map them to the viewer's portal
const ADMIN_MAP = { '/schedule': '/admin/timetable', '/news': '/admin/announcements', '/profile': '/admin/dashboard', '/assignments': '/admin/dashboard', '/examinations': '/admin/examinations', '/results': '/admin/results' }
const STUDENT_MAP = { '/schedule': '/student/timetable', '/profile': '/student/profile' }
export function resolveLink(link, role) {
  if (!link) return null
  const p = portalFor(role)
  const base = link.replace(/^\/(student|admin)(?=\/)/, '')
  if (p === 'student') return link.startsWith('/student/') ? link : STUDENT_MAP[base] ?? `/student${base}`
  if (p === 'admin') return link.startsWith('/admin/') ? link : base.startsWith('/news/') ? '/admin/announcements' : ADMIN_MAP[base] ?? `/admin${base}`
  return base.startsWith('/student') ? '/dashboard' : base
}

export default function NotificationsMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const nav = useNavigate()
  const { session } = useAuth()
  const { items, unread, markRead, markAllRead, isRead } = useNotifications()
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [])
  return (
    <div className="relative" ref={ref}>
      <button aria-label={`Notifications${unread.length ? `, ${unread.length} unread` : ''}`} aria-expanded={open} onClick={() => setOpen((v) => !v)} className="relative grid h-11 w-11 place-items-center rounded-xl text-pine transition hover:bg-slate-200/60">
        <Bell size={21} />
        {unread.length > 0 && <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-slate-50">{unread.length > 9 ? '9+' : unread.length}</span>}
      </button>
      {open && (
        <div className="animate-fade-up absolute right-0 z-[60] mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl max-sm:fixed max-sm:inset-x-4 max-sm:right-auto max-sm:top-[76px] max-sm:mt-0 max-sm:w-auto">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="font-bold text-pine">Notifications</p>
            {unread.length > 0 && <button onClick={markAllRead} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"><CheckCheck size={14} /> Mark all read</button>}
          </div>
          {!items.length ? <p className="p-6 text-center text-sm text-slate-500">You're all caught up.</p> : (
            <ul className="max-h-96 divide-y divide-slate-100 overflow-auto">
              {items.slice(0, 30).map((n) => (
                <li key={n.id}>
                  <button onClick={() => { markRead(n.id); setOpen(false); const to = resolveLink(n.link, session.role); if (to) nav(to) }} className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${isRead(n) ? '' : 'bg-brand-50/60'}`}>
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isRead(n) ? 'bg-slate-300' : 'bg-brand-500'}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-pine">{n.title}</span>
                      <span className="block text-sm text-slate-500">{n.text}</span>
                      <span className="mt-0.5 block text-xs text-slate-400">{fmtDateTime(n.at)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
