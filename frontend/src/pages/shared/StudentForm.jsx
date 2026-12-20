import { useState } from 'react'
import Modal from '../../components/common/Modal.jsx'
import FormFields, { validate } from '../../components/common/FormFields.jsx'
import { useStore } from '../../hooks/useStore.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { studentService } from '../../services/studentService.js'
import { shrinkImage } from '../../lib/image.js'

export function studentFields(db, isNew) {
  return [
    { name: 'name', label: 'Student name', required: true },
    { name: 'email', label: 'Email', type: 'email', required: true, hint: isNew ? 'Used to sign in to the student portal' : undefined },
    { name: 'mobile', label: 'Mobile number', type: 'tel', required: true },
    { name: 'gender', label: 'Gender', type: 'select', options: ['Female', 'Male', 'Other'], required: true },
    { name: 'dob', label: 'Date of birth', type: 'date', required: true },
    { name: 'bloodGroup', label: 'Blood group', type: 'select', options: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] },
    { name: 'batchId', label: 'Academic batch', type: 'select', required: true, options: db.batches.map((b) => ({ value: b.id, label: `${b.code} · ${b.phase}` })), hint: 'MBBS phase follows the batch' },
    { name: 'departmentId', label: 'Department', type: 'select', required: true, options: db.departments.filter((d) => d.status === 'Active').map((d) => ({ value: d.id, label: d.name })) },
    { name: 'programme', label: 'Course', type: 'select', options: ['MBBS'], required: true },
    { name: 'mentorId', label: 'Assigned mentor', type: 'select', options: db.faculty.filter((f) => f.status === 'Active').map((f) => ({ value: f.id, label: f.name })) },
    { name: 'roll', label: 'Roll number', hint: isNew ? 'Leave blank to generate' : undefined },
    { name: 'admissionDate', label: 'Admission date', type: 'date', required: true },
    { name: 'address', label: 'Address', span: 2 },
    { name: 'city', label: 'City' },
    { name: 'postalCode', label: 'Postal code' },
    { name: 'guardianName', label: 'Parent / guardian name', required: true },
    { name: 'guardianPhone', label: 'Parent contact', type: 'tel', required: true },
    { name: 'emergencyContact', label: 'Emergency contact', type: 'tel' },
    { name: 'status', label: 'Account status', type: 'select', options: ['Active', 'Inactive', 'Suspended', 'Graduated'], required: true },
    { name: 'photo', label: 'Profile photo', type: 'file', accept: 'image/*', span: 2 },
  ]
}

export default function StudentForm({ student, onClose, onCreated }) {
  const db = useStore()
  const toast = useToast()
  const isNew = !student
  const [v, setV] = useState(() => student ? { ...student, photo: null } : { programme: 'MBBS', status: 'Active', admissionDate: new Date().toISOString().slice(0, 10), country: 'India' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const fields = studentFields(db, isNew)
  const save = async () => {
    const e = validate(fields, v); setErrors(e); if (Object.keys(e).length) return
    setBusy(true)
    try {
      const data = { ...v }
      if (v.photo instanceof File) data.photo = await shrinkImage(v.photo, 240); else delete data.photo
      if (isNew) { const r = await studentService.createStudent(data); toast.success(`Student added · ID ${r.student.studentId} · password ${r.password}`); onCreated?.(r.student) }
      else { await studentService.updateStudent(student.id, data); toast.success('Student updated') }
      onClose()
    } catch (ex) { toast.error(ex.message) } finally { setBusy(false) }
  }
  return (
    <Modal open onClose={onClose} title={isNew ? 'Add new student' : `Edit ${student.name}`} size="lg" footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy} onClick={save}>{isNew ? 'Add student' : 'Save changes'}</button></>}>
      <FormFields fields={fields} values={v} onChange={setV} errors={errors} />
    </Modal>
  )
}
