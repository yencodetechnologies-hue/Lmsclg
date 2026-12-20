import { store, insert, patch, removeItem, ok } from './store.js'
import { logActivity } from './activityService.js'
import { notify } from './notificationService.js'
import { uid, ymd } from '../lib/utils.js'

export const courseService = {
  getCourses: () => ok(store.getState().courses),
  async createCourse(d) { const item = { id: uid('crs'), status: 'Active', durationWeeks: 16, description: '', ...d }; insert('courses', item); logActivity('Courses', 'Created', d.name); return item },
  async updateCourse(id, d) { patch('courses', id, d); logActivity('Courses', 'Updated', d.name ?? id); return true },
  async archiveCourse(id) { patch('courses', id, { status: 'Archived' }); logActivity('Courses', 'Archived', id); return true },

  async createChapter(courseId, title) { const order = store.getState().chapters.filter((c) => c.courseId === courseId).length + 1; const item = { id: uid('ch'), courseId, title, order }; insert('chapters', item); logActivity('Courses', 'Chapter added', title); return item },
  async updateChapter(id, title) { patch('chapters', id, { title }); return true },
  async deleteChapter(id) { removeItem('chapters', id); store.update((s) => ({ materials: s.materials.filter((m) => m.chapterId !== id), topics: s.topics.filter((t) => t.chapterId !== id) })); return true },
  async createTopic(chapterId, title) { const item = { id: uid('tp'), chapterId, title }; insert('topics', item); return item },
  async deleteTopic(id) { removeItem('topics', id); return true },

  async addMaterial(d) {
    const item = { id: uid('mat'), createdAt: ymd(new Date()), minutes: 15, url: '', ...d }
    insert('materials', item)
    const course = store.getState().courses.find((c) => c.id === d.courseId)
    logActivity('Learning', 'Material added', `${d.title} → ${course?.name}`)
    notify({ title: 'New learning material', text: `${d.title} was added to ${course?.name}.`, link: `/student/learning/${d.courseId}`, audience: { batchIds: d.batchIds?.length ? d.batchIds : course?.batchIds ?? [] } })
    return item
  },
  async deleteMaterial(id) { removeItem('materials', id); return true },
  // Student marks a material complete; time spent is logged for the trend charts
  async completeMaterial(studentId, materialId, minutes = 5, done = true) {
    store.update((s) => {
      const mine = { ...(s.progress[studentId] ?? {}) }
      if (done) mine[materialId] = { at: ymd(new Date()), minutes: (mine[materialId]?.minutes ?? 0) + minutes }
      else delete mine[materialId]
      return { progress: { ...s.progress, [studentId]: mine } }
    })
    return true
  },
  async logTime(studentId, materialId, minutes) {
    store.update((s) => {
      const mine = { ...(s.progress[studentId] ?? {}) }
      mine[`time:${materialId}:${ymd(new Date())}`] = { at: ymd(new Date()), minutes: (mine[`time:${materialId}:${ymd(new Date())}`]?.minutes ?? 0) + minutes, timeOnly: true }
      return { progress: { ...s.progress, [studentId]: mine } }
    })
  },
}
