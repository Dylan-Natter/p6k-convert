// What a job costs. This is the only genuinely FieldKit-specific logic in the app —
// everything else is CRUD around it. Changed four times in the first month.
import { isWeekend, getHours, differenceInMinutes } from 'date-fns'

const BASE_RATE_CENTS_PER_HOUR = 6500
const MINIMUM_BILLABLE_MINUTES = 60
const ROUND_TO_MINUTES = 15

const BANK_HOLIDAYS_2025 = ['2025-01-01', '2025-04-18', '2025-04-21', '2025-05-05', '2025-05-26', '2025-08-25', '2025-12-25', '2025-12-26']

type Priority = 'urgent' | 'normal' | 'low'

/** Out-of-hours, weekend, and bank-holiday work is surcharged; low priority gets a discount. */
export function rateMultiplier(at: Date, priority: Priority): number {
   const day = at.toISOString().slice(0, 10)
   if (BANK_HOLIDAYS_2025.includes(day)) return 2.0
   if (isWeekend(at)) return 1.5

   const hour = getHours(at)
   let m = hour < 8 || hour >= 18 ? 1.35 : 1.0
   if (priority === 'urgent') m += 0.25
   if (priority === 'low') m -= 0.1
   return Math.max(m, 1.0)
}

/** Billable minutes: rounded up to the quarter hour, floored at the minimum callout. */
export function billableMinutes(startedAt: Date, completedAt: Date): number {
   const raw = Math.max(differenceInMinutes(completedAt, startedAt), 0)
   const rounded = Math.ceil(raw / ROUND_TO_MINUTES) * ROUND_TO_MINUTES
   return Math.max(rounded, MINIMUM_BILLABLE_MINUTES)
}

export function labourCents(startedAt: Date, completedAt: Date, priority: Priority, calloutFeeCents: number): number {
   const minutes = billableMinutes(startedAt, completedAt)
   const hours = minutes / 60
   return Math.round(hours * BASE_RATE_CENTS_PER_HOUR * rateMultiplier(startedAt, priority)) + calloutFeeCents
}
