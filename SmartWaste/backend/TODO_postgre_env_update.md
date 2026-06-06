# Supabase/Postgres env update (copy into backend/.env)

## Add/ensure these variables
```env
DB_HOST=db.vphwpihxmjlriixzsgmr.supabase.co
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=Pg#A9m!27Qx

# Optional but recommended
DATABASE_URL=postgresql://postgres:Pg#A9m!27Qx@db.vphwpihxmjlriixzsgmr.supabase.co:5432/postgres
```

## Notes
- This fixes the earlier ECONNREFUSED to `127.0.0.1:5432` by pointing Sequelize to the remote Postgres.
- After editing `.env`, restart the backend.

