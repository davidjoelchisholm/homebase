import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { useAuth } from '../../context/AuthContext'
import { useHousehold } from '../../context/HouseholdContext'

export default function HouseholdSetup() {
  const { user } = useAuth()
  const { refetch } = useHousehold()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [displayName, setDisplayName] = useState(user?.user_metadata?.display_name || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Create the household
      const { data: household, error: householdErr } = await supabase
        .from('households')
        .insert({ name: name.trim(), admin_user_id: user.id })
        .select()
        .single()

      if (householdErr) throw householdErr

      // Add current user as admin member
      const { error: memberErr } = await supabase
        .from('household_members')
        .insert({
          household_id: household.id,
          user_id: user.id,
          display_name: displayName.trim() || user.email,
          role: 'admin',
        })

      if (memberErr) throw memberErr

      await refetch()
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-600 rounded-2xl mb-4">
            <svg className="w-9 h-9 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Create your household</h1>
          <p className="text-gray-500 mt-1">Set up your home base</p>
        </div>

        <form onSubmit={handleCreate} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          {error && (
            <div className="bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Your name</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-gray-900"
              placeholder="How should we call you?"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Household name</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-gray-900"
              placeholder="The Smith House, Apt 4B, etc."
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? 'Creating…' : 'Create household'}
          </button>
        </form>
      </div>
    </div>
  )
}
