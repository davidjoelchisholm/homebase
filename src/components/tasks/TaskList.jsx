import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import { useHousehold } from '../../context/HouseholdContext'
import TaskForm from './TaskForm'

const TYPE_LABELS = {
  recurring: 'Recurring',
  conditional: 'Conditional',
  one_time: 'One-time',
  checklist: 'Checklist',
}

export default function TaskList({ tasks, onRefresh }) {
  const { isAdmin, members } = useHousehold()
  const [editingTask, setEditingTask] = useState(null)
  const [showForm, setShowForm] = useState(false)

  const getMemberName = (userId) => {
    const m = members.find(m => m.user_id === userId)
    return m?.display_name || 'Unknown'
  }

  const handleDelete = async (taskId) => {
    if (!confirm('Delete this task? This will remove all future instances.')) return
    await supabase.from('tasks').update({ is_active: false }).eq('id', taskId)
    onRefresh()
  }

  return (
    <div>
      {isAdmin && (
        <div className="mb-4">
          <button
            onClick={() => { setEditingTask(null); setShowForm(true) }}
            className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-200 rounded-xl text-green-600 font-medium hover:border-green-300 hover:bg-green-50 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New task
          </button>
        </div>
      )}

      <div className="space-y-2">
        {tasks.length === 0 && (
          <p className="text-gray-400 text-sm text-center py-8">No tasks yet</p>
        )}
        {tasks.map(task => (
          <div key={task.id} className="flex items-start gap-3 p-4 bg-white rounded-xl border border-gray-100">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-medium text-gray-900">{task.title}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  task.type === 'recurring' ? 'bg-blue-50 text-blue-600' :
                  task.type === 'conditional' ? 'bg-purple-50 text-purple-600' :
                  task.type === 'checklist' ? 'bg-orange-50 text-orange-600' :
                  'bg-gray-50 text-gray-500'
                }`}>
                  {TYPE_LABELS[task.type]}
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                {task.assigned_to ? `Assigned to ${getMemberName(task.assigned_to)}` : 'Unassigned'}
                {task.type === 'recurring' && ` · Every ${task.frequency_value} ${task.frequency_unit}${task.frequency_value > 1 ? 's' : ''}`}
                {task.type === 'conditional' && task.condition_user_id && ` · When ${getMemberName(task.condition_user_id)} is working`}
                {task.due_date && ` · Due ${task.due_date}`}
              </p>
            </div>

            {isAdmin && (
              <div className="flex gap-1 flex-shrink-0">
                <button
                  onClick={() => { setEditingTask(task); setShowForm(true) }}
                  className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button
                  onClick={() => handleDelete(task.id)}
                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {showForm && (
        <TaskForm
          task={editingTask}
          onClose={() => { setShowForm(false); setEditingTask(null) }}
          onSaved={onRefresh}
        />
      )}
    </div>
  )
}
