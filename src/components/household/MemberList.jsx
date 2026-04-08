import { useHousehold } from '../../context/HouseholdContext'
import { useAuth } from '../../context/AuthContext'

export default function MemberList() {
  const { members, isAdmin } = useHousehold()
  const { user } = useAuth()

  return (
    <div className="space-y-2">
      {members.map(member => (
        <div key={member.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-semibold text-sm">
            {(member.display_name || '?')[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-gray-900 truncate">
              {member.display_name || 'Unknown'}
              {member.user_id === user?.id && (
                <span className="text-green-600 text-xs ml-1">(you)</span>
              )}
            </p>
            <p className="text-xs text-gray-400 capitalize">{member.role}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
