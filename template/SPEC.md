<!--
  TEMPLATE — copy this to <app>.SPEC.md and fill it in.
  Delete every HTML comment (including this one) from the finished file.
  Frontmatter carries created_at / updated_at ONLY. Never add a `status:` key —
  in p6k, status lives on the Plan, never on the SPEC.
-->
---
created_at: 2026-01-01T00:00:00Z
updated_at: 2026-01-01T00:00:00Z
---

# <App Name> — <what the business does>

## The domain

<!--
  Two or three paragraphs, in the business's own vocabulary, not the code's.
  What does this app help someone do? Who uses it? What is the unit of work?
  A reviewer who has never seen the source should be able to follow every table
  section below after reading only this.
  Name the source explicitly: "Converted from a Lovable app (React + Vite +
  Supabase), <N> tables, <N> screens, as of <commit or date>."
-->

## Tables

<!--
  One section per table, in the order a person would meet them — the central
  entity first, its satellites after, reference/catalog tables last.
  Heading form:
     ## <table_name> — extends `s_work`
     ## <table_name> — standalone data table
  Table names are snake_case, business language, and NEVER start with s_.
-->

### <table_name> — extends `s_work`

<!-- One or two sentences: what one row of this is, in business terms.
     Then name the source table it came from. -->

**Added columns**

<!--
  ONLY columns the base does not already give you. If the answer is none, write:
     _No added columns — the base carries everything this table needs._
  and move on. That is a good outcome.
  Types must come from the catalog in primer/data-model.md.
-->

| Column | Type | Required | Default | Properties | Purpose |
| ------ | ---- | -------- | ------- | ---------- | ------- |
| `example` | `string` | no | - | - | What it means to the business. |
| `owner` | `reference` | yes | - | → `client_account`, `on_delete: set_null` | Who this belongs to. |
| `stage` | `choice` | yes | `draft` | `draft` (Draft) / `sent` (Sent) / `paid` (Paid) | Where it is in its life. |
| `amount` | `bigcurrency` | yes | `"0"` | `aggregate: sum` | Money — atomic-integer string, never a number. |

<!-- `-` is the literal "none" placeholder. Put `multiple: true` and `aggregate` in Properties. -->

**Adjusted inherited columns** (omit the block if none)

<!--
  Only inherited columns you are re-labelling, re-defaulting, or (for a choice) re-valuing.
  You may change label / description / default_value / properties / hidden — never type or multiple.
-->

| Column | Change |
| ------ | ------ |
| `state` | Choices replaced with the business's own: `open` (Open) / `done` (Done). Default `open`. |

**Display**

<!-- Omit this block entirely if the table has a `label` column.
     Otherwise: which column (or columns) name a record of this table, and which
     column means "when" for date filtering. Never name a reference column. -->

`display_field: "name"` · `date_field: "opened_at"`

<!-- If this table extends s_work and wants record numbers, say so here:
     numbering policy: prefix `JOB`
     Without one the number column stays permanently blank. -->

**Relationships**

<!--
  Each reference column: what it points at, and the `on_delete` the source implied.
  Write `_No reference columns._` if there are none.
  Do NOT describe delete behaviour as something that happens — on_delete is a declared
  contract the platform does not execute yet. "The source enforced X; that guarantee does
  not survive the conversion today" is the honest form, and it belongs in Open questions.
-->

**Derived values**

<!-- REQUIRED. For every column that is a function of other columns on the row:
     calculated (should always follow its inputs) or stored (and why — frozen
     historically, independently overridable, or produced by external work).
     Write `None — no column is a function of others.` when that is true.
     This choice is irreversible once the table exists. -->

**Notes**

<!-- Optional. Anything a reviewer needs: a constraint the source enforced, a
     column whose meaning isn't obvious, a value range, a rule that lives in
     application code today. -->

## Surfaces

<!--
  Prose. Cover:
  - which tables get a nav entry and how they group (this comes from the router)
  - per table: whether the synthesized list and form suffice — SAY SO, it is the
    expected answer — or which of the three reasons in primer/surfaces.md
    justifies a page row, and what it changes
  - any views worth having (the same table seen differently) and what
    distinguishes each
  - any genuinely custom ui component, described by what it renders and why none
    of list / form / chart / dashboard / box fits
  Also state plainly how many source screens convert to nothing. That is the
  point of this section.
-->

## Roles and access

<!--
  Prose, as sentences. Each role and who it is; then per role and table, what it
  may do and any row or field narrowing.
  Deny always wins; default is deny; admin full access and user-reads-own-record
  ship built in — don't re-author those.
  Anything the source enforced that has no p6k equivalent goes in Deviations.
-->

## Automations

<!--
  One entry per automation. Trigger and intent ONLY — never pipeline steps and
  never action ids, which are validated against a live catalog you cannot read
  from here.

  ### <name>
  - **Trigger** — crud on `<table>`, before/after <operation>, when <condition>
  - **Intent** — one or two sentences on what must happen.
  - **On failure** — what should happen when it doesn't. Say "unspecified in the
    source" if that is the truth; it is the part most often missing.
  - **Source** — the file it came from.
-->

## Integrations

<!-- External systems the app talks to: what it is, what it does, and where it is
     called from. Omit the section if there are none. -->

## Deviations

<!--
  Anything that did not fit a platform primitive. For each: what you considered,
  why it didn't fit, what the deviation is, and what would make it native later.
  An empty section is a claim. Make sure it is a true one.
-->

## Not converted

<!--
  What was deliberately left behind, and why. Auth, session handling, the vendored
  UI library, data-fetching hooks, and tenancy enforcement all belong here — they
  are platform machinery, not gaps.
  Also list anything you could not resolve and want a human to decide.
-->

## Open questions

<!-- Things a reviewer must answer before this is implemented. Be specific.
     Delete the section if there genuinely are none. -->
