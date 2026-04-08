import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import { useAuth } from '../../context/AuthContext'

export default function TaskItem({ instance, getMemberName, onToggle }) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)

  const { tasks: task } = instance
  const isChecklist = task?.type === 'checklist'

  const handleToggle = async () => {
    if (loading) return
    setLoading(true)

    const newVal = !instance.is_complete
    await supabase
      .from('task_instances')
      .update({
        is_complete: newVal,
        completed_by: newVal ? user.id : null,
        completed_at: newVal ? new Date().toISOString() : null,
      })
      .eq('id', instance.id)

    setLoading(false)
    onToggle()
  }

  const assignedName = instance.assigned_to
    ? getMemberName(instance.assigned_to)
    : 'Anyone'

  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
        instance.is_complete
          ? 'bg-green-50 border-green-100'
          : 'bg-white border-gray-100'
      }`}
    >
      {/* Checkbox */}
      <button
        onClick={handleToggle}
        disabled={loading}
        className={`
          flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center
          transition-all duration-200
          ${instance.is_complete
            ? 'bg-green-600 border-green-600'
            : 'border-gray-300 hover:border-green-400'
          }
        `}
      >
        {instance.is_complete && (
          <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>

      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium truncate ${instance.is_complete ? 'line-through text-gray-400' : 'text-gray-900'}`}>
          {task?.title || 'Task'}
        </p>
        <p className="text-xs text-gray-400 mt-0.5">
          {assignedName}
          {instance.is_complete && instance.completed_by && (
            <> · Done by {getMemberName(instance.completed_by)}</>
          )}
        </p>
      </div>

      {/* Type badge */}
      <span className={`text-xs px-2 py-0.5 rounded-full ${
        task?.type === 'recurring' ? 'bg-blue-50 text-blue-600' :
        task?.type === 'conditional' ? 'bg-purple-50 text-purple-600' :
        task?.type === 'checklist' ? 'bg-orange-50 text-orange-600' :
        'bg-gray-50 text-gray-500'
      }`}>
        {task?.type === 'one_time' ? 'once' : task?.type}
      </span>
    </div>
  )
}
