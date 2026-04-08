import { useTasks } from '../hooks/useTasks'
import TaskList from '../components/tasks/TaskList'

export default function TasksPage() {
  const today = new Date()
  const { tasks, loading, refetchTasks } = useTasks(today.getFullYear(), today.getMonth())

  return (
    <div className="px-4 py-4">
      <h1 className="text-xl font-bold text-gray-900 mb-4">Tasks</h1>
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full" />
        </div>
      ) : (
        <TaskList tasks={tasks} onRefresh={refetchTasks} />
      )}
    </div>
  )
}
