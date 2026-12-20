import { ArrowRight, ArrowUpRight } from 'lucide-react'

const bgs = { blue: 'bg-p-blue border-p-blue-border', green: 'bg-p-green border-p-green-border', yellow: 'bg-p-yellow border-p-yellow-border', pink: 'bg-p-pink border-p-pink-border', peach: 'bg-p-peach border-p-peach-border', white: 'bg-white border-slate-200' }

// The pastel stat card from the original faculty dashboard
export default function StatCard({ icon: I, value, label, tone = 'blue', onClick, hint }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} className={`group relative isolate flex min-w-0 flex-col items-start gap-3 rounded-3xl border p-4 pr-12 text-left transition sm:flex-row sm:items-center sm:gap-4 sm:p-5 sm:pr-14 ${bgs[tone]} ${onClick ? 'hover:-translate-y-0.5 hover:shadow-md' : ''}`}>
      {I && <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/85 text-slate-700 sm:h-12 sm:w-12"><I size={20} /></span>}
      <span className="min-w-0">
        <span className={`block truncate font-bold leading-tight text-pine ${String(value).length > 8 ? 'text-[20px] sm:text-[22px]' : 'text-[22px] sm:text-[28px]'}`}>{value}</span>
        <span className="block text-[14px] leading-snug text-slate-600 sm:text-[15px]">{label}</span>
        {hint && <span className="block truncate text-xs font-semibold text-slate-500">{hint}</span>}
      </span>
      {onClick && (
        <span className="absolute -right-1 -top-1 grid h-11 w-11 place-items-center rounded-full border-[5px] border-slate-50 bg-white text-pine shadow-sm transition group-hover:bg-pine group-hover:text-white sm:h-13 sm:w-13">
          <ArrowUpRight size={16} className="group-hover:hidden" /><ArrowRight size={16} className="hidden group-hover:block" />
        </span>
      )}
    </Tag>
  )
}
