# LearnHub deployment preparation

## Current runtime

The current development runtime uses Node built-in `node:sqlite` and `DATABASE_PATH`.
PostgreSQL preparation is included in `postgres/schema.sql`, but a PostgreSQL
adapter for the synchronous `db.ts` API is required before production can use
`DATABASE_URL`.

## PostgreSQL migration

1. Create a PostgreSQL database.
2. Run `postgres/schema.sql`.
3. Add a PostgreSQL adapter to `src/lib/db.ts` or replace it with an async
   PostgreSQL repository while preserving the same exported functions.
4. Change `DATABASE_PATH` startup behavior to use `DATABASE_URL`.
5. Run the seed workflow against PostgreSQL.
6. Verify every route, quiz deadline, attempt, certificate and admin action.

The PostgreSQL schema uses `SERIAL`, `TIMESTAMPTZ`, `BOOLEAN`, foreign keys,
checks and indexes equivalent to the SQLite development schema.

## Environment variables

Copy `.env.example` to `.env.local` for local development and configure the
hosting provider's secret/environment settings for production.

- `SESSION_SECRET`: long random secret; required in production.
- `DATABASE_PATH`: SQLite development file.
- `DATABASE_URL`: PostgreSQL connection string for production migration.
- `NEXT_PUBLIC_APP_URL`: public origin.
- `SMS_PROVIDER`: `africas_talking`.
- `AFRICAS_TALKING_USERNAME`: Africa's Talking username.
- `AFRICAS_TALKING_API_KEY`: Africa's Talking API key.
- `AFRICAS_TALKING_SENDER_ID`: optional sender ID.

## SMS provider

`src/lib/sms.ts` prints OTPs only in development. In production it calls
Africa's Talking's messaging API. Configure sandbox credentials for testing,
then production credentials and a registered sender ID before launch.

## Production checks

- Set `SESSION_SECRET` to a unique long random value.
- Use HTTPS so the signed session cookie's `secure` flag is effective.
- Restrict database credentials and allow only application hosts.
- Run backup/restore tests.
- Verify OTP delivery, expiry, retry limit and session logout.
- Review `/admin` role checks and every `/api/quiz` route.
- Run `npm test`, `npm run lint`, and `npm run build`.
