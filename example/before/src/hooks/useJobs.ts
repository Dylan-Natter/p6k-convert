import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'

export type JobStatus = 'scheduled' | 'dispatched' | 'on_site' | 'completed' | 'cancelled'

export function useJobs(filters: { status?: JobStatus[]; mine?: boolean } = {}) {
   return useQuery({
      queryKey: ['jobs', filters],
      queryFn: async () => {
         let q = supabase.from('jobs').select('*, customers(full_name), profiles(full_name)').order('scheduled_for', { ascending: true })
         if (filters.status?.length) q = q.in('status', filters.status)
         if (filters.mine) q = q.eq('assigned_to', (await supabase.auth.getUser()).data.user?.id)
         const { data, error } = await q
         if (error) throw error
         return data
      },
   })
}

export function useUpdateJob() {
   const qc = useQueryClient()
   return useMutation({
      mutationFn: async ({ id, ...patch }: { id: string } & Record<string, unknown>) => {
         const { data, error } = await supabase.from('jobs').update(patch).eq('id', id).select().single()
         if (error) throw error
         return data
      },
      onSuccess: () => qc.invalidateQueries({ queryKey: ['jobs'] }),
   })
}
