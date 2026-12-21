import { Award, BookOpen, Clock3, PlayCircle } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import Ring from '../../components/common/Ring.jsx'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import { useToast } from '../../context/NotificationContext.jsx'
import CoursesPage from '../shared/CoursesPage.jsx'

// Faculty "Learnings": teaching courses they manage + their own CME / training courses
const CME = [
  { id: 'c1', title: 'Pediatric Advanced Life Support (PALS)', provider: 'Yencode Academy', hours: 8, level: 'Advanced' },
  { id: 'c2', title: 'Neonatal Resuscitation Program', provider: 'Yencode Academy', hours: 6, level: 'Intermediate' },
  { id: 'c3', title: 'Infection Control Essentials', provider: 'Quality Dept.', hours: 3, level: 'Beginner' },
  { id: 'c4', title: 'Effective Communication with Parents', provider: 'Patient Experience', hours: 2, level: 'Beginner' },
  { id: 'c5', title: 'Competency-Based Medical Education (CBME) for faculty', provider: 'Medical Education Unit', hours: 4, level: 'Intermediate' },
  { id: 'c6', title: 'Research Methods & Biostatistics', provider: 'Research Cell', hours: 10, level: 'Advanced' },
]
const levelTint = { Beginner: 'bg-emerald-50 text-emerald-700', Intermediate: 'bg-amber-50 text-amber-700', Advanced: 'bg-rose-50 text-rose-700' }

function MyCme() {
  const toast = useToast()
  const [prog, setProg] = useLocalStorage('yencode.cme', { c1: 100, c2: 72, c3: 45, c4: 76 })
  const done = CME.filter((c) => prog[c.id] >= 100).length
  const hours = CME.reduce((a, c) => a + (c.hours * (prog[c.id] ?? 0)) / 100, 0)
  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">{[[BookOpen, 'Enrolled courses', CME.length], [Award, 'Certificates earned', done], [Clock3, 'CME hours', hours.toFixed(1)]].map(([I, l, v]) => <div key={l} className="card flex items-center gap-4 p-5"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-pine-50 text-pine"><I size={22} /></span><div><p className="text-2xl font-bold text-pine">{v}</p><p className="text-sm text-slate-500">{l}</p></div></div>)}</div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{CME.map((c) => { const p = prog[c.id] ?? 0; return (
        <div key={c.id} className="card flex flex-col p-5">
          <div className="flex items-start justify-between gap-3"><span className={`chip ${levelTint[c.level]}`}>{c.level}</span><Ring value={p} size={56} /></div>
          <h3 className="mt-2 text-lg font-bold leading-snug text-pine">{c.title}</h3><p className="mt-1 text-sm text-slate-500">{c.provider} · {c.hours} hrs</p>
          <div className="mt-auto pt-5">{p >= 100 ? <button className="btn-ghost w-full" onClick={() => toast.info(`Certificate: ${c.title} — completed`)}><Award size={16} /> View certificate</button> : <button className="btn-primary w-full" onClick={() => { setProg({ ...prog, [c.id]: Math.min(100, p + 25) }); toast.success(p + 25 >= 100 ? 'Course completed — certificate earned' : 'Progress saved') }}><PlayCircle size={16} /> {p ? 'Continue' : 'Start course'}</button>}</div>
        </div>
      ) })}</div>
    </>
  )
}

export default function Learnings() {
  const [tab, setTab] = useState('Teaching')
  return (
    <>
      <PageHeader eyebrow="Learning" title="Learnings" subtitle="Manage the courses you teach and continue your own CME training." />
      <Tabs tabs={[{ key: 'Teaching', label: 'Courses I teach' }, { key: 'CME', label: 'My CME courses' }]} value={tab} onChange={setTab} className="mb-6 w-fit" />
      {tab === 'Teaching' ? <CoursesPage scope="faculty" /> : <MyCme />}
    </>
  )
}
