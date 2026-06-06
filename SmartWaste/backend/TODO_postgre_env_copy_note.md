Copy these lines into `SmartWaste/backend/.env` then restart backend:

DB_HOST=db.vphwpihxmjlriixzsgmr.supabase.co
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=Pg#A9m!27Qx

# Optional
DATABASE_URL=postgresql://postgres:Pg#A9m!27Qx@db.vphwpihxmjlriixzsgmr.supabase.co:5432/postgres

And ensure:
DB_INIT_MODE=lazy

If you already set DB_INIT_MODE, keep it.

