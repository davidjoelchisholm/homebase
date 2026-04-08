import { useState, useEffect } from 'react'
import { format } from '../../utils/dateUtils'
import { supabase } from '../../supabaseClient'
import { useAuth } from '../../context/AuthContext'
import { useHousehold } from '../../context/HouseholdContext'
import TaskItem from '../tasks/TaskItem'

export default function DayDetail({ date, instances, onClose, onRefresh, showAllTasks }) {
  const { user } = useAuth()
  const { members } = useHousehold()
  const [dailyStatus, setDailyStatus] = useState(null)
  const [togglingStatus, setTogglingStatus] = useState(false)

  const dateStr = format(date)

  const dayInstances = instances.filter(ti => ti.due_date === dateStr)
  const visibleInstances = showAllTasks
    ? dayInstances
    : dayInstances.filter(ti => ti.assigned_to === user?.id || ti.assigned_to === null)

  const displayDate = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  useEffect(() => {
    supabase
      .from('daily_status')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', dateStr)
      .maybeSingle()
      .then(({ data }) => setDailyStatus(data))
  }, [user?.id, dateStr])

  const toggleWorkingStatus = async () => {
    setTogglingStatus(true)
    const newValue = !dailyStatus?.is_working

    if (dailyStatus) {
      const { data } = await supabase
        .from('daily_status')
        .update({ is_working: newValue, updated_at: new Date().toISOString() })
        .eq('id', dailyStatus.id)
        .select()
        .single()
      setDailyStatus(data)
    } else {
      const { data } = await supabase
        .from('daily_status')
        .insert({
          user_id: user.id,
          household_id: (await supabase.from('household_members').select('household_id').eq('user_id', user.id).single()).data?.household_id,
          date: dateStr,
          is_working: true,
        })
        .select()
        .single()
      setDailyStatus(data)
    }

    setTogglingStatus(false)
    onRefresh()
  }

  const getMemberName = (userId) => {
    const m = members.find(m => m.user_id === userId)
    return m?.display_name || 'Unknown'
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30 z-40"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-2xl shadow-xl max-h-[80vh] flex flex-col">
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-gray-200 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">{displayDate}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-4 pb-8">
          {/* Working status toggle */}
          <div className="flex items-center justify-between py-4 border-b border-gray-100">
            <div>
              <p className="font-medium text-gray-900 text-sm">Working today</p>
              <p className="text-xs text-gray-400">Triggers conditional tasks</p>
            </div>
            <button
              onClick={toggleWorkingStatus}
              disabled={togglingStatus}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                dailyStatus?.is_working ? 'bg-green-600' : 'bg-gray-200'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                  dailyStatus?.is_working ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Task list */}
          <div className="mt-3 space-y-2">
            {visibleInstances.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-6">No tasks for this day</p>
            ) : (
              visibleInstances.map(instance => (
                <TaskItem
                  key={instance.id}
                  instance={instance}
                  getMemberName={getMemberName}
                  onToggle={onRefresh}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </>
  )
}
