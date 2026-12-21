// Opens a print-friendly window for a table (mark sheets, reports)
export function printTable(title, columns, rows, subtitle = '') {
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const val = (c, r) => (typeof c.value === 'function' ? c.value(r) : r[c.key])
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
    body{font:13px/1.4 system-ui,sans-serif;color:#0a1a2e;margin:28px}h1{font-size:20px;margin:0 0 4px;color:#003a6f}p{margin:0 0 16px;color:#64748b}
    table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}th{background:#f1f5f9;font-size:11px;text-transform:uppercase;letter-spacing:.04em}
    .head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #003a6f;margin-bottom:16px;padding-bottom:8px}</style></head><body>
    <div class="head"><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div><p>Yencode Medical College · ${new Date().toLocaleDateString('en-IN')}</p></div>
    <table><thead><tr>${columns.map((c) => `<th>${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${columns.map((c) => `<td>${esc(val(c, r))}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <script>window.onload=()=>window.print()</script></body></html>`
  const w = window.open('', '_blank')
  if (!w) return false
  w.document.write(html); w.document.close()
  return true
}
