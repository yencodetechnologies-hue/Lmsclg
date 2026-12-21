import { useEffect, useMemo, useRef, useState } from 'react'
import { fmtDate, hm } from '../../lib/utils.js'

// Smooth area chart used for the "Time Spent Trend" (matches the original dashboard look)
function path(pts, base) {
  if (!pts.length) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]]
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${Math.min(base, p1[1] + (p2[1] - p0[1]) / 6)} ${p2[0] - (p3[0] - p1[0]) / 6},${Math.min(base, p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]},${p2[1]}`
  }
  return d
}

export default function TrendChart({ data, height = 280, format = hm, axisLabel = 'Time Spent', color = '#00c8e8' }) {
  const ref = useRef(null)
  const [w, setW] = useState(600)
  const [hover, setHover] = useState(null)
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); if (ref.current) ro.observe(ref.current); return () => ro.disconnect() }, [])
  const maxV = Math.max(...data.map((d) => d.minutes), 0)
  const max = Math.max(4, Math.ceil(maxV / 4) * 4)
  const H = height, padL = 78, padR = 12, padT = 14, padB = 32
  const x = (i) => padL + (i / Math.max(1, data.length - 1)) * (w - padL - padR)
  const y = (m) => padT + (1 - m / max) * (H - padT - padB)
  const pts = useMemo(() => data.map((d, i) => [x(i), y(d.minutes)]), [data, w, max]) // eslint-disable-line react-hooks/exhaustive-deps
  const line = path(pts, y(0))
  const ticks = Array.from({ length: 5 }, (_, i) => (max / 4) * i)
  const every = w < 560 ? 6 : 2
  return (
    <div ref={ref} className="relative w-full overflow-hidden">
      <svg width={w} height={H} className="block select-none" role="img" aria-label={`${axisLabel} per day`}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.round(((e.clientX - r.left - padL) / (w - padL - padR)) * (data.length - 1)); setHover(i >= 0 && i < data.length ? i : null) }} onMouseLeave={() => setHover(null)}>
        <defs><linearGradient id="trendfill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".35" /><stop offset="1" stopColor={color} stopOpacity=".05" /></linearGradient></defs>
        {ticks.map((t) => <text key={t} x={padL - 12} y={y(t) + 4} textAnchor="end" className="fill-slate-600 text-[12px]">{format(t)}</text>)}
        <text transform={`translate(12 ${(H - padB) / 2}) rotate(-90)`} textAnchor="middle" className="fill-slate-600 text-[12px] font-semibold">{axisLabel}</text>
        <path d={`${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill="url(#trendfill)" />
        <path d={line} fill="none" stroke={color} strokeWidth="2.5" />
        {data.map((d, i) => i % every === 0 && <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="fill-slate-600 text-[12px]">{fmtDate(d.date, { day: '2-digit', month: 'short' })}</text>)}
        {hover != null && <><line x1={x(hover)} x2={x(hover)} y1={padT} y2={y(0)} stroke="#003a6f" strokeDasharray="3 3" opacity=".4" /><circle cx={x(hover)} cy={y(data[hover].minutes)} r="5" fill="#fff" stroke={color} strokeWidth="2.5" /></>}
      </svg>
      {hover != null && <div className="pointer-events-none absolute rounded-lg bg-pine px-3 py-1.5 text-xs font-semibold text-white shadow" style={{ left: Math.min(x(hover) + 10, w - 130), top: Math.max(0, y(data[hover].minutes) - 40) }}>{fmtDate(data[hover].date, { day: '2-digit', month: 'short' })} · {format(data[hover].minutes)}</div>}
    </div>
  )
}
