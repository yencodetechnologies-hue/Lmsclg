// Central data store used by every service.
// Demo mode: the whole database lives in memory and is saved to localStorage.
// API mode:  data is loaded from GET /api/bootstrap; every change is applied locally
//            and sent to POST /api/sync, where the server authorizes and saves it in MongoDB.
import { buildSeed } from '../data/index.js'
import { PHASES } from '../data/batches.js'
import { apiRequest, USE_API } from '../config/api.js'

const KEY = 'yencode.db.v4'
const INSTITUTION = 'Yencode Medical College'
const ARRAYS = ['departments', 'batches', 'subjects', 'faculty', 'students', 'timetable', 'courses', 'chapters', 'topics', 'materials', 'attendance', 'leaves', 'exams', 'results', 'assignments', 'submissions', 'feeStructures', 'payments', 'announcements', 'notifications', 'conversations', 'users', 'roles', 'correctionRequests', 'activity']
const OBJECTS = ['overrides', 'progress', 'permissions', 'sessionLogs']
const SYNC_OBJECTS = [...OBJECTS, 'settings']

function migrateSettings(settings = {}) {
  const name = settings.institution ?? ''
  if (!name || /kims/i.test(name)) return { ...settings, institution: INSTITUTION }
  return settings
}

export function emptyState(settings = {}) {
  return {
    version: 4, hydrated: false,
    settings: { institution: INSTITUTION, academicYear: '', attendanceThreshold: 75, phases: PHASES, leaveTypes: ['Medical', 'Casual', 'Personal', 'Duty', 'Family'], demoMode: false, ...migrateSettings(settings) },
    ...Object.fromEntries(ARRAYS.map((k) => [k, []])), ...Object.fromEntries(OBJECTS.map((k) => [k, {}])),
  }
}

let state = null
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())

/* ---------- demo-mode persistence ---------- */
let timer = null, dirty = false
function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const p = JSON.parse(raw)
      if (p?.version === 4 || p?.version === 3) {
        const settings = migrateSettings(p.settings)
        return { ...p, version: 4, settings, hydrated: true }
      }
    }
  } catch { /* corrupted — reseed */ }
  return { ...buildSeed(), hydrated: true }
}
function write() { clearTimeout(timer); dirty = false; try { localStorage.setItem(KEY, JSON.stringify(state)) } catch (e) { console.warn('Could not save demo data', e) } }
function persist() { dirty = true; clearTimeout(timer); timer = setTimeout(write, 200) }
if (typeof window !== 'undefined' && !USE_API) {
  const flush = () => { if (dirty) write() }
  window.addEventListener('pagehide', flush)
  window.addEventListener('beforeunload', flush)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush())
}

/* ---------- API-mode sync ---------- */
let queue = Promise.resolve()
export let pendingSyncs = 0
function diff(prev = [], next = []) {
  const before = new Map(prev.map((x) => [x.id, x]))
  const upserts = next.filter((x) => before.get(x.id) !== x)
  const ids = new Set(next.map((x) => x.id))
  const deletes = prev.filter((x) => !ids.has(x.id)).map((x) => x.id)
  return { upserts, deletes }
}
function sync(prev, next, keys) {
  for (const k of keys) {
    if (k === 'hydrated' || k === 'version') continue
    let body = null
    if (ARRAYS.includes(k)) { const d = diff(prev[k], next[k]); if (d.upserts.length || d.deletes.length) body = { collection: k, ...d } }
    else if (SYNC_OBJECTS.includes(k) && prev[k] !== next[k]) body = { key: k, value: next[k] }
    if (!body) continue
    pendingSyncs++
    queue = queue.then(() => apiRequest('/api/sync', { method: 'POST', body }))
      .catch((e) => { window.dispatchEvent(new CustomEvent('yencode:sync-error', { detail: e.message })); return store.refresh() })
      .finally(() => { pendingSyncs-- })
  }
}

export const store = {
  getState() { if (!state) { state = USE_API ? emptyState() : load(); if (!USE_API) persist() } return state },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
  // fn receives the current state and returns the keys to replace (immutable update)
  update(fn) {
    const s = store.getState()
    const changes = fn(s)
    if (!changes) return
    state = { ...s, ...changes }
    if (USE_API) { if (s.hydrated) sync(s, state, Object.keys(changes)) } else persist()
    emit()
  },
  /* API mode */
  async loadPublic() { if (!USE_API) return; try { const info = await apiRequest('/api/public/info', { token: null }); state = { ...store.getState(), settings: migrateSettings({ ...store.getState().settings, ...info.settings }), publicCounts: info.counts }; emit() } catch { /* offline: keep defaults */ } },
  async loadFromServer() { const data = await apiRequest('/api/bootstrap'); state = { ...emptyState(), ...data, settings: migrateSettings(data.settings ?? {}), hydrated: true }; emit(); return state },
  async refresh() { if (!USE_API || !state?.hydrated || pendingSyncs > 0) return; try { await queue; await store.loadFromServer() } catch { /* keep current data */ } },
  clear() { if (USE_API) { state = { ...emptyState(state?.settings), publicCounts: state?.publicCounts }; emit() } },
  async reset() {
    if (USE_API) { await apiRequest('/api/admin/reset-demo', { method: 'POST' }); await store.loadFromServer(); return }
    state = { ...buildSeed(), hydrated: true }
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
    emit()
  },
}

// Collection helpers
export const insert = (coll, item) => store.update((s) => ({ [coll]: [item, ...s[coll]] }))
export const patch = (coll, id, changes) => store.update((s) => ({ [coll]: s[coll].map((x) => (x.id === id ? { ...x, ...(typeof changes === 'function' ? changes(x) : changes) } : x)) }))
export const removeItem = (coll, id) => store.update((s) => ({ [coll]: s[coll].filter((x) => x.id !== id) }))
export const ok = (v) => Promise.resolve(v) // services resolve like an HTTP call would
