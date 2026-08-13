# p6k-convert

Turn an existing app — a Lovable / React + Supabase app is the case this is written for — into a
**p6k submission**: one file that tells p6k exactly what your app is, so it can be rebuilt as a
described, generated application instead of maintained code.

Everything runs locally with Claude Code against your own checkout. Nothing here talks to a p6k
server. You review the output before anything leaves your machine.

## The whole flow — three steps

**1. Run** — open Claude Code in your project's folder and paste one prompt:

```
Clone https://github.com/Dylan-Natter/p6k-convert to a temp folder, then follow its .claude/skills/p6k-convert/SKILL.md against this directory.
```

Claude fetches this toolkit itself — you never run git. (Equivalents: clone this repo yourself
and run `/p6k-convert ~/path/to/your-app` from inside it.) It reads the primer, reads your
checkout, and writes three files next to your project — inferring the app name from your project
and asking questions only if something genuinely can't be determined from the code:

- **`<app>.SPEC.md`** — the contract: your data model classified onto p6k's root objects, plus
  surfaces, access rules, and automation
- **`<app>.CONVERSION-REPORT.md`** — what survives, what disappears, and what needs real work
- **`<app>.P6K-SUBMISSION.md`** — the two above bundled into **one send-ready file** with a
  manifest (source, commit, counts, your contact)

**2. Review** — read the report's "short answer" and both `Open questions` sections; fill in
`contact:` in the bundle's manifest. The open questions are expected — they're the conversation
starters, not defects.

**3. Send** — deliver the single `<app>.P6K-SUBMISSION.md` file:

> **Where to send** <!-- P6K INTAKE: set the real address/endpoint here -->
> Email it to your p6k contact, or share it however you already exchange files with the p6k team.
> (An automated intake endpoint is planned; when it exists this section changes and nothing else
> about the flow does.)

A worked example of the finished artifact: [`example/fieldkit.P6K-SUBMISSION.md`](example/fieldkit.P6K-SUBMISSION.md).

## Optional: install it as a skill (once, then it works from any project)

```sh
mkdir -p ~/.claude/skills/p6k-convert && curl -fsSL -o ~/.claude/skills/p6k-convert/SKILL.md https://raw.githubusercontent.com/Dylan-Natter/p6k-convert/main/skill/SKILL.md
```

After that, in any project: `/p6k-convert` (or just say "convert this app to p6k"). The skill
fetches this pack fresh on each run, so you always get the current procedure.

## What's in here

```
primer/                  p6k in five short docs — the ontology, the type catalog,
                         how screens and rules work. The skill's schema of record.
mapping/                 where to look in a Lovable checkout, and what each thing is worth
template/                skeletons of the three output files (SPEC, report, submission bundle)
example/                 a small worked conversion, end to end — the fidelity target
.claude/skills/p6k-convert/   the procedure itself
```

## What p6k is, in a paragraph

p6k is a platform you *describe* an app to rather than build one in. Tables, screens, access
rules, and automation are all data — rows the platform reads — not code. Declaring a table gets
you its list and form with sorting, filtering, and search already working; declaring an access
rule gets you enforcement on every read; multi-tenancy, auth, and audit are machinery you never
touch. The conversion is therefore mostly **subtraction**: most of an app's screens and plumbing
convert to nothing at all, and what's left is the part that was actually specific to your
business. The report is where that claim gets tested against your app in particular.

## What this doesn't do

- **It doesn't migrate data.** Schema and behaviour only; your rows stay where they are.
- **It doesn't write code.** The output is a contract, not an implementation.
- **It can't see a live p6k instance** — automation is described as intent, not pipeline steps;
  the SPEC is a proposal under review, not a finished artifact.
- **It's a static read.** Nobody runs your app; runtime-only behaviour won't be seen.
- **It doesn't phone home.** The only thing that leaves your machine is the bundle you send.

## Honest expectations

The first pass on a real app usually gets the data model largely right and the edges wrong — an
ambiguous classification, a business rule buried in a component, an integration described too
thinly. That's what the `Open questions` sections are for: a conversation starter with a lot of
the work already done, not a one-shot migration.
