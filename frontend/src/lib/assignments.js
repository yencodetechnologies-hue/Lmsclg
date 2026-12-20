import { ymd } from './utils.js'
// Effective status of a student's assignment, including Not Started and Overdue
export function assignmentStatus(a, sub) {
  const overdue = a.dueDate < ymd(new Date())
  if (!sub || sub.status === 'In Progress') return overdue ? 'Overdue' : sub ? 'In Progress' : 'Not Started'
  return sub.status
}
