import { sqlClient } from "@/lib/db";
import { ADMIN_SCHEMA_CONTRACT, compareTableSchema } from "@/lib/schema-contract";
export async function assertAdminSchema(table: keyof typeof ADMIN_SCHEMA_CONTRACT) {
 const rows = await sqlClient()`SELECT column_name,data_type,is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name=${table}`;
 const diff = compareTableSchema(table, rows as Array<{column_name:string;data_type:string;is_nullable:string}>);
 if(diff.missing.length||diff.incompatible.length){const details=[...diff.missing.map(c=>`missing:${c}`),...diff.incompatible.map(c=>`incompatible:${c.column}`)].join(",");throw new Error(`SCHEMA_MISMATCH:${table}:${details}`)}
}
