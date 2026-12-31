import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;
const migrationsDir = path.resolve(process.cwd(), "db/migrations");
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");

const files = (await readdir(migrationsDir)).filter(name => /^\d{4}_[a-z0-9_]+\.sql$/.test(name)).sort();
const pool = new Pool({ connectionString, ssl: connectionString.includes("localhost") ? false : { rejectUnauthorized: false }, max: 1 });
const client = await pool.connect();
try {
  await client.query("CREATE TABLE IF NOT EXISTS public.schema_migrations (version text PRIMARY KEY, name text NOT NULL, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())");
  await client.query("SELECT pg_advisory_lock(hashtext('manara_cloud_admin_schema_migrations'))");
  const applied = await client.query("SELECT version, checksum FROM public.schema_migrations ORDER BY version");
  const appliedByVersion = new Map(applied.rows.map(row => [row.version, row.checksum]));
  const repositoryVersions = new Set(files.map(file => file.slice(0, 4)));
  for (const version of appliedByVersion.keys()) {
    if (!repositoryVersions.has(version)) throw new Error(`Applied migration ${version} is missing from the repository.`);
  }
  for (const file of files) {
    const version = file.slice(0, 4);
    const name = file.slice(5, -4);
    const contents = await readFile(path.join(migrationsDir, file), "utf8");
    const checksum = createHash("sha256").update(contents).digest("hex");
    if (appliedByVersion.has(version)) {
      if (appliedByVersion.get(version) !== checksum) throw new Error(`Applied migration ${version} was modified. Create a new migration instead.`);
      console.log(`SKIP ${file} (already applied)`);
      continue;
    }
    await client.query("BEGIN");
    try {
      await client.query(contents);
      await client.query("INSERT INTO public.schema_migrations(version,name,checksum) VALUES($1,$2,$3)", [version, name, checksum]);
      await client.query("COMMIT");
      console.log(`APPLIED ${file}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
  console.log("Migration run completed.");
} finally {
  try { await client.query("SELECT pg_advisory_unlock(hashtext('manara_cloud_admin_schema_migrations'))"); } catch {}
  client.release();
  await pool.end();
}
