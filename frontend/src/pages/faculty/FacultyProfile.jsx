import { BadgeCheck, Building2, Hash, Pencil } from 'lucide-react'
import { useState } from 'react'
import Avatar from '../../components/common/Avatar.jsx'
import Card from '../../components/common/Card.jsx'
import Modal from '../../components/common/Modal.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { Info } from '../shared/StudentProfile.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useStore } from '../../hooks/useStore.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { facultyService } from '../../services/facultyService.js'
import { maps } from '../../lib/selectors.js'
import { fmtDate } from '../../lib/utils.js'
import { shrinkImage } from '../../lib/image.js'

const CONTACT = ['mobile', 'phone', 'secondaryContact', 'address', 'city', 'postalCode', 'country', 'languages', 'bloodGroup', 'dob', 'photo']
const OFFICIAL = ['designation', 'qualifications', 'registrationNo', 'specialization']

export default function FacultyProfile() {
  const { profile: f } = useAuth()
  const db = useStore()
  const toast = useToast()
  const M = maps(db)
  const [edit, setEdit] = useState(false)
  const [v, setV] = useState(null)
  const [errors, setErrors] = useState({})
  const fields = [
    { name: 'mobile', label: 'Mobile', type: 'tel', required: true }, { name: 'phone', label: 'Phone', type: 'tel' }, { name: 'secondaryContact', label: 'Secondary contact', type: 'tel' },
    { name: 'dob', label: 'Date of birth', type: 'date' }, { name: 'bloodGroup', label: 'Blood group', type: 'select', options: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] }, { name: 'languages', label: 'Languages', placeholder: 'English, Tamil' },
    { name: 'address', label: 'Address', span: 2 }, { name: 'city', label: 'City' }, { name: 'postalCode', label: 'Postal code' },
    { name: 'photo', label: 'Profile photo', type: 'file', accept: 'image/*', span: 2 },
    { name: 'designation', label: 'Designation (needs admin approval)' }, { name: 'specialization', label: 'Specialization (needs admin approval)' },
    { name: 'qualifications', label: 'Qualifications (needs admin approval)' }, { name: 'registrationNo', label: 'Medical registration no. (needs admin approval)' },
  ]
  const open = () => { setV({ ...f, languages: f.languages?.join(', '), qualifications: f.qualifications.join(', '), photo: null }); setEdit(true) }
  const save = async () => {
    const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return
    const contact = {}, official = {}
    for (const k of CONTACT) if (k === 'photo') { if (v.photo instanceof File) contact.photo = await shrinkImage(v.photo, 240) } else if (k === 'languages') contact.languages = v.languages.split(',').map((x) => x.trim()).filter(Boolean); else if (v[k] !== f[k]) contact[k] = v[k]
    for (const k of OFFICIAL) { const nv = k === 'qualifications' ? v.qualifications.split(',').map((x) => x.trim()).filter(Boolean) : v[k]; if (JSON.stringify(nv) !== JSON.stringify(f[k])) official[k] = nv }
    await facultyService.requestProfileChange(f.id, contact, official)
    toast.success(Object.keys(official).length ? 'Contact details saved. Official changes sent for admin approval.' : 'Profile updated')
    setEdit(false)
  }
  const fieldsSet = ['email', 'mobile', 'phone', 'secondaryContact', 'dob', 'bloodGroup', 'address', 'city', 'postalCode', 'registrationNo']
  const completion = Math.round((fieldsSet.filter((k) => f[k]).length / fieldsSet.length) * 100)
  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
        <div className="card overflow-hidden">
          <div className="h-28 bg-gradient-to-br from-brand-200 via-brand-500 to-pine" />
          <div className="-mt-14 px-6 pb-6">
            <div className="relative inline-block"><Avatar name={f.name} photo={f.photo} size="xl" className="ring-4 ring-white" /><BadgeCheck className="absolute -bottom-1 -right-1 rounded-full bg-white text-emerald-600" size={28} /></div>
            <h1 className="mt-4 text-[26px] font-bold tracking-tight text-pine sm:text-[30px]">{f.name}</h1><p className="text-slate-500">{f.designation}</p>
            <div className="mt-3 flex flex-wrap gap-2">{f.qualifications.map((q) => <span key={q} className="chip bg-pine-50 text-pine">{q}</span>)}</div>
            <div className="mt-5 space-y-2.5">
              <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3"><Building2 size={18} className="text-slate-400" /><div><p className="text-xs text-slate-500">Organisation</p><p className="font-semibold text-pine">{M.departments[f.departmentId]?.name}</p></div></div>
              <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3"><Hash size={18} className="text-slate-400" /><div><p className="text-xs text-slate-500">Employee ID</p><p className="font-semibold text-pine">{f.employeeId}</p></div></div>
            </div>
            <button onClick={open} className="btn-primary mt-5 w-full"><Pencil size={16} /> Edit profile</button>
          </div>
        </div>
        <div className="card p-5"><div className="flex items-center justify-between"><p className="font-bold text-pine">Profile completion</p><span className="text-sm font-bold text-pine">{completion}%</span></div><div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-700" style={{ width: `${completion}%` }} /></div></div>
        {f.pendingChanges && <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900"><b>Waiting for admin approval:</b> {Object.keys(f.pendingChanges).filter((k) => k !== 'requestedAt').join(', ')}</div>}
      </aside>
      <div className="space-y-6">
        <Card title="Profile details" action={<button onClick={open} className="btn-ghost btn-sm"><Pencil size={14} /> Edit</button>}><Info cols="sm:grid-cols-2" items={[['Email', f.email], ['Phone', f.phone], ['Mobile', f.mobile], ['Secondary contact', f.secondaryContact], ['Gender', f.gender], ['Date of birth', f.dob && fmtDate(f.dob)], ['Blood group', f.bloodGroup], ['Languages', f.languages?.join(', ')]]} /></Card>
        <Card title="Address"><Info cols="sm:grid-cols-2" items={[['Address', f.address], ['City', f.city], ['Postal code', f.postalCode], ['Country', f.country]]} /></Card>
        <Card title="Professional"><Info cols="sm:grid-cols-2" items={[['Designation', f.designation], ['Department', M.departments[f.departmentId]?.name], ['Qualifications', f.qualifications.join(', ')], ['Medical registration no.', f.registrationNo], ['Specialization', f.specialization], ['Joined', fmtDate(f.joiningDate)], ['Assigned subjects', f.subjectIds.map((s) => M.subjects[s]?.name).join(', ')], ['Assigned batches', f.batchIds.map((b) => M.batches[b]?.code).join(', ')]]} /></Card>
      </div>
      {edit && <Modal open onClose={() => setEdit(false)} title="Edit profile" subtitle="Contact details save immediately. Official details are sent to the administration for approval." size="lg" footer={<><button className="btn-ghost" onClick={() => setEdit(false)}>Cancel</button><button className="btn-primary" onClick={save}>Save</button></>}><FormFields fields={fields} values={v} onChange={setV} errors={errors} /></Modal>}
    </div>
  )
}
