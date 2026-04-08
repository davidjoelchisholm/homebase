import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../supabaseClient'
import { useHousehold } from '../context/HouseholdContext'
import { generateTaskInstances } from '../utils/taskEngine'

export function useTasks(year, month) {
  const { household } = useHousehold()
  const [tasks, setTasks] = useState([])
  const [instances, setInstances] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchInstances = useCallback(async () => {
    if (!household?.id) return

    // Run the engine first to ensure instances exist
    await generateTaskInstances(household.id, year, month)

    const monthStart = `${year}-${String(month + 1).padStart(2, '0')}-01`
    const lastDay = new Date(year, month + 1, 0).getDate()
    const monthEnd = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`

    const { data, error } = await supabase
      .from('task_instances')
      .select('*, tasks(title, type)')
      .eq('household_id', household.id)
      .gte('due_date', monthStart)
      .lte('due_date', monthEnd)

    if (!error) setInstances(data || [])
  }, [household?.id, year, month])

  const fetchTasks = useCallback(async () => {
    if (!household?.id) return
    const { data, error } = await supabase
      .from('tasks')
      .select('*, checklist_items(*)')
      .eq('household_id', household.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
    if (!error) setTasks(data || [])
  }, [household?.id])

  useEffect(() => {
    if (!household?.id) return
    setLoading(true)
    Promise.all([fetchTasks(), fetchInstances()]).finally(() => setLoading(false))
  }, [fetchTasks, fetchInstances, household?.id])

  // Real-time subscription for task_instances
  useEffect(() => {
    if (!household?.id) return

    const channel = supabase
      .channel(`task-instances-${household.id}-${year}-${month}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'task_instances',
        filter: `household_id=eq.${household.id}`,
      }, () => fetchInstances())
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [household?.id, year, month, fetchInstances])

  return { tasks, instances, loading, refetchTasks: fetchTasks, refetchInstances: fetchInstances }
}
