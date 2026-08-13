# Automation and access

Two halves of the source app that look like code and convert to configuration: its triggers, cron
jobs, and edge functions become **workflows**; its RLS policies and role checks become **security
rules**.

---

## Workflows

A workflow is a **trigger** plus an ordered **pipeline** of action steps that runs when it fires.

### The six trigger classes

| Trigger | Fires when | Needs |
|---|---|---|
| `crud` | a row is created / updated / deleted | the table, `when` (`before` or `after`), optionally which operation, optionally a condition |
| `scheduled` | a cron schedule ticks | a 5-field cron expression, a timezone, and the user it runs as |
| `button` | a user presses a button on a record | the table |
| `manual` | invoked explicitly from a component or API path | the table |
| `link` | a record-less UI surface is clicked | nothing — the pipeline reads org/workspace context |
| `event` | a named platform event is emitted | the event name, optionally a condition on the payload |

`before` workflows can **abort** the write or **mutate** the record on its way in. `after` workflows
react to a change that has already committed. This distinction matters when converting: a Postgres
`BEFORE INSERT` trigger that fills a column is a `before` crud workflow; a webhook fired after a row
lands is `after`.

### Where source automation lands

| Source | p6k |
|---|---|
| `BEFORE INSERT/UPDATE` trigger | `crud`, `when: before` |
| `AFTER INSERT/UPDATE/DELETE` trigger | `crud`, `when: after` |
| `pg_cron` job / scheduled edge function | `scheduled` |
| edge function called from a button in the UI | `button` |
| edge function called from client code on save | usually a `crud` workflow instead — the platform runs it around every write, so the client doesn't have to remember |
| `updated_at` maintenance trigger | **nothing** — `s_updated_at` is auto-managed |
| a trigger stamping a completion/closure time | still a `crud` `before` workflow. `s_work.closed_at` exists but **nothing stamps it** on the terminal transition, so this one does *not* convert to nothing |
| row-count / denormalized-total maintenance trigger | usually a **calculated column**, not a workflow. See the derived-values gate in [data-model.md](data-model.md) |

That second-to-last row matters more than it looks. A large share of an app's edge functions exist
because the client had to be trusted to call them. In p6k the pipeline runs around every write from
any source, so that whole category of "remember to call this" logic disappears.

### Write pipelines as prose, not steps

**This is a hard constraint of working offline.**

Each pipeline step names an `action` by id. Those ids are validated against the platform's live
component catalog when the workflow is created, and an id that doesn't exist is **rejected
outright** — the workflow simply isn't created. The catalog is small and its contents are not what a
general-purpose model expects: there is no generic loop or for-each step, no generic
update-this-record step, no CSV-parsing step. A pipeline sketched from habit will name components
that do not exist.

You cannot read that catalog from here. So:

> For every automation, write the **trigger** (which class, which table, before or after, under what
> condition) and the **intent** (what must happen, in one or two sentences, including what should
> happen when it fails). Do **not** name action ids or write pipeline steps.

The pipeline is authored on the p6k side against the real catalog. Your job is to make sure nothing
the source app does is silently lost — the trigger and the intent are what carry that.

State the failure behaviour where the source has one. It is the part most often missing, and it is
the part a reviewer needs.

---

## Roles and access

### The model

- A **role** is a named access identity — it has a name, a description, and optionally a parent role
  it inherits from.
- A **security rule** grants or removes access: a role, a table, an action (`read`, `create`,
  `update`, `delete`, or all), and `allow` or `deny`. A rule may narrow to specific rows (a filter)
  or specific fields (an allow-list or deny-list).

Evaluation is **default-deny**: nothing is permitted until a rule allows it. Allow rules OR together.
Deny rules then subtract — **deny always wins**.

Three rules ship built in, so don't re-author them: an admin full-access rule, and rules letting a
user read and update their own record.

### Converting RLS

Supabase RLS policies map almost one-for-one, and the mapping is mostly a simplification:

| RLS policy | p6k |
|---|---|
| `FOR SELECT USING (true)` to authenticated | an `allow` `read` rule for the general user role |
| `FOR SELECT USING (auth.uid() = user_id)` | an `allow` `read` rule with a row filter on the owning column |
| `FOR ALL USING (role = 'admin')` | already covered by the built-in admin rule — author nothing |
| separate policies for select/insert/update/delete | usually one rule with all actions, or a small handful |
| a policy that exists to hide one column | a field deny-list on an otherwise-allowing rule |
| `auth.uid()` in a policy body | the caller, resolved by the platform |
| policies enforcing tenancy / org isolation | **nothing** — workspace scoping is platform machinery, applied to every read |

That last row is usually the biggest deletion in the whole security section. Multi-tenancy is not
something a p6k app implements.

### What to write in the SPEC

A `## Roles and access` section listing:

- each role, with one line on who it is
- for each role and table, what it may do, and any row or field narrowing — in prose, as sentences
  ("Dispatchers read and update every booking; technicians read and update only bookings assigned to
  them; nobody but an admin deletes one.")
- anything the source enforced that has **no** p6k equivalent, as a deviation

Do not write rule payloads. Sentences are enough and are easier to review, which is the point at
this stage.
