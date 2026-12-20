import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { usePortal } from '../../hooks/usePortal.js'
import { useStore } from '../../hooks/useStore.js'
import { visibleAnnouncements } from '../../lib/selectors.js'
import { fmtDate } from '../../lib/utils.js'
import { Banner } from './NewsPage.jsx'
import NotFound from './NotFound.jsx'

export default function NewsDetail() {
  const { id } = useParams()
  const db = useStore()
  const { session, profile } = useAuth()
  const { to } = usePortal()
  const n = visibleAnnouncements(db, session, profile).find((x) => x.id === id)
  if (!n) return <NotFound />
  return (
    <article className="mx-auto max-w-3xl">
      <Link to={to('/news')} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"><ArrowLeft size={16} /> All news</Link>
      <Banner a={n} className="h-56 rounded-3xl sm:h-64" />
      <span className="chip mt-6 bg-pine-50 text-pine">{n.category}</span>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-pine sm:text-4xl">{n.title}</h1>
      <p className="mt-2 text-sm text-slate-400">{fmtDate(n.publishAt, { dateStyle: 'long' })}</p>
      <div className="mt-6 whitespace-pre-line text-lg leading-relaxed text-slate-700">{n.body}</div>
    </article>
  )
}
