# TODO: Fix Sequelize PostgreSQL ConnectionRefusedError

## Info gathered
- Backend crashes on startup when calling `sequelize.authenticate()` / `sequelize.sync()`.
- Error shows `ECONNREFUSED` to `::1:5432` and `127.0.0.1:5432`.
- `backend/config/database.js` defaults to `host: 127.0.0.1`, `port: 5432`.
- Therefore, either Postgres server is not running, or `.env` is missing/wrong DB_HOST/DB_PORT.
- Current dev DB init is in `backend/db/postgres.js` via `initPostgres()`.

## Plan
1. Make DB connection initialization lazy and non-fatal: try connect once; if it fails, keep server running with JSON fallback (or at least avoid crash).
2. Add `DB_INIT_MODE` env switch (e.g. `strict|lazy`), default to `lazy` in development.
3. Update `backend/db/postgres.js` to not call `sequelize.sync()`/`authenticate()` repeatedly per request; instead cache readiness and surface a clear message.
4. Update `backend/db/index.js` exports to properly await readiness when DB is available, but remain functional when DB is down.
5. Document required `.env` vars in `TODO_postgre_fix_steps.md` or `TODO_postgre.md`.
6. Run backend, confirm it no longer crashes when Postgres is offline; confirm it works when Postgres is online.

## Dependent files
- `SmartWaste/backend/db/postgres.js`
- `SmartWaste/backend/db/index.js`
- Possibly `SmartWaste/backend/server.js`
- Docs: `SmartWaste/backend/TODO_postgre.md`

## Followup steps
- Start Postgres locally (or set DB_HOST to correct value).
- Re-run backend.

