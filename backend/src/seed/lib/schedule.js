import { addDays, parseYmd, ymd, toMins } from './utils.js'

// Expand timetable templates (weekly recurring or one-off) into dated occurrences.
// overrides: { [key]: { status: 'Cancelled' | 'Rescheduled', start, end, venue, reason } }
export function occurrencesOn(timetable, overrides, day) {
  const date = ymd(day), dow = day.getDay()
  const out = []
  for (const t of timetable) {
    if (t.status === 'Archived') continue
    const hit = t.date ? t.date === date : t.days.includes(dow) && date >= t.startDate && date <= t.endDate
    if (!hit) continue
    const key = `${t.id}|${date}`
    const ov = overrides?.[key]
    out.push({ ...t, templateId: t.id, key, date, start: ov?.start ?? t.start, end: ov?.end ?? t.end, venue: ov?.venue ?? t.venue, sessionStatus: ov?.status ?? 'Scheduled', reason: ov?.reason ?? '' })
  }
  return out.sort((a, b) => a.start.localeCompare(b.start))
}

export function occurrencesBetween(timetable, overrides, from, to) {
  const out = []
  for (let d = new Date(from); d <= to; d = addDays(d, 1)) out.push(...occurrencesOn(timetable, overrides, d))
  return out
}

const overlap = (a, b) => toMins(a.start) < toMins(b.end) && toMins(b.start) < toMins(a.end)

// Returns human-readable conflicts for a proposed template against existing ones
export function findConflicts(timetable, draft, ignoreId) {
  const conflicts = []
  const days = draft.date ? [parseYmd(draft.date).getDay()] : draft.days
  for (const t of timetable) {
    if (t.id === ignoreId || t.status === 'Archived') continue
    const tDays = t.date ? [parseYmd(t.date).getDay()] : t.days
    const sharesDay = draft.date && t.date ? draft.date === t.date : days.some((d) => tDays.includes(d))
    if (!sharesDay || !overlap(draft, t)) continue
    if (t.facultyId === draft.facultyId) conflicts.push({ type: 'Faculty', with: t })
    if (t.batchId === draft.batchId) conflicts.push({ type: 'Batch', with: t })
    if (t.venue && t.venue === draft.venue) conflicts.push({ type: 'Room', with: t })
  }
  return conflicts
}
