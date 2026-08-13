import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useUpdateJob } from '../hooks/useJobs'
import JobStatusBadge from '../components/JobStatusBadge'
import { labourCents } from '../lib/pricing'

export default function JobDetail() {
   const { id } = useParams()
   const update = useUpdateJob()

   const { data: job, isLoading } = useQuery({
      queryKey: ['job', id],
      queryFn: async () => {
         const { data, error } = await supabase.from('jobs').select('*, customers(*), job_equipment(equipment(*))').eq('id', id).single()
         if (error) throw error
         return data
      },
   })

   if (isLoading || !job) return <p className="p-6 text-sm text-slate-500">Loading…</p>

   const estimate = job.started_at && job.completed_at ? labourCents(new Date(job.started_at), new Date(job.completed_at), job.priority, job.callout_fee_cents) : null

   return (
      <div className="p-6">
         <div className="mb-4 flex items-center gap-3">
            <h1 className="text-xl font-semibold">{job.title}</h1>
            <JobStatusBadge status={job.status} />
         </div>

         <dl className="grid grid-cols-2 gap-4 text-sm">
            <div><dt className="text-slate-500">Customer</dt><dd>{job.customers?.full_name}</dd></div>
            <div><dt className="text-slate-500">Site</dt><dd>{[job.site_street, job.site_city, job.site_postcode].filter(Boolean).join(', ')}</dd></div>
            <div><dt className="text-slate-500">Priority</dt><dd>{job.priority}</dd></div>
            <div><dt className="text-slate-500">Estimated hours</dt><dd>{job.estimated_hours ?? '—'}</dd></div>
            <div><dt className="text-slate-500">Equipment</dt><dd>{job.job_equipment?.map((e: any) => e.equipment.name).join(', ') || '—'}</dd></div>
            <div><dt className="text-slate-500">Labour (est.)</dt><dd>{estimate ? `£${(estimate / 100).toFixed(2)}` : '—'}</dd></div>
         </dl>

         <textarea className="mt-4 w-full rounded border p-2 text-sm" rows={4} defaultValue={job.description ?? ''} onBlur={(e) => update.mutate({ id: job.id, description: e.target.value })} />

         <div className="mt-4 flex gap-2">
            {job.status === 'scheduled' && <button onClick={() => update.mutate({ id: job.id, status: 'dispatched' })} className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white">Dispatch</button>}
            {job.status === 'on_site' && <button onClick={() => update.mutate({ id: job.id, status: 'completed' })} className="rounded bg-emerald-600 px-3 py-1.5 text-sm text-white">Complete</button>}
         </div>
      </div>
   )
}
