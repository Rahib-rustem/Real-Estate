# Database Setup Fix - "role apartments does not exist"

## Problem

The API is trying to connect to PostgreSQL with a role/user named `apartments` that doesn't exist:

```
error: role "apartments" does not exist
```

## Quick Fix

### Option 1: Create the Database Role (Recommended)

Run the setup script:

```bash
cd apps/api
./scripts/setup-database.sh
```

This script will:
1. Create the `apartments` role/user
2. Create the `apartments_db` database
3. Grant all necessary privileges
4. Test the connection

### Option 2: Manual Setup

If you prefer to set it up manually:

```bash
# Connect to PostgreSQL as superuser (usually 'postgres')
psql -h localhost -p 5432 -U postgres

# Create the role
CREATE ROLE apartments WITH LOGIN PASSWORD 'apartments_dev';

# Create the database
CREATE DATABASE apartments_db OWNER apartments;

# Grant privileges
GRANT ALL PRIVILEGES ON DATABASE apartments_db TO apartments;

# Connect to the new database and grant schema privileges
\c apartments_db
GRANT ALL ON SCHEMA public TO apartments;

# Exit
\q
```

### Option 3: Use Existing PostgreSQL User

If you want to use an existing PostgreSQL user instead:

1. **Update `.env` file** in `apps/api/`:

```env
DATABASE_USER=your_existing_user
DATABASE_PASSWORD=your_existing_password
DATABASE_NAME=your_database_name
DATABASE_HOST=localhost
DATABASE_PORT=5432
```

2. **Or update the default in `apps/api/src/app.module.ts`** (line 36):

```typescript
username: configService.get('DATABASE_USER') || configService.get('DB_USER') || 'your_existing_user',
```

## Verify Setup

Test the connection:

```bash
PGPASSWORD=apartments_dev psql -h localhost -p 5432 -U apartments -d apartments_db -c "SELECT version();"
```

If this works, your database is ready!

## After Setup

1. **Run migrations** to create tables:

```bash
cd apps/api
npm run migration:run
```

2. **Start the API server**:

```bash
npm run dev
```

## Troubleshooting

### "Cannot connect to PostgreSQL"

- Ensure PostgreSQL is running: `pg_isready` or `brew services list` (macOS)
- Check the port: Default is `5432`, but your config might use `5433`
- Verify host: Should be `localhost` for local development

### "Permission denied"

- Make sure you're running as a user with PostgreSQL superuser privileges
- On macOS with Homebrew: Usually the `postgres` user or your current user
- Try: `psql -h localhost -U $(whoami) postgres`

### "Database already exists"

- That's fine! The script will skip creation if it already exists
- Just verify the role exists: `psql -U postgres -c "\du apartments"`

## Configuration Reference

Default database configuration (from `apps/api/src/app.module.ts`):

- **Host**: `localhost`
- **Port**: `5433` (default fallback, but check your `.env`)
- **User**: `apartments`
- **Password**: `apartments_dev`
- **Database**: `apartments_db`

**Note**: The port default is `5433` in `app.module.ts` but `5432` in `data-source.ts`. Make sure your `.env` file specifies the correct port!

