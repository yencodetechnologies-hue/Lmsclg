// Toast notifications (success / error / info) rendered through a portal
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'

const ToastContext = createContext(null)
const icons = { success: CircleCheck, error: CircleAlert, info: Info }
const tones = { success: 'bg-pine text-white', error: 'bg-rose-600 text-white', info: 'bg-slate-800 text-white' }

export function NotificationProvider({ children }) {
  const [items, setItems] = useState([])
  const dismiss = useCallback((id) => setItems((x) => x.filter((t) => t.id !== id)), [])
  const push = useCallback((type, text) => {
    const id = Math.random().toString(36).slice(2)
    setItems((x) => [...x.slice(-3), { id, type, text }])
    setTimeout(() => dismiss(id), type === 'error' ? 5000 : 3000)
  }, [dismiss])
  const toast = useMemo(() => ({ success: (t) => push('success', t), error: (t) => push('error', t), info: (t) => push('info', t) }), [push])
  // Server refused a change (full-stack mode): tell the user; the data is reloaded from the server
  useEffect(() => { const h = (e) => push('error', `Not saved: ${e.detail}`); window.addEventListener('yencode:sync-error', h); return () => window.removeEventListener('yencode:sync-error', h) }, [push])
  return (
    <ToastContext.Provider value={toast}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[100] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
          {items.map((t) => { const I = icons[t.type]; return (
            <div key={t.id} role="status" className={`animate-fade-up pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-lg ${tones[t.type]}`}>
              <I size={17} className="shrink-0" /><span>{t.text}</span>
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="ml-1 rounded p-0.5 opacity-70 hover:opacity-100"><X size={14} /></button>
            </div>) })}
        </div>, document.body)}
    </ToastContext.Provider>
  )
}
export const useToast = () => useContext(ToastContext)
