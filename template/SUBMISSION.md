<!--
  TEMPLATE — the single file you send to p6k.
  Copy to <app>.P6K-SUBMISSION.md. It is assembled mechanically: the manifest below, then the
  finished SPEC, then the finished CONVERSION-REPORT, under the exact delimiters — the p6k side
  splits on them. Delete every HTML comment from the finished file EXCEPT the two delimiters.
-->
---
p6k_submission: v1
app: <app name>
source: <git remote URL, or "local checkout">
commit: <git rev-parse --short HEAD, or "n/a">
generated: <YYYY-MM-DD>
pack_version: <p6k-convert commit sha the skill ran from>
counts:
  tables: <N — source tables, before conversion>
  screens: <N>
  edge_functions: <N>
  loc_counted: <N, method stated in the report>
contact: <your name + email — p6k replies here>
notes: <anything the reviewer should know up front; "-" if none>
---

# <App Name> — p6k submission

This file was produced by the p6k-convert skill (https://github.com/Dylan-Natter/p6k-convert)
against the source above. It contains two documents: the **SPEC** (the contract p6k generates a
running app from) and the **CONVERSION REPORT** (what survives, what disappears, what needs real
work). The `Open questions` sections are the conversation starters — they are expected, not
defects.

**How to send:** see "Where to send" in the p6k-convert README. Review both documents before
sending — especially the report's short answer and open questions.

<!-- ===== SPEC ===== -->

(paste the complete <app>.SPEC.md here, including its frontmatter)

<!-- ===== CONVERSION REPORT ===== -->

(paste the complete <app>.CONVERSION-REPORT.md here)
