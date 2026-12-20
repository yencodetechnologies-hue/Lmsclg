const tones = {
  green: 'bg-emerald-50 text-emerald-700', red: 'bg-rose-50 text-rose-600', amber: 'bg-amber-50 text-amber-700', blue: 'bg-sky-50 text-sky-700',
  slate: 'bg-slate-100 text-slate-600', violet: 'bg-violet-50 text-violet-700', pine: 'bg-pine text-white', teal: 'bg-teal-50 text-teal-700',
}
const auto = {
  Active: 'green', Approved: 'green', Published: 'green', Paid: 'green', Present: 'green', Evaluated: 'green', Completed: 'green', Finished: 'green', Pass: 'green', Resolved: 'green',
  Pending: 'amber', Partial: 'amber', Scheduled: 'blue', Upcoming: 'blue', Submitted: 'blue', 'Under Review': 'violet', 'In Progress': 'amber', Late: 'amber', 'Info Requested': 'violet', Rescheduled: 'violet', 'On Duty': 'blue', 'Approved Leave': 'teal', Draft: 'slate',
  Rejected: 'red', Inactive: 'slate', Archived: 'slate', Cancelled: 'slate', Unpaid: 'red', Absent: 'red', Overdue: 'red', Fail: 'red', 'Not Started': 'slate', 'Live now': 'red', Suspended: 'red', Graduated: 'violet',
}
export default function Badge({ children, tone, className = '', dot = false }) {
  const t = tones[tone ?? auto[children] ?? 'slate']
  return <span className={`chip ${t} ${className}`}>{dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}{children}</span>
}
