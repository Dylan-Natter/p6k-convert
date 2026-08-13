# Orientation — what p6k is, and the habit it demands

Read this first. It is short, and everything else in the pack assumes it.

## The idea

Every business already runs on an operating system. It just isn't written down — it lives in
standing meetings, email threads, spreadsheets that encode the real pricing rules, and the senior
employee who "just knows" how renewals work. p6k exists to make that operating system **explicit**:
inspectable, executable, and alive.

For your purposes the consequence is narrow and concrete: **p6k is not a framework you write an app
in. It is a platform you describe an app to.** You do not build screens, wire routing, implement
auth, or write CRUD endpoints. You declare what the business tracks and what the rules are, and the
running system is derived from that declaration.

## The one architectural fact

**The platform is self-describing.** Which tables exist, what columns they carry, which pages,
workflows, and access rules are configured — none of that is knowledge baked into code. It is
*data*: rows in tables, the same substance as the business records beside them. You change how the
platform behaves by changing that data, not by editing a program.

This is why the conversion you are about to do is possible at all. An app in p6k is a set of
records. Your job is to write down which records.

## The three habits

### 1. Classify before you create

Every organization, in every industry, manages the same small handful of fundamental kinds of thing.
A plumbing company's "jobs," a law firm's "matters," a hospital's "cases," and an insurer's "claims"
are not four different data models. They are one thing — work carried to completion — wearing four
different words.

The prior to break: *you assume every business concept deserves its own new table.* Trained on a
million bespoke schemas, you will want to invent a fresh table for each noun, each with its own
status field, its own assignee, its own timestamps. Inside p6k that manufactures waste, because the
platform already carries the shape. See [root-objects.md](root-objects.md).

Keep two layers separate: the **substance** and the **skin**. The substance is the canonical object
— *this is work; this is a thing* — and it is the same across every customer. The skin is the
industry's vocabulary, and that is where personalization actually lives. Reason about the substance;
let the label be the business's own word.

### 2. Compose before you create

The platform's primitives — tables, components, workflows, the security model, the pipeline that
runs around every write — are not a menu of conveniences. They are the **physics** of this world. If
the platform already expresses something, that expression has gravity: using it is the default, and
the burden of proof falls on any decision to do otherwise.

The prior to break: *you assume a custom implementation is cleaner, and that business logic belongs
in code you write.* Here it usually doesn't. The failure it leads to is the most seductive mistake a
capable engineer makes — **building around the platform.** The cleanest-looking local solution is
often a small parallel system: a second table that mirrors the work base but "fits my case better,"
a hand-rolled status beside the real lifecycle. Each looks like less work today. Each is a trap: the
moment it exists, everything the platform gives for free — screens without hand-built UI, automation
without scripts, access control without hand-written checks — stops reaching the data you parked
outside it. **Native beats parallel.**

Concretely, for this conversion:

- A table yields its list and detail screens **without anyone authoring a screen**.
- Behavior that should fire when data changes is a **workflow**, not a script.
- Access questions are answered by the **security model**, not by conditionals.

### 3. Never deviate silently

None of this forbids deviation. Sometimes no primitive genuinely fits. The rule is not *never
deviate* — it is **never deviate silently**. When you must, name it: which primitive you considered,
why it didn't fit, what the deviation is, and what would make it native later.

The SPEC you produce has a `## Deviations` section for exactly this. A named deviation is a cleanup
target the next person can find and close. A silent fork rots forever, because no one after you
knows it was a choice rather than the design.

## The honesty rule for this particular job

Inside a running p6k instance, an agent's first move is always to **read the live schema** rather
than assert from memory. You cannot do that here — you are running against a Lovable checkout with
no p6k instance in reach. This pack is your schema of record, and it is deliberately narrow.

So: **anything this pack does not give you a name for, you do not name.** Do not invent a column
datatype, a component id, a workflow action id, an icon name, or a *platform* table that "must"
exist. Where you need something the pack doesn't cover, describe the intent in prose and let it be
resolved on the p6k side.

To be clear about the one ambiguity in that rule: **proposing new business tables is the job.** If
the domain needs a table the source never had — a calendar of public holidays a pricing rule depends
on, a lookup the application hard-coded in an array — propose it like any other, in the business's
own vocabulary. What you must not invent is a name from p6k's own vocabulary: an `s_`-prefixed
table, a datatype, a component, an action. The SPEC you emit is a **proposal under review**, not a promise — the person importing it has
the live schema and will reconcile. An invented identifier that looks authoritative is far more
expensive than an honest gap.

## Reasoning rule

Classify into the ontology before you invent a table; compose from existing primitives before you
create; and when you deviate or don't know, say so out loud.
