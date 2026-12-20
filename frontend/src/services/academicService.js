// Departments, batches, subjects and institution settings
import { store, insert, patch, removeItem, ok } from './store.js'
import { logActivity } from './activityService.js'
import { uid } from '../lib/utils.js'

export const academicService = {
  getDepartments: () => ok(store.getState().departments),
  async createDepartment(d) { const item = { id: uid('dep'), status: 'Active', createdAt: new Date().toISOString().slice(0, 10), ...d }; insert('departments', item); logActivity('Departments', 'Created', d.name); return item },
  async updateDepartment(id, d) { patch('departments', id, d); logActivity('Departments', 'Updated', d.name ?? id); return true },
  async archiveDepartment(id, archived = true) { patch('departments', id, { status: archived ? 'Archived' : 'Active' }); logActivity('Departments', archived ? 'Archived' : 'Restored', id); return true },

  async createSubject(d) { const item = { id: uid('sub'), facultyIds: [], status: 'Active', ...d }; insert('subjects', item); logActivity('Subjects', 'Created', d.name); return item },
  async updateSubject(id, d) {
    patch('subjects', id, d)
    if (d.facultyIds) store.update((s) => ({ faculty: s.faculty.map((f) => ({ ...f, subjectIds: d.facultyIds.includes(f.id) ? [...new Set([...f.subjectIds, id])] : f.subjectIds.filter((x) => x !== id) })) }))
    logActivity('Subjects', 'Updated', d.name ?? id); return true
  },
  async deleteSubject(id) { removeItem('subjects', id); logActivity('Subjects', 'Deleted', id); return true },

  async createBatch(d) { const item = { id: uid('b'), status: 'Active', ...d }; insert('batches', item); logActivity('Batches', 'Created', d.code); return item },
  async updateBatch(id, d) {
    patch('batches', id, d)
    if (d.phase) store.update((s) => ({ students: s.students.map((st) => (st.batchId === id ? { ...st, phase: d.phase } : st)) }))
    logActivity('Batches', 'Updated', d.code ?? id); return true
  },

  async updateSettings(d) { store.update((s) => ({ settings: { ...s.settings, ...d } })); logActivity('Settings', 'Updated', Object.keys(d).join(', ')); return true },
  async resetDemoData() { await store.reset(); logActivity('Settings', 'Reset demo data', 'All demo records restored') },
}
