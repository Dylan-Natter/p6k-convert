# Surfaces — why most of the source app's screens convert to nothing

This is the section that decides whether the conversion report reads as a rewrite or as a deletion.
Read it before you look at a single `.tsx` file, because the instinct it defeats is strong: *every
screen in the source must become something.* Usually it becomes nothing.

## Every table renders for free

Every table `<t>` resolves two screens on navigation with **no artifact authored at all**:

- `list.<t>` — a column-driven list with sorting, filtering, and pagination
- `form.<t>` — a single-record form for viewing, creating, and editing

That means the source app's list page, detail page, create modal, edit form, delete confirmation,
table component, pagination controls, sort handlers, filter state, and the data-fetching hooks under
all of it **convert to nothing**. Not to a p6k component — to nothing. They are already there.

The default is genuinely good: it renders every column using the right editor for its datatype,
groups the audit fields into a collapsed section, and resolves references to their display names.
Do not author a page that merely restates it.

## When a page row *is* warranted

Three reasons, and only these three:

1. **The list has a meaningful default order.** An `order`, `priority`, or `sequence` column the
   list should sort by. Nothing can infer that a column is an ordering. This is the most common
   reason and the cheapest row — sort only, **no column list**, so a column added later still shows
   up.
2. **A column you scan or filter by would be dropped.** The reference or flag that gives a row its
   meaning.
3. **The default's column choice is wrong** — it fills with catalog or policy metadata while the
   column that actually identifies the row sits outside the set.

If you author a column list, target **four to six columns**, and know that the order you write is
the render order.

> **Do not sort a list on a `choice` column to convey ranking.** Stored names order alphabetically,
> so a priority of critical/high/medium/low reads `critical, high, low, medium` — not priority
> order, and worse than insertion order because it looks trustworthy.

### Views, before new pages

The same table seen differently — "my open bookings", "overdue", "compact" — is a **view**: an
alternate presentation sharing the page's name, distinguished by a human-typeable slug. Prefer a
view over a new page whenever the surface is the same table with different columns, sort, or
filters. Most of a source app's "tabs" are views.

## The five things a page can hold

If you do describe a page, its content is one of these five. Do not name any other component.

- **list** — props: `columns`, `sort`, `filters`, `limit`
- **form** — props: `layout` (see below), `mode`, `defaults`
- **chart** — a chart definition; types are `bar`, `line`, `pie`
- **metric** — a single number with a label: a count, a sum, an average, optionally compared
  against a target or a previous period. **This is what a dashboard stat tile is.**
- **dashboard** — a set of widgets, each itself one of these bindings
- **box** — a title plus static text

**A count is a `metric`, not a `box`.** `box` holds static text, so the moment a tile shows a number
derived from data — open jobs, outstanding balance, tickets this week — it is a `metric`. This is
the one place an offline conversion reliably invents a component name (`stat`, `kpi`, `counter`);
none of those exist.

A metric is driven by a metric definition — which table, which column, which aggregate, over what
window, compared against what. Do **not** try to write that definition: describe the tile in a
sentence ("count of jobs whose state is scheduled, dispatched, or on site") and let it be authored
on the p6k side, the same way workflow pipelines are.

Anything the source app does that none of these six covers is a genuinely custom **ui component** —
the only hand-written code that survives the conversion. Name it, describe what it renders and what
it needs, and leave it at that; you are not writing its code here. Be strict: a filtered table with
custom-coloured status chips is a `list`, not a custom component.

## Form layout

A form layout is rows of column names:

```
rows:
  - [name, status]
  - [category, owner]
  - [description]
```

A row may instead be a titled section — a label plus its own items — which is how you group a long
form. Conditional behaviour ("hide these fields unless the record is a renewal", "make this
read-only once closed") is expressed as policies on the layout.

Author one when **any** of these holds; otherwise say the synthesized form suffices:

- The table states a rule the form cannot otherwise enforce. Any "set exactly one of X or Y" or "Z
  only applies when W" in your prose is unenforced until someone writes the layout. A rule that
  lives only in a document is not being applied by the person filling in the form.
- Two or more wide editors (`text` or `json` columns).
- Twelve or more fields — pairing scalars two to a row roughly halves the scroll.
- A natural cluster exists that the column order doesn't express.

Two traps:

- **An authored layout renders only what it lists.** A column you omit is unreachable through the
  form — invisible to every check, and indistinguishable from a field that doesn't exist. If you
  author a layout, name every column.
- **Don't author the audit block.** The synthesized form already gathers the created/updated fields
  into a collapsed `Record` section.

**Inherited machinery columns are the hard case**, and they come up on every conversion that extends
a root object. `s_work` brings `parent_table`, `parent_id`, `playbook`, and `assignment_team` — real
columns a technician's job form has no business showing, but omitting them from an authored layout
makes them unreachable. Two ways out, and the SPEC should say which: put them in a collapsed
section at the bottom (they stay reachable and out of the way), or don't author a layout for that
table at all and let the synthesized form handle everything. When in doubt, prefer the synthesized
form — this trap is a good reason not to author a layout you were only mildly motivated to author.

The **twelve-or-more-fields** trigger counts fields a person actually sees, inherited ones included
— an `s_work` specialization crosses it almost immediately. Which is another reason the first two
triggers, not this one, should be what actually decides you.

## Navigation

A nav entry is:

```
label     the display text
icon      an icon name — you have no catalog of these, so leave it blank and say so
page_id   "list.<table>" — or a custom page name
url       an external or absolute path (set exactly one of page_id / url)
parent    the label of the section it nests under, or none
order     a number; lower renders earlier. Use multiples of 100.
```

**Every table the business works with should get a nav entry** pointing at `list.<table>`, grouped
under a sensible section. Without one the table has no entry point for a non-technical user — it
exists but nobody can reach it.

The source app's router is where this comes from: its route tree is the nav tree. Routes that exist
only to hold a detail view (`/bookings/:id`) contribute nothing — `form.<t>` is reached from the
list.

## What to write in the SPEC

A `## Surfaces` section, in prose, covering:

- which tables get a nav entry, and how they group
- for each table, whether the synthesized list and form suffice — say so explicitly, it is the
  expected answer — or which of the three reasons above justifies a page row, and what it changes
- any views worth having, with what distinguishes each
- any genuinely custom ui component, described by what it renders and why none of the five fits

And in the report: the count of source screens, and how many of them convert to nothing.
