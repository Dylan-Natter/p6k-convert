# Reading a Lovable app

Where to look, in what order, and what each thing is worth. A Lovable app is typically Vite + React
+ TypeScript + Tailwind + shadcn/ui on the front, Supabase (Postgres, auth, RLS, edge functions)
behind. The layout is conventional enough that this checklist covers most of them; adapt where the
repo differs, and say in the report what you had to guess.

## Read in this order

The order matters — the schema is the source of truth, and reading the UI first will bias you toward
converting screens instead of subtracting them.

### 1. `supabase/migrations/*.sql` — the whole schema story

Read every migration in filename order, and hold the **final** state in mind, not each step. This one
directory usually carries:

- `CREATE TABLE` — the tables to classify
- `REFERENCES … ON DELETE …` — reference columns and the delete rule the source relied on
- `CREATE TYPE … AS ENUM` and `CHECK (col IN (…))` — choice columns and their values
- `CREATE POLICY` — the RLS to convert into security rules
- `CREATE TRIGGER` / `CREATE FUNCTION` — automation
- `CREATE INDEX` — mostly ignorable, but a partial index on a status is a hint about which rows
  people actually look at, which informs list defaults
- later migrations that **drop or rename** things — easy to miss, and a dropped column converted
  anyway is a real error

If migrations are absent or incomplete, fall back to `src/integrations/supabase/types.ts` — the
generated types carry table and column shapes, though not constraints, policies, or triggers. Say in
the report which source you used.

### 2. `supabase/functions/*/index.ts` — edge functions

Each one is a candidate workflow. For each: what fires it, what it does, and what happens when it
fails. Note especially the ones invoked from client code right after a save — those usually collapse
into a `crud` workflow and stop being callable-and-forgettable.

Some edge functions are pure integration (send an email, call Stripe, post to Slack). Those need an
integration on the p6k side; name what they talk to and leave it there.

### 3. `src/App.tsx` (or wherever the router lives) — the nav tree

The route tree is the nav tree. Collect the routes that are real destinations. Discard:

- `/:id` detail routes — reached from the list
- `/new`, `/:id/edit` — the form handles create and edit
- `/login`, `/signup`, `/reset-password`, `/auth/callback` — platform machinery
- `*` / not-found

### 4. `src/pages/*.tsx` — the screens

For each page, decide which it is:

- **a list of one table** → nothing, unless it has a default sort or a deliberately curated column
  set worth keeping
- **a detail/edit view of one record** → nothing
- **the same table filtered differently** (tabs, segments) → views
- **a dashboard of counts and charts** → a dashboard page, described
- **genuinely custom UX** → a ui component, described

Count them. The ratio of screens to surviving artifacts is the headline of the report.

### 5. `src/components/` — separate the borrowed from the built

Most of what is here is shadcn/ui — `button.tsx`, `dialog.tsx`, `card.tsx`, `table.tsx` and friends,
usually under `components/ui/`. These are a vendored component library, not app code. They convert
to nothing and should not be counted as work.

What is left — the app's own composed components — mostly falls into: a data table wrapper (nothing),
a form wrapper (nothing), a status badge (nothing — datatypes render themselves), a layout shell
(nothing — the app shell is platform), and occasionally something real.

### 6. `src/hooks/`, `src/lib/`, `src/utils/`

- data-fetching hooks (tanstack-query wrappers around Supabase calls) → **nothing**
- auth/session hooks and context → **nothing**
- formatting and display helpers → **nothing**, datatypes render themselves
- genuine business logic — pricing, scheduling, eligibility, scoring → this is the valuable part.
  It is either a calculated column, a workflow, or a named deviation. Read it carefully; it is the
  part most likely to be quietly lost.

### 7. `package.json`

Skim the dependencies for anything that implies a capability outside the schema: a payments SDK, a
mapping library, a PDF generator, a calendar. Each is either an integration to name or a gap to
record.

## The subtraction table

Carry this into the report. It is the answer to "how hard would this be?"

| In the source | In p6k |
|---|---|
| `CREATE TABLE` | a table, classified onto a root object |
| primary key / `created_at` / `updated_at` / `created_by` | nothing — `s_*` columns exist already |
| FK constraint | a `reference` column. The link converts; its delete rule is recorded but **not currently enforced** — flag the lost guarantee |
| enum / `CHECK (… IN …)` | a `choice` column |
| join table with no columns of its own | a multi-valued reference, or a relationship row |
| RLS policy | a security rule |
| tenancy / org-isolation policies | nothing — workspace scoping is platform machinery |
| auth, sessions, password reset, invites | nothing |
| list page, detail page, create/edit form, delete confirm | nothing — `list.<t>` and `form.<t>` |
| pagination, sorting, filtering, search | nothing |
| data-fetching hooks and query cache | nothing |
| router | nav entries |
| tabs / segmented views over one table | views |
| shadcn/ui component library | nothing |
| status badges, formatters, display helpers | nothing — datatypes render themselves |
| `BEFORE`/`AFTER` triggers, cron, save-time edge functions | workflows |
| derived totals maintained by trigger | usually a calculated column |
| external integrations | an integration, named |
| genuinely custom UX | a ui component — the only code left |

## Counting honestly

The report's numbers should be defensible, so count things you can actually count: files, lines,
tables, columns, policies, screens. Exclude `components/ui/` (vendored), lockfiles, and generated
type files from any line count, and say that you excluded them.

Resist rounding in p6k's favour. A conversion that honestly reports "the pricing engine in
`lib/pricing.ts` has no native home and needs real work" is worth far more to both parties than one
that claims everything mapped.
