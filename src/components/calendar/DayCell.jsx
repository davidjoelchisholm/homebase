import { format, isToday } from '../../utils/dateUtils'
import { getDayStatus } from '../../utils/calendarUtils'

export default function DayCell({ dateObj, instances, currentUserId, onClick, showAllTasks }) {
  const { date, isCurrentMonth } = dateObj
  const dateStr = format(date)
  const today = isToday(date)

  const relevantInstances = showAllTasks
    ? instances.filter(ti => ti.due_date === dateStr)
    : instances.filter(ti => ti.due_date === dateStr && (ti.assigned_to === currentUserId || ti.assigned_to === null))

  const status = getDayStatus(dateStr, instances, currentUserId)

  let bgClass = 'bg-white'
  if (isCurrentMonth) {
    if (status === 'household') bgClass = 'bg-green-600'
    else if (status === 'personal') bgClass = 'bg-green-200'
  }

  const textClass = status === 'household'
    ? 'text-white'
    : isCurrentMonth
      ? 'text-gray-900'
      : 'text-gray-300'

  const dotCount = Math.min(relevantInstances.length, 3)

  return (
    <button
      onClick={() => isCurrentMonth && onClick(date)}
      disabled={!isCurrentMonth}
      className={`
        relative aspect-square flex flex-col items-center justify-start pt-1.5 rounded-xl
        transition-all duration-150
        ${bgClass}
        ${isCurrentMonth ? 'cursor-pointer active:scale-95' : 'cursor-default'}
        ${today && status !== 'household' ? 'ring-2 ring-green-600 ring-inset' : ''}
      `}
    >
      <span className={`text-sm font-medium leading-none ${textClass}`}>
        {date.getDate()}
      </span>

      {/* Task dots */}
      {dotCount > 0 && (
        <div className="flex gap-0.5 mt-1">
          {Array.from({ length: dotCount }).map((_, i) => (
            <span
              key={i}
              className={`w-1 h-1 rounded-full ${
                status === 'household' ? 'bg-white/60' : 'bg-green-500'
              }`}
            />
          ))}
        </div>
      )}
    </button>
  )
}
