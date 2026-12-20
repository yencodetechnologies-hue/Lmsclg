import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Select from '../../components/common/Select.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import { ChapterCard } from './FacultyDashboard.jsx'
import { useStore } from '../../hooks/useStore.js'
import { useAuth } from '../../hooks/useAuth.js'
import { chapterProgress, facultyScope } from '../../lib/selectors.js'

export default function Chapters() {
  const db = useStore()
  const { profile } = useAuth()
  const sc = facultyScope(db, profile.id)
  const [course, setCourse] = useState(sc.courses[0]?.id ?? '')
  const list = db.chapters.filter((c) => (!course || c.courseId === course) && sc.courses.some((k) => k.id === c.courseId)).sort((a, b) => a.order - b.order).map((c) => chapterProgress(db, c.id))
  return (
    <>
      <PageHeader title="Chapter-wise progress" subtitle="How far your students have got in each chapter." actions={<Select className="w-64" value={course} onChange={setCourse} placeholder="All my courses" options={sc.courses.map((c) => ({ value: c.id, label: c.name }))} />} />
      {list.length ? <div className="grid gap-4 lg:grid-cols-2">{list.map((ch) => <ChapterCard key={ch.id} ch={ch} />)}</div> : <EmptyState title="No chapters" />}
    </>
  )
}
