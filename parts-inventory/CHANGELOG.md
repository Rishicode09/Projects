# Change log

Every change to Parts Inventory, newest first. Times are UK time (BST until 25 Oct 2026, GMT after).
The same entries are kept in the Google Doc "Parts Inventory – Change Log":
https://docs.google.com/document/d/1-Wn3fAHrGcpIztRUzHGvfLmcUfAoH8ICaPLDSvfCTYY/edit
Entries before 17 Nov 2026 were reconstructed from file timestamps; "~" marks an approximate time.

| Date | Time (UK) | Version | Change | Files | Checked by |
|---|---|---|---|---|---|
| 2026-12-03 | 00:55 GMT | 1.7.1 | Added to GitHub (rishicode09/projects, branch parts-inventory). "Claude outputs" folder of screenshots/videos kept out of the repo. Note: app code is now ~1,250 lines (over the 1,000 target) — decision on trimming vs. raising the limit still open | .gitignore, CHANGELOG.md | n/a (repo housekeeping) |
| 2026-11-30 | ~23:45 GMT | 1.7.0 | Stock: clicking a shelf card glides down to that shelf (fast start, soft stop, longer trips go faster, max 1.1 s), shelf glows briefly on arrival; cards lift on hover; skips the animation for "reduce motion" | stock/ShelfLink.tsx (new), stock/page.tsx, globals.css | Typecheck, build, recorded on desktop + phone with scroll-position log |
| 2026-11-30 | ~17:00 GMT | 1.6.0 | Forgot password: link under the password box, email with a one-time reset link (1 hour), new-password page, same reply for unknown emails, branded email template | login/page.tsx, login/forgot/*, login/confirm/route.ts, login/reset/page.tsx, lib/rules.ts (+test), globals.css, supabase/templates/recovery.html, supabase/config.toml | 14 unit tests, 20 DB tests, full email flow tested end to end (light + dark), reused link rejected |
| 2026-11-21 | ~22:30 GMT | 1.5.0 | Sidebar: page links grow slightly on hover and dip when clicked (mouse/trackpad only, off for "reduce motion") | globals.css | Recorded hover in light + dark |
| 2026-11-20 | ~01:20 GMT | 1.4.0 | Stock health rings: % in the middle, green when at least half the parts have enough stock, red below; soft coloured glow; ring sweeps in on page load. On Home and per shelf on Stock | (app)/ui.tsx, (app)/page.tsx, stock/page.tsx, globals.css | Typecheck, build, screenshots light/dark/phone, animation recorded |
| 2026-11-19 | ~23:30 GMT | 1.3.0 | Softer interface in the style of monday CRM: sidebar (bottom tabs on phones), stat tiles, shelf boards with colour per section, status pills, activity feed, Plus Jakarta Sans font, dark mode | all pages under src/app, globals.css, package.json (lucide-react, @fontsource-variable/plus-jakarta-sans) | 12 unit tests, typecheck, build, screenshots of every page |
| 2026-11-17 | 15:29 GMT | 1.2.1 | Change log set up: Google Doc, this file, and the logging rule in AGENTS.md | CHANGELOG.md, AGENTS.md | n/a (docs only) |
| 2026-11-17 | 15:02 GMT | 1.2.0 | Fill in designated shelves for existing data, matching parts by name (safe to re-run) | supabase/assign_shelves.sql | Run twice on a copy of a live-like database |
| 2026-11-17 | 14:43 GMT | 1.1.0 | Designated shelf feature: sections A–D, Stock page column with ⚠ for misplaced stock, Admin dropdown, 13 sample components | migration 20261117000000_designated_shelf.sql, seed.sql, test.sql, stock/page.tsx, admin/*, lib/rules.ts, README.md | 19 DB tests, 12 unit tests, typecheck, build |
| 2026-11-16 | ~12:54–15:53 GMT | — | Installed on Rishi's PC and connected to Supabase (setup only) | .env.local (not shared) | App running locally |
| 2026-11-14 | ~20:12 GMT | 1.0.1 | Fix: Scan page hides the old save message once the form is edited | scan/ScanForm.tsx | Screenshots re-taken |
| 2026-11-14 | ~20:00 GMT | 1.0.0 | Simple edition: one Next.js app on Supabase (~920 lines) | whole project | 16 DB tests, 11 unit tests, build |
| 2026-10-19 | ~23:37 BST | 0.2.0 | Fixes from the screenshot run of the first draft (sync race condition, validation, layout) | first-draft mobile + admin apps | Tests re-run |
| 2026-10-18 | ~16:32 BST | 0.1.0 | First draft (Expo app, Next.js admin, Supabase, CI) + plain-English HTML explainer | bmw-parts-inventory | 17 DB, 17 unit, 6 browser tests |
