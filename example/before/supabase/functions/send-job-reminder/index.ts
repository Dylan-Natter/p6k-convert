// Scheduled every morning at 07:00 (configured in the Supabase dashboard, not in this repo).
// Texts every customer whose job is scheduled for today.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async () => {
   const today = new Date().toISOString().slice(0, 10)

   const { data: jobs, error } = await supabase
      .from('jobs')
      .select('id, title, scheduled_for, customers(full_name, phone)')
      .gte('scheduled_for', `${today}T00:00:00Z`)
      .lte('scheduled_for', `${today}T23:59:59Z`)
      .in('status', ['scheduled', 'dispatched'])

   if (error) return new Response(error.message, { status: 500 })

   for (const job of jobs ?? []) {
      const phone = job.customers?.phone
      if (!phone) continue // no number on file — silently skipped
      await fetch('https://api.twilio.com/2010-04-01/Accounts/' + Deno.env.get('TWILIO_SID') + '/Messages.json', {
         method: 'POST',
         headers: { Authorization: 'Basic ' + Deno.env.get('TWILIO_AUTH'), 'Content-Type': 'application/x-www-form-urlencoded' },
         body: new URLSearchParams({ To: phone, From: Deno.env.get('TWILIO_FROM')!, Body: `We're visiting today for: ${job.title}` }),
      })
   }

   return new Response(JSON.stringify({ sent: jobs?.length ?? 0 }), { headers: { 'Content-Type': 'application/json' } })
})
