import { ChevronLeft, ChevronRight } from 'lucide-react'
export default function Pagination({ page, pages, onChange, total, pageSize }) {
  if (pages <= 1) return total ? <p className="text-sm text-slate-500">{total} record{total === 1 ? '' : 's'}</p> : null
  const from = (page - 1) * pageSize + 1, to = Math.min(total, page * pageSize)
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-slate-500">Showing {from}–{to} of {total}</p>
      <div className="flex items-center gap-1">
        <button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
        <span className="px-2 font-semibold text-pine">Page {page} / {pages}</span>
        <button className="btn-ghost btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
    </div>
  )
}
