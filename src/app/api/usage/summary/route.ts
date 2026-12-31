import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { sqlClient } from "@/lib/db";
import { assertAdminSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!await getAdmin()) {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }

  try {
    await assertAdminSchema("platform_usage_logs");
    await assertAdminSchema("platform_app_instances");
    const sql = sqlClient();
    const [totals, daily, types, clients, instanceActivity] = await Promise.all([
      sql`SELECT COUNT(*)::int AS total_events,
        COUNT(DISTINCT instance_id)::int AS active_applications,
        COUNT(*) FILTER (WHERE occurred_at >= date_trunc('day', now()))::int AS today_events,
        COUNT(*) FILTER (WHERE occurred_at >= date_trunc('month', now()))::int AS month_events
        FROM public.platform_usage_logs`,
      sql`SELECT date_trunc('day', occurred_at)::date::text AS day,
        COUNT(*)::int AS events
        FROM public.platform_usage_logs
        WHERE occurred_at >= now() - interval '14 days'
        GROUP BY 1 ORDER BY 1`,
      sql`SELECT event_type, COUNT(*)::int AS events
        FROM public.platform_usage_logs
        WHERE occurred_at >= now() - interval '30 days'
        GROUP BY event_type ORDER BY events DESC`,
      sql`SELECT l.instance_id, i.tenant_name, COUNT(*)::int AS events,
        MAX(l.occurred_at) AS last_event_at
        FROM public.platform_usage_logs l
        JOIN public.platform_app_instances i ON i.id = l.instance_id
        WHERE l.occurred_at >= now() - interval '30 days'
        GROUP BY l.instance_id, i.tenant_name
        ORDER BY events DESC LIMIT 10`,
      sql`SELECT
        COUNT(*) FILTER (WHERE last_seen_at >= now() - interval '24 hours')::int AS seen_24h,
        COUNT(*) FILTER (WHERE last_seen_at >= now() - interval '7 days')::int AS seen_7d,
        COUNT(*) FILTER (WHERE last_seen_at >= now() - interval '30 days')::int AS seen_30d,
        COUNT(*) FILTER (WHERE last_seen_at IS NOT NULL)::int AS ever_seen,
        MAX(last_seen_at) AS latest_seen_at
        FROM public.platform_app_instances`,
    ]);
    return NextResponse.json({
      totals: totals[0],
      daily,
      event_types: types,
      top_applications: clients,
      instance_activity: instanceActivity[0],
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("SCHEMA_MISMATCH:")) {
      return NextResponse.json({ error: "مخطط سجلات الاستخدام غير متوافق.", code: "SCHEMA_MISMATCH" }, { status: 503 });
    }
    return NextResponse.json({ error: "تعذر تحميل إحصائيات الاستخدام." }, { status: 500 });
  }
}
