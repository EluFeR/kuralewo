# TODO: Convert all DB usage to PostgreSQL (SmartWaste/backend)

## Step 1: Inspect current DB usage
- [x] Find all occurrences of `.db.json`, `sqlite3`, and `open({ filename: ... sqlite ... })`
- [x] Identify current JSON-backed DB layer (`backend/db/index.js`)
- [x] Identify leftover SQLite auth route (`backend/routes/auth.js`)

## Step 2: Define PostgreSQL models
- [ ] Add models for:
  - PickupRequest
  - Notification
  - Payment
- [ ] Ensure models match the fields used by `server.js`

## Step 3: Create repository layer for Postgres
- [ ] Rewrite `backend/db/index.js` to use Sequelize for:
  - Users upsert/update/find
  - Pickup requests create/list
  - Notifications create/list/update
  - Payments create/list/stats

## Step 4: Update auth route
- [ ] Rewrite `backend/routes/auth.js` to use Postgres (remove `sqlite` + `sqlite3`)
- [ ] Ensure OTP send/verify work the same as before

## Step 5: Ensure schema creation
- [ ] In dev, ensure tables are created via `sequelize.sync({ alter: false })`

## Step 6: Cleanup + verification
- [ ] Remove or stop using JSON DB files in runtime code paths
- [ ] Re-run search to ensure `.db.json` and `sqlite3` are no longer referenced (except docs)
- [ ] Start backend and validate core endpoints

## Step 7: Document environment variables
- [ ] Ensure `.env` requirements are clearly listed for postgres connection

