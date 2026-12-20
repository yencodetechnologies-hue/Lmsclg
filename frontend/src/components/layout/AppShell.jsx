import { ArrowLeft, LayoutGrid, Menu, MessageSquareText, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useStore } from '../../hooks/useStore.js'
import NotificationsMenu from './NotificationsMenu.jsx'
import UserMenu from './UserMenu.jsx'
import { ADMIN_MOBILE, ADMIN_NAV, FACULTY_MOBILE, FACULTY_TABS, STUDENT_MOBILE, STUDENT_TABS } from './navConfig.js'

function Logo({ to }) {
  return (
    <Link to={to} className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-pine text-white"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" /></svg></span>
      <span className="leading-tight"><span className="block text-[16px] font-bold text-pine">KIMS</span><span className="block text-[11px] font-medium text-slate-500">Methodder</span></span>
    </Link>
  )
}

function Sidebar({ onNavigate }) {
  const { can } = usePermissions()
  return (
    <nav aria-label="Admin navigation" className="flex h-full flex-col gap-5 overflow-y-auto px-3 pb-6 pt-4">
      {ADMIN_NAV.map((g) => {
        const items = g.items.filter((i) => can(i.module))
        if (!items.length) return null
        return (
          <div key={g.group}>
            <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">{g.group}</p>
            <ul className="space-y-0.5">
              {items.map(({ to, label, icon: I }) => (
                <li key={to}><NavLink to={to} onClick={onNavigate} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition ${isActive ? 'bg-pine text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-pine'}`}><I size={18} />{label}</NavLink></li>
              ))}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}

function PillTabs({ tabs }) {
  return (
    <nav aria-label="Primary" className="hidden items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1 md:flex">
      {tabs.map(({ to, label }) => (
        <NavLink key={to} to={to} className={({ isActive }) => `relative rounded-xl px-5 py-2 text-[16px] font-medium transition ${isActive ? 'bg-pine font-semibold text-white' : 'text-pine hover:bg-slate-100'}`}>
          {({ isActive }) => <>{label}{isActive && <span className="absolute -bottom-[7px] left-1/2 h-0 w-0 -translate-x-1/2 border-x-[6px] border-t-[7px] border-x-transparent border-t-pine" />}</>}
        </NavLink>
      ))}
    </nav>
  )
}

function MobileNav({ items }) {
  return (
    <nav aria-label="Mobile" className="no-print fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-lg backdrop-blur-xl md:hidden">
      {items.map(({ to, label, icon: I }) => (
        <NavLink key={to} to={to} className={({ isActive }) => `flex flex-col items-center gap-0.5 rounded-xl py-2 text-[11px] font-semibold transition ${isActive ? 'bg-pine-50 text-pine' : 'text-slate-500'}`}><I size={20} />{label}</NavLink>
      ))}
    </nav>
  )
}

const TITLES = {
  dashboard: 'Dashboard', profile: 'My Profile', news: 'News', learnings: 'Learnings', apps: 'All apps', messages: 'Messages', schedule: 'Schedule', students: 'Students', attendance: 'Attendance',
  leaves: 'Leaves', courses: 'Courses', chapters: 'Chapters', examinations: 'Examinations', assignments: 'Assignments', reports: 'Reports', calendar: 'Calendar', timetable: 'Timetable', learning: 'Learning', results: 'Results',
  faculty: 'Faculty', departments: 'Departments', subjects: 'Subjects & batches', fees: 'Fees', announcements: 'Announcements', users: 'Users', roles: 'Roles & permissions', 'activity-logs': 'Activity logs', settings: 'Settings', notifications: 'Notifications',
}

export default function AppShell({ portal }) {
  const { session, profile } = useAuth()
  const db = useStore()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [drawer, setDrawer] = useState(false)
  const parts = pathname.split('/').filter(Boolean)
  const section = portal === 'faculty' ? parts[0] : parts[1]
  const title = TITLES[section] ?? 'KIMS'
  const isHome = section === 'dashboard'
  const base = portal === 'faculty' ? '' : `/${portal}`
  const unreadMsgs = useMemo(() => db.conversations.filter((c) => c.participants.includes(session.userId) && c.messages.length && c.messages.at(-1).from !== session.userId && c.lastRead?.[session.userId] !== c.messages.at(-1).at).length, [db.conversations, session.userId])

  useEffect(() => { window.scrollTo({ top: 0 }); document.title = `${title} · KIMS Methodder`; setDrawer(false) }, [pathname, title])

  const cap = (w = '') => w.charAt(0) + w.slice(1).toLowerCase()
  const welcome = portal === 'student' ? `Welcome, ${cap(profile?.name?.split(' ')[0])}` : portal === 'faculty' ? `Welcome ${[profile?.title, profile?.firstName].filter(Boolean).join(' ')}!` : `${db.settings.institution}`

  return (
    <div className="min-h-screen bg-slate-50">
      {portal === 'admin' && (
        <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white lg:block">
          <div className="flex h-[72px] items-center px-5"><Logo to="/admin/dashboard" /></div>
          <div className="h-[calc(100%-72px)]"><Sidebar /></div>
        </aside>
      )}
      <div className={portal === 'admin' ? 'lg:pl-64' : ''}>
        <header className="no-print sticky top-0 z-40 bg-slate-50/85 backdrop-blur-xl">
          <div className={`mx-auto flex h-[72px] items-center gap-2 px-4 sm:px-6 ${portal === 'admin' ? '' : 'max-w-[1760px]'}`}>
            {portal === 'admin' && <button className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-pine hover:bg-slate-200/60 lg:hidden" aria-label="Open menu" onClick={() => setDrawer(true)}><Menu size={20} /></button>}
            {isHome ? (
              <p className="min-w-0 flex-1 truncate text-[17px] font-semibold text-pine" title={welcome}>
                {portal === 'admin' ? <><span className="sm:hidden">Dashboard</span><span className="hidden sm:inline">{welcome}</span></> : welcome}
              </p>
            ) : (
              <>
                <button onClick={() => navigate(-1)} aria-label="Go back" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-600 transition hover:bg-slate-200/60"><ArrowLeft size={20} /></button>
                <span className="min-w-0 flex-1 truncate text-[17px] font-bold text-pine">{title}</span>
              </>
            )}
            {portal === 'faculty' && <div className="ml-auto hidden md:block"><PillTabs tabs={FACULTY_TABS} /></div>}
            {portal === 'student' && <div className="ml-auto hidden md:block"><PillTabs tabs={STUDENT_TABS} /></div>}
            <div className={`flex shrink-0 items-center gap-1 ${portal === 'admin' ? 'ml-auto' : 'ml-auto md:ml-3'}`}>
              {db.settings.demoMode && <span className="mr-1 hidden rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800 xl:inline">DEMO · {session.role}</span>}
              <NavLink to={`${base}/apps`} className={({ isActive }) => `mr-1.5 hidden items-center gap-2.5 rounded-2xl border-2 bg-white py-1.5 pl-1.5 pr-4 text-[15px] font-semibold text-pine shadow-[0_6px_18px_-8px_rgba(11,58,51,.25)] transition hover:-translate-y-0.5 sm:inline-flex ${isActive ? 'border-brand-500' : 'border-brand-200'}`}>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-pine text-white"><LayoutGrid size={16} /></span> All apps
              </NavLink>
              <Link to={`${base}/messages`} aria-label={`Messages${unreadMsgs ? `, ${unreadMsgs} unread` : ''}`} className="relative grid h-11 w-11 place-items-center rounded-xl text-pine transition hover:bg-slate-200/60">
                <MessageSquareText size={20} />
                {unreadMsgs > 0 && <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-pine px-1 text-[10px] font-bold text-white">{unreadMsgs}</span>}
              </Link>
              <NotificationsMenu />
              <UserMenu />
            </div>
          </div>
        </header>
        <main key={pathname} className={`animate-fade-up mx-auto px-4 pb-28 pt-3 sm:px-6 md:pb-16 ${portal === 'admin' ? 'max-w-[1600px] lg:px-8' : 'max-w-[1760px] md:px-10'}`}>
          <Outlet />
        </main>
      </div>
      <MobileNav items={portal === 'admin' ? ADMIN_MOBILE : portal === 'faculty' ? FACULTY_MOBILE : STUDENT_MOBILE} />
      {drawer && createPortal(
        <div className="fixed inset-0 z-[70] bg-pine/30 lg:hidden" onMouseDown={() => setDrawer(false)}>
          <div className="animate-slide-in h-full w-72 bg-white shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
            <div className="flex h-[72px] items-center justify-between px-5"><Logo to="/admin/dashboard" /><button aria-label="Close menu" onClick={() => setDrawer(false)} className="grid h-9 w-9 place-items-center rounded-xl hover:bg-slate-100"><X size={18} /></button></div>
            <div className="h-[calc(100%-72px)]"><Sidebar onNavigate={() => setDrawer(false)} /></div>
          </div>
        </div>, document.body)}
    </div>
  )
}
