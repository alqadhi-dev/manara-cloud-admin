import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { sqlClient } from "@/lib/db";
import { assertAdminSchema } from "@/lib/schema";
export const dynamic = "force-dynamic";
function isVersionOrderValid(minimum: string, latest: string): boolean {
  const a = minimum.split(/[+-]/, 1)[0].split(".").map(Number);
  const b = latest.split(/[+-]/, 1)[0].split(".").map(Number);
  for (let i = 0; i < 3; i++) { if (a[i] < b[i]) return true; if (a[i] > b[i]) return false; }
  return true;
}
export async function GET() {
  if (!await getAdmin()) return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  try {
    await assertAdminSchema("platform_update_policies");
    await assertAdminSchema("platform_admin_activity");
    const items = await sqlClient()`SELECT id, channel, latest_version, minimum_version, mandatory, notes, rollout_percent, is_active, created_at, updated_at FROM public.platform_update_policies ORDER BY channel ASC, created_at DESC`;
    return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("SCHEMA_MISMATCH:")) return NextResponse.json({ error: "تغيّر مخطط قاعدة البيانات؛ تم إيقاف قراءة السياسات مؤقتًا لحماية البيانات.", code: "SCHEMA_MISMATCH" }, { status: 503 });
    return NextResponse.json({ error: "تعذر تحميل إعدادات التحديث." }, { status: 500 });
  }
}
export async function PATCH(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  try {
    await assertAdminSchema("platform_update_policies");
    await assertAdminSchema("platform_admin_activity");
    const b = await req.json();
    if (typeof b.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(b.id) || !["stable", "beta", "preview"].includes(b.channel) ||
      typeof b.latest_version !== "string" || !/^\d+\.\d+\.\d+([+-][0-9A-Za-z.-]+)?$/.test(b.latest_version) ||
      typeof b.minimum_version !== "string" || !/^\d+\.\d+\.\d+([+-][0-9A-Za-z.-]+)?$/.test(b.minimum_version) ||
      typeof b.mandatory !== "boolean" || typeof b.is_active !== "boolean" ||
      !Number.isInteger(b.rollout_percent) || b.rollout_percent < 0 || b.rollout_percent > 100 ||
      (b.notes !== null && (typeof b.notes !== "string" || b.notes.length > 2000)) ||
      !isVersionOrderValid(b.minimum_version, b.latest_version)) {
      return NextResponse.json({ error: "تحقق من قيم سياسة التحديث." }, { status: 400 });
    }
    const sql = sqlClient();
    const rows = await sql`WITH updated AS (UPDATE public.platform_update_policies SET channel=${b.channel}, latest_version=${b.latest_version}, minimum_version=${b.minimum_version}, mandatory=${b.mandatory}, notes=${b.notes}, rollout_percent=${b.rollout_percent}, is_active=${b.is_active}, updated_at=NOW() WHERE id=${b.id} RETURNING id, channel, latest_version, minimum_version, mandatory, notes, rollout_percent, is_active, created_at, updated_at), logged AS (INSERT INTO public.platform_admin_activity (actor_email, action, details) SELECT ${admin.email}, 'update_policy', ${JSON.stringify({ policy_id: b.id, channel: b.channel, latest_version: b.latest_version })}::jsonb FROM updated RETURNING id) SELECT updated.* FROM updated`;
    if (!rows.length) return NextResponse.json({ error: "سياسة التحديث غير موجودة." }, { status: 404 });
    return NextResponse.json({ item: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("SCHEMA_MISMATCH:")) return NextResponse.json({ error: "تغيّر مخطط قاعدة البيانات؛ تم إيقاف الحفظ مؤقتًا لحماية البيانات.", code: "SCHEMA_MISMATCH" }, { status: 503 });
    return NextResponse.json({ error: "تعذر حفظ إعدادات التحديث." }, { status: 500 });
  }
}
