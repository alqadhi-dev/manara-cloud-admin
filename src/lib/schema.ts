import { sqlClient } from "@/lib/db";

const contracts: Record<string, string[]> = {
  platform_update_policies: ["id","channel","latest_version","minimum_version","mandatory","notes","rollout_percent","is_active","created_at","updated_at"],
  platform_admin_activity: ["id","actor_email","action","target_instance_id","target_tenant_name","details","created_at"],
};

export async function assertAdminSchema(table: keyof typeof contracts) {
  const rows = await sqlClient()`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=${table}`;
  const found = new Set(rows.map((r: any) => String(r.column_name)));
  const missing = contracts[table].filter(column => !found.has(column));
  if (missing.length) throw new Error(`SCHEMA_MISMATCH:${table}:${missing.join(",")}`);
}
