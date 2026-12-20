import { FileText, Pencil } from 'lucide-react'
import { useState } from 'react'
import Avatar from '../../components/common/Avatar.jsx'
import Card from '../../components/common/Card.jsx'
import Modal from '../../components/common/Modal.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { Info } from '../shared/StudentProfile.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useStore } from '../../hooks/useStore.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { studentService } from '../../services/studentService.js'
import { feeStatus, maps } from '../../lib/selectors.js'
import { fmtDate, inr } from '../../lib/utils.js'
import { shrinkImage } from '../../lib/image.js'

// Students may edit contact details only; academic details are admin-controlled
export default function StudentProfilePage() {
  const db = useStore()
  const toast = useToast()
  const { profile: s } = useAuth()
  const M = maps(db)
  const fee = feeStatus(db)[s.id]
  const [v, setV] = useState(null)
  const [errors, setErrors] = useState({})
  const fields = [
    { name: 'mobile', label: 'Mobile', type: 'tel', required: true }, { name: 'emergencyContact', label: 'Emergency contact', type: 'tel', required: true },
    { name: 'guardianPhone', label: 'Parent contact', type: 'tel', required: true }, { name: 'bloodGroup', label: 'Blood group', type: 'select', options: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] },
    { name: 'address', label: 'Address', span: 2 }, { name: 'city', label: 'City' }, { name: 'postalCode', label: 'Postal code' },
    { name: 'photo', label: 'Profile photo', type: 'file', accept: 'image/*', span: 2 },
  ]
  const save = async () => {
    const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return
    const data = Object.fromEntries(fields.map((f) => [f.name, v[f.name]]))
    if (v.photo instanceof File) data.photo = await shrinkImage(v.photo, 240); else delete data.photo
    await studentService.updateStudent(s.id, data); toast.success('Contact details updated'); setV(null)
  }
  return (
    <div className="space-y-5">
      <section className="card flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <Avatar name={s.name} photo={s.photo} size="lg" />
        <div className="min-w-0 flex-1"><h1 className="text-[26px] font-bold tracking-tight text-pine sm:text-[30px]">{s.name}</h1><p className="text-slate-500">{s.studentId} · Roll {s.roll} · {M.batches[s.batchId]?.code} · {s.phase}</p></div>
        <button className="btn-primary" onClick={() => setV({ ...s, photo: null })}><Pencil size={16} /> Edit contact details</button>
      </section>
      <Card title="Academic information" subtitle="Managed by the administration"><Info items={[['Student ID', s.studentId], ['Roll number', s.roll], ['Admission number', s.admissionNo], ['Course', s.programme], ['Department', M.departments[s.departmentId]?.name], ['Batch', M.batches[s.batchId]?.code], ['MBBS phase', s.phase], ['Mentor', M.faculty[s.mentorId]?.name], ['Admission date', fmtDate(s.admissionDate)]]} /></Card>
      <Card title="Personal & contact"><Info items={[['Gender', s.gender], ['Date of birth', fmtDate(s.dob)], ['Blood group', s.bloodGroup], ['Email', s.email], ['Mobile', s.mobile], ['Emergency contact', s.emergencyContact], ['Address', [s.address, s.city, s.postalCode].filter(Boolean).join(', ')]]} /></Card>
      <Card title="Parent / guardian"><Info cols="sm:grid-cols-2" items={[['Name', s.guardianName], ['Contact', s.guardianPhone]]} /></Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Fees"><div className="grid grid-cols-3 gap-3">{[['Total', inr(fee.due)], ['Paid', inr(fee.paid)], ['Balance', inr(fee.balance)]].map(([l, x]) => <div key={l} className="rounded-2xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{l}</p><p className="font-bold text-pine">{x}</p></div>)}</div><p className="mt-3 text-sm text-slate-500">Status: {fee.status}. Contact the accounts office for receipts.</p></Card>
        <Card title="Documents">{s.documents?.length ? <ul className="divide-y divide-slate-100">{s.documents.map((d) => <li key={d.id} className="flex items-center gap-3 py-2.5"><FileText size={17} className="text-slate-400" /><span className="flex-1 font-medium text-pine">{d.name}</span><span className="text-sm text-slate-500">{fmtDate(d.uploadedAt)}</span></li>)}</ul> : <p className="text-sm text-slate-500">No documents on file.</p>}</Card>
      </div>
      {v && <Modal open onClose={() => setV(null)} title="Edit contact details" subtitle="Academic details can only be changed by the administration." footer={<><button className="btn-ghost" onClick={() => setV(null)}>Cancel</button><button className="btn-primary" onClick={save}>Save</button></>}><FormFields fields={fields} values={v} onChange={setV} errors={errors} /></Modal>}
    </div>
  )
}
