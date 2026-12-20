export default function PageHeader({ title, subtitle, actions, eyebrow }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="text-sm font-semibold text-brand-700">{eyebrow}</p>}
        <h1 className="text-[26px] font-bold tracking-tight text-pine sm:text-[30px]">{title}</h1>
        {subtitle && <p className="mt-1 max-w-3xl text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
