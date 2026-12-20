// Small shared helpers (dates, ids, random, formatting)
export const DAY = 86400000

export function rng(seed) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}
export const pick = (r, arr) => arr[Math.floor(r() * arr.length)]

export const pad = (n, l = 2) => String(n).padStart(l, '0')
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
export const sameDay = (a, b) => a.toDateString() === b.toDateString()
export const toMins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
export const nowMins = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes() }

export const fmtDate = (d, o = { day: 'numeric', month: 'short', year: 'numeric' }) => {
  if (!d) return '—'
  const x = typeof d === 'string' ? (d.length === 10 ? parseYmd(d) : new Date(d)) : new Date(d)
  return x.toLocaleDateString('en-IN', o)
}
export const fmtDateTime = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
export const to12 = (t) => { const [h, m] = t.split(':').map(Number); return `${pad(((h + 11) % 12) + 1)}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}` }
export const hm = (mins) => `${Math.floor(mins / 60)}h ${Math.round(mins % 60)}m`
export const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`
export const inrShort = (n) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${(n / 1e5).toFixed(1)} L` : inr(n))
export const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0)
export const initials = (name = '') => name.replace(/^(Dr\.|Prof\.)\s*/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

let counter = Date.now() % 100000
export const uid = (prefix = 'id') => `${prefix}-${(++counter).toString(36)}${Math.random().toString(36).slice(2, 6)}`

export const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

export function downloadCsv(filename, rows, columns) {
  const cols = columns ?? Object.keys(rows[0] ?? {}).map((k) => ({ key: k, label: k }))
  const esc = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`
  const csv = [cols.map((c) => esc(c.label)).join(','), ...rows.map((r) => cols.map((c) => esc(typeof c.value === 'function' ? c.value(r) : r[c.key])).join(','))].join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ } else if (c === '"') q = false; else cell += c }
    else if (c === '"') q = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = '' }
    else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()))
  if (!head) return []
  const keys = head.map((h) => h.replace(/^\ufeff/, '').trim())
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])))
}

export const readFileAsDataUrl = (file) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(file) })
