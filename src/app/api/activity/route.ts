import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { sqlClient } from "@/lib/db";
import { assertAdminSchema } from "@/lib/schema";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  try {
    await assertAdminSchema("platform_admin_activity");
    const url = new URL(req.url);
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") || 50)));
    const rows = await sqlClient()`SELECT id, actor_email, action, target_instance_id, target_tenant_name, details, created_at FROM public.platform_admin_activity ORDER BY created_at DESC LIMIT ${limit}`;
    return NextResponse.json({ items: rows });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("SCHEMA_MISMATCH:")) return NextResponse.json({ error: "تغيّر مخطط قاعدة البيانات؛ تم إيقاف قراءة السجل مؤقتًا.", code: "SCHEMA_MISMATCH" }, { status: 503 });
    return NextResponse.json({ error: "تعذر تحميل سجل النشاط." }, { status: 500 });
  }
}
