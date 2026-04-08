import { useState } from 'react'
import { getMonthDays, formatMonthYear, format } from '../../utils/dateUtils'
import { useAuth } from '../../context/AuthContext'
import DayCell from './DayCell'
import DayDetail from './DayDetail'

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function CalendarView({ instances, onMonthChange, onRefresh, showAllTasks }) {
  const { user } = useAuth()
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [selectedDate, setSelectedDate] = useState(null)

  const days = getMonthDays(year, month)

  const changeMonth = (delta) => {
    let newMonth = month + delta
    let newYear = year
    if (newMonth > 11) { newMonth = 0; newYear++ }
    if (newMonth < 0) { newMonth = 11; newYear-- }
    setMonth(newMonth)
    setYear(newYear)
    onMonthChange(newYear, newMonth)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Month navigation */}
      <div className="flex items-center justify-between px-4 py-3">
        <button
          onClick={() => changeMonth(-1)}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h2 className="font-semibold text-gray-900">{formatMonthYear(year, month)}</h2>
        <button
          onClick={() => changeMonth(1)}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Day labels */}
      <div className="grid grid-cols-7 px-2 mb-1">
        {DAY_LABELS.map(label => (
          <div key={label} className="text-center text-xs font-medium text-gray-400 py-1">
            {label}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1 px-2 flex-1">
        {days.map((dateObj, i) => (
          <DayCell
            key={i}
            dateObj={dateObj}
            instances={instances}
            currentUserId={user?.id}
            showAllTasks={showAllTasks}
            onClick={(date) => setSelectedDate(date)}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 justify-center py-3 text-xs text-gray-500">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-green-600 inline-block" />
          All done
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-green-200 inline-block" />
          Yours done
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-gray-100 inline-block border border-gray-200" />
          Pending
        </span>
      </div>

      {/* Day detail sheet */}
      {selectedDate && (
        <DayDetail
          date={selectedDate}
          instances={instances}
          onClose={() => setSelectedDate(null)}
          onRefresh={onRefresh}
          showAllTasks={showAllTasks}
        />
      )}
    </div>
  )
}
