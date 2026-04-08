/**
 * Determine the color status of a calendar day.
 *
 * Returns: 'household' | 'personal' | 'neutral'
 *
 * household: ALL task instances for this household on this date are complete
 * personal:  All task instances assigned to currentUserId on this date are complete
 *            (and there's at least one)
 * neutral:   Zero tasks, or some are incomplete
 */
export function getDayStatus(dateStr, taskInstances, currentUserId) {
  const dayInstances = taskInstances.filter(ti => ti.due_date === dateStr)

  if (dayInstances.length === 0) return 'neutral'

  const allComplete = dayInstances.every(ti => ti.is_complete)
  if (allComplete) return 'household'

  const myInstances = dayInstances.filter(ti => ti.assigned_to === currentUserId)
  if (myInstances.length > 0 && myInstances.every(ti => ti.is_complete)) return 'personal'

  return 'neutral'
}

/**
 * Filter task instances for the "My Tasks" view.
 * Shows tasks assigned to me OR unassigned tasks.
 */
export function filterMyTasks(taskInstances, currentUserId) {
  return taskInstances.filter(
    ti => ti.assigned_to === currentUserId || ti.assigned_to === null
  )
}
