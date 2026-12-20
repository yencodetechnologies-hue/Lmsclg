import { Inbox } from 'lucide-react'
export default function EmptyState({ icon: I = Inbox, title = 'Nothing here yet', text, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-2xl bg-slate-50 px-6 py-12 text-center ${className}`}>
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-slate-400 ring-1 ring-slate-200"><I size={22} /></span>
      <p className="mt-3 font-semibold text-pine">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
