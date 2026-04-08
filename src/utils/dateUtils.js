/**
 * Lightweight date utilities — no external dep needed for these simple ops.
 */

export function format(date) {
  const d = typeof date === 'string' ? new Date(date + 'T00:00:00') : date
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export function addWeeks(date, weeks) {
  return addDays(date, weeks * 7)
}

export function addMonths(date, months) {
  const d = new Date(date)
  d.setMonth(d.getMonth() + months)
  return d
}

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
}

export function eachDayOfInterval(start, end) {
  const days = []
  let current = new Date(start)
  const endDate = new Date(end)
  while (current <= endDate) {
    days.push(new Date(current))
    current = addDays(current, 1)
  }
  return days
}

export function isSameDay(a, b) {
  return format(a) === format(b)
}

export function isToday(date) {
  return format(date) === format(new Date())
}

export function getMonthDays(year, month) {
  // Returns array of Date objects to fill calendar grid (including leading/trailing days)
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)

  const days = []

  // Pad leading days (Sunday = 0)
  const startPad = firstDay.getDay()
  for (let i = startPad - 1; i >= 0; i--) {
    days.push({ date: addDays(firstDay, -(i + 1)), isCurrentMonth: false })
  }

  // Current month days
  for (let d = 1; d <= lastDay.getDate(); d++) {
    days.push({ date: new Date(year, month, d), isCurrentMonth: true })
  }

  // Pad trailing days to complete last row
  const remaining = 7 - (days.length % 7)
  if (remaining < 7) {
    for (let i = 1; i <= remaining; i++) {
      days.push({ date: addDays(lastDay, i), isCurrentMonth: false })
    }
  }

  return days
}

export function formatMonthYear(year, month) {
  return new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export function formatDayOfMonth(date) {
  return date.getDate()
}
