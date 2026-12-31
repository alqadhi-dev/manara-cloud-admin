import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { sqlClient } from "@/lib/db";
import { assertAdminSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!await getAdmin()) {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }

  try {
    await assertAdminSchema("platform_usage_logs");
    const url = new URL(req.url);
    const instanceId = url.searchParams.get("instance_id") || null;
    const eventType = url.searchParams.get("event_type") || null;
    const rawLimit = Number(url.searchParams.get("limit") || 50);
    const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, Math.trunc(rawLimit))) : 50;

    if (instanceId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(instanceId)) {
      return NextResponse.json({ error: "معرّف التطبيق غير صالح." }, { status: 400 });
    }

    const rows = await sqlClient()`
      SELECT l.id, l.instance_id, i.tenant_name, l.event_type, l.event_data,
             l.app_version, l.session_id, l.occurred_at, l.received_at
      FROM public.platform_usage_logs l
      JOIN public.platform_app_instances i ON i.id = l.instance_id
      WHERE (${instanceId}::uuid IS NULL OR l.instance_id = ${instanceId}::uuid)
        AND (${eventType}::text IS NULL OR l.event_type = ${eventType})
      ORDER BY l.occurred_at DESC
      LIMIT ${limit}
    `;

    return NextResponse.json({ items: rows }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("SCHEMA_MISMATCH:")) {
      return NextResponse.json(
        { error: "مخطط سجلات الاستخدام غير متوافق.", code: "SCHEMA_MISMATCH" },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: "تعذر تحميل سجلات الاستخدام." }, { status: 500 });
  }
}
