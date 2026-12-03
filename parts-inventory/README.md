# Parts Inventory (simple edition)

One web app for logging BMW warehouse parts. It works in a phone browser (camera scanning) and on a desktop. Built with **Next.js + Supabase**.

| Who | Can do |
|---|---|
| **Staff** | Scan stock **In**, **Out** or **Move** between shelves; view stock, low-stock list and history |
| **Admin** | Everything staff can do, plus add/update parts and reorder levels, add shelves, approve people and set roles |

## What's in it (about 20 files)

```
supabase/migrations/…_schema.sql   the whole database: tables, security rules, record_movement()
supabase/migrations/…_designated_shelf.sql   shelf sections A–D and each part's designated shelf
supabase/seed.sql                  sample shelves and parts
supabase/test.sql                  database rule tests
src/lib/rules.ts                   validation rules + barcode reading (one file)
src/lib/supabase.ts                database connection + "who am I"
src/middleware.ts                  sends signed-out visitors to /login
src/app/login                      sign-in page
src/app/(app)/page.tsx             home: low-stock list + latest activity
src/app/(app)/scan                 camera scanner + In/Out/Move form
src/app/(app)/stock                parts, designated shelf, which shelves they're on, totals
src/app/(app)/history              every movement: who, what, when
src/app/(app)/admin                parts, shelves, people
```

## How it works

1. A staff member opens **Scan** on their phone, picks **In / Out / Move** and taps **Start camera**.
2. They scan the shelf QR label (`BIN:A-01-01`) and the part's barcode (`11 42 7 953 129`). Both boxes fill in automatically. Codes can also be typed, and Bluetooth/USB handheld scanners work because they type into the boxes.
3. **Save** sends it to the server, which checks it and calls `record_movement()` in the database.
4. The database checks the person is approved, the part and shelf exist, and there's enough stock. It then updates the count and writes a permanent history row. If two people grab the last item at the same moment, one of them is refused.

## Security

- **Row Level Security** on every table. Only approved staff can read anything, and only admins can change parts, shelves or people.
- Stock and history can't be edited directly by anyone. They only change through `record_movement()`, and history can never be deleted.
- New accounts start **not approved**. Admins can't change their own role, so nobody can promote themselves or lock themselves out.
- Validation happens in three places: in the browser, on the server, and in the database.
- Only the public "anon" key is used. No secret keys live in the app.

## Set up

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run the files in `supabase/migrations/` in date order, then `supabase/seed.sql` if you want sample data.
3. In **Authentication → Add user**, create your own account. Then in the SQL Editor:
   ```sql
   update profiles set role = 'admin', active = true, full_name = 'Your Name' where id = (select id from auth.users where email = 'you@example.com');
   ```
4. `cp .env.example .env.local` and paste your project URL and anon key (**Settings → API**).
5. `npm install && npm run dev`, then open http://localhost:3000.

To go live, import the GitHub repo into **Vercel** and add the same two environment variables. The camera only works over **https** (or localhost), which Vercel gives you automatically.

Shelf labels: print a QR code containing `BIN:` + the shelf code (e.g. `BIN:A-03-02`) and stick it on each shelf.

## Tests

```bash
npm test             # validation + barcode rules (Vitest)
npm run typecheck
DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres npm run db:test   # database rules, against a local Supabase
```

GitHub Actions runs all of these on every push (`.github/workflows/ci.yml`).
