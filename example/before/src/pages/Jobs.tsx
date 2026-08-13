import { useState } from 'react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { useJobs, type JobStatus } from '../hooks/useJobs'
import JobStatusBadge from '../components/JobStatusBadge'

const TABS: { key: string; label: string; status?: JobStatus[]; mine?: boolean }[] = [
   { key: 'open', label: 'Open', status: ['scheduled', 'dispatched', 'on_site'] },
   { key: 'mine', label: 'My jobs', mine: true },
   { key: 'today', label: 'Today', status: ['scheduled', 'dispatched'] },
   { key: 'all', label: 'All' },
]

export default function Jobs() {
   const [tab, setTab] = useState(TABS[0])
   const [search, setSearch] = useState('')
   const { data: jobs = [], isLoading } = useJobs({ status: tab.status, mine: tab.mine })

   const rows = jobs.filter((j: any) => j.title.toLowerCase().includes(search.toLowerCase()))

   return (
      <div className="p-6">
         <div className="mb-4 flex items-center justify-between">
            <h1 className="text-xl font-semibold">Jobs</h1>
            <input className="rounded border px-3 py-1.5 text-sm" placeholder="Search jobs…" value={search} onChange={(e) => setSearch(e.target.value)} />
         </div>

         <nav className="mb-4 flex gap-2">
            {TABS.map((t) => (
               <button key={t.key} onClick={() => setTab(t)} className={t.key === tab.key ? 'border-b-2 border-slate-900 px-3 py-1.5 text-sm' : 'px-3 py-1.5 text-sm text-slate-500'}>
                  {t.label}
               </button>
            ))}
         </nav>

         {isLoading ? (
            <p className="text-sm text-slate-500">Loading…</p>
         ) : (
            <table className="w-full text-sm">
               <thead>
                  <tr className="border-b text-left text-slate-500">
                     <th className="py-2">Job</th>
                     <th>Customer</th>
                     <th>Status</th>
                     <th>Technician</th>
                     <th>Scheduled</th>
                  </tr>
               </thead>
               <tbody>
                  {rows.map((j: any) => (
                     <tr key={j.id} className="border-b hover:bg-slate-50">
                        <td className="py-2"><Link to={`/jobs/${j.id}`} className="font-medium">{j.title}</Link></td>
                        <td>{j.customers?.full_name}</td>
                        <td><JobStatusBadge status={j.status} /></td>
                        <td>{j.profiles?.full_name ?? '—'}</td>
                        <td>{j.scheduled_for ? format(new Date(j.scheduled_for), 'd MMM, HH:mm') : '—'}</td>
                     </tr>
                  ))}
               </tbody>
            </table>
         )}
      </div>
   )
}
