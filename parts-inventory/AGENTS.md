# Rules for anyone (person or AI agent) changing this project

## Log every change
After any change to the application (code, database/SQL, settings, dependencies):
1. Add a row at the TOP of the table in `CHANGELOG.md`: date, UK time (`HH:MM GMT/BST`),
   version, what changed in plain English, files touched, and how it was checked.
2. Add the same row at the top of the table in the Google Doc
   "Parts Inventory – Change Log":
   https://docs.google.com/document/d/1-Wn3fAHrGcpIztRUzHGvfLmcUfAoH8ICaPLDSvfCTYY/edit
3. Versions: x.y.z — bump z for fixes, y for new features, x for big rebuilds.

A change is not finished until it is logged in both places.

## Keep it small
- App code (.ts, .tsx, .sql, .css, excluding tests) stays under 1,000 lines.
- New database changes go in a new dated file in `supabase/migrations/`; never edit an old one.
- Run `npm test` and `npx tsc --noEmit` before calling a change done.
