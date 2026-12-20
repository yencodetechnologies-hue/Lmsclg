export default function Card({ title, subtitle, action, children, className = '', bodyClass = '' }) {
  return (
    <section className={`card p-5 sm:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">{title && <h2 className="text-[20px] font-bold tracking-tight text-pine">{title}</h2>}{subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}</div>
          {action && <div className="flex flex-wrap gap-2">{action}</div>}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  )
}
