// Schema-driven form fields so every create/edit form behaves the same way.
// field: { name, label, type, options, required, span, hint, disabled, placeholder, min, max }
export function validate(fields, values) {
  const errors = {}
  for (const f of fields) {
    if (f.hidden?.(values)) continue
    const v = values[f.name]
    if (f.required && (v == null || v === '' || (Array.isArray(v) && !v.length))) errors[f.name] = `${f.label} is required`
    else if (f.type === 'email' && v && !/^\S+@\S+\.\S+$/.test(v)) errors[f.name] = 'Enter a valid email'
    else if (f.type === 'tel' && v && !/^[0-9+\-\s]{8,15}$/.test(v)) errors[f.name] = 'Enter a valid phone number'
    else if (f.type === 'number' && v !== '' && v != null && (isNaN(+v) || (f.min != null && +v < f.min) || (f.max != null && +v > f.max))) errors[f.name] = `Enter a number${f.min != null ? ` from ${f.min}` : ''}${f.max != null ? ` to ${f.max}` : ''}`
    else if (f.validate) { const m = f.validate(v, values); if (m) errors[f.name] = m }
  }
  return errors
}

export default function FormFields({ fields, values, onChange, errors = {}, cols = 2 }) {
  const set = (name, v) => onChange({ ...values, [name]: v })
  return (
    <div className={`grid gap-4 ${cols === 2 ? 'sm:grid-cols-2' : cols === 3 ? 'sm:grid-cols-3' : ''}`}>
      {fields.filter((f) => !f.hidden?.(values)).map((f) => {
        const v = values[f.name] ?? (f.type === 'multiselect' ? [] : '')
        const err = errors[f.name]
        const id = `f-${f.name}`
        const base = `input ${err ? 'border-rose-400' : ''}`
        let control
        if (f.type === 'select') control = (
          <select id={id} className={base} value={v} disabled={f.disabled} onChange={(e) => set(f.name, e.target.value)}>
            <option value="">{f.placeholder ?? 'Select…'}</option>
            {f.options.map((o) => { const op = typeof o === 'string' ? { value: o, label: o } : o; return <option key={op.value} value={op.value}>{op.label}</option> })}
          </select>
        )
        else if (f.type === 'textarea') control = <textarea id={id} className={`${base} min-h-24`} value={v} disabled={f.disabled} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} />
        else if (f.type === 'multiselect') control = (
          <div className={`max-h-44 overflow-auto rounded-xl border p-2 ${err ? 'border-rose-400' : 'border-slate-200'}`} role="group" aria-labelledby={`${id}-l`}>
            <div className="flex flex-wrap gap-1.5">
              {f.options.map((o) => { const op = typeof o === 'string' ? { value: o, label: o } : o; const on = v.includes(op.value); return (
                <button type="button" key={op.value} aria-pressed={on} disabled={f.disabled} onClick={() => set(f.name, on ? v.filter((x) => x !== op.value) : [...v, op.value])}
                  className={`rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition ${on ? 'bg-pine text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{op.label}</button>
              ) })}
            </div>
          </div>
        )
        else if (f.type === 'checkbox') control = <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5"><input id={id} type="checkbox" checked={!!v} onChange={(e) => set(f.name, e.target.checked)} /><span className="text-[15px]">{f.checkLabel ?? f.label}</span></label>
        else if (f.type === 'file') control = <input id={id} type="file" accept={f.accept} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:font-semibold file:text-pine" onChange={(e) => set(f.name, e.target.files?.[0] ?? null)} />
        else control = <input id={id} type={f.type ?? 'text'} className={base} value={v} disabled={f.disabled} placeholder={f.placeholder} min={f.min} max={f.max} step={f.step} onChange={(e) => set(f.name, e.target.value)} />
        return (
          <div key={f.name} className={f.span === 2 && cols > 1 ? 'sm:col-span-2' : f.span === 3 ? 'sm:col-span-3' : ''}>
            {f.type !== 'checkbox' && <label htmlFor={id} id={`${id}-l`} className="label">{f.label}{f.required && <span className="text-rose-500"> *</span>}</label>}
            {control}
            {err ? <p className="mt-1 text-xs text-rose-600">{err}</p> : f.hint && <p className="mt-1 text-xs text-slate-500">{f.hint}</p>}
          </div>
        )
      })}
    </div>
  )
}
