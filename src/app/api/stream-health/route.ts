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
    await assertAdminSchema("platform_app_instances");
    await assertAdminSchema("platform_usage_logs");
    const sql = sqlClient();
    const [summary, clients, playback] = await Promise.all([
      sql`SELECT
        COUNT(*)::int AS total_clients,
        COUNT(*) FILTER (WHERE last_seen_at >= now() - interval '5 minutes')::int AS online_clients,
        COUNT(*) FILTER (WHERE last_seen_at < now() - interval '5 minutes' AND last_seen_at >= now() - interval '24 hours')::int AS idle_clients,
        COUNT(*) FILTER (WHERE last_seen_at IS NULL OR last_seen_at < now() - interval '24 hours')::int AS offline_clients,
        MAX(last_seen_at) AS latest_seen_at
        FROM public.platform_app_instances
        WHERE status = 'active'`,
      sql`SELECT id, tenant_name, hostname, app_version, install_channel, status, plan, last_seen_at
        FROM public.platform_app_instances
        ORDER BY last_seen_at DESC NULLS LAST, tenant_name ASC
        LIMIT 200`,
      sql`SELECT COUNT(*)::int AS playback_events,
        COUNT(*) FILTER (WHERE event_type IN ('channel_started','channel_stopped'))::int AS channel_events,
        COUNT(*) FILTER (WHERE event_type = 'error')::int AS error_events,
        COUNT(*) FILTER (WHERE event_type = 'heartbeat')::int AS heartbeat_events
        FROM public.platform_usage_logs
        WHERE occurred_at >= now() - interval '24 hours'`
    ]);
    return NextResponse.json({
      summary: summary[0],
      clients,
      playback: playback[0],
      sampled_at: new Date().toISOString(),
      quality_measurement_available: false
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("SCHEMA_MISMATCH:")) {
      return NextResponse.json({ error: "مخطط قاعدة البيانات غير متوافق.", code: "SCHEMA_MISMATCH" }, { status: 503 });
    }
    return NextResponse.json({ error: "تعذر تحميل بيانات مراقبة العملاء." }, { status: 500 });
  }
}
