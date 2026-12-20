// options: array of strings or { value, label }
export default function Select({ value, onChange, options, placeholder, className = '', label, ...rest }) {
  const opts = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
  const el = (
    <select className={`input pr-8 ${label ? '' : className}`} value={value ?? ''} onChange={(e) => onChange(e.target.value)} aria-label={rest['aria-label'] ?? label ?? placeholder} {...rest}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
  return label ? <label className={`block ${className}`}><span className="label">{label}</span>{el}</label> : el
}
