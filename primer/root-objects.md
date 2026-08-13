# Root objects — the ontology you classify onto

Before you propose a table, ask which fundamental kind of thing it *is*. p6k ships a universal
ontology of eight root objects:

**Organizations · People · Locations · Things · Work · Events · Transactions · Relationships**

Classifying correctly is the single highest-leverage decision in the whole conversion, because a
table that extends a base inherits real machinery — status, assignment, timeline, numbering, the
shared queues and work UI — for free. A table that doesn't rebuilds all of it, slightly differently,
forever.

## What actually ships (this is the part models get wrong)

Only **four** root objects ship as extendable base tables today. Two more ship as standalone tables
you insert into rather than extend. Three have no table at all.

| Root object | Ships as | How you use it |
|---|---|---|
| **Work** | `s_work` | `extends: s_work` |
| **Things** | `s_thing` | `extends: s_thing` |
| **People** | `s_person` | `extends: s_person` |
| **Organizations** | `s_organization` | `extends: s_organization` |
| **Events** | `s_record_event` | insert rows, set `kind` — do **not** extend |
| **Relationships** | `s_relationship` | insert rows — a typed edge, source →type→ target |
| **Locations** | — | no base ships. Standalone `data` table. |
| **Transactions** | — | no base ships. Standalone `data` table. |

> Do **not** write `extends: s_location`, `extends: s_transaction`, or `extends: s_event`. Those
> tables do not exist. An app's invoices, orders, payments, sites, branches, and warehouses are
> standalone `data` tables today — that is the correct answer, not a workaround.

Note also that a base's name doesn't always echo the root object's, and a specialization's name
needn't echo its base's: p6k's own ITIL app extends `s_thing` as `s_config_item`, which says nothing about
its base. And `event` on its own means something different in p6k — one of the workflow trigger
classes. When you classify a concept as an Event, the move is a **row in `s_record_event`**, not a
new table.

## Choosing

- **Work** — anything tracked to completion, with state and an assignee: tasks, tickets, cases,
  jobs, claims, orders-in-progress, requests, bookings, service calls, applications. If it has a
  status that moves and someone responsible for moving it, it is Work.
- **Things** — any noun with a lifecycle that is owned or managed: assets, equipment, inventory,
  products, licenses, policies, documents, vehicles, properties.
- **People** — the people the business *tracks*: customers, patients, students, leads, contacts,
  members. (Not the app's login accounts — see the identity guard below.)
- **Organizations** — the organizations the business deals with: customers, vendors, partners,
  suppliers.
- **Events** — something that happened *to a record*, on that record's timeline: a note, a status
  change someone recorded, a reply sent. A row in `s_record_event` with a `kind`.
- **Relationships** — a typed link between two records that isn't naturally a column on either.
- **Nothing fits** — then a standalone `data` table.

Be careful to distinguish two different standalone cases, because they are recorded differently:

- **A root object with no base table** (Locations, Transactions, Events-as-a-base). A standalone
  table is simply the **correct answer** here, and nothing goes in `## Deviations` — just say which
  root object it is and that no base ships.
- **Nothing in the ontology fits at all.** That is a genuine deviation: say so in `## Deviations`,
  because proposing it is an implicit claim that nothing universal fits, which is sometimes true and
  usually not.

A join table in the source schema is usually **not** a table in p6k. A many-to-many is either a
`reference` column with `multiple: true`, or rows in `s_relationship`. Only keep the join table when
it carries its own columns worth reading.

## What each base already gives you — never re-declare these

Declare only the columns your specialization **adds**. Re-declaring an inherited column to "have"
it is the most common mistake and produces a broken table. Types and reference targets are given
because you need them: a source column only maps onto an inherited one if the types agree.

### `s_work`

| Column | Type | Notes |
| --- | --- | --- |
| `number` | `record_number` | Auto-assigned, e.g. `JOB0001` — **but only if you ship a numbering policy**. See below. |
| `short_description` | `string` | The one-line title. |
| `description` | `text` | The long form. |
| `state` | `choice` | `new` (default) / `in_progress` / `on_hold` / `resolved` / `closed` |
| `priority` | `choice` | `critical` / `high` / `medium` (default) / `low` |
| `assigned_to` | `reference` → `s_user` | |
| `assignment_team` | `reference` → `s_team` | |
| `due_date` | `date` | **A date, not a datetime.** Scheduling to the hour needs your own `datetime` column. |
| `opened_at` | `datetime` | Defaults to now. |
| `closed_at` | `datetime` | **Not stamped automatically** — nothing sets it on the terminal transition. If the source had a completion-timestamp trigger, that trigger still converts to a workflow. |
| `parent_table` / `parent_id` | `string` / `reference` | Polymorphic parent. |
| `playbook` | `reference` → `s_playbook` | |

Display is `["number", "short_description"]`; the date column is `opened_at`.

### `s_thing`

| Column | Type | Notes |
| --- | --- | --- |
| `name` | `string` | |
| `category` | `string` | **A free-text string, not a choice.** See the trap below. |
| `subcategory` | `string` | Also a string. |
| `status` | `choice` | `active` (default) / `inactive` / `retired` / `pending` |
| `owned_by` | `reference` → `s_organization` | |
| `managed_by` | `reference` → `s_user` | The person responsible for the item. |

Display is `name`. No date column.

### `s_person`

| Column | Type | Notes |
| --- | --- | --- |
| `name` | `string` | |
| `first_name` / `last_name` | `string` | |
| `email` / `phone` / `title` | `string` | |
| `avatar` | `avatar` | |
| `organization` | `reference` → `s_organization` | |
| `user` | `reference` → `s_user` | The login, when this person has one. |
| `status` | `choice` | `active` (default) / `inactive` |

**`s_person` declares no display field.** Unlike the other three bases, it does not name the column
that identifies a record — so a table extending it renders **raw ids** everywhere it is referenced
unless it declares `display_field: "name"` itself. Always declare it. This is the single easiest way
to ship a converted app that looks broken.

### `s_organization`

| Column | Type | Notes |
| --- | --- | --- |
| `name` | `string` | |
| `website` / `industry` / `established` | `string` | |
| `location` | `string` | A string, not a reference to anything. |
| `description` | `text` | |
| `team_size` | `choice` | `1-10` / `11-50` / `51-200` / `201-1000` / `1000+` |
| `properties` / `property_schema` | `property_set` / `json` | |
| `is_default` | `boolean` | The self-org marker — see the identity guard. |

Display is `name`.

### System columns every table gets

`s_id` · `s_ws` · `s_created_at` · `s_created_by` · `s_updated_at` · `s_updated_by` ·
`s_updated_count`

**Never declare these, and never map a source column onto them.** They are auto-managed — the
platform sets them. Your training is saturated with bare `id`, `created_at`, `updated_at` and you
will reach for those names by reflex; author-defined columns never carry the `s_` prefix, and these
already exist. A source table's `id`, `created_at`, `updated_at`, `created_by` columns simply
**disappear** in the conversion. Count them in the report — they are free deletions.

Extending tables also get `s_class_name`, set to the concrete table name.

### The empty-base case

A source table with `id`, `title`, `notes`, `status`, `priority`, `assignee_id`, `due_date`,
`created_at`, `closed_at` adds **nothing**. It is `extends: s_work` with an empty added-column set.
Say that plainly in the SPEC — it is the best possible outcome, not a suspiciously thin one.

### Record numbers need a numbering policy

`s_work.number` is auto-assigned, but only once a **numbering policy** exists for your table — a
small piece of configuration naming the table and a prefix (`JOB`, `INC`, `REQ`). Without one the
column stays **permanently blank**, and because `s_work`'s display is `["number",
"short_description"]`, every reference to that record renders half-empty.

It is not retroactive: rows created before the policy exists keep their blank number forever.

You do not author the policy file. In the SPEC, under the table, write one line — *"numbering
policy: prefix `JOB`"* — and it gets created on the p6k side.

## Adjusting an inherited column

You may re-declare an inherited column's `name` to change **only**: `label`, `description`,
`ai_context`, `default_value`, `properties`, `hidden`. This is how you re-skin `s_work.state` into the business's
own words, or narrow `priority` to the three values the app actually uses.

`type` and `multiple` are **never** overridable — they are physical schema. A mismatched
re-declaration is not rejected loudly: it logs a warning, silently keeps the parent's type, and
overlays your metadata. The structural change you intended never happens. So if a source column's
type genuinely conflicts with the base's, that is a real finding for the `## Deviations` section, not
something to paper over with a re-declaration.

**Overlaying a choice.** When you re-skin `state` or narrow `priority`, restate the whole
`properties` block — `kind` and the full value list — not just the values you are changing. Both
columns are already `choice` on the base, so the type agrees and the overlay takes.

**The one that catches everyone: `s_thing.category` is a `string`.** A source table constraining
its category to a fixed list looks like an obvious `choice` overlay, and it is not — the base's type
is `string`, the overlay silently keeps `string`, and the constraint quietly evaporates. Three
honest options, and the SPEC should name which you took and why: leave it free text and lose the
constraint; keep it free text and add a validation; or add a **separate** choice column and leave
`category` unused. The same reasoning applies to `subcategory`.

## The identity guard

This one leaks data if you get it wrong, so it is worth being explicit.

Your source app almost certainly has a `users` or `profiles` table wired to Supabase auth. **That is
not `s_person`, and it is not a table you create.**

- The workspace's own members live in `s_user`, a `system`-type table you cannot extend from a data
  table. Logins, sessions, and password handling are platform machinery — they convert to nothing.
- If the source `profiles` table carries business attributes beyond identity (a customer's phone,
  their account manager, their plan tier), model those as a table extending `s_person`, and link it
  to the login through the inherited `s_person.user` reference.
- If it carries only auth identity, it converts to **nothing at all**.
- Likewise, the workspace's own organization is a single reserved row of `s_organization` marked
  `is_default`. Extend `s_organization` freely for the orgs the business *tracks* — never repurpose
  the self-org row.

The bases are for what the business *does* and *manages*. Who the business *is* stays put.

## Reasoning rule

Classify a concept into the ontology — and extend a root object where one ships — before you invent
a new business object. When no base ships for the right root object, a standalone table is the
correct answer; when nothing in the ontology fits at all, that is a deviation and gets named.
