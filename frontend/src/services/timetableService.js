import { store, insert, patch, ok } from './store.js'
import { logActivity } from './activityService.js'
import { notify } from './notificationService.js'
import { findConflicts } from '../lib/schedule.js'
import { fmtDate, uid } from '../lib/utils.js'

const audienceFor = (t) => ({ userIds: [`U-${t.facultyId}`], batchIds: [t.batchId] })

export const timetableService = {
  getTimetable: () => ok(store.getState().timetable),
  checkConflicts: (draft, ignoreId) => findConflicts(store.getState().timetable, draft, ignoreId),
  async createSession(draft, { force = false } = {}) {
    const conflicts = findConflicts(store.getState().timetable, draft)
    if (conflicts.length && !force) { const e = new Error('Schedule conflict'); e.conflicts = conflicts; throw e }
    const item = { id: uid('tt'), status: 'Active', days: [], date: null, ...draft }
    insert('timetable', item)
    const s = store.getState()
    const f = s.faculty.find((x) => x.id === item.facultyId)
    if (f && !f.batchIds.includes(item.batchId)) patch('faculty', f.id, { batchIds: [...f.batchIds, item.batchId] })
    if (f && !f.subjectIds.includes(item.subjectId)) patch('faculty', f.id, { subjectIds: [...f.subjectIds, item.subjectId] })
    logActivity('Timetable', 'Scheduled', `${item.title} · ${item.date ? fmtDate(item.date) : 'weekly'} ${item.start}–${item.end}`)
    notify({ title: 'New class scheduled', text: `${item.title} · ${item.date ? fmtDate(item.date) : 'every ' + item.days.map((d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(', ')} at ${item.start}`, link: '/schedule', audience: audienceFor(item) })
    return item
  },
  async updateSession(id, data, { force = false } = {}) {
    const prev = store.getState().timetable.find((t) => t.id === id)
    const draft = { ...prev, ...data }
    const conflicts = findConflicts(store.getState().timetable, draft, id)
    if (conflicts.length && !force) { const e = new Error('Schedule conflict'); e.conflicts = conflicts; throw e }
    patch('timetable', id, data)
    logActivity('Timetable', 'Updated', draft.title)
    return true
  },
  async archiveSession(id) { const t = store.getState().timetable.find((x) => x.id === id); patch('timetable', id, { status: 'Archived' }); logActivity('Timetable', 'Removed', t.title); notify({ title: 'Class removed from timetable', text: `${t.title} ${t.start}–${t.end}`, link: '/schedule', audience: audienceFor(t) }); return true },
  async cancelOccurrence(occ, reason) {
    store.update((s) => ({ overrides: { ...s.overrides, [occ.key]: { ...s.overrides[occ.key], status: 'Cancelled', reason } } }))
    logActivity('Timetable', 'Cancelled class', `${occ.title} on ${fmtDate(occ.date)}`)
    notify({ title: 'Class cancelled', text: `${occ.title} on ${fmtDate(occ.date)} at ${occ.start} is cancelled. ${reason ?? ''}`, link: '/schedule', audience: audienceFor(occ) })
    return true
  },
  async rescheduleOccurrence(occ, { start, end, venue, reason }) {
    store.update((s) => ({ overrides: { ...s.overrides, [occ.key]: { status: 'Rescheduled', start, end, venue, reason } } }))
    logActivity('Timetable', 'Rescheduled class', `${occ.title} on ${fmtDate(occ.date)} → ${start}–${end}`)
    notify({ title: 'Class rescheduled', text: `${occ.title} on ${fmtDate(occ.date)} moved to ${start}–${end}${venue ? ' · ' + venue : ''}.`, link: '/schedule', audience: audienceFor(occ) })
    return true
  },
  // Per-occurrence session log: location check-in, photos, remarks
  async saveSessionLog(key, data) {
    store.update((s) => ({ sessionLogs: { ...s.sessionLogs, [key]: { ...(s.sessionLogs?.[key] ?? {}), ...data, updatedAt: new Date().toISOString() } } }))
    if (data.remarks !== undefined) logActivity('Sessions', 'Report saved', key)
    if (data.checkIn) logActivity('Sessions', 'Location check-in', key)
    return true
  },
  async restoreOccurrence(occ) { store.update((s) => { const o = { ...s.overrides }; delete o[occ.key]; return { overrides: o } }); logActivity('Timetable', 'Restored class', occ.title); return true },
}
