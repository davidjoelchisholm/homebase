/**
 * HomeBase — End-of-Day Alert Edge Function
 *
 * Schedule this to run every minute via pg_cron or Supabase cron:
 *   select cron.schedule('end-of-day-alert', '* * * * *', $$
 *     select net.http_post(
 *       url := 'https://<project-ref>.functions.supabase.co/end-of-day-alert',
 *       headers := '{"Authorization": "Bearer <service_role_key>"}'::jsonb
 *     );
 *   $$);
 *
 * Or deploy as a Supabase scheduled function.
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

serve(async (_req) => {
  const now = new Date()
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`
  const today = now.toISOString().split('T')[0]

  // Find households whose alert time matches the current minute
  const { data: households, error: householdsErr } = await supabase
    .from('households')
    .select('id, name, end_of_day_alert_time')

  if (householdsErr) {
    console.error('Error fetching households:', householdsErr)
    return new Response('Error', { status: 500 })
  }

  const results = []

  for (const household of households ?? []) {
    const alertTime = household.end_of_day_alert_time?.slice(0, 5) + ':00'
    if (alertTime !== currentTime) continue

    // Check for incomplete tasks today
    const { data: incomplete } = await supabase
      .from('task_instances')
      .select('id')
      .eq('household_id', household.id)
      .eq('due_date', today)
      .eq('is_complete', false)

    if (!incomplete || incomplete.length === 0) {
      results.push(`${household.name}: all tasks complete, no alert`)
      continue
    }

    // Get all household members
    const { data: members } = await supabase
      .from('household_members')
      .select('user_id')
      .eq('household_id', household.id)

    if (!members || members.length === 0) continue

    // Insert in-app notifications for each member
    const notifications = members.map(m => ({
      household_id: household.id,
      user_id: m.user_id,
      message: `⚠️ ${incomplete.length} task${incomplete.length === 1 ? '' : 's'} still incomplete in ${household.name}`,
      is_read: false,
    }))

    const { error: notifErr } = await supabase
      .from('notifications')
      .insert(notifications)

    if (notifErr) {
      console.error(`Error inserting notifications for ${household.name}:`, notifErr)
    }

    results.push(`${household.name}: alerted ${members.length} members (${incomplete.length} tasks incomplete)`)
  }

  return new Response(JSON.stringify({ ok: true, results }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
