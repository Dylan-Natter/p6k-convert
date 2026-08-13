<!--
  TEMPLATE — copy this to <app>.CONVERSION-REPORT.md and fill it in.
  Delete every HTML comment from the finished file.
  This is the document that answers "how hard would this actually be?"
  Count things you can count. Do not round in p6k's favour.
-->

# <App Name> — conversion report

**Source** — <framework / backend>, <N> files, <commit or date>
**Read** — <what you actually read: migrations, edge functions, router, pages, hooks>
**Not read** — <anything you skipped, and why>

## The short answer

<!--
  Three or four sentences. How many tables, how they classified, roughly how much
  of the source survives, and the one or two things that need real work.
  Someone should be able to read only this and know whether to keep going.
-->

## What the data model becomes

| Source table | Rows about | p6k | Added columns |
| ------------ | ---------- | --- | ------------- |
| `bookings` | a job to be done | extends `s_work` | 4 |
| `profiles` | login identity only | — nothing | — |

<!-- Then a line or two on anything interesting: a join table that collapsed, a
     column family that was already in the base, a money column stored as float. -->

## What disappears

<!--
  The heart of the report. For each category: what was in the source, and what
  replaces it. Give counts.
-->

| In the source | Count | In p6k |
| ------------- | ----- | ------ |
| Primary keys, `created_at` / `updated_at` / `created_by` columns | | nothing — `s_*` columns exist already |
| Auth, sessions, password reset, invites | | nothing — platform |
| Tenancy / org-isolation policies | | nothing — workspace scoping is platform |
| List, detail, create, and edit screens | | nothing — `list.<t>` and `form.<t>` synthesize |
| Pagination, sorting, filtering, search | | nothing — the list does it |
| Data-fetching hooks and query cache | | nothing |
| Vendored `components/ui/` (shadcn) | | nothing — a component library, not app code |
| Status badges, formatters, display helpers | | nothing — datatypes render themselves |

**Lines of code** — <N> total, <N> after excluding the vendored UI library, lockfiles, and
generated types. Of those, roughly <N> have a native home and <N> convert to nothing.

<!-- Say exactly what you excluded and how you counted. A number without its
     method is not worth printing. -->

## What maps directly

<!--
  Things that convert cleanly but are still real: choice columns, references,
  security rules, workflows, integrations. Counts and a line each.
  This is the "yes, but it does still do the thing" section.
-->

## What needs real work

<!--
  Be specific and be honest. Typically:
  - business logic with no native home (pricing, scheduling, scoring)
  - genuinely custom UX that needs a ui component written
  - an integration that needs building
  - anything in the SPEC's Deviations section
  For each: what it is, why it's hard, and a rough sense of the shape of the work.
  Two named hard problems make this report credible. A clean sweep does not.
-->

## Open questions

<!-- What a human has to decide before this can be implemented. -->

## Caveats

<!--
  Where you had to guess, what you couldn't read, and anything about the source
  that made the analysis uncertain. Also: this analysis is static — nobody ran
  the app, and behaviour that only exists at runtime was not observed.
-->
