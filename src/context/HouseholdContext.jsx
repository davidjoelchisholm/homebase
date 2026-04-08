import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from './AuthContext'

const HouseholdContext = createContext(null)

export function HouseholdProvider({ children }) {
  const { user } = useAuth()
  const [household, setHousehold] = useState(null)
  const [members, setMembers] = useState([])
  const [membership, setMembership] = useState(null) // current user's membership row
  const [loading, setLoading] = useState(true)

  const fetchHousehold = useCallback(async () => {
    if (!user) {
      setHousehold(null)
      setMembers([])
      setMembership(null)
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      // Find this user's household membership
      const { data: memberRow, error: memberErr } = await supabase
        .from('household_members')
        .select('*, households(*)')
        .eq('user_id', user.id)
        .maybeSingle()

      if (memberErr) throw memberErr

      if (!memberRow) {
        setHousehold(null)
        setMembers([])
        setMembership(null)
        setLoading(false)
        return
      }

      setHousehold(memberRow.households)
      setMembership(memberRow)

      // Fetch all members of this household
      const { data: allMembers, error: membersErr } = await supabase
        .from('household_members')
        .select('*')
        .eq('household_id', memberRow.household_id)

      if (membersErr) throw membersErr
      setMembers(allMembers)
    } catch (err) {
      console.error('Error fetching household:', err)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    fetchHousehold()
  }, [fetchHousehold])

  // Real-time subscription for household_members changes
  useEffect(() => {
    if (!household?.id) return

    const channel = supabase
      .channel(`household-members-${household.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'household_members',
        filter: `household_id=eq.${household.id}`,
      }, () => {
        fetchHousehold()
      })
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [household?.id, fetchHousehold])

  const isAdmin = membership?.role === 'admin'

  return (
    <HouseholdContext.Provider value={{ household, members, membership, isAdmin, loading, refetch: fetchHousehold }}>
      {children}
    </HouseholdContext.Provider>
  )
}

export function useHousehold() {
  const ctx = useContext(HouseholdContext)
  if (!ctx) throw new Error('useHousehold must be used within HouseholdProvider')
  return ctx
}
