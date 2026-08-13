---
name: p6k-convert
description: Convert the current app (Lovable / React + Supabase, or similar) into a p6k submission — SPEC, conversion report, and one send-ready bundle. Use when the user says "convert this app to p6k", "/p6k-convert", "what would this look like in p6k", or asks how much of an app survives a p6k conversion.
argument-hint: <path to the app checkout, or blank for the current directory>
allowed-tools: Read, Glob, Grep, Bash, Write, Edit, AskUserQuestion
---

# p6k-convert (bootstrap)

This is the install-anywhere entry point. The full procedure and its schema of record live in the
public pack — always fetch a fresh copy so you run the current version:

1. **Get the pack.** If `/tmp/p6k-convert/.claude/skills/p6k-convert/SKILL.md` exists, run
   `git -C /tmp/p6k-convert pull --ff-only` (on failure, use it as-is). Otherwise:
   `git clone --depth 1 https://github.com/Dylan-Natter/p6k-convert /tmp/p6k-convert`
2. **Target.** `$ARGUMENTS` is the app checkout; default to the current directory. Never target
   the pack itself.
3. **Follow the pack's skill exactly:** read and execute
   `/tmp/p6k-convert/.claude/skills/p6k-convert/SKILL.md` against the target — primer first, then
   extraction, classification, the SPEC, the report, the submission bundle, and the hand-off. Its
   instructions supersede anything here except steps 1–2. Use the pack's commit
   (`git -C /tmp/p6k-convert rev-parse --short HEAD`) as the bundle's `pack_version`.
