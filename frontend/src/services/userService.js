import { store, insert, patch, ok } from './store.js'
import { logActivity } from './activityService.js'
import { uid } from '../lib/utils.js'
import { MODULES } from '../data/permissions.js'

export const userService = {
  getUsers: () => ok(store.getState().users),
  async createStaffUser({ name, email, role, password }) {
    if (store.getState().users.some((u) => u.email.toLowerCase() === email.toLowerCase())) throw new Error('A user with this email already exists.')
    const u = { id: uid('U'), name, email: email.toLowerCase(), role, password: password || 'Welcome@123', refType: 'staff', refId: null, status: 'Active' }
    insert('users', u); logActivity('Users', 'Created', `${name} (${role})`); return u
  },
  async updateUser(id, d) { patch('users', id, d); logActivity('Users', 'Updated', `${id}: ${Object.keys(d).join(', ')}`); return true },
  async resetPassword(id) { patch('users', id, { password: 'Welcome@123' }); logActivity('Users', 'Password reset', id); return 'Welcome@123' },
  async createRole({ id, description, copyFrom }) {
    const s = store.getState()
    if (s.roles.some((r) => r.id.toLowerCase() === id.toLowerCase())) throw new Error('Role already exists.')
    const base = s.permissions[copyFrom] ?? Object.fromEntries(MODULES.map((m) => [m, []]))
    store.update((st) => ({ roles: [...st.roles, { id, description, system: false }], permissions: { ...st.permissions, [id]: structuredClone(base) } }))
    logActivity('Roles', 'Created', id); return true
  },
  async setPermission(role, module, action, on) {
    store.update((s) => {
      const cur = s.permissions[role]?.[module] ?? []
      const next = on ? [...new Set([...cur, action])] : cur.filter((a) => a !== action)
      return { permissions: { ...s.permissions, [role]: { ...s.permissions[role], [module]: next } } }
    })
    logActivity('Roles', on ? 'Granted' : 'Revoked', `${role}: ${module}.${action}`)
  },
  async deleteRole(id) { store.update((s) => { const p = { ...s.permissions }; delete p[id]; return { roles: s.roles.filter((r) => r.id !== id), permissions: p } }); logActivity('Roles', 'Deleted', id) },
}
