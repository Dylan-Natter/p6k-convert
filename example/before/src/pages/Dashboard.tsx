import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'

export default function Dashboard() {
   const { data } = useQuery({
      queryKey: ['dashboard'],
      queryFn: async () => {
         const [open, today, unpaid] = await Promise.all([
            supabase.from('jobs').select('id', { count: 'exact', head: true }).in('status', ['scheduled', 'dispatched', 'on_site']),
            supabase.from('jobs').select('id', { count: 'exact', head: true }).gte('scheduled_for', new Date().toISOString().slice(0, 10)),
            supabase.from('invoices').select('total_cents').in('status', ['sent']),
         ])
         return {
            open: open.count ?? 0,
            today: today.count ?? 0,
            outstanding: (unpaid.data ?? []).reduce((s: number, i: any) => s + i.total_cents, 0),
         }
      },
   })

   return (
      <div className="grid grid-cols-3 gap-4 p-6">
         <Tile label="Open jobs" value={data?.open ?? 0} />
         <Tile label="Scheduled today" value={data?.today ?? 0} />
         <Tile label="Outstanding" value={`£${((data?.outstanding ?? 0) / 100).toFixed(2)}`} />
      </div>
   )
}

function Tile({ label, value }: { label: string; value: number | string }) {
   return (
      <div className="rounded border p-4">
         <p className="text-xs uppercase text-slate-500">{label}</p>
         <p className="mt-1 text-2xl font-semibold">{value}</p>
      </div>
   )
}
