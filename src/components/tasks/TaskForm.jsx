import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import { useHousehold } from '../../context/HouseholdContext'
import { useAuth } from '../../context/AuthContext'
import { format } from '../../utils/dateUtils'

const TASK_TYPES = [
  { value: 'recurring', label: 'Recurring', description: 'Repeats on a schedule' },
  { value: 'conditional', label: 'Conditional', description: 'Triggers based on working status' },
  { value: 'one_time', label: 'One-time', description: 'Due on a specific date' },
  { value: 'checklist', label: 'Checklist', description: 'Task with sub-items' },
]

export default function TaskForm({ task, onClose, onSaved }) {
  const { household, members } = useHousehold()
  const { user } = useAuth()

  const [title, setTitle] = useState(task?.title || '')
  const [type, setType] = useState(task?.type || 'recurring')
  const [assignedTo, setAssignedTo] = useState(task?.assigned_to || '')
  const [frequencyValue, setFrequencyValue] = useState(task?.frequency_value || 1)
  const [frequencyUnit, setFrequencyUnit] = useState(task?.frequency_unit || 'week')
  const [anchorDate, setAnchorDate] = useState(task?.anchor_date || format(new Date()))
  const [conditionUserId, setConditionUserId] = useState(task?.condition_user_id || '')
  const [dueDate, setDueDate] = useState(task?.due_date || format(new Date()))
  const [checklistItems, setChecklistItems] = useState(
    task?.checklist_items?.map(i => i.title) || ['']
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const addChecklistItem = () => setChecklistItems(prev => [...prev, ''])
  const updateChecklistItem = (i, val) => setChecklistItems(prev => prev.map((item, idx) => idx === i ? val : item))
  const removeChecklistItem = (i) => setChecklistItems(prev => prev.filter((_, idx) => idx !== i))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const taskData = {
        household_id: household.id,
        title: title.trim(),
        type,
        assigned_to: assignedTo || null,
        created_by: user.id,
      }

      if (type === 'recurring') {
        taskData.frequency_value = frequencyValue
        taskData.frequency_unit = frequencyUnit
        taskData.anchor_date = anchorDate
      } else if (type === 'conditional') {
        taskData.condition_type = 'user_working'
        taskData.condition_user_id = conditionUserId || null
      } else if (type === 'one_time' || type === 'checklist') {
        taskData.due_date = dueDate
      }

      let savedTask
      if (task?.id) {
        const { data, error: updateErr } = await supabase
          .from('tasks')
          .update(taskData)
          .eq('id', task.id)
          .select()
          .single()
        if (updateErr) throw updateErr
        savedTask = data
      } else {
        const { data, error: insertErr } = await supabase
          .from('tasks')
          .insert(taskData)
          .select()
          .single()
        if (insertErr) throw insertErr
        savedTask = data
      }

      // Handle checklist items
      if (type === 'checklist') {
        // Delete existing items if editing
        if (task?.id) {
          await supabase.from('checklist_items').delete().eq('task_id', task.id)
        }

        const items = checklistItems
          .filter(item => item.trim())
          .map((item, idx) => ({ task_id: savedTask.id, title: item.trim(), sort_order: idx }))

        if (items.length > 0) {
          const { error: itemsErr } = await supabase.from('checklist_items').insert(items)
          if (itemsErr) throw itemsErr
        }
      }

      onSaved()
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40">
      <div className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">{task ? 'Edit task' : 'New task'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-4 space-y-4">
          {error && (
            <div className="bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg">{error}</div>
          )}

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Task name"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900"
            />
          </div>

          {/* Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
            <div className="grid grid-cols-2 gap-2">
              {TASK_TYPES.map(t => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    type === t.value
                      ? 'border-green-600 bg-green-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <p className={`text-sm font-medium ${type === t.value ? 'text-green-700' : 'text-gray-900'}`}>
                    {t.label}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">{t.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Assign to */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Assign to</label>
            <select
              value={assignedTo}
              onChange={e => setAssignedTo(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900 bg-white"
            >
              <option value="">Anyone (unassigned)</option>
              {members.map(m => (
                <option key={m.user_id} value={m.user_id}>{m.display_name}</option>
              ))}
            </select>
          </div>

          {/* Recurring fields */}
          {type === 'recurring' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Every</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={frequencyValue}
                    onChange={e => setFrequencyValue(parseInt(e.target.value))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                  <select
                    value={frequencyUnit}
                    onChange={e => setFrequencyUnit(e.target.value)}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900 bg-white"
                  >
                    <option value="day">Days</option>
                    <option value="week">Weeks</option>
                    <option value="month">Months</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Starting from</label>
                <input
                  type="date"
                  required
                  value={anchorDate}
                  onChange={e => setAnchorDate(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900"
                />
              </div>
            </div>
          )}

          {/* Conditional fields */}
          {type === 'conditional' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Trigger when this person is working
              </label>
              <select
                value={conditionUserId}
                onChange={e => setConditionUserId(e.target.value)}
                required
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900 bg-white"
              >
                <option value="">Select person</option>
                {members.map(m => (
                  <option key={m.user_id} value={m.user_id}>{m.display_name}</option>
                ))}
              </select>
            </div>
          )}

          {/* One-time / checklist due date */}
          {(type === 'one_time' || type === 'checklist') && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Due date</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900"
              />
            </div>
          )}

          {/* Checklist items */}
          {type === 'checklist' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Checklist items</label>
              <div className="space-y-2">
                {checklistItems.map((item, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      type="text"
                      value={item}
                      onChange={e => updateChecklistItem(i, e.target.value)}
                      placeholder={`Item ${i + 1}`}
                      className="flex-1 px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900 text-sm"
                    />
                    {checklistItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeChecklistItem(i)}
                        className="text-gray-400 hover:text-red-500 p-1"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addChecklistItem}
                  className="text-sm text-green-600 hover:text-green-700 font-medium"
                >
                  + Add item
                </button>
              </div>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? 'Saving…' : task ? 'Save changes' : 'Create task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
