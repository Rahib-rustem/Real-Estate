#!/bin/bash

# Script to delete all listings and related data

echo "⚠️  WARNING: This will delete ALL listings, addresses, media, and promotions!"
read -p "Are you sure you want to continue? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "Cancelled."
    exit 0
fi

echo "🗑️  Deleting all listings and related data..."

# Delete in correct order to handle foreign keys
docker-compose exec -T postgres psql -U apartments -d apartments_db << EOF
-- Delete promotions first (if any reference listings)
DELETE FROM promotions;

-- Delete media (has CASCADE on listing delete, but being explicit)
DELETE FROM media;

-- Delete addresses (listings reference addresses)
DELETE FROM addresses;

-- Delete listings (will cascade delete any remaining media)
DELETE FROM listings;

-- Show counts
SELECT 
    (SELECT COUNT(*) FROM listings) as listings_count,
    (SELECT COUNT(*) FROM addresses) as addresses_count,
    (SELECT COUNT(*) FROM media) as media_count,
    (SELECT COUNT(*) FROM promotions) as promotions_count;
EOF

echo "✅ All listings deleted successfully!"

