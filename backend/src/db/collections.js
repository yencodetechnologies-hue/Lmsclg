// Every array collection is stored as its own MongoDB collection (documents keyed by `id`).
// Object-shaped state (settings, permissions, timetable overrides, learning progress, session logs)
// is stored as key/value documents in the `kv` collection.
export const COLLECTIONS = [
  'users', 'students', 'faculty', 'departments', 'batches', 'subjects', 'timetable', 'attendance', 'leaves',
  'exams', 'results', 'assignments', 'submissions', 'courses', 'chapters', 'topics', 'materials',
  'feeStructures', 'payments', 'announcements', 'notifications', 'conversations', 'activity', 'correctionRequests', 'roles',
]
export const KV_KEYS = ['settings', 'permissions', 'overrides', 'progress', 'sessionLogs']
