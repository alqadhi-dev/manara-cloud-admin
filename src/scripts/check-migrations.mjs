import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
const dir = path.resolve(process.cwd(), "db/migrations");
const files = (await readdir(dir)).filter(name => name.endsWith(".sql")).sort();
const seen = new Set();
let previous = 0;
for (const file of files) {
  const match = /^(\d{4})_([a-z0-9_]+)\.sql$/.exec(file);
  if (!match) throw new Error(`Invalid migration filename: ${file}`);
  const version = Number(match[1]);
  if (seen.has(version) || version <= previous) throw new Error(`Duplicate or unordered migration version: ${file}`);
  seen.add(version); previous = version;
  const content = await readFile(path.join(dir, file), "utf8");
  if (!content.trim()) throw new Error(`Empty migration: ${file}`);
  console.log(`OK ${file} sha256=${createHash("sha256").update(content).digest("hex")}`);
}
console.log(`Validated ${files.length} migration(s).`);
