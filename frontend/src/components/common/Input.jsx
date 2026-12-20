export default function Input({ label, hint, error, className = '', as = 'input', ...rest }) {
  const Tag = as
  return (
    <label className={`block ${className}`}>
      {label && <span className="label">{label}{rest.required && <span className="text-rose-500"> *</span>}</span>}
      <Tag className={`input ${as === 'textarea' ? 'min-h-24' : ''} ${error ? 'border-rose-400 focus:ring-rose-100' : ''}`} {...rest} />
      {error ? <span className="mt-1 block text-xs text-rose-600">{error}</span> : hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}
