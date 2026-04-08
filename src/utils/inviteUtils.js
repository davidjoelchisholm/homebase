import { supabase } from '../supabaseClient'

export function generateToken() {
  const arr = new Uint8Array(24)
  crypto.getRandomValues(arr)
  return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('')
}

export async function createInviteLink(householdId, createdBy) {
  const token = generateToken()
  const { data, error } = await supabase
    .from('invite_tokens')
    .insert({ household_id: householdId, token, created_by: createdBy })
    .select()
    .single()

  if (error) throw error

  const url = `${window.location.origin}/invite/${data.token}`
  return url
}

export async function validateInviteToken(token) {
  const { data, error } = await supabase
    .from('invite_tokens')
    .select('*, households(name)')
    .eq('token', token)
    .is('used_by', null)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle()

  if (error) throw error
  return data // null if invalid/expired
}

export async function acceptInvite(token, userId) {
  // Get the token row
  const { data: tokenRow, error: tokenErr } = await supabase
    .from('invite_tokens')
    .select('*')
    .eq('token', token)
    .is('used_by', null)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle()

  if (tokenErr) throw tokenErr
  if (!tokenRow) throw new Error('Invalid or expired invite link.')

  // Check user isn't already in a household
  const { data: existing } = await supabase
    .from('household_members')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle()

  if (existing) throw new Error('You are already a member of a household.')

  // Check household isn't full (max 6)
  const { data: currentMembers, error: countErr } = await supabase
    .from('household_members')
    .select('id')
    .eq('household_id', tokenRow.household_id)

  if (countErr) throw countErr
  if (currentMembers.length >= 6) throw new Error('This household is full (max 6 members).')

  // Add member
  const { error: memberErr } = await supabase
    .from('household_members')
    .insert({
      household_id: tokenRow.household_id,
      user_id: userId,
      display_name: null, // will be set in profile
      role: 'member',
    })

  if (memberErr) throw memberErr

  // Mark token as used
  await supabase
    .from('invite_tokens')
    .update({ used_by: userId, used_at: new Date().toISOString() })
    .eq('id', tokenRow.id)

  return tokenRow.household_id
}
