import bcrypt from 'bcryptjs'

export const hashPassword = (p) => bcrypt.hash(p, 10)
export const verifyPassword = (p, hash) => (hash ? bcrypt.compare(p, hash) : false)
export const strip = (u) => { if (!u) return u; const { passwordHash, password, ...rest } = u; void passwordHash; void password; return rest }
