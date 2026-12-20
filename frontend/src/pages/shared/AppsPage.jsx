import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import { APPS } from '../../components/layout/navConfig.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { usePortal } from '../../hooks/usePortal.js'

const tint = { Workspace: 'bg-brand-50 text-brand-700', Academic: 'bg-sky-50 text-sky-700', Admin: 'bg-indigo-50 text-indigo-600' }

export default function AppsPage() {
  const { portal } = usePortal()
  const { can } = usePermissions()
  const [q, setQ] = useState('')
  const list = APPS.filter((a) => a.paths[portal] && (!a.module || can(a.module)) && (a.name + a.desc).toLowerCase().includes(q.toLowerCase()))
  const groups = [...new Set(list.map((a) => a.group))]
  return (
    <>
      <PageHeader eyebrow="Launcher" title="All apps" subtitle="Everything you can open with your role." actions={<SearchBar value={q} onChange={setQ} placeholder="Search apps" className="w-full sm:w-72" />} />
      {!groups.length && <EmptyState title="No apps found" text="Try a different search." />}
      {groups.map((g) => (
        <section key={g} className="mb-8">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">{g}</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {list.filter((a) => a.group === g).map((a) => { const I = a.icon; return (
              <Link key={a.name} to={a.paths[portal]} className="card group p-5 transition hover:-translate-y-1 hover:border-emerald-200">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl transition group-hover:scale-110 ${tint[g]}`}><I size={22} /></span>
                <p className="mt-4 font-bold text-pine">{a.name}</p><p className="text-sm text-slate-500">{a.desc}</p>
              </Link>
            ) })}
          </div>
        </section>
      ))}
    </>
  )
}
