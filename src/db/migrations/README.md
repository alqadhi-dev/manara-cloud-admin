# Database migrations

- Store immutable SQL migrations in this directory.
- Name files `NNNN_description.sql` (four-digit, increasing version).
- Never edit a migration after it has been applied; add a new migration instead.
- The runner records SHA-256 checksums in `public.schema_migrations` and rejects checksum drift.
- Each migration and its tracking row execute in one PostgreSQL transaction.
- A PostgreSQL advisory lock serializes concurrent migration runners.
- Run `npm run db:migrations:check` before committing.
- Test SQL on a temporary Neon branch before applying to production.
- Apply with `npm run db:migrate` only after review and backup/restore readiness.

The migration runner requires `DATABASE_URL` and the `pg` package. It does not run automatically during a web build or deployment.
