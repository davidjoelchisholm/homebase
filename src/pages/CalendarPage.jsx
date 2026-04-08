import { useState } from 'react'
import { useTasks } from '../hooks/useTasks'
import CalendarView from '../components/calendar/CalendarView'

export default function CalendarPage() {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [showAllTasks, setShowAllTasks] = useState(true)

  const { instances, loading, refetchInstances } = useTasks(year, month)

  const handleMonthChange = (newYear, newMonth) => {
    setYear(newYear)
    setMonth(newMonth)
  }

  return (
    <div className="flex flex-col h-full">
      {/* View toggle */}
      <div className="flex items-center justify-end px-4 pt-3 pb-1">
        <div className="flex bg-gray-100 rounded-lg p-0.5">
          <button
            onClick={() => setShowAllTasks(false)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              !showAllTasks ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
            }`}
          >
            My Tasks
          </button>
          <button
            onClick={() => setShowAllTasks(true)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              showAllTasks ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
            }`}
          >
            All Tasks
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full" />
        </div>
      ) : (
        <CalendarView
          instances={instances}
          onMonthChange={handleMonthChange}
          onRefresh={refetchInstances}
          showAllTasks={showAllTasks}
        />
      )}
    </div>
  )
}
