import { useEffect, useRef, useState } from 'react'

// items: [{ label, onClick, icon?, danger?, disabled? }]
export default function Dropdown({ trigger, items, align = 'right', label = 'More actions' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [])
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen((v) => !v)} className="contents">{trigger}</button>
      {open && (
        <ul role="menu" className={`animate-fade-up absolute z-40 mt-2 min-w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {items.filter(Boolean).map((it) => { const I = it.icon; return (
            <li key={it.label}><button role="menuitem" disabled={it.disabled} onClick={() => { setOpen(false); it.onClick() }} className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm transition hover:bg-slate-50 disabled:opacity-40 ${it.danger ? 'text-rose-600' : 'text-slate-700'}`}>{I && <I size={15} />}{it.label}</button></li>
          ) })}
        </ul>
      )}
    </div>
  )
}
