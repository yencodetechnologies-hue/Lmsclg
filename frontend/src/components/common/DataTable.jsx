import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import EmptyState from './EmptyState.jsx'
import Pagination from './Pagination.jsx'
import SearchBar from './SearchBar.jsx'

/*
  columns: [{ key, label, render?(row), sort?(row) | false, className?, mobile?: false, primary?: true }]
  search: (row) => string used for text search
*/
export default function DataTable({ rows, columns, search, searchPlaceholder = 'Search', toolbar, pageSize = 15, onRowClick, actions, empty, rowKey = 'id', initialSort, selectable, selected, onSelect, dense }) {
  const [q, setQ] = useState('')
  const [sort, setSort] = useState(initialSort ?? null)
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase()
    let out = t && search ? rows.filter((r) => search(r).toLowerCase().includes(t)) : rows
    if (sort) {
      const col = columns.find((c) => c.key === sort.key)
      const val = (r) => (col?.sort ? col.sort(r) : r[sort.key])
      out = [...out].sort((a, b) => { const x = val(a), y = val(b); return (x > y ? 1 : x < y ? -1 : 0) * (sort.dir === 'asc' ? 1 : -1) })
    }
    return out
  }, [rows, q, sort, columns, search])

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  useEffect(() => { if (page > pages) setPage(1) }, [pages, page])
  const view = filtered.slice((page - 1) * pageSize, page * pageSize)
  const toggleSort = (c) => c.sort !== false && setSort((s) => (s?.key === c.key ? { key: c.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: c.key, dir: 'asc' }))
  const allSel = selectable && view.length > 0 && view.every((r) => selected?.has(r[rowKey]))
  const primary = columns.find((c) => c.primary) ?? columns[0]

  return (
    <div className="space-y-4">
      {(search || toolbar) && (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          {search && <SearchBar value={q} onChange={(v) => { setQ(v); setPage(1) }} placeholder={searchPlaceholder} className="lg:w-80" />}
          {toolbar && <div className="grid flex-1 grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap lg:justify-end [&>*]:w-full sm:[&>*]:w-auto">{toolbar}</div>}
        </div>
      )}
      {!filtered.length ? (empty ?? <EmptyState title={q ? 'No matching records' : 'No records yet'} text={q ? 'Try a different search or clear the filters.' : undefined} />) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 md:block">
            <table className="w-full text-left text-[14px]">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  {selectable && <th className="w-10 px-3 py-3"><input type="checkbox" aria-label="Select all on page" checked={allSel} onChange={(e) => onSelect(view.map((r) => r[rowKey]), e.target.checked)} /></th>}
                  {columns.map((c) => (
                    <th key={c.key} className={`whitespace-nowrap px-4 py-3 ${c.className ?? ''}`}>
                      {c.sort === false ? c.label : (
                        <button onClick={() => toggleSort(c)} className="inline-flex items-center gap-1 uppercase hover:text-pine">
                          {c.label}{sort?.key === c.key && (sort.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                        </button>
                      )}
                    </th>
                  ))}
                  {actions && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {view.map((r) => (
                  <tr key={r[rowKey]} onClick={onRowClick ? () => onRowClick(r) : undefined} className={`${onRowClick ? 'cursor-pointer hover:bg-pine-50/60' : ''} ${selected?.has(r[rowKey]) ? 'bg-pine-50' : ''}`}>
                    {selectable && <td className="px-3" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label="Select row" checked={selected.has(r[rowKey])} onChange={(e) => onSelect([r[rowKey]], e.target.checked)} /></td>}
                    {columns.map((c) => <td key={c.key} className={`px-4 ${dense ? 'py-2' : 'py-3'} align-middle ${c.wrap ? '' : 'whitespace-nowrap'} ${c.className ?? ''}`}>{c.render ? c.render(r) : r[c.key] ?? '—'}</td>)}
                    {actions && <td className="px-4 py-2 text-right" onClick={(e) => e.stopPropagation()}><div className="inline-flex justify-end gap-1 whitespace-nowrap">{actions(r)}</div></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {view.map((r) => (
              <li key={r[rowKey]} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-start gap-3" onClick={onRowClick ? () => onRowClick(r) : undefined}>
                  {selectable && <input type="checkbox" className="mt-1" aria-label="Select row" checked={selected.has(r[rowKey])} onClick={(e) => e.stopPropagation()} onChange={(e) => onSelect([r[rowKey]], e.target.checked)} />}
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-pine">{primary.render ? primary.render(r) : r[primary.key]}</div>
                    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[13px]">
                      {columns.filter((c) => c !== primary && c.mobile !== false).map((c) => (
                        <div key={c.key} className="min-w-0"><dt className="text-slate-400">{c.label}</dt><dd className="truncate text-slate-700">{c.render ? c.render(r) : r[c.key] ?? '—'}</dd></div>
                      ))}
                    </dl>
                  </div>
                  {onRowClick && <ChevronRight size={18} className="mt-1 text-slate-400" />}
                </div>
                {actions && <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">{actions(r)}</div>}
              </li>
            ))}
          </ul>
          <Pagination page={page} pages={pages} onChange={setPage} total={filtered.length} pageSize={pageSize} />
        </>
      )}
    </div>
  )
}
