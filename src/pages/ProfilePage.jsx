import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useHousehold } from '../context/HouseholdContext'

export default function ProfilePage() {
  const { user } = useAuth()
  const { membership, refetch } = useHousehold()
  const [displayName, setDisplayName] = useState(membership?.display_name || '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSaveName = async () => {
    setSaving(true)
    await supabase
      .from('household_members')
      .update({ display_name: displayName.trim() })
      .eq('id', membership.id)
    await refetch()
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    setSaving(false)
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
  }

  return (
    <div className="px-4 py-4 space-y-6">
      <h1 className="text-xl font-bold text-gray-900">Profile</h1>

      <section className="bg-white rounded-2xl border border-gray-100 p-4 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <p className="text-gray-600 text-sm">{user?.email}</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Display name</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              className="flex-1 px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900"
              placeholder="Your name"
            />
            <button
              onClick={handleSaveName}
              disabled={saving}
              className="px-4 py-2.5 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              {saved ? 'Saved!' : saving ? '…' : 'Save'}
            </button>
          </div>
        </div>

        <div>
          <p className="text-sm font-medium text-gray-700 mb-1">Role</p>
          <p className="text-gray-600 text-sm capitalize">{membership?.role || 'member'}</p>
        </div>
      </section>

      <button
        onClick={handleSignOut}
        className="w-full py-2.5 px-4 border border-red-200 text-red-600 font-medium rounded-xl hover:bg-red-50 transition-colors"
      >
        Sign out
      </button>
    </div>
  )
}
