// One subject per department, mapped to the MBBS phase where it is taught
const map = {
  ana: 'Phase 1', phy: 'Phase 1', bio: 'Phase 1',
  pat: 'Phase 2', pha: 'Phase 2', mic: 'Phase 2', for: 'Phase 2',
  com: 'Phase 3 Part 1', oph: 'Phase 3 Part 1', ent: 'Phase 3 Part 1', ped: 'Phase 3 Part 1',
  med: 'Phase 3 Part 2', sur: 'Phase 3 Part 2', obg: 'Phase 3 Part 2', ort: 'Phase 3 Part 2', der: 'Phase 3 Part 2', psy: 'Phase 3 Part 2', ans: 'Phase 3 Part 2', rad: 'Phase 3 Part 2',
}
export const buildSubjects = (departments) => departments.filter((d) => map[d.id.slice(4)]).map((d) => ({
  id: `sub-${d.id.slice(4)}`, name: d.name, code: `${d.code}-${map[d.id.slice(4)].replace(/\D/g, '')}01`, departmentId: d.id,
  phase: map[d.id.slice(4)], hours: 60 + (d.name.length % 5) * 20, facultyIds: [], status: 'Active',
}))
