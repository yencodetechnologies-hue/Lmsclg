import { facultyNames } from './names.js'

const designations = ['Professor', 'Associate Professor', 'Assistant Professor', 'Assistant Professor', 'Senior Resident']
const order = ['ped', 'ped', 'med', 'sur', 'obg', 'ana', 'phy', 'bio', 'pat', 'pha', 'mic', 'com', 'for', 'oph', 'ent', 'ort', 'der', 'psy', 'ans', 'rad', 'ped', 'med', 'sur', 'obg', 'ana', 'phy', 'pat', 'com', 'med', 'sur']

export const buildFaculty = () => facultyNames.map(([fn, ln, g], i) => {
  const dep = order[i]
  return {
    id: `F${String(i + 1).padStart(3, '0')}`,
    employeeId: `YENC-${dep.toUpperCase()}-${String(101 + i * 7).padStart(4, '0')}`,
    title: 'Dr.', firstName: fn, lastName: ln, name: `Dr. ${fn} ${ln}`, gender: g === 'M' ? 'Male' : 'Female',
    designation: i === 0 ? 'Consultant Pediatrician & Associate Professor' : designations[i % designations.length],
    email: i === 0 ? 'faculty@yencode.edu' : `${fn.toLowerCase()}.${ln.toLowerCase()}@yencode.edu`,
    mobile: `98${String(41000000 + i * 13579).slice(0, 8)}`,
    departmentId: `dep-${dep}`,
    qualifications: i % 5 === 4 ? ['MBBS', 'DNB'] : ['MBBS', 'MD'],
    registrationNo: `TNMC-${54000 + i * 37}`,
    joiningDate: `20${String(10 + (i % 13)).padStart(2, '0')}-0${(i % 9) + 1}-15`,
    specialization: dep === 'ped' ? ['Neonatology', 'Pediatric Pulmonology', 'General Pediatrics'][i % 3] : 'General',
    subjectIds: [], batchIds: [],
    dob: `19${70 + (i % 20)}-0${(i % 9) + 1}-1${i % 9}`, bloodGroup: ['A+', 'B+', 'O+', 'AB+', 'O-'][i % 5],
    address: '', city: 'Chennai', postalCode: '', country: 'India', phone: '', secondaryContact: '', languages: ['English', 'Tamil'],
    photo: null, status: 'Active',
  }
})
