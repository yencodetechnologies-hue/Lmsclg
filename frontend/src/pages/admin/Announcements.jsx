import { Archive, ArchiveRestore, Megaphone, Plus, Send } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import Badge from '../../components/common/Badge.jsx'
import Modal from '../../components/common/Modal.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { announcementService } from '../../services/announcementService.js'
import { maps } from '../../lib/selectors.js'
import { fmtDateTime } from '../../lib/utils.js'
import { shrinkImage } from '../../lib/image.js'

const CATS = ['Hospital', 'Clinical', 'Events', 'HR', 'Academic', 'Examination', 'General']
const BANNERS = [['from-teal-400 to-emerald-500', 'Teal'], ['from-sky-400 to-indigo-500', 'Blue'], ['from-violet-400 to-fuchsia-500', 'Violet'], ['from-amber-400 to-orange-500', 'Amber'], ['from-rose-400 to-pink-500', 'Rose'], ['from-lime-400 to-green-500', 'Green']]

function AnnouncementForm({ item, onClose }) {
  const db = useStore()
  const toast = useToast()
  const [v, setV] = useState(() => item ? { ...item, publishAt: item.publishAt.slice(0, 16), bannerFile: null, when: 'later' } : { category: 'General', audience: 'all', departmentIds: [], batchIds: [], banner: BANNERS[0][0], when: 'now', publishAt: new Date(Date.now() + 3600e3).toISOString().slice(0, 16) })
  const [errors, setErrors] = useState({})
  const fields = [
    { name: 'title', label: 'Title', required: true, span: 2 },
    { name: 'category', label: 'Category', type: 'select', options: CATS, required: true },
    { name: 'audience', label: 'Audience', type: 'select', required: true, options: [{ value: 'all', label: 'Everyone' }, { value: 'faculty', label: 'Faculty only' }, { value: 'students', label: 'Students only' }] },
    { name: 'departmentIds', label: 'Limit to departments (optional)', type: 'multiselect', span: 2, options: db.departments.map((d) => ({ value: d.id, label: d.code })), hidden: (x) => x.audience === 'students' },
    { name: 'batchIds', label: 'Limit to student batches (optional)', type: 'multiselect', span: 2, options: db.batches.map((b) => ({ value: b.id, label: b.code })), hidden: (x) => x.audience === 'faculty' },
    { name: 'body', label: 'Message', type: 'textarea', required: true, span: 2 },
    { name: 'banner', label: 'Banner colour', type: 'select', options: BANNERS.map(([value, label]) => ({ value, label })) },
    { name: 'bannerFile', label: 'Or upload a banner image', type: 'file', accept: 'image/*' },
    { name: 'when', label: 'Publishing', type: 'select', options: [{ value: 'now', label: 'Publish now' }, { value: 'later', label: 'Schedule for later' }, { value: 'draft', label: 'Save as draft' }], required: true, hidden: () => !!item },
    { name: 'publishAt', label: 'Publish at', type: 'datetime-local', required: true, hidden: (x) => x.when !== 'later' },
  ]
  const save = async () => {
    const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return
    const data = { title: v.title, category: v.category, audience: v.audience, departmentIds: v.audience === 'students' ? [] : v.departmentIds, batchIds: v.audience === 'faculty' ? [] : v.batchIds, body: v.body, banner: v.banner }
    if (v.bannerFile instanceof File) data.bannerImage = await shrinkImage(v.bannerFile, 900, 0.7)
    if (item) { await announcementService.update(item.id, { ...data, publishAt: new Date(v.publishAt).toISOString() }); toast.success('Announcement updated') }
    else { await announcementService.create({ ...data, publishAt: v.when === 'later' ? new Date(v.publishAt).toISOString() : undefined, status: v.when === 'draft' ? 'Draft' : undefined }); toast.success(v.when === 'now' ? 'Published — recipients notified' : v.when === 'later' ? 'Scheduled' : 'Draft saved') }
    onClose()
  }
  return <Modal open onClose={onClose} title={item ? 'Edit announcement' : 'New announcement'} size="lg" footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}><Send size={16} /> {item ? 'Save' : v.when === 'now' ? 'Publish' : v.when === 'later' ? 'Schedule' : 'Save draft'}</button></>}><FormFields fields={fields} values={v} onChange={setV} errors={errors} /><div className={`mt-4 h-20 rounded-2xl bg-gradient-to-br ${v.banner}`} aria-hidden="true" /></Modal>
}

export default function Announcements() {
  const db = useStore()
  const toast = useToast()
  const { can } = usePermissions()
  const M = maps(db)
  const [tab, setTab] = useState('Published')
  const [form, setForm] = useState(null)
  const now = new Date().toISOString()
  const eff = (a) => (a.status === 'Scheduled' && a.publishAt <= now ? 'Published' : a.status)
  const rows = db.announcements.filter((a) => tab === 'All' || eff(a) === tab).sort((a, b) => (a.publishAt < b.publishAt ? 1 : -1))
  return (
    <>
      <PageHeader title="Announcements & news" subtitle="Publish to everyone, faculty or students — optionally limited to departments or batches." actions={can('announcements', 'create') && <button className="btn-primary" onClick={() => setForm({})}><Plus size={17} /> New announcement</button>} />
      <Tabs tabs={['Published', 'Scheduled', 'Draft', 'Archived', 'All'].map((t) => ({ key: t, label: t, count: t === 'All' ? db.announcements.length : db.announcements.filter((a) => eff(a) === t).length }))} value={tab} onChange={setTab} className="mb-5 w-fit" />
      <div className="card p-4 sm:p-5"><DataTable rows={rows} search={(a) => a.title + a.body} searchPlaceholder="Search announcements" onRowClick={(a) => can('announcements', 'edit') && setForm(a)} empty={<div className="py-10 text-center text-slate-500"><Megaphone className="mx-auto mb-2" />No announcements here</div>} columns={[
        { key: 'title', label: 'Title', primary: true, render: (a) => <span className="flex items-center gap-3"><span className={`h-9 w-9 shrink-0 rounded-lg bg-gradient-to-br ${a.banner}`} /><span className="min-w-0"><span className="block max-w-md truncate font-semibold text-pine">{a.title}</span><span className="text-xs text-slate-500">{a.category}</span></span></span> },
        { key: 'aud', label: 'Audience', render: (a) => `${{ all: 'Everyone', faculty: 'Faculty', students: 'Students' }[a.audience]}${a.batchIds?.length ? ` · ${a.batchIds.map((b) => M.batches[b]?.code).join(', ')}` : ''}${a.departmentIds?.length ? ` · ${a.departmentIds.map((d) => M.departments[d]?.code).join(', ')}` : ''}` },
        { key: 'publishAt', label: 'Publish date', render: (a) => fmtDateTime(a.publishAt) },
        { key: 'status', label: 'Status', render: (a) => <Badge>{eff(a)}</Badge> },
      ]} actions={can('announcements', 'edit') ? (a) => <>{['Draft', 'Scheduled'].includes(eff(a)) && <button className="btn-primary btn-sm" onClick={async () => { await announcementService.publishNow(a.id); toast.success('Published') }}>Publish now</button>}<button className="btn-ghost btn-sm" aria-label={a.status === 'Archived' ? 'Restore' : 'Archive'} onClick={async () => { await announcementService.archive(a.id, a.status !== 'Archived'); toast.success(a.status === 'Archived' ? 'Restored' : 'Archived') }}>{a.status === 'Archived' ? <ArchiveRestore size={14} /> : <Archive size={14} />}</button></> : undefined} /></div>
      {form && <AnnouncementForm item={form.id ? form : null} onClose={() => setForm(null)} />}
    </>
  )
}
