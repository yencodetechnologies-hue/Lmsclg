const variants = { primary: 'btn-primary', ghost: 'btn-ghost', danger: 'btn-danger', soft: 'btn-soft' }
export default function Button({ variant = 'primary', size, icon: I, children, className = '', ...rest }) {
  return <button className={`${variants[variant]} ${size === 'sm' ? 'btn-sm' : ''} ${className}`} {...rest}>{I && <I size={size === 'sm' ? 14 : 16} />}{children}</button>
}
