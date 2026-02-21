#!/bin/bash
# =============================================================================
# Let's Encrypt SSL Certificate Initialization Script
# Usage: sudo ./scripts/init-letsencrypt.sh
# =============================================================================
# This script:
# 1. Creates initial dummy certificates (so nginx can start)
# 2. Starts nginx
# 3. Requests real certificates from Let's Encrypt
# 4. Reloads nginx with real certificates
# =============================================================================

set -euo pipefail

DOMAINS=(apartments.az www.apartments.az admin.apartments.az api.apartments.az)
EMAIL="admin@apartments.az"
DATA_PATH="./nginx/certbot"
RSA_KEY_SIZE=4096
STAGING=0 # Set to 1 for testing (avoids rate limits)

if [ -d "$DATA_PATH/conf/live/apartments.az" ]; then
  echo "Certificates already exist. To re-create, remove $DATA_PATH first."
  read -p "Do you want to replace existing certificates? (y/N) " decision
  if [ "$decision" != "Y" ] && [ "$decision" != "y" ]; then
    exit 0
  fi
fi

echo "### Creating directories..."
mkdir -p "$DATA_PATH/conf/live/apartments.az"
mkdir -p "$DATA_PATH/www"

echo "### Downloading recommended TLS parameters..."
if [ ! -e "$DATA_PATH/conf/options-ssl-nginx.conf" ]; then
  curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot-nginx/certbot_nginx/_internal/tls_configs/options-ssl-nginx.conf \
    > "$DATA_PATH/conf/options-ssl-nginx.conf"
fi

if [ ! -e "$DATA_PATH/conf/ssl-dhparams.pem" ]; then
  curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot/certbot/ssl-dhparams.pem \
    > "$DATA_PATH/conf/ssl-dhparams.pem"
fi

echo "### Creating dummy certificate..."
openssl req -x509 -nodes -newkey rsa:$RSA_KEY_SIZE -days 1 \
  -keyout "$DATA_PATH/conf/live/apartments.az/privkey.pem" \
  -out "$DATA_PATH/conf/live/apartments.az/fullchain.pem" \
  -subj "/CN=localhost" 2>/dev/null

echo "### Starting nginx with dummy certificate..."
docker compose -f docker-compose.prod.yml up -d nginx
sleep 5

echo "### Removing dummy certificate..."
rm -rf "$DATA_PATH/conf/live/apartments.az"

echo "### Requesting Let's Encrypt certificate..."
domain_args=""
for domain in "${DOMAINS[@]}"; do
  domain_args="$domain_args -d $domain"
done

staging_arg=""
if [ $STAGING -eq 1 ]; then
  staging_arg="--staging"
fi

docker compose -f docker-compose.prod.yml run --rm certbot certonly \
  --webroot \
  --webroot-path=/var/www/certbot \
  --email "$EMAIL" \
  --agree-tos \
  --no-eff-email \
  $staging_arg \
  $domain_args

echo "### Reloading nginx with real certificate..."
docker compose -f docker-compose.prod.yml exec nginx nginx -s reload

echo "### Done! SSL certificates have been set up."
echo "### Auto-renewal is handled by the certbot service in docker-compose."
