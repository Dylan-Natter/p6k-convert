# FieldKit — conversion report

**Source** — React 18 + Vite + TypeScript + Tailwind + shadcn/ui, Supabase (Postgres, auth, RLS,
edge functions). 13 files in this tree, as of the `20250203141500` migration.
**Read** — both migrations in full, the edge function, the router, three pages, the data hooks, the
status badge, and `lib/pricing.ts`.
**Not read** — nothing was skipped, but see Caveats: this tree is a representative subset of the
real app and the counts below cover only what's here.

## The short answer

Six source tables become **four** p6k tables. Three of the four extend a root object and inherit most
of what they need: jobs are Work, equipment is a Thing, customers are People. One table (`profiles`)
converts to nothing at all, and one (`job_equipment`) collapses into a multi-valued reference.

Of 311 lines of application code, **about 207 — two thirds — convert to nothing**: auth, the data
hooks, the router, four screens' worth of list and detail markup, and the status badge. Five of the
app's eight screens disappear entirely; the two that survive survive as configuration rather than
code.

**One thing needs real work**: the rate rules in `lib/pricing.ts`. Bank holidays, weekend and
out-of-hours multipliers, quarter-hour rounding and a minimum callout do not fit a calculated column,
and the bank-holiday list is hard-coded and already a year out of date. Estimate it separately.

## What the data model becomes

| Source table | Rows about | p6k | Declared columns |
| ------------ | ---------- | --- | ---------------- |
| `jobs` | a visit to be carried out | extends `s_work` | 10 added, 3 adjusted |
| `customers` | a person the business works for | extends `s_person` | 4 added |
| `equipment` | kit that goes out on jobs | extends `s_thing` | 4 added, 2 adjusted |
| `invoices` | a bill for completed work | standalone `data` table | 12 |
| `job_equipment` | which kit went on which job | — collapses into `job.equipment` | 0 |
| `profiles` | login identity + role | — nothing (see below) | 0 |

Roughly **64 source columns become 35 declarations**. The difference is what the bases already carry:
`jobs` alone gets its number, title, description, state, priority, assignee, and open/close
timestamps from `s_work` without declaring one of them.

Two things worth flagging in the model itself:

- **`profiles` disappears.** It held login identity plus a `role` check constraint. Identity is
  `s_user`, which is not extended; the three roles become p6k roles. FieldKit's staff are people who
  *log in*, not people the business *tracks*.
- **`invoices` gets no root object.** Transactions is one of p6k's eight root objects but ships no
  base table, so this is a standalone `data` table. That is the correct answer today.
- **Money and VAT get better, not just smaller.** `total_cents` / `labour_cents` / `parts_cents`
  become `bigcurrency`, which stores atomic integers so totals sum exactly. `vat_rate numeric(4,3)`
  is stored as a fraction already (`0.200`), which is exactly what a `percent` column expects.

## What disappears

| In the source | Count | In p6k |
| ------------- | ----- | ------ |
| Primary keys | 6 | nothing — `s_id` exists |
| `created_at` / `updated_at` columns | 10 | nothing — `s_created_at` / `s_updated_at` are auto-managed |
| `touch_updated_at` function + its triggers | 1 + 2 | nothing |
| Auth, sessions, `RequireAuth`, `useAuth`, `/login` | — | nothing — platform |
| The `profiles` table | 1 | nothing |
| List, detail, create, and edit screens | 5 of 8 | nothing — `list.<t>` and `form.<t>` synthesize |
| Search, tab bar, sorting, table markup, loading states | — | nothing — list behaviour |
| Data hooks and query cache (`useJobs`, `useUpdateJob`) | 30 lines | nothing |
| `JobStatusBadge` and its two lookup maps | 21 lines | nothing — a `choice` column renders its own label |
| Router | 40 lines | 5 nav entries |
| Join table `job_equipment` | 1 | a multi-valued reference |
| RLS policies covered by built-in rules | 3 of 9 | nothing |
| Tenancy enforcement | 0 | n/a here — but note the workspace boundary applies to every read regardless |
| shadcn/ui component library | — | nothing — a dependency, not app code |

**Lines of code** — 479 in this tree: 168 SQL and 311 application code. Excluded from the count:
`package.json`, the vendored `components/ui/` library (not included in this tree), lockfiles, and
generated Supabase types.

Of the 311 application lines, roughly:

- **207 (67%) convert to nothing** — `App.tsx` (40), `Jobs.tsx` (64), `JobDetail.tsx` (49),
  `useJobs.ts` (30), `JobStatusBadge.tsx` (21), `lib/supabase.ts` (3)
- **37 become configuration** — `Dashboard.tsx`, which becomes a three-tile dashboard page
- **30 become a workflow plus an integration** — the reminder edge function
- **37 need real work** — `lib/pricing.ts`

The SQL doesn't reduce the same way, because it is the part that was already declarative. The 168
lines become the four table sections of the SPEC, six security rules, one workflow, and one
calculated column.

## What maps directly

- **4 tables**, 3 of them extending a root object.
- **35 column declarations**, every one on the type catalog.
- **6 `choice` columns** from two Postgres enums and four check constraints.
- **6 reference columns**, carrying their `on_delete` behaviour across intact — including the two
  `restrict`s that stop a customer or job being deleted out from under a bill.
- **6 security rules** from 9 RLS policies; the other 3 are built in. The two row-filtered ones
  (technicians see and update only their own jobs) map cleanly.
- **3 workflows** — a before-update stamp on job completion, the daily customer reminder, and the
  invoice total (see below; this one was expected to be a calculated column and is not).
- **1 numbering policy** — prefix `JOB`, which is what makes `job.number` exist at all.
- **1 integration** — Twilio, outbound SMS, one message shape.
- **2 authored pages and 3 views**, replacing five screens and a tab bar.

## What needs real work

**1. The pricing rules — `lib/pricing.ts` (37 lines).** The only genuinely FieldKit-specific logic in
the app. Labour depends on the day of the week, whether that date is a bank holiday, the hour work
started, the job's priority, a 15-minute rounding rule, and a one-hour minimum callout. That is not a
function of the row, so it is not a calculated column; `invoice.labour` stays stored and something
has to produce it.

Expected shape: a workflow on invoice creation that reads the job's times and priority. The
bank-holiday list should become a schedule or a small reference table rather than a hard-coded array
— it covers 2025 only and the app is past it, which means the surcharge has been silently wrong for
every holiday since. **This is worth fixing in the conversion rather than porting.**

**2. The reminder's silent failures.** The edge function skips customers with no phone number without
recording it, and ignores the result of every Twilio call. A completely failed morning and a
completely successful one are indistinguishable. Converting it as-is is easy; converting it
*correctly* means deciding what should be recorded and what should surface — a small piece of design
work, not a port.

**3. The invoice total is a workflow, not a calculated column.** The conversion assumed the source's
`recalc_invoice_total` trigger would disappear into a calculated column — the tidiest result in the
whole report. It cannot: money is stored as an atomic integer, the VAT rate is a rate, their product
is a decimal, and the formula catalog has no cast back to money. So the trigger converts to
automation rather than to nothing, and until that workflow exists `total` is entered by hand and
goes stale when its inputs change. Small in effort, but it moves an item from the "disappears"
column to the "needs building" one.

**4. `equipment.category` — a decision, not a difficulty.** The source's four-value check constraint
cannot become a choice column, because `s_thing.category` is a string and an inherited column's type
cannot be overridden. Three options, all cheap; see Deviation 1 in the SPEC. It needs a person to
pick one.

## Open questions

1. **Bank holidays** — the hard-coded 2025 list is expired. What should the source of truth be?
2. **`equipment.category`** — which of the three options?
3. **Invoice numbering** — hand-assigned in the source. Use the platform's numbering, and with what
   prefix?
4. **Re-billing** — the schema allows several invoices per job. Deliberate, or has it just never
   happened?
5. **Rounding on `total`** — the source rounds the VAT-inclusive total to the penny; confirm against
   the platform's money semantics.

## Caveats

- **This tree is a representative subset.** `App.tsx` imports screens and hooks that are not present
  (Login, Customers, Equipment, Invoices, AppShell, useAuth). They are ordinary CRUD-and-auth files,
  they all fall in the "converts to nothing" column, and including them would move the 67% figure up
  rather than down. The counts above cover only the files actually here.
- **The analysis is static.** Nobody ran the app. Behaviour that only exists at runtime — what the
  reminder actually sends, how often a technician edits `actual_hours` after the fact — was inferred
  from the code and could be wrong.
- **The scheduled reminder's cron expression is not in the repo.** It is configured in the Supabase
  dashboard; 07:00 daily is taken from the comment at the top of the function.
- **Everything here was a proposal under review**, produced without access to a live p6k instance.
  This particular SPEC has since been imported and installed, and the round trip corrected four
  things the conversion could not have known: `s_person` names no display field (so `customer` must
  declare one or every reference renders a raw id), record numbers need a numbering policy or stay
  blank forever, money values are atomic-integer strings rather than numbers, and the invoice total
  cannot be a calculated column. Expect a comparable handful on any conversion — that is what the
  import gate is for, and it is why workflow pipelines are described as intent rather than steps.
