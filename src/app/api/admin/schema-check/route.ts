import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { sqlClient } from "@/lib/db";

export const dynamic = "force-dynamic";

const expected: Record<string, string[]> = {
  platform_update_policies: ["id","channel","latest_version","minimum_version","mandatory","notes","rollout_percent","is_active","created_at","updated_at"],
  platform_admin_activity: ["id","actor_email","action","target_instance_id","target_tenant_name","details","created_at"],
  platform_app_instances: ["id","tenant_name","contact_email","contact_phone","hostname","app_version","install_channel","status","plan","features","max_devices","subscription_expires_at","activated_at","support_note","last_seen_at","created_at","updated_at"],
};

export async function GET() {
  if (!await getAdmin()) return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  try {
    const rows = await sqlClient()`SELECT table_name, column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name = ANY(${Object.keys(expected)}) ORDER BY table_name, ordinal_position`;
    const tables = Object.entries(expected).map(([table, columns]) => {
      const actual = rows.filter((r: any) => r.table_name === table);
      const found = actual.map((r: any) => r.column_name);
      const missing = columns.filter(c => !found.includes(c));
      const extra = found.filter((c: string) => !columns.includes(c));
      return { table, compatible: missing.length === 0, missing, extra, columnCount: found.length };
    });
    const compatible = tables.every(t => t.compatible);
    return NextResponse.json({ compatible, checkedAt: new Date().toISOString(), tables }, {
      status: compatible ? 200 : 503,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json({ error: "تعذر فحص توافق مخطط قاعدة البيانات." }, { status: 500 });
  }
}
