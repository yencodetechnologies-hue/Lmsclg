const list = [
  ['ana', 'Anatomy', 'ANA', 'Pre-clinical'], ['phy', 'Physiology', 'PHY', 'Pre-clinical'], ['bio', 'Biochemistry', 'BIO', 'Pre-clinical'],
  ['pat', 'Pathology', 'PAT', 'Para-clinical'], ['pha', 'Pharmacology', 'PHA', 'Para-clinical'], ['mic', 'Microbiology', 'MIC', 'Para-clinical'],
  ['for', 'Forensic Medicine', 'FMT', 'Para-clinical'], ['com', 'Community Medicine', 'CM', 'Para-clinical'],
  ['med', 'General Medicine', 'GM', 'Clinical'], ['sur', 'General Surgery', 'GS', 'Clinical'], ['ped', 'Pediatrics', 'PED', 'Clinical'],
  ['obg', 'Obstetrics & Gynaecology', 'OBG', 'Clinical'], ['ort', 'Orthopedics', 'ORT', 'Clinical'], ['oph', 'Ophthalmology', 'OPH', 'Clinical'],
  ['ent', 'ENT', 'ENT', 'Clinical'], ['der', 'Dermatology', 'DVL', 'Clinical'], ['psy', 'Psychiatry', 'PSY', 'Clinical'],
  ['ans', 'Anaesthesiology', 'ANS', 'Clinical'], ['rad', 'Radiology', 'RAD', 'Clinical'],
]
export const buildDepartments = () => list.map(([k, name, code, group]) => ({
  id: `dep-${k}`, name, code, group, hodId: null, status: 'Active',
  description: `Department of ${name}`, createdAt: '2015-06-01',
}))
