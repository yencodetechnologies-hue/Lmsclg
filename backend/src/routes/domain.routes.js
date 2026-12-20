// Task-oriented endpoints with the business logic on the server
import { Router } from 'express'
import { db } from '../db/index.js'
import { ah } from '../middleware/error.js'
import { requirePermission } from '../middleware/auth.js'
import { buildReport, REPORTS } from '../services/reports.js'

const r = Router()
const now = () => new Date().toISOString()
const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const notify = (title, text, link, audience) => db.upsertMany('notifications', [{ id: uid('N'), title, text, link, at: now(), audience, readBy: [] }])
const log = (user, module, action, detail) => db.upsertMany('activity', [{ id: uid('ACT'), at: now(), userId: user.id, userName: user.name, role: user.role, module, action, detail }])

// POST /api/leaves/:id/decision  { status: 'Approved'|'Rejected'|'Info Requested', remark }
r.post('/leaves/:id/decision', requirePermission('leaves', 'approve'), ah(async (req, res) => {
  const { status, remark = '' } = req.body ?? {}
  if (!['Approved', 'Rejected', 'Info Requested'].includes(status)) return res.status(400).json({ message: 'Invalid status' })
  const l = await db.get('leaves', req.params.id)
  if (!l) return res.status(404).json({ message: 'Leave not found' })
  if (l.applicantId === req.user.refId) return res.status(403).json({ message: 'You cannot decide your own leave' })
  const updated = { ...l, status, approverId: req.user.refId ?? req.user.id, decidedAt: now(), remarks: remark ? [...l.remarks, { by: req.user.refId ?? req.user.id, name: req.user.name, text: remark, at: now() }] : l.remarks }
  await db.upsertMany('leaves', [updated])
  if (status === 'Approved' && l.applicantType === 'student') {
    const recs = (await db.all('attendance', { batchId: l.batchId })).filter((r2) => r2.date >= l.from && r2.date <= l.to && (r2.marks[l.applicantId] === 'A' || !r2.marks[l.applicantId]))
    await db.upsertMany('attendance', recs.map((r2) => ({ ...r2, marks: { ...r2.marks, [l.applicantId]: 'L' } })))
  }
  await notify(`Leave ${status.toLowerCase()}`, `Your leave request was ${status.toLowerCase()}${remark ? ': ' + remark : '.'}`, l.applicantType === 'student' ? '/student/leaves' : '/leaves', { userIds: [`U-${l.applicantId}`] })
  await log(req.user, 'Leaves', status, l.id)
  res.json(updated)
}))

// POST /api/attendance/mark  { occurrence: {key, templateId, date, batchId, subjectId, facultyId}, marks: { studentId: 'A'|'O'|'L'|'T' } }
r.post('/attendance/mark', requirePermission('attendance', 'create'), ah(async (req, res) => {
  const { occurrence: o, marks = {} } = req.body ?? {}
  if (!o?.key || !o?.date || !o?.batchId) return res.status(400).json({ message: 'occurrence.key, date and batchId are required' })
  const prev = await db.get('attendance', o.key)
  const exceptions = Object.fromEntries(Object.entries(marks).filter(([, v]) => ['A', 'O', 'L', 'T'].includes(v)))
  const rec = { id: o.key, sessionKey: o.key, templateId: o.templateId, date: o.date, batchId: o.batchId, subjectId: o.subjectId, facultyId: o.facultyId, marks: exceptions, savedBy: req.user.refId ?? req.user.id, savedAt: now(), history: [...(prev?.history ?? []), ...(prev ? [{ at: now(), by: req.user.name, change: 'Attendance re-saved' }] : [])] }
  await db.upsertMany('attendance', [rec])
  await log(req.user, 'Attendance', prev ? 'Updated' : 'Marked', `${o.key} · ${Object.values(exceptions).filter((v) => v === 'A').length} absent`)
  res.json(rec)
}))

// POST /api/exams/:id/publish  { publish: true|false }
r.post('/exams/:id/publish', requirePermission('results', 'approve'), ah(async (req, res) => {
  const e = await db.get('exams', req.params.id)
  if (!e) return res.status(404).json({ message: 'Exam not found' })
  const publish = req.body?.publish !== false
  const updated = { ...e, status: publish ? 'Published' : 'Completed', publishedAt: publish ? now() : null }
  await db.upsertMany('exams', [updated])
  if (publish) await notify('Results published', `Results for ${e.name} are now available.`, '/student/results', { batchIds: e.batchIds })
  await log(req.user, 'Results', publish ? 'Published' : 'Unpublished', e.name)
  res.json(updated)
}))

// GET /api/reports  and  GET /api/reports/:id  → { columns, rows }
r.get('/reports', requirePermission('reports', 'view'), (req, res) => res.json(REPORTS))
r.get('/reports/:id', requirePermission('reports', 'view'), ah(async (req, res) => res.json(await buildReport(req.params.id))))

export default r
