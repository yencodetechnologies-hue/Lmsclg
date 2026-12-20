import { addDays, today, ymd } from '../lib/utils.js'

export function buildAnnouncements() {
  const t = today(), d = (n) => `${ymd(addDays(t, n))}T09:00:00`
  const a = (id, category, title, body, audience, publishAt, color, extra = {}) => ({ id, category, title, body, audience, departmentIds: [], batchIds: [], publishAt, status: 'Published', banner: color, banner_image: null, createdBy: 'U-ADMIN', createdAt: publishAt, ...extra })
  return [
    a('AN-1', 'Hospital', 'New Pediatric ICU wing opens with 24 additional beds', 'The expanded PICU brings advanced ventilation support and a dedicated family lounge to Level 3. Postings for Phase 3 students will include a PICU rotation from next month.', 'all', d(-1), 'from-teal-400 to-emerald-500'),
    a('AN-2', 'Examination', 'Model examination timetable published', 'The model examination timetable for Phase 3 Part 1 is now available on the Examinations page. Hall tickets will be issued a week before the first paper.', 'students', d(-2), 'from-sky-400 to-indigo-500', { batchIds: ['b-23'] }),
    a('AN-3', 'Events', 'Annual Medical Conference — call for abstracts', 'Submit your research abstracts before 15 January. The best papers will be presented in the plenary session.', 'all', d(-4), 'from-violet-400 to-fuchsia-500'),
    a('AN-4', 'HR', 'Holiday duty roster and compensatory leave policy', 'Faculty on duty during the festive season can apply for compensatory leave within 30 days. Duty swaps must be approved by the HOD.', 'faculty', d(-6), 'from-amber-400 to-orange-500'),
    a('AN-5', 'Clinical', 'Grand rounds: managing bronchiolitis in winter', 'Highlights from this week\u2019s grand rounds with a practical checklist for the ward.', 'all', d(-8), 'from-rose-400 to-pink-500', { departmentIds: ['dep-ped'] }),
    a('AN-6', 'Academic', 'Competency-based logbooks due for review', 'All Phase 3 students must get their competency logbooks certified by their posting faculty before the end of the month.', 'students', d(-10), 'from-lime-400 to-green-500'),
    a('AN-7', 'General', 'Library open till 10 PM during exam season', 'The central library will stay open until 10 PM on weekdays until the university examinations end.', 'all', d(-12), 'from-cyan-400 to-blue-500'),
  ]
}
