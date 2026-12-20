export default function Ring({ value = 0, size = 44, stroke = '#0e9f6e', label }) {
  const r = 17, c = 2 * Math.PI * r
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${Math.round(value)}%`}>
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke="#eef1f4" strokeWidth="4" />
        {value > 0 && <circle cx="22" cy="22" r={r} fill="none" stroke={stroke} strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (Math.min(value, 100) / 100) * c} />}
      </svg>
      <span className="font-bold text-pine" style={{ fontSize: size / 4.4 }}>{label ?? `${Math.round(value)}%`}</span>
    </span>
  )
}
