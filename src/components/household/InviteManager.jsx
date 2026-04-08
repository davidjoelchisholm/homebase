import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useHousehold } from '../../context/HouseholdContext'
import { createInviteLink } from '../../utils/inviteUtils'

export default function InviteManager() {
  const { user } = useAuth()
  const { household } = useHousehold()
  const [inviteUrl, setInviteUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  const handleGenerate = async () => {
    setError('')
    setLoading(true)
    try {
      const url = await createInviteLink(household.id, user.id)
      setInviteUrl(url)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(inviteUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-600">
        Generate an invite link to share with household members. Links expire after 7 days.
      </p>

      {error && (
        <div className="bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg">{error}</div>
      )}

      {inviteUrl ? (
        <div className="flex gap-2">
          <input
            type="text"
            readOnly
            value={inviteUrl}
            className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 text-gray-700 truncate"
          />
          <button
            onClick={handleCopy}
            className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors whitespace-nowrap"
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      ) : (
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="w-full py-2.5 px-4 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
        >
          {loading ? 'Generating…' : 'Generate invite link'}
        </button>
      )}

      {inviteUrl && (
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
        >
          Generate new link
        </button>
      )}
    </div>
  )
}
