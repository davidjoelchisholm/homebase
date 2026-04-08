import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { validateInviteToken, acceptInvite } from '../../utils/inviteUtils'

export default function InviteAccept() {
  const { token } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [tokenData, setTokenData] = useState(null)
  const [status, setStatus] = useState('loading') // loading | valid | invalid | joining | error
  const [error, setError] = useState('')

  useEffect(() => {
    validateInviteToken(token).then(data => {
      if (data) {
        setTokenData(data)
        setStatus('valid')
      } else {
        setStatus('invalid')
      }
    }).catch(() => setStatus('invalid'))
  }, [token])

  const handleJoin = async () => {
    if (!user) {
      navigate(`/signup?invite=${token}`)
      return
    }

    setStatus('joining')
    try {
      await acceptInvite(token, user.id)
      navigate('/')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (status === 'invalid') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
        <div className="text-4xl mb-4">🔗</div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Invalid invite link</h2>
        <p className="text-gray-500 mb-6">This link is expired or has already been used.</p>
        <Link to="/" className="text-green-600 font-medium hover:underline">Go home</Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-600 rounded-2xl mb-4">
            <svg className="w-9 h-9 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">You're invited!</h1>
          <p className="text-gray-500 mt-2">
            Join <span className="font-semibold text-gray-900">{tokenData?.households?.name}</span> on HomeBase
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          {status === 'error' && (
            <div className="bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">{error}</div>
          )}

          {user ? (
            <>
              <p className="text-sm text-gray-600 mb-4">
                Signed in as <span className="font-medium">{user.email}</span>
              </p>
              <button
                onClick={handleJoin}
                disabled={status === 'joining'}
                className="w-full py-2.5 px-4 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
              >
                {status === 'joining' ? 'Joining…' : 'Join household'}
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-gray-600 mb-4">
                You need an account to join this household.
              </p>
              <button
                onClick={handleJoin}
                className="w-full py-2.5 px-4 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors"
              >
                Create account & join
              </button>
              <p className="text-center text-sm text-gray-500 mt-3">
                Already have an account?{' '}
                <Link to={`/login?invite=${token}`} className="text-green-600 font-medium hover:underline">Sign in</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
