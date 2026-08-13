---
p6k_submission: v1
app: FieldKit
source: example/before (representative subset shipped with this pack)
commit: n/a (example tree, as of the 20250203141500 migration)
generated: 2026-08-12
pack_version: example (assembled with the pack itself)
counts:
  tables: 6
  screens: 3
  edge_functions: 1
  loc_counted: see report
contact: example@p6k.example (replace with yours)
notes: worked example — the fidelity target for real submissions
---

# FieldKit — p6k submission

This file was produced by the p6k-convert skill (https://github.com/Dylan-Natter/p6k-convert)
against the source above. It contains two documents: the **SPEC** (the contract p6k generates a
running app from) and the **CONVERSION REPORT** (what survives, what disappears, what needs real
work). The `Open questions` sections are the conversation starters — they are expected, not
defects.

**How to send:** see "Where to send" in the p6k-convert README. Review both documents before
sending — especially the report's short answer and open questions.

<!-- ===== SPEC ===== -->

---
created_at: 2026-08-12T00:00:00Z
updated_at: 2026-08-12T00:00:00Z
---

# FieldKit — field service scheduling and invoicing

## The domain

FieldKit runs a small field-service business. A customer calls with a problem; a **job** is raised
against them for a site, given a priority, and scheduled. A dispatcher assigns it to a technician and
sends kit out with them. The technician works the job through dispatched → on site → completed. Once
it's done the job is **invoiced**, with labour calculated from the time on site and the day and hour
the work happened.

Three kinds of person use it: an owner-administrator who sees everything and does the billing, a
dispatcher who schedules and assigns, and technicians who see and update their own jobs and nothing
else.

The unit of work is the **job**. Everything else exists to answer a question about a job: who it's
for, what went out on it, and what it earned.

Converted from a Lovable app (React + Vite + Supabase), 6 tables, 8 routes, as of the
`20250203141500` migration. See [`before/`](before/) for the source.

## Tables

### customer — extends `s_person`

One row per person the business does work for. From the source `customers` table.

**Added columns**

| Column | Type | Required | Properties | Purpose |
| ------ | ---- | -------- | ---------- | ------- |
| `street` | `string` | no | - | First line of the billing address. |
| `city` | `string` | no | - | Town or city. |
| `postcode` | `string` | no | - | Postcode; used to group work geographically. |
| `notes` | `text` | no | - | Free-text history — access notes, dogs, gate codes. |

`full_name`, `email`, and `phone` are the base's `name`, `email`, and `phone`. `is_active` is the
base's `status` (`active` / `inactive`). None of the four is re-declared.

**Display**

`display_field: "name"` — **declared, not inherited.** `s_person` is the one base that names no
display field, so without this every reference to a customer renders a raw id. No `date_field`: a
customer has no column that means *when*, and a window over an optional one would silently hide rows.

**Relationships**

_No reference columns._ The inherited `organization` and `user` references are unused: FieldKit's
customers are private individuals and none of them log in.

**Derived values**

None — no column is a function of others.

---

### equipment — extends `s_thing`

One row per piece of kit that goes out on jobs — vans, power tools, test gear, ladders. From the
source `equipment` table.

**Added columns**

| Column | Type | Required | Properties | Purpose |
| ------ | ---- | -------- | ---------- | ------- |
| `asset_tag` | `string` | yes | - | The sticker on the item. Unique, and how staff refer to it out loud. |
| `serial_number` | `string` | no | - | Manufacturer serial, for warranty claims. |
| `purchased_on` | `date` | no | - | Purchase date, for depreciation. |
| `last_serviced_on` | `date` | no | - | Drives the "due a service" question. |

**Adjusted inherited columns**

| Column | Change |
| ------ | ------ |
| `status` | Choices **replaced** with the business's own — not a narrowing; only `retired` survives from the base set: `available` (Available) / `in_use` (In Use) / `maintenance` (In Maintenance) / `retired` (Retired). Default `available`. |
| `managed_by` | Relabelled "Assigned To" — the source `assigned_to` column. Same target, same type. |

`name` and `category` are the base's. See `## Deviations` for why `category` could not become a
choice column.

**Display**

Base `display_field: "name"`. **No `date_field`** — `last_serviced_on` is the only candidate and it
is empty on every item that has never been serviced, so a default window over it would silently hide
exactly the new kit someone is looking for. "Due a service" is asked with an explicit filter.

**Relationships**

- `managed_by` → `s_user`, `on_delete: set_null` (inherited). The technician currently holding it.
- `owned_by` → `s_organization` (inherited), unused.

**Derived values**

None — no column is a function of others. "Due a service" is a question asked of
`last_serviced_on` at read time, not a stored column.

---

### job — extends `s_work`

One row per visit to be carried out. The centre of the app. From the source `jobs` table.

**Added columns**

| Column | Type | Required | Properties | Purpose |
| ------ | ---- | -------- | ---------- | ------- |
| `customer` | `reference` | yes | → `customer`, `on_delete: restrict` | Who the work is for. |
| `equipment` | `reference` | no | `multiple: true`; → `equipment`, `on_delete: set_null` | The kit that went out on this job. Replaces the source's `job_equipment` join table. |
| `scheduled_for` | `datetime` | no | - | When the technician is due on site. See `## Deviations`. |
| `started_at` | `datetime` | no | - | When work actually began on site. Feeds the labour calculation. |
| `site_street` | `string` | no | - | Where the work happens — often not the billing address. |
| `site_city` | `string` | no | - | |
| `site_postcode` | `string` | no | - | Used to sequence a technician's day geographically. |
| `estimated_hours` | `decimal` | no | - | The quote's assumption. |
| `actual_hours` | `decimal` | no | - | What it really took. Recorded, not derived — see below. |
| `callout_fee` | `bigcurrency` | yes | default `0` | Flat fee added regardless of time on site. |

**Adjusted inherited columns**

| Column | Change |
| ------ | ------ |
| `state` | Choices replaced with the business's own: `scheduled` (Scheduled) / `dispatched` (Dispatched) / `on_site` (On Site) / `completed` (Completed) / `cancelled` (Cancelled). Default `scheduled`. |
| `priority` | Choices **replaced** — `urgent` / `normal` are new tokens, so this is a replacement rather than a narrowing of `critical`/`high`/`medium`/`low`: `urgent` (Urgent) / `normal` (Normal) / `low` (Low). Default `normal`. |
| `short_description` | Relabelled "Title" — the source `title`. |

Inherited and used unchanged: `number` (the source's `job_number` serial), `description`,
`assigned_to`, `closed_at` (the source's `completed_at`), `opened_at`.

The source's `reference` column is **not** converted — it was dropped in the
`20250203141500` migration and replaced by the `job_number` serial.

**Display**

Base `display_field: ["number", "short_description"]` — "JOB0042 Boiler not firing" is exactly how
staff refer to a job. `date_field: "scheduled_for"`, overriding the base's `opened_at`: every
question anyone asks of a job list is about when the visit is, not when the call came in.

The trade-off is deliberate and worth stating, because it breaks the usual rule: `scheduled_for` is
nullable, so an unscheduled job falls outside any default date window. That is the right behaviour
here — an unscheduled job is not part of anyone's day — but it means "jobs with no date yet" needs
its own view rather than a date filter. `opened_at` is always populated and would be safer; it also
answers a question nobody asks.

**Numbering policy: prefix `JOB`.** Required, not cosmetic — `number` is half of this table's
display value, and without a policy it stays permanently blank on every row, including retroactively
for anything created before the policy lands.

**Relationships**

- `customer` → `customer`, `on_delete: restrict` — **declared, not enforced.** The source's
  `ON DELETE RESTRICT` genuinely stopped a customer with jobs being deleted; p6k records the rule but
  does not execute it yet, so today the delete succeeds and the job is left holding a stale pointer.
  A real guarantee lost in the conversion — see `## Open questions`.
- `equipment` → `equipment`, multi-valued, `on_delete: set_null`. This replaces the source's
  `job_equipment` join table, which carried no columns of its own.
- `assigned_to` → `s_user`, `on_delete: set_null` (inherited).

**Derived values**

- `actual_hours` — **stored**. It is entered by the technician and may be corrected afterwards, and
  it must not move when `started_at` or `closed_at` are edited for other reasons. It looks derivable
  and is not.
- Everything else: none — no column is a function of others.

**Notes**

Labour cost is deliberately not a column on the job. It lives on the invoice, because the same job
can be re-billed and because the rate rules changed four times in the source app's first month. See
`## Deviations`.

---

### invoice — standalone data table

One row per bill sent to a customer for a completed job. From the source `invoices` table.

Transactions is one of p6k's root objects, but no base table ships for it, so this is a standalone
`data` table. That is the correct answer today, not a workaround.

**Columns**

| Column | Type | Required | Properties | Purpose |
| ------ | ---- | -------- | ---------- | ------- |
| `invoice_number` | `string` | yes | - | The number on the document the customer receives. |
| `job` | `reference` | yes | → `job`, `on_delete: restrict` | The work being billed. |
| `customer` | `reference` | yes | → `customer`, `on_delete: restrict` | Who is being billed. Denormalized from the job in the source; kept, because an invoice can outlive a job's reassignment. |
| `status` | `choice` | yes | `draft` (Draft) / `sent` (Sent) / `paid` (Paid) / `void` (Void). Default `draft`. | Where the bill is in its life. |
| `issued_on` | `date` | no | - | When it went out. Empty while draft. |
| `due_on` | `date` | no | - | Payment terms applied to `issued_on`. |
| `paid_on` | `date` | no | - | When the money arrived. |
| `labour` | `bigcurrency` | yes | default `0` | Time on site, priced. |
| `parts` | `bigcurrency` | yes | default `0` | Materials at cost plus margin. |
| `vat_rate` | `percent` | yes | default `0.2` | The rate applied. Stored as a fraction — `0.2` is 20%. |
| `total` | `bigcurrency` | yes | default `"0"` | What the customer owes. **Stored, not calculated** — see below. |
| `notes` | `text` | no | - | Anything written on the invoice itself. |

**Display**

`display_field: "invoice_number"`.

**No `date_field` is declared, deliberately.** The three candidates — `issued_on`, `due_on`,
`paid_on` — are all empty on a draft, and a default date window over an optional column silently
excludes every row without it. Date questions about invoices are asked with an explicit filter on
the column the question is actually about.

**Relationships**

- `job` → `job`, `on_delete: restrict` — declared, not enforced (see `job`'s note).
- `customer` → `customer`, `on_delete: restrict` — likewise.

**Derived values**

- `total` — **stored, and the reason is a platform limit rather than a business rule.** It is
  `(labour + parts) × (1 + vat_rate)`, it should follow its inputs, and the obvious move is a
  calculated column replacing the source's `invoices_recalc` trigger. That is not available: money
  is an atomic integer and `vat_rate` is a rate, the product is a decimal, and there is no cast back
  to the money type — so no expression in the platform's formula catalog produces a money-typed
  result from these inputs. Per the platform's own rule, a value the catalog cannot express is not a
  calculation; it is a stored column set by a before-CRUD workflow. That workflow ships with the
  pricing rules (Deviation 3), and until it does, `total` is entered by hand.
- `labour` — **stored**, and this is the important one. It is a snapshot of what the rate rules said
  at the moment the invoice was raised. It must not move when those rules change, and the office
  overrides it by hand often enough that it has to be independently editable. See `## Deviations` for
  what produces the value.
- Everything else: none.

---

### profiles — not converted

The source `profiles` table carries login identity (`email`, `full_name`, `avatar_url`) plus a
`role` column. All of it is platform machinery in p6k:

- identity, sign-in, and session are `s_user`, which is not extended
- `full_name` / `avatar_url` are already on the user record
- `role` becomes three p6k roles — see `## Roles and access`

No table is created. FieldKit's staff are not people the business *tracks*; they are people who
*log in*.

## Surfaces

**Nav.** Five entries, no grouping — the app is small enough that a flat menu is right:
Jobs (`list.job`, order 100), Customers (`list.customer`, 200), Equipment (`list.equipment`, 300),
Invoices (`list.invoice`, 400), Dashboard (`fieldkit-dashboard`, 500). Icons are left unset — this
conversion had no icon catalog to choose from.

**The source's eight routes become five nav entries.** `/login` is platform. `*` (not found) is
platform. `/jobs/:id` and `/customers/:id` are reached from their lists — `form.job` and
`form.customer` synthesize with no artifact. `/` was a redirect.

**job — one authored list page.** Two of the three reasons apply: there is a meaningful default order
(`scheduled_for` ascending — a job list nobody has sorted is a diary), and the synthesized column set
would fill with site address fields while the customer and the technician sit outside it. Columns:
`number`, `short_description`, `customer`, `state`, `assigned_to`, `scheduled_for`. Six columns, and
that order is the render order.

Deliberately **not** sorted on `state`, even though it looks like a ranking: stored names order
alphabetically, so it would read `cancelled, completed, dispatched, on_site, scheduled`.

**job — three views**, replacing the tab bar in `Jobs.tsx`:

- `open` — state in scheduled / dispatched / on site. The default landing view.
- `mine` — assigned to the caller.
- `today` — scheduled today, state in scheduled / dispatched.

The fourth tab, "All", is the page with no view applied.

**customer, equipment, invoice — synthesized list and form, nothing authored.** Each has fewer than
twelve fields, at most one wide editor, and no rule the form has to enforce. This is the expected
answer and it covers three of the four remaining screens.

**Dashboard — one authored page**, named `fieldkit-dashboard` (this is the page the nav entry below
points at): a `dashboard` with three tiles: open jobs (a count), jobs
scheduled today (a count), and outstanding balance (the sum of `total` over invoices in `sent`).
The third relies on `total` declaring `aggregate: "sum"`.

**No custom ui components.** `JobStatusBadge.tsx` converts to nothing — a `choice` column renders its
own label, and colouring it is list configuration rather than code. The search box, the tab bar, the
table, and the loading states are all list behaviour.

**Five of the source's eight screens convert to nothing at all.** The two that survive survive as
configuration, not code.

## Roles and access

Three roles, from the source `profiles.role` check constraint.

- **admin** — the owner. Built in; author nothing. This already covers the source's
  `"admins only for invoices"` policy, which was full access for admins and nothing for anyone else.
- **dispatcher** — schedules and assigns. Reads and writes every customer, job, and piece of
  equipment. Does not touch invoices.
- **technician** — works jobs. Reads every customer and every piece of equipment (they need the
  address and the kit list). Reads and updates only jobs assigned to them, and cannot create or
  delete a job. Never sees an invoice.

The source's `"own profile readable"` and `"own profile updatable"` policies are the built-in
user-reads-own-record and user-updates-own-record rules. Author nothing.

Nothing in the source enforced tenancy — FieldKit is a single business — so there is nothing to
convert there. Note that in p6k the workspace boundary applies to every read whether or not anyone
asked for it.

## Automations

### Stamp the completion time

- **Trigger** — crud on `job`, before update, when `state` changes to `completed`.
- **Intent** — set `closed_at` to now, so completion time is recorded even when a technician marks a
  job done days after the fact and nobody edits the field.
- **On failure** — the source has no failure path; the trigger cannot fail in practice. If the stamp
  cannot be written the update should still proceed — the state change matters more than the
  timestamp.
- **Source** — `stamp_job_completion()` in `20250203141500_invoices_rls_triggers.sql`.

### Remind today's customers

- **Trigger** — scheduled, daily at 07:00 in the business's timezone.
- **Intent** — for every job scheduled today whose state is scheduled or dispatched, text the
  customer to say someone is coming, naming the job. Requires the Twilio integration below.
- **On failure** — **unspecified in the source, and this is a real gap.** The function skips
  customers with no phone number silently and ignores the result of every Twilio call, so a
  completely failed run and a completely successful one look identical. The p6k version should at
  minimum record what it sent and surface a failed send.
- **Source** — `supabase/functions/send-job-reminder/index.ts`.

### The two `touch_updated_at` triggers

Not converted. `s_updated_at` is auto-managed.

### `recalc_invoice_total`

Not a workflow. It is the `invoice.total` calculated column — see that table's derived values.

## Integrations

**Twilio (SMS).** Outbound only, one message shape ("we're visiting today for X"). Called from the
scheduled reminder above. Credentials are three environment variables in the source; they become
integration settings.

## Deviations

**1. `equipment.category` cannot become a choice column.** The source constrains it to
`van` / `power_tool` / `test_gear` / `ladder` with a check constraint. `s_thing.category` is a
`string`, and `type` is never overridable on an inherited column — a re-declaration would log a
warning, silently keep `string`, and the constraint would never exist. Three options, for the
importer to choose: leave it a free-text string and lose the constraint; add a validation on the
inherited column; or add a separate `kit_type` choice column and leave `category` unused. The middle
one preserves the most and is what I'd suggest — but it is a judgement call, not something the source
answers.

**2. `job.scheduled_for` duplicates an unused base column.** `s_work.due_date` is the natural home,
but it is a `date` and FieldKit schedules to the hour. Type is not overridable, so `scheduled_for` is
added as a `datetime` and `due_date` goes unused. The alternative — schedule to the day and keep the
time somewhere else — is worse. This becomes native if the base ever offers a datetime due column.

**3. The pricing rules in `lib/pricing.ts` have no native home.** This is the one piece of FieldKit
that is genuinely FieldKit, and it does not fit a calculated column: labour depends on the day of the
week, whether the date is a bank holiday, the hour work started, the job's priority, a 15-minute
rounding rule, and a one-hour minimum callout. A calculated column is a function of the row, and the
bank-holiday list is neither on the row nor stable.

The shape I'd expect: keep `invoice.labour` a stored column, and produce it with a workflow on
invoice creation that reads the job's times and priority. The bank-holiday list wants to be a
schedule or a small reference table rather than a hard-coded array — it is already a year out of
date in the source. **This is the item that needs real work**, and it should be estimated separately
from the rest of the conversion.

**4. A money total cannot be a calculated column.** Recorded because it changes the shape of the
work, not just a field: the conversion assumed the source's total-recalculating trigger would
disappear into a calculated column, and it does not. It becomes a workflow after all — so the trigger
converts to automation rather than to nothing, and `invoice.total` is stale between the moment
someone edits `labour` and the moment that workflow exists. This is the kind of thing that only
surfaces when the SPEC meets a live schema, which is what the import gate is for.

**5. `invoice.customer` is denormalized.** It is reachable through `invoice.job.customer`, and in a
clean model would be. It is kept because the source keeps it and because an invoice should not change
who it bills if a job is ever re-pointed. Recorded here so the decision is visible rather than
inherited by accident.

## Not converted

Platform machinery, all of it — this is the bulk of the source app:

- **Auth**: sign-in, sessions, password reset, the `RequireAuth` wrapper, `useAuth`, `/login`.
- **Identity**: the `profiles` table, `auth.users` linkage, the avatar.
- **Every primary key**, and every `created_at` / `updated_at` column, plus the two triggers that
  maintained them.
- **CRUD plumbing**: `useJobs`, `useUpdateJob`, the query client, cache invalidation, loading states.
- **List behaviour**: search, tabs, sorting, the `<table>` markup, empty states.
- **Screens**: the list and detail screens for jobs, customers, equipment, and invoices.
- **Display helpers**: `JobStatusBadge`, currency formatting, `date-fns` formatting calls.
- **The vendored shadcn/ui component library** — a dependency, not app code.
- **The app shell** — header, nav markup, routing.

## Open questions

1. **Bank holidays** — the list in `pricing.ts` covers 2025 only and the app is past it. What is the
   intended source of truth?
2. **`equipment.category`** — which of the three options in Deviation 1?
3. **Invoice numbering** — the source assigns `invoice_number` by hand. Should it use the platform's
   numbering, and if so with what prefix?
4. **Re-billing** — the model allows several invoices per job. Is that deliberate, or has it just
   never happened?
5. **Rounding on `total`** — the source rounds the VAT-inclusive total to the penny. Confirm this
   matches the platform's money semantics before relying on it.
6. **The lost delete guarantees.** The source's `ON DELETE RESTRICT` on `jobs.customer_id`,
   `invoices.job_id` and `invoices.customer_id` genuinely prevented deletions. p6k records
   `on_delete` but does not execute it, so those deletions now succeed and leave stale pointers.
   Is that acceptable until the platform enforces it, or does it need a guard in the meantime?
7. **`invoice_number` uniqueness.** The source enforced it with a unique constraint. There is no
   `unique` flag to declare, so nothing enforces it today. Duplicate invoice numbers are an
   accounting problem, not a UX one.

<!-- ===== CONVERSION REPORT ===== -->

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
