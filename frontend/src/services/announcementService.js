import { store, insert, patch, ok } from './store.js'
import { logActivity, currentSession } from './activityService.js'
import { notify } from './notificationService.js'
import { uid } from '../lib/utils.js'

const audienceOf = (a) => ({ roles: a.audience === 'students' ? ['Student'] : a.audience === 'faculty' ? ['Faculty', 'HOD'] : undefined, all: a.audience === 'all', departmentIds: a.departmentIds, batchIds: a.batchIds })

export const announcementService = {
  getAnnouncements: () => ok(store.getState().announcements),
  async create(d) {
    const session = currentSession()
    const scheduled = d.publishAt && new Date(d.publishAt) > new Date()
    const item = { id: uid('AN'), departmentIds: [], batchIds: [], banner: 'from-teal-400 to-emerald-500', createdBy: session?.userId, createdAt: new Date().toISOString(), ...d, publishAt: d.publishAt || new Date().toISOString(), status: d.status ?? (scheduled ? 'Scheduled' : 'Published') }
    insert('announcements', item)
    logActivity('Announcements', item.status === 'Published' ? 'Published' : item.status, item.title)
    if (item.status === 'Published') notify({ title: `${item.category}: ${item.title}`, text: item.body.slice(0, 120), link: '/news/' + item.id, audience: audienceOf(item) })
    return item
  },
  async update(id, d) { patch('announcements', id, d); logActivity('Announcements', 'Updated', d.title ?? id); return true },
  async publishNow(id) { const a = store.getState().announcements.find((x) => x.id === id); patch('announcements', id, { status: 'Published', publishAt: new Date().toISOString() }); notify({ title: `${a.category}: ${a.title}`, text: a.body.slice(0, 120), link: '/news/' + id, audience: audienceOf(a) }); logActivity('Announcements', 'Published', a.title); return true },
  async archive(id, archived = true) { patch('announcements', id, { status: archived ? 'Archived' : 'Published' }); logActivity('Announcements', archived ? 'Archived' : 'Restored', id); return true },
}
