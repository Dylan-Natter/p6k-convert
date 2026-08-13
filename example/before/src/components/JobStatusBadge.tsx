import type { JobStatus } from '../hooks/useJobs'

const TONE: Record<JobStatus, string> = {
   scheduled: 'bg-slate-100 text-slate-700',
   dispatched: 'bg-blue-100 text-blue-700',
   on_site: 'bg-amber-100 text-amber-800',
   completed: 'bg-emerald-100 text-emerald-700',
   cancelled: 'bg-rose-100 text-rose-700',
}

const LABEL: Record<JobStatus, string> = {
   scheduled: 'Scheduled',
   dispatched: 'Dispatched',
   on_site: 'On Site',
   completed: 'Completed',
   cancelled: 'Cancelled',
}

export default function JobStatusBadge({ status }: { status: JobStatus }) {
   return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TONE[status]}`}>{LABEL[status]}</span>
}
