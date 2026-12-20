import { Award, Stethoscope } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import Ring from '../../components/common/Ring.jsx'
import Badge from '../../components/common/Badge.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useStore } from '../../hooks/useStore.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { learningStats, maps } from '../../lib/selectors.js'
import { hm } from '../../lib/utils.js'

export function myCourseProgress(db, s, c) {
  const prog = db.progress[s.id] ?? {}
  const mats = db.materials.filter((m) => m.courseId === c.id && (!m.batchIds?.length || m.batchIds.includes(s.batchId)))
  const done = mats.filter((m) => prog[m.id] && !prog[m.id].timeOnly).length
  const minutes = Object.entries(prog).filter(([k]) => mats.some((m) => k === m.id || k.startsWith(`time:${m.id}:`))).reduce((a, [, v]) => a + (v.minutes ?? 0), 0)
  const p = mats.length ? Math.round((done / mats.length) * 100) : 0
  return { mats, done, pct: p, minutes, status: p >= 100 ? 'Completed' : done ? 'In Progress' : 'Not Started' }
}

export default function StudentLearning() {
  const db = useStore()
  const toast = useToast()
  const { profile: s } = useAuth()
  const M = maps(db)
  const L = learningStats(db)[s.id]
  const [tab, setTab] = useState('All')
  const courses = db.courses.filter((c) => c.batchIds.includes(s.batchId) && c.status === 'Active').map((c) => ({ ...c, p: myCourseProgress(db, s, c) }))
  const list = courses.filter((c) => tab === 'All' || c.p.status === tab)
  const certs = courses.filter((c) => c.p.status === 'Completed')
  return (
    <>
      <PageHeader title="Learning" subtitle={`${L.done} of ${L.total} materials completed · ${hm(L.minutes)} spent learning`} />
      <div className="mb-5 grid grid-cols-3 gap-3">{[['Enrolled courses', courses.length], ['Completion', `${L.pct}%`], ['Certificates', certs.length]].map(([l, v]) => <div key={l} className="card p-4"><p className="text-2xl font-bold text-pine">{v}</p><p className="text-sm text-slate-500">{l}</p></div>)}</div>
      <Tabs tabs={['All', 'In Progress', 'Not Started', 'Completed'].map((t) => ({ key: t, label: t, count: t === 'All' ? courses.length : courses.filter((c) => c.p.status === t).length }))} value={tab} onChange={setTab} className="mb-5 w-fit" />
      {!list.length ? <EmptyState title="No courses here" /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map((c) => (
          <Link key={c.id} to={`/student/learning/${c.id}`} className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-emerald-200">
            <div className="flex items-start justify-between gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-white"><Stethoscope size={22} /></span><Ring value={c.p.pct} size={56} /></div>
            <h3 className="mt-3 text-lg font-bold leading-snug text-pine group-hover:underline">{c.name}</h3>
            <p className="mt-1 text-sm text-slate-500">{M.faculty[c.facultyId]?.name} · {db.chapters.filter((x) => x.courseId === c.id).length} chapters</p>
            <div className="mt-auto flex items-center justify-between pt-4"><Badge>{c.p.status}</Badge><span className="text-sm text-slate-500">{c.p.done}/{c.p.mats.length} · {hm(c.p.minutes)}</span></div>
          </Link>
        ))}</div>
      )}
      {certs.length > 0 && <section className="mt-8"><h2 className="mb-3 text-lg font-bold text-pine">Certificates</h2><div className="grid gap-3 sm:grid-cols-2">{certs.map((c) => <button key={c.id} onClick={() => toast.success(`Certificate of completion — ${c.name}`)} className="card flex items-center gap-3 p-4 text-left hover:border-emerald-200"><Award className="text-amber-500" /><span className="font-semibold text-pine">{c.name}</span></button>)}</div></section>}
    </>
  )
}
