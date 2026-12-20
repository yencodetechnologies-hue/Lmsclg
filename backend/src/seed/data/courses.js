// Learning courses, chapters, topics and materials
const pedChapters = [
  '17. Normal growth and its assessment', '18. Immunization schedule and cold chain', '19. Approach to a child with fever and rash',
  '20. Approach to a child with respiratory distress', '21. Approach to and recognition of a child with possible Rheumatologic problem',
]
const generic = (s) => [`1. Introduction to ${s}`, `2. Core concepts in ${s}`, `3. Clinical correlation in ${s}`, `4. Case-based learning in ${s}`]

export function buildLearning(subjects, batches, faculty) {
  const phaseBatch = Object.fromEntries(batches.map((b) => [b.phase, b]))
  const courses = [], chapters = [], topics = [], materials = []
  const facultyFor = (sub) => faculty.find((f) => f.departmentId === sub.departmentId)
  const add = (id, name, sub, batch, fac, chapterTitles) => {
    courses.push({ id, name, subjectId: sub.id, batchIds: [batch.id], facultyId: fac.id, durationWeeks: 16, status: 'Active', description: `${sub.name} learning programme for ${batch.code} (${batch.phase}).` })
    chapterTitles.forEach((title, ci) => {
      const chId = `${id}-ch${ci + 1}`
      chapters.push({ id: chId, courseId: id, title, order: ci + 1 })
      ;['Overview', 'Clinical approach'].forEach((t, ti) => topics.push({ id: `${chId}-t${ti + 1}`, chapterId: chId, title: `${t}` }))
      const base = title.replace(/^\d+\.\s*/, '')
      materials.push({ id: `${chId}-m1`, courseId: id, chapterId: chId, title: `${base} — lecture notes`, type: 'PDF', url: '', minutes: 20, createdBy: fac.id, batchIds: [batch.id], createdAt: '2026-11-01' })
      if (ci % 2 === 0) materials.push({ id: `${chId}-m2`, courseId: id, chapterId: chId, title: `${base} — slides`, type: 'Presentation', url: '', minutes: 15, createdBy: fac.id, batchIds: [batch.id], createdAt: '2026-11-05' })
      if (ci === 1) materials.push({ id: `${chId}-m3`, courseId: id, chapterId: chId, title: `${base} — video lecture`, type: 'Video', url: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(base), minutes: 30, createdBy: fac.id, batchIds: [batch.id], createdAt: '2026-11-08' })
    })
  }
  subjects.forEach((sub) => {
    const batch = phaseBatch[sub.phase]
    if (!batch) return
    const fac = sub.id === 'sub-ped' ? faculty[0] : facultyFor(sub)
    add(`crs-${sub.id.slice(4)}`, sub.id === 'sub-ped' ? 'Pediatrics - MBBS 3' : `${sub.name} — ${batch.phase}`, sub, batch, fac, sub.id === 'sub-ped' ? pedChapters : generic(sub.name))
  })
  const ped = subjects.find((s) => s.id === 'sub-ped')
  add('crs-ped4', 'Pediatrics MBBS 4', ped, phaseBatch['Phase 3 Part 2'], faculty[0], ['1. Neonatal resuscitation', '2. Pediatric emergencies', '3. Developmental milestones'])
  return { courses, chapters, topics, materials }
}
