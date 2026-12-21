import { store } from './store.js'
import { uid } from '../lib/utils.js'

const current = () => { try { return JSON.parse(localStorage.getItem('yencode.session') ?? sessionStorage.getItem('yencode.session') ?? 'null') } catch { return null } }
export const currentSession = current

export function logActivity(module, action, detail, session = current()) {
  const entry = { id: uid('ACT'), at: new Date().toISOString(), userId: session?.userId ?? 'system', userName: session?.name ?? 'System', role: session?.role ?? '', module, action, detail }
  store.update((s) => ({ activity: [entry, ...s.activity].slice(0, 800) }))
}

export const activityService = {
  getLogs: () => Promise.resolve(store.getState().activity),
}
