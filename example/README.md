# Worked example — FieldKit

An end-to-end conversion, so you can see what "good" looks like before running it on your own app.

- [`before/`](before/) — a small synthetic field-service app in the shape a Lovable project takes.
  Six tables, eight routes, RLS, triggers, an edge function, and one piece of real business logic.
- [`fieldkit.SPEC.md`](fieldkit.SPEC.md) — the contract it converts to.
- [`fieldkit.CONVERSION-REPORT.md`](fieldkit.CONVERSION-REPORT.md) — what survives and what doesn't.

Two things to notice, because they are the point:

**The SPEC says "no added columns" and "not converted" often, and without apology.** A table that
adds nothing to its base is the best possible outcome. A screen that converts to nothing is not a
gap.

**The report names three things that need real work, and does not round in p6k's favour.** The
pricing rules genuinely do not fit a primitive, and the report says so in the first paragraph. A
conversion that claims a clean sweep is not one you can act on.
