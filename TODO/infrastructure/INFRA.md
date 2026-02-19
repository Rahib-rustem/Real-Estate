# TODO: Infrastructure & DevOps

## Completed

| # | Task | Status | Notes |
|---|------|:------:|-------|
| 1 | Dockerfile | DONE | Multi-stage build |
| 2 | docker-compose.prod.yml | DONE | API + DB + Redis + MinIO |
| 3 | ecosystem.config.js (PM2) | DONE | Process management |
| 4 | nginx configuration | DONE | Reverse proxy |
| 5 | Sentry error tracking | DONE | `@sentry/node` with PII scrubbing |

## TODO

| # | Task | Priority | Location | Description |
|---|------|:--------:|----------|-------------|
| 1 | Configure production environment variables | P1 | Server `.env` | Set all required vars: `PAYMENT_PROVIDER=kapitalbank`, `SMS_PROVIDER=twilio`, `EMAIL_PROVIDER=sendgrid`, DB credentials, Redis, MinIO |
| 2 | SSL certificates (Let's Encrypt) | P1 | nginx config | HTTPS for all domains. Set up certbot auto-renewal |
| 3 | Test Docker deployment end-to-end | P1 | `docker-compose.prod.yml` | Build and test full stack in Docker. Verify all services start and communicate |
| 4 | Database backup strategy | P1 | New cron/script | Automated daily pg_dump backups to S3/external storage. `backup.service.ts` exists but may need setup |
| 5 | CI/CD pipeline | P2 | GitHub Actions | Automated testing, building, and deployment on push to main |
| 6 | Monitoring and alerting | P2 | Grafana/Prometheus or similar | Monitor API response times, error rates, DB connections, Redis memory |

## Environment Variables Checklist

### Critical (must set before launch)

| Variable | Current | Needed |
|----------|---------|--------|
| `PAYMENT_PROVIDER` | `mock` | `kapitalbank` |
| `KAPITALBANK_BASE_URL` | - | Bank URL |
| `KAPITALBANK_USERNAME` | - | Bank credentials |
| `KAPITALBANK_PASSWORD` | - | Bank credentials |
| `SMS_PROVIDER` | `log` | `twilio` |
| `TWILIO_ACCOUNT_SID` | - | Twilio credentials |
| `TWILIO_AUTH_TOKEN` | - | Twilio credentials |
| `TWILIO_PHONE_NUMBER` | - | Twilio number |
| `EMAIL_PROVIDER` | `log` | `sendgrid` |
| `SENDGRID_API_KEY` | - | SendGrid key |
| `FROM_EMAIL` | - | `noreply@apartments.az` |
| `SENTRY_DSN` | - | Sentry project DSN |
| `DATABASE_URL` | local | Production DB |
| `REDIS_HOST` | localhost | Production Redis |
| `JWT_SECRET` | dev secret | Strong random secret |

### Optional

| Variable | Purpose |
|----------|---------|
| `ELASTICSEARCH_URL` | Optional search enhancement |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Map search feature |
| `MINIO_ENDPOINT` | File storage |
| `CLOUDINARY_URL` | Optional CDN |
