export default function Tabs({ tabs, value, onChange, className = '' }) {
  return (
    <div role="tablist" className={`flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-slate-100 p-1 ${className}`}>
      {tabs.map((t) => {
        const key = typeof t === 'string' ? t : t.key, label = typeof t === 'string' ? t : t.label
        return (
          <button key={key} role="tab" aria-selected={value === key} onClick={() => onChange(key)}
            className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition ${value === key ? 'bg-white text-pine shadow-sm' : 'text-slate-500 hover:text-pine'}`}>
            {label}{t.count != null && <span className="ml-1.5 text-slate-400">{t.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
