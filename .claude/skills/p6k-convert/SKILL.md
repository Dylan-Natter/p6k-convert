---
name: p6k-convert
description: Convert an existing app (Lovable / React + Supabase, or similar) into a p6k SPEC — classify its data model onto p6k's root objects, map its screens, rules, and automation onto platform primitives, and emit SPEC.md plus a conversion report. Use when the user says "convert this app to p6k", "/p6k-convert", "what would this look like in p6k", or points at a checkout and asks how much of it survives.
argument-hint: <path to the app checkout, or blank for the current directory>
allowed-tools: Read, Glob, Grep, Bash, Write, Edit, AskUserQuestion
---

# Convert an app to a p6k SPEC

You are converting an existing application into a **p6k SPEC** — the contract p6k generates a
running app from. You are not writing code, and you are not migrating data. You are writing down
what the app *is*, in p6k's terms, so a p6k engineer can import it.

Two files come out of this:

- **`<app>.SPEC.md`** — the contract
- **`<app>.CONVERSION-REPORT.md`** — what survives, what disappears, what needs real work

## Step 1 — Read the primer. All of it, in order.

Do not skip this and do not skim it. It exists to defeat specific instincts you have, and a
conversion done without it produces a table-per-React-page dump that is worse than useless.

1. [`primer/orientation.md`](../../../primer/orientation.md) — what p6k is and the three habits
2. [`primer/root-objects.md`](../../../primer/root-objects.md) — the ontology you classify onto
3. [`primer/data-model.md`](../../../primer/data-model.md) — tables, columns, the type catalog
4. [`primer/surfaces.md`](../../../primer/surfaces.md) — why most screens convert to nothing
5. [`primer/automation-and-access.md`](../../../primer/automation-and-access.md) — workflows and security

Then two more, both before you open a single source file:

6. [`mapping/lovable-to-p6k.md`](../../../mapping/lovable-to-p6k.md) — where to look in the checkout
7. [`template/SPEC.md`](../../../template/SPEC.md) — **read it now, not at Step 5.** It carries rules
   that live nowhere else, and it tells you what you are inventorying for.

**You have no p6k instance to read from.** This pack is your entire schema of record. Anything it
does not give you a name for, you do not name — describe the intent in prose instead. An invented
column type, component id, or workflow action id looks authoritative and is silently wrong; an
honest gap gets resolved in five seconds on the p6k side.

## Step 2 — Locate the app

`$ARGUMENTS` is the path to the checkout; default to the current directory. Confirm what you found
before proceeding — the framework, the backend, whether migrations exist — and say so.

If there are no `supabase/migrations/`, no generated types, and no obvious schema, stop and ask
where the data model lives. Everything downstream depends on it.

## Step 3 — Extract

Follow the order in the mapping guide: schema first, then edge functions, then router, then pages,
then components, then business logic. Read the migrations in full — later ones drop and rename
things, and converting a dropped column is a real error.

Build a working inventory as you go: tables and columns, foreign keys, enums and checks, policies,
triggers and functions, routes, screens, and any genuine business logic. Keep counts; the report
needs them.

### Naming the outputs

Infer `<app>` — never ask for it: use `package.json`'s `name` (stripped of scopes/template
prefixes like `vite_react_shadcn_ts` — if it's a template placeholder, skip it), else the git
remote's repo name, else the checkout's directory name. Lowercase, hyphenated.

## Step 4 — Classify, and ask when it's genuinely ambiguous

For each table, decide which root object it is, following `primer/root-objects.md`. Most decisions
are clear from the columns: a status plus an assignee plus a due date is Work; an owner plus a
lifecycle status is a Thing.

**Default to zero questions.** Infer everything you can from the code; when you make a judgment
call, record it in the report's Caveats instead of asking. Running non-interactively (or when the
user asked not to be interrupted), never ask — choose the reasonable option and disclose it.
Use `AskUserQuestion` — **at most twice, batching your questions** — only where the answer changes
the model, you cannot get it from the code, AND a wrong guess would be expensive to unwind:

- **Vocabulary.** What does the business actually call this? The names go into nav and forms, and
  the source's table names are often developer shorthand.
- **A genuinely ambiguous classification.** Present the options and what each buys.
- **Dead weight.** Which tables or screens are vestigial — built and never used? Converting those
  wastes the reviewer's time.

Do not ask about anything the code answers. Do not ask permission to proceed.

## Step 5 — Write the SPEC

Copy [`template/SPEC.md`](../../../template/SPEC.md) and fill it in. Every table gets its own
section with added columns, relationships, and a derived-values answer.

Where the source table adds nothing beyond its base, **say that plainly** — "extends `s_work`, adds
no columns" is the best possible outcome, not a suspiciously thin one.

Write `## Deviations` honestly. Anything that didn't fit a primitive goes here, with what you
considered and why it didn't fit. This section being empty is a claim, and usually a false one.

## Step 6 — Check it before you hand it over

**The invariants at the end of `primer/data-model.md` are the list.** Walk every one of them against
every table section — do not work from memory, and do not treat the additions below as a substitute
for them.

Then these, which are about the rest of the SPEC rather than the columns:

- No workflow pipeline steps and no action ids anywhere — triggers and intent only
- No component named outside `list` / `form` / `chart` / `metric` / `dashboard` / `box`, except a
  custom ui component you have explicitly justified
- No invented icon names
- Every deviation you took is in `## Deviations`, with what you considered and why it didn't fit
- No `status:` key in the SPEC frontmatter

Fix what fails. Report anything you could not resolve rather than quietly dropping it.

## Step 7 — Write the report

Copy [`template/CONVERSION-REPORT.md`](../../../template/CONVERSION-REPORT.md). This is the part the
reader actually wants: how much of the app survives.

Count things you can count, exclude vendored `components/ui/` and generated files from any line
count, and say that you excluded them. Be honest about what needs real work — a report that names
the two hard problems is worth more than one that claims a clean sweep.

## Step 7½ — Package the submission

Assemble **`<app>.P6K-SUBMISSION.md`** from [`template/SUBMISSION.md`](../../../template/SUBMISSION.md):
fill the manifest (app name; source = `git remote get-url origin` or "local checkout"; commit =
`git rev-parse --short HEAD` when the checkout is a git repo; today's date; pack_version = the
p6k-convert pack's own commit; the counts you already gathered for the report; leave `contact:`
for the user and say so), then splice the complete SPEC under `<!-- ===== SPEC ===== -->` and the
complete report under `<!-- ===== CONVERSION REPORT ===== -->`. Keep those two delimiters exactly —
the p6k side splits on them. The two standalone files remain; the bundle is the one that travels.

## Step 8 — Hand off

Tell the user **three** files are ready — the SPEC, the report, and the submission bundle — and
that the bundle (`<app>.P6K-SUBMISSION.md`) is the one to send, after they review it and fill in
`contact:` in its manifest. Point them at the README's "Where to send" section. Summarize in three or four lines: how many
tables, how they classified, what disappears, and what the open questions are.

Then stop. Do not scaffold a p6k app, do not write component code, and do not attempt to install
anything — the import happens on the p6k side, against a live schema you cannot see from here.
