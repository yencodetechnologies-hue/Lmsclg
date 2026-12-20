export function Skeleton({ className = '' }) { return <div className={`skeleton ${className}`} /> }
export default function Loader({ rows = 4 }) {
  return <div className="space-y-3" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
}
