import { initials } from '../../lib/utils.js'

const palette = ['from-emerald-300 to-teal-600', 'from-sky-300 to-indigo-500', 'from-amber-300 to-orange-500', 'from-rose-300 to-pink-500', 'from-violet-300 to-purple-500']
const sizes = { xs: 'h-8 w-8 text-xs', sm: 'h-10 w-10 text-sm', md: 'h-11 w-11 text-[15px]', lg: 'h-16 w-16 text-xl', xl: 'h-28 w-28 text-4xl' }

export default function Avatar({ name = '', photo, size = 'md', className = '' }) {
  const tone = palette[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length]
  if (photo) return <img src={photo} alt={name} className={`shrink-0 rounded-2xl object-cover ${sizes[size]} ${className}`} />
  return <span className={`grid shrink-0 place-items-center rounded-2xl bg-gradient-to-br font-bold text-white ${tone} ${sizes[size]} ${className}`} aria-hidden="true">{initials(name)}</span>
}
