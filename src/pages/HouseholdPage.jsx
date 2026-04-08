import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { useHousehold } from '../context/HouseholdContext'
import MemberList from '../components/household/MemberList'
import InviteManager from '../components/household/InviteManager'

export default function HouseholdPage() {
  const { household, isAdmin, refetch } = useHousehold()
  const [alertTime, setAlertTime] = useState(household?.end_of_day_alert_time?.slice(0, 5) || '21:00')
  const [savingAlert, setSavingAlert] = useState(false)
  const [alertSaved, setAlertSaved] = useState(false)

  const handleSaveAlertTime = async () => {
    setSavingAlert(true)
    await supabase
      .from('households')
      .update({ end_of_day_alert_time: alertTime + ':00' })
      .eq('id', household.id)
    setAlertSaved(true)
    setTimeout(() => setAlertSaved(false), 2000)
    setSavingAlert(false)
  }

  return (
    <div className="px-4 py-4 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">{household?.name}</h1>
        <p className="text-sm text-gray-400">Household settings</p>
      </div>

      {/* Members */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Members</h2>
        <MemberList />
      </section>

      {/* Invite — admin only */}
      {isAdmin && (
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Invite member</h2>
          <div className="bg-white rounded-2xl border border-gray-100 p-4">
            <InviteManager />
          </div>
        </section>
      )}

      {/* Alert time — admin only */}
      {isAdmin && (
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">End-of-day alert</h2>
          <div className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-sm text-gray-600 mb-3">
              Send household alert at this time if tasks are incomplete.
            </p>
            <div className="flex gap-2">
              <input
                type="time"
                value={alertTime}
                onChange={e => setAlertTime(e.target.value)}
                className="flex-1 px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900"
              />
              <button
                onClick={handleSaveAlertTime}
                disabled={savingAlert}
                className="px-4 py-2.5 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {alertSaved ? 'Saved!' : savingAlert ? '…' : 'Save'}
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
