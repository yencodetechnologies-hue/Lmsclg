import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { usePortal } from '../../hooks/usePortal.js'
import { useStore } from '../../hooks/useStore.js'
import { visibleAnnouncements } from '../../lib/selectors.js'
import { fmtDate } from '../../lib/utils.js'

export function Banner({ a, className = '' }) {
  return a.bannerImage ? <img src={a.bannerImage} alt="" className={`w-full object-cover ${className}`} /> : <div className={`bg-gradient-to-br ${a.banner} ${className}`} />
}

export default function NewsPage() {
  const db = useStore()
  const { session, profile } = useAuth()
  const { to } = usePortal()
  const all = useMemo(() => visibleAnnouncements(db, session, profile), [db, session, profile])
  const cats = ['All', ...new Set(all.map((n) => n.category))]
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const list = all.filter((n) => (cat === 'All' || n.category === cat) && (n.title + n.body).toLowerCase().includes(q.toLowerCase()))
  const [lead, ...rest] = list
  return (
    <>
      <PageHeader eyebrow="Stay informed" title="News & announcements" subtitle="Updates for you from the college, departments and examination cell." />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {cats.map((c) => <button key={c} onClick={() => setCat(c)} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${cat === c ? 'bg-pine text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'}`}>{c}</button>)}
        </div>
        <SearchBar value={q} onChange={setQ} placeholder="Search news" className="sm:w-72" />
      </div>
      {!lead ? <EmptyState title="No news found" /> : (
        <div className="grid gap-5 lg:grid-cols-3">
          <Link to={to(`/news/${lead.id}`)} className="card group overflow-hidden lg:col-span-2 lg:row-span-2">
            <Banner a={lead} className="h-52 sm:h-72" />
            <div className="p-6"><span className="chip bg-pine-50 text-pine">{lead.category}</span><h2 className="mt-3 text-2xl font-bold tracking-tight text-pine group-hover:underline">{lead.title}</h2><p className="mt-2 line-clamp-3 text-slate-500">{lead.body}</p><p className="mt-4 text-sm text-slate-400">{fmtDate(lead.publishAt)}</p></div>
          </Link>
          {rest.map((n) => (
            <Link key={n.id} to={to(`/news/${n.id}`)} className="card group flex overflow-hidden transition hover:-translate-y-0.5">
              <Banner a={n} className="w-24 shrink-0 sm:w-28" />
              <div className="min-w-0 p-5"><span className="text-xs font-bold uppercase tracking-wide text-brand-700">{n.category}</span><h3 className="mt-1 font-bold leading-snug text-pine group-hover:underline">{n.title}</h3><p className="mt-2 text-xs text-slate-400">{fmtDate(n.publishAt)}</p></div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
