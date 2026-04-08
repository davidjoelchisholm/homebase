import { supabase } from '../supabaseClient'
import { addDays, addWeeks, addMonths, startOfMonth, endOfMonth, eachDayOfInterval, format } from '../utils/dateUtils'

/**
 * Generate task instances for the given month.
 * Called whenever the calendar month changes or on app load.
 */
export async function generateTaskInstances(householdId, year, month) {
  if (!householdId) return

  const monthStart = new Date(year, month, 1)
  const monthEnd = endOfMonth(monthStart)

  // Fetch all active tasks for this household
  const { data: tasks, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('household_id', householdId)
    .eq('is_active', true)

  if (error) {
    console.error('Error fetching tasks:', error)
    return
  }

  // Fetch daily working status for this month
  const { data: dailyStatuses } = await supabase
    .from('daily_status')
    .select('*')
    .eq('household_id', householdId)
    .gte('date', format(monthStart))
    .lte('date', format(monthEnd))

  const statusMap = {} // { 'userId_date': isWorking }
  for (const s of dailyStatuses || []) {
    statusMap[`${s.user_id}_${s.date}`] = s.is_working
  }

  const instancesToUpsert = []

  for (const task of tasks) {
    switch (task.type) {
      case 'recurring':
        instancesToUpsert.push(...getRecurringInstances(task, monthStart, monthEnd))
        break
      case 'conditional':
        instancesToUpsert.push(...getConditionalInstances(task, monthStart, monthEnd, statusMap))
        break
      case 'one_time':
        instancesToUpsert.push(...getOneTimeInstances(task, monthStart, monthEnd))
        break
      case 'checklist':
        instancesToUpsert.push(...getOneTimeInstances(task, monthStart, monthEnd))
        break
    }
  }

  if (instancesToUpsert.length === 0) return

  // Upsert instances (ignore_duplicates via on_conflict)
  const { error: upsertErr } = await supabase
    .from('task_instances')
    .upsert(instancesToUpsert, {
      onConflict: 'task_id,due_date',
      ignoreDuplicates: true,
    })

  if (upsertErr) {
    console.error('Error upserting task instances:', upsertErr)
  }
}

function getRecurringInstances(task, monthStart, monthEnd) {
  if (!task.anchor_date || !task.frequency_value || !task.frequency_unit) return []

  const instances = []
  let current = new Date(task.anchor_date + 'T00:00:00')

  // Walk forward from anchor until we pass monthStart
  while (current < monthStart) {
    current = advanceByFrequency(current, task.frequency_value, task.frequency_unit)
  }

  // Walk backward from anchor if we overshot (anchor > monthStart)
  // Actually re-approach: find first occurrence on or before monthEnd within month
  // Reset and iterate properly
  current = new Date(task.anchor_date + 'T00:00:00')

  // Find the first date in/before the month
  while (current > monthEnd) {
    current = rewindByFrequency(current, task.frequency_value, task.frequency_unit)
  }

  // Now walk backwards to find first relevant date
  while (addByFrequency(current, -task.frequency_value, task.frequency_unit) >= monthStart) {
    current = addByFrequency(current, -task.frequency_value, task.frequency_unit)
  }

  // Now walk forward through the month
  while (current <= monthEnd) {
    if (current >= monthStart) {
      instances.push(makeInstance(task, format(current)))
    }
    current = advanceByFrequency(current, task.frequency_value, task.frequency_unit)
  }

  return instances
}

function advanceByFrequency(date, value, unit) {
  switch (unit) {
    case 'day': return addDays(date, value)
    case 'week': return addWeeks(date, value)
    case 'month': return addMonths(date, value)
    default: return addDays(date, value)
  }
}

function rewindByFrequency(date, value, unit) {
  return addByFrequency(date, -value, unit)
}

function addByFrequency(date, value, unit) {
  switch (unit) {
    case 'day': return addDays(date, value)
    case 'week': return addWeeks(date, value)
    case 'month': return addMonths(date, value)
    default: return addDays(date, value)
  }
}

function getConditionalInstances(task, monthStart, monthEnd, statusMap) {
  if (task.condition_type !== 'user_working' || !task.condition_user_id) return []

  const instances = []
  const days = eachDayOfInterval(monthStart, monthEnd)

  for (const day of days) {
    const dateStr = format(day)
    const key = `${task.condition_user_id}_${dateStr}`
    if (statusMap[key]) {
      instances.push(makeInstance(task, dateStr))
    }
  }

  return instances
}

function getOneTimeInstances(task, monthStart, monthEnd) {
  if (!task.due_date) return []
  const due = new Date(task.due_date + 'T00:00:00')
  if (due >= monthStart && due <= monthEnd) {
    return [makeInstance(task, task.due_date)]
  }
  return []
}

function makeInstance(task, dueDate) {
  return {
    task_id: task.id,
    household_id: task.household_id,
    assigned_to: task.assigned_to,
    due_date: dueDate,
    is_complete: false,
  }
}
