import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// items: [{ label, onClick, icon?, danger?, disabled? }]
export default function Dropdown({ trigger, items, align = 'right', label = 'More actions' }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const wrapRef = useRef(null)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (wrapRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return
      setOpen(false)
    }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  useLayoutEffect(() => {
    if (!open || !wrapRef.current) return
    const place = () => {
      const r = wrapRef.current.getBoundingClientRect()
      const menuW = menuRef.current?.offsetWidth ?? 208
      const menuH = menuRef.current?.offsetHeight ?? 0
      const gap = 8
      let left = align === 'right' ? r.right - menuW : r.left
      left = Math.max(8, Math.min(left, window.innerWidth - menuW - 8))
      let top = r.bottom + gap
      if (top + menuH > window.innerHeight - 8 && r.top - gap - menuH > 8) top = r.top - gap - menuH
      setPos({ top, left })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true) }
  }, [open, align, items])

  return (
    <div className="relative inline-flex" ref={wrapRef}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen((v) => !v)} className="inline-flex items-center">
        {trigger}
      </button>
      {open && createPortal(
        <ul ref={menuRef} role="menu" style={{ top: pos.top, left: pos.left }} className="animate-fade-up fixed z-[60] min-w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
          {items.filter(Boolean).map((it) => {
            const I = it.icon
            return (
              <li key={it.label}>
                <button role="menuitem" disabled={it.disabled} onClick={() => { setOpen(false); it.onClick() }} className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm transition hover:bg-slate-50 disabled:opacity-40 ${it.danger ? 'text-rose-600' : 'text-slate-700'}`}>
                  {I && <I size={16} />}{it.label}
                </button>
              </li>
            )
          })}
        </ul>,
        document.body,
      )}
    </div>
  )
}
