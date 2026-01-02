#!/bin/bash

# Database Setup Script for Apartments Platform
# This script creates the database role and database if they don't exist

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}=== Apartments Platform - Database Setup ===${NC}\n"

# Default values (can be overridden by environment variables)
DB_HOST="${DATABASE_HOST:-localhost}"
DB_PORT="${DATABASE_PORT:-5432}"
DB_USER="${DATABASE_USER:-apartments}"
DB_PASSWORD="${DATABASE_PASSWORD:-apartments_dev}"
DB_NAME="${DATABASE_NAME:-apartments_db}"

# Check if PostgreSQL is running
echo -e "${YELLOW}Checking PostgreSQL connection...${NC}"
if ! psql -h "$DB_HOST" -p "$DB_PORT" -U postgres -c '\q' 2>/dev/null; then
    echo -e "${RED}❌ Cannot connect to PostgreSQL as 'postgres' user${NC}"
    echo -e "${YELLOW}Please ensure PostgreSQL is running and accessible${NC}"
    echo -e "${YELLOW}You may need to use: psql -h $DB_HOST -p $DB_PORT -U postgres${NC}"
    exit 1
fi

echo -e "${GREEN}✅ PostgreSQL is accessible${NC}\n"

# Create role if it doesn't exist
echo -e "${YELLOW}Creating database role '$DB_USER'...${NC}"
psql -h "$DB_HOST" -p "$DB_PORT" -U postgres <<EOF
DO \$\$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '$DB_USER') THEN
        CREATE ROLE $DB_USER WITH LOGIN PASSWORD '$DB_PASSWORD';
        RAISE NOTICE 'Role $DB_USER created';
    ELSE
        RAISE NOTICE 'Role $DB_USER already exists';
    END IF;
END
\$\$;
EOF

echo -e "${GREEN}✅ Database role '$DB_USER' is ready${NC}\n"

# Create database if it doesn't exist
echo -e "${YELLOW}Creating database '$DB_NAME'...${NC}"
psql -h "$DB_HOST" -p "$DB_PORT" -U postgres <<EOF
SELECT 'CREATE DATABASE $DB_NAME OWNER $DB_USER'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '$DB_NAME')\gexec
EOF

# Grant privileges
echo -e "${YELLOW}Granting privileges...${NC}"
psql -h "$DB_HOST" -p "$DB_PORT" -U postgres <<EOF
GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;
\c $DB_NAME
GRANT ALL ON SCHEMA public TO $DB_USER;
EOF

echo -e "${GREEN}✅ Database '$DB_NAME' is ready${NC}\n"

# Test connection
echo -e "${YELLOW}Testing connection with new credentials...${NC}"
if PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c '\q' 2>/dev/null; then
    echo -e "${GREEN}✅ Connection successful!${NC}\n"
    echo -e "${GREEN}=== Database Setup Complete ===${NC}"
    echo -e "\n${YELLOW}Database Configuration:${NC}"
    echo -e "  Host: $DB_HOST"
    echo -e "  Port: $DB_PORT"
    echo -e "  User: $DB_USER"
    echo -e "  Database: $DB_NAME"
    echo -e "\n${YELLOW}Next steps:${NC}"
    echo -e "  1. Run migrations: npm run migration:run (in apps/api)"
    echo -e "  2. Start the API server: npm run dev (in apps/api)"
else
    echo -e "${RED}❌ Connection test failed${NC}"
    echo -e "${YELLOW}Please check your PostgreSQL configuration${NC}"
    exit 1
fi

