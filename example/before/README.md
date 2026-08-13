# FieldKit — synthetic example app

**This is not a real export.** It is a small, hand-written app in the shape a Lovable project
usually takes — Vite + React + TypeScript + Tailwind + shadcn/ui, with Supabase behind it — built so
the conversion in `../fieldkit.SPEC.md` has something real to point at.

It is deliberately small (six tables, four screens) but it exercises the cases that matter: a Work
classification, a Thing, a Person, a table with no root object at all, a `profiles` table that
converts to nothing, a join table that collapses, an enum, RLS policies, a database trigger, an edge
function, and one piece of business logic with no native home.

Domain: a two-person field-service business schedules jobs, sends technicians out with equipment,
and invoices afterwards.

**Only representative files are included.** `App.tsx` imports screens and hooks (Login,
Customers, Equipment, Invoices, AppShell, useAuth) that are not in this tree — ordinary CRUD-and-auth
files whose absence changes nothing about the conversion, and leaving them out keeps the example
readable. The report counts only the files that are actually here, and says so.
