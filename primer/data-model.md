# Data model — tables, columns, and the type catalog

## Naming rules

- **snake_case**, ASCII only. Table and column names both.
- **Never start a name with `s_`.** That namespace is reserved for platform tables and the engine
  rejects it. Your tables are `booking`, `client_account`, `policy` — never `s_booking`.
  (You will see platform tables like `s_work_incident` in p6k's own apps. Those are shipped by the
  platform. They are not a pattern to copy.)
- **Business language.** Use the words the business actually uses — `renewals`, `client_accounts`,
  `policies` — not `renewal_tracker_v2` or `things_table`. These names appear in nav, forms, and
  conversation.
- **Short, unqualified column names.** `name`, `due_date`, `policy_number` — not `booking_due_date`.
  The table is already implied.
- **One name per concept, everywhere.** If one part of the source calls it `client` and another
  `customer`, pick one and use it in every table, column, and page you write down.

Singular or plural is a judgement call; be consistent. p6k's own tables are singular.

## Table shape

```
{
  "name": "snake_case_name",
  "label": "Display Name",
  "description": "One-line purpose.",
  "extends": "s_work" | "s_thing" | "s_person" | "s_organization" | null,
  "type": "data",
  "display_field": "column_name" | ["col_a", "col_b"],
  "date_field": "column_name",
  "columns": [ ... ]
}
```

`type` is `data` for every business table you convert. (Other types exist and route to different
storage engines; none of them is what a converted app wants.)

### The two questions nothing else will ask you

Both are cheap now and expensive to retrofit. Answer them for every table.

**`display_field` — how is a record of this table named?** This is what renders wherever the record
is referenced from somewhere else. Get it wrong and the app looks broken everywhere at once.

Work down this list:

1. **Extending `s_work`, `s_thing`, or `s_organization`?** The base declares one — `s_work` uses
   `["number", "short_description"]`, the other two use `name`. Declare nothing unless you want a
   different answer.
2. **Extending `s_person`?** **Declare `display_field: "name"`.** `s_person` is the exception: it
   declares no display field, so an extending table that stays silent renders raw ids for every
   reference pointing at it.
3. **Standalone table?** Name the column that identifies a record (`invoice_number`, `name`), or
   the columns that compose one.

**Never name a `reference` column** — it renders the target's raw id and breaks the chain.

**`date_field` — which column means *when*?** It is the column a date-range filter uses by default,
and it decides whether a date picker is offered at all. Nothing is inferred.

It is **optional, and often correctly absent.** Declare one when the table has a column that means
"when" *and* is populated on essentially every row. Leave it out — deliberately, and say so in the
SPEC — when every candidate is nullable, or when the table has no business date at all (a customer,
a catalog entry). A default window over an optional column silently excludes every row without it,
and an empty result is the one answer a filter must never give by accident. No `date_field` is a
better answer than a misleading one; date questions are then asked with an explicit filter.

Both inherit down `extends`, so a specialization declares neither unless it wants a different answer
than its base — with the `s_person` exception above.

## Column shape

```
{
  "name": "column_name",
  "type": "<one of the catalog below>",
  "label": "Display Label",
  "description": "Business meaning.",
  "required": true | false,
  "default_value": ...,
  "multiple": true | false,
  "properties": { ...type-specific... }
}
```

In the SPEC you write these as a markdown table, not JSON — see the template. But every column you
describe must be expressible in this shape.

## The `type` catalog

Use these exact strings. Default to the narrowest type that fits.

| `type` | Use for |
|---|---|
| `string` | single-line text — name, code, email, phone |
| `text` | multi-line text — description, notes. Optional `properties: { max_length }` |
| `number` | integer within JS-safe range — count, quantity |
| `decimal` | everyday floating point — average, ratio |
| `bignumber` | integer beyond JS Number range — large external id |
| `bigdecimal` | high-precision decimal — tax, rates |
| `boolean` | yes/no checkbox |
| `date` | date only |
| `datetime` | date + time with timezone |
| `reference` | foreign key. **Requires** `properties: { table }` |
| `choice` | fixed dropdown. **Requires** `properties: { kind, choices }` |
| `json` | nested JSON object |
| `bigcurrency` | **money.** Stores a signed atomic integer read through a `scale` (default 2 = cents), so totals are exact integer sums instead of accumulated rounding. There is no `currency` type — this is it. |
| `percent` | a stored **rate**: `0.15` is 15%, and the `%` is applied at render. A column holding percentage points out of 100 is a `decimal`, not this. |

Three more are safe to use when genuinely needed: `markdown`, `avatar`, `color`.

> **Never invent a datatype name.** An unrecognised `type` does not error — it silently resolves to
> `string`, so its rendering, validation, and storage all degrade with no warning anywhere. If a
> column seems to need a type not on this list, use the nearest one that fits and note the gap in
> `## Deviations`.

### Properties by type

- **`reference`**: `{ "table": "target_table_name" }`, plus optional `on_delete`
  (`set_null` is the default; `restrict`, `cascade`, and `''` — orphans allowed — are the
  alternatives).

  > **`on_delete` is a declared contract, not behaviour you can promise.** Deletes do **not**
  > currently execute these rules: a deleted target leaves a stale pointer, and the UI shows a
  > missing-reference indicator. Record what the source enforced — it is the column's contract and
  > it is what the platform will honour once it does — but never write that a record "cannot be
  > deleted" or that children "will cascade". Say what the source guaranteed and note that the
  > guarantee does not survive the conversion today. It usually belongs in `## Open questions`.

  Do **not** add `display_fields` — the target names itself once, via its own `display_field`, for
  every column that points at it. Restating it here duplicates the decision and the two drift.
- **`choice`**: `{ "kind": "choices", "choices": [{ "name": "in_progress", "label": "In Progress" }] }`.
  `kind` is required. Always give machine tokens an explicit `label`, or the form renders
  `in_progress` where the user expects `In Progress`. A bare string is shorthand only for a value
  that already reads as its own label (`"Field Service"`).
- **`text`**: optional `{ "max_length": 4000 }`.
- Everything else: `properties` may be omitted.

### Money is an atomic integer, written as a string

A `bigcurrency` value is the amount in the smallest unit — pence, cents — and it is passed and
defaulted as a **string**, not a number. `"6500"` is £65.00 at scale 2. A bare `6500` is rejected
outright, and so is a `default_value` of `0`; write `"0"`.

`bigcurrency` also does not survive arithmetic with a rate. Multiplying money by a `percent` yields
a decimal, and there is no cast back to the integer money type — so **a total that applies a tax or
discount rate cannot be a calculated `bigcurrency` column.** That value is a stored column set by a
workflow (see Derived values below). Say so rather than declaring a calculation that will be
rejected.

### Multi-valued and aggregates

- `multiple: true` makes a column multi-valued. A many-to-many in the source is often a
  `reference` column with `multiple: true` rather than a join table.
- A numeric column may declare `"aggregate": "sum" | "avg" | "min" | "max" | "count" | "none"` — its
  default operator wherever it is summarized. Omitted, the numeric types default to `sum` —
  **except `percent`, which defaults to `none`** and is silently kept out of totals until you set
  `aggregate` explicitly. Set it deliberately whenever the default reads wrong: `count` for
  id-shaped numbers, `avg` for scores and rates, `none` to keep a numeric column out of totals.

## Mapping Postgres to the catalog

| Source (Postgres / Supabase) | p6k |
|---|---|
| `text`, `varchar(n)` short | `string` |
| `text` used for long prose | `text` |
| `int`, `integer`, `smallint`, `serial` | `number` |
| `bigint` | `bignumber` |
| `real`, `double precision`, `float` | `decimal` |
| `numeric(p,s)` holding money | `bigcurrency` |
| `numeric(p,s)`, small scale, everyday precision (hours, scores, ratios) | `decimal` |
| `numeric(p,s)` needing exactness beyond float (tax bases, unit rates) | `bigdecimal` |
| `boolean` | `boolean` |
| `date` | `date` |
| `timestamp`, `timestamptz` | `datetime` |
| `uuid` FK + `REFERENCES other(id)` | `reference`, `properties.table` = the p6k table name |
| `CREATE TYPE … AS ENUM (…)` | `choice` |
| `text CHECK (col IN ('a','b'))` | `choice` |
| `jsonb`, `json` | `json` |
| `text[]`, `uuid[]` | the element's type with `multiple: true` |
| `uuid PRIMARY KEY DEFAULT gen_random_uuid()` | **nothing** — `s_id` already exists |
| `created_at`, `updated_at`, `created_by` | **nothing** — `s_*` audit columns already exist |
| a percentage stored as `0–100` | `decimal` (not `percent`) |
| a percentage stored as `0–1` | `percent` |
| a `UNIQUE` constraint | nothing to declare — see Uniqueness above |
| `CHECK` that is not a value list | a validation, described in prose |
| `ON DELETE CASCADE` / `SET NULL` / `RESTRICT` | the reference's `on_delete` — declared, not currently enforced |

Two rows in that table can both look right for the same column; here is the tie-break.

**A rate is a `percent` only when it is stored as a fraction and rendered with a `%`.** A VAT rate
of `0.200` is a `percent`. A conversion rate, a tax base, or a unit price that merely happens to be
fractional is a `decimal` or `bigdecimal` — the test is whether a person reading the field expects
to see a `%` sign, not whether the word "rate" appears in the column name.

Money deserves a second look: if the source stores cents as an integer, that maps cleanly to
`bigcurrency`. If it stores dollars as a float, flag it — the conversion is an opportunity to stop
accumulating rounding error, and it is worth a line in the report.

## Derived values — required in every table section

For every column that is a **function of other columns on the row**, record which it is:

- **Calculated** — the default when the value should always follow its inputs. A total that is
  always quantity × price. State it as calculated; do not propose a formula string (the expression
  format is resolved on the p6k side).
- **Stored, and why** — the value must be frozen historically, must survive its inputs changing,
  must be independently overridable, or comes from external / nondeterministic work. A price
  snapshotted at order time is stored, and the reason is that it must not move when the catalog
  price does.

Write `None — no column is a function of others.` when that is true. The choice is **irreversible**
once the table exists — a column cannot be converted between stored and calculated — which is why it
belongs in the contract rather than in the author's head.

**Not every derivable value can actually be a calculation**, and you cannot always tell from here.
The formula language is a fixed catalog with no cast between types, so a rule that is easy to write
in application code may have no expression at all — a money total that applies a tax rate is the
common one, and it is stored. When in doubt, say what the value *is*, mark it calculated as your
intent, and note that the expression needs confirming. Being wrong in that direction is cheap;
a calculation that cannot be expressed is caught late.

Watch for the case authors reach for most: a `*_normalized` or fingerprint column built by
concatenating siblings. Matching is already case-insensitive; that column usually earns nothing.

## Uniqueness

**There is no `unique` flag on a column.** A source `UNIQUE` constraint has no direct equivalent to
declare, so do not invent one.

Say it in prose instead — "`invoice_number` is unique; the source enforced it with a unique
constraint" — under the table's notes, and mark the column `required`. Uniqueness that actually
matters (an invoice number, an asset tag, a dedupe key on an imported row) is worth a line in
`## Open questions` too, because how it gets enforced is a p6k-side decision and it will not enforce
itself.

## Validations

A column may carry value rules — each a condition plus a message that surfaces on that column when
it matches. Source-side `CHECK` constraints that aren't enum-shaped become validations. Describe
them in prose in the SPEC; they are authored precisely on the p6k side.

## Invariants — check every table section against these before you emit

- No new table name starts with `s_`.
- Every column `type` is on the catalog above.
- Every `reference` column names its target table.
- Every `choice` column lists its values, with labels for machine tokens.
- No inherited column is re-declared except to adjust label / description / default / properties.
- No column named `id`, `created_at`, `updated_at`, `created_by`, or `updated_by` — those are `s_*`
  and already exist.
- Every table section has a `## Derived values` answer.
- Every table's display is settled: it inherits one from `s_work`/`s_thing`/`s_organization`, **or**
  it declares `display_field` (always, if it extends `s_person`), **or** it is standalone and
  declares one.
- Every `bigcurrency` value and default is an atomic-integer **string**, never a number.
- No column declares `unique` — there is no such flag.
- Any table extending `s_work` that needs record numbers names its numbering prefix.
