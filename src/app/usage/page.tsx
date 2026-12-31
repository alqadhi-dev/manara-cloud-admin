"use client";

import { useCallback, useEffect, useState } from "react";

type UsageSummary = {
  totals: { total_events: number; active_applications: number; today_events: number; month_events: number };
  daily: Array<{ day: string; events: number }>;
  event_types: Array<{ event_type: string; events: number }>;
  top_applications: Array<{ instance_id: string; tenant_name: string; events: number; last_event_at: string }>;
  instance_activity: { seen_24h: number; seen_7d: number; seen_30d: number; ever_seen: number; latest_seen_at: string | null };
};

type UsageEvent = {
  id: string;
  instance_id: string;
  tenant_name: string;
  event_type: string;
  event_data: Record<string, unknown>;
  app_version: string | null;
  session_id: string | null;
  occurred_at: string;
  received_at: string;
};

const eventLabels: Record<string, string> = {
  app_opened: "فتح التطبيق",
  app_closed: "إغلاق التطبيق",
  heartbeat: "نبضة اتصال",
  server_connected: "اتصال بالخادم",
  server_disconnected: "انقطاع الخادم",
  channel_started: "بدء تشغيل قناة",
  channel_stopped: "إيقاف القناة",
  data_usage: "استهلاك البيانات",
  device_registered: "تسجيل جهاز",
  error: "خطأ في التطبيق",
};

export default function UsagePage() {
  const [items, setItems] = useState<UsageEvent[]>([]);
  const [summary, setSummary] = useState<UsageSummary | null>(null);
  const [eventType, setEventType] = useState("all");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (eventType !== "all") params.set("event_type", eventType);
      const [response, summaryResponse] = await Promise.all([
        fetch("/api/usage?" + params.toString(), { cache: "no-store", credentials: "same-origin" }),
        fetch("/api/usage/summary", { cache: "no-store", credentials: "same-origin" }),
      ]);
      if (response.status === 401 || summaryResponse.status === 401) {
        window.location.href = "/";
        return;
      }
      const [data, summaryData] = await Promise.all([response.json(), summaryResponse.json()]);
      if (!response.ok) throw new Error(data.error || "تعذر تحميل سجلات الاستخدام");
      if (!summaryResponse.ok) throw new Error(summaryData.error || "تعذر تحميل ملخص الاستخدام");
      setItems(data.items || []);
      setSummary(summaryData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تحميل سجلات الاستخدام");
    } finally {
      setBusy(false);
    }
  }, [eventType]);

  useEffect(() => { void refresh(); }, [refresh]);

  return (
    <main className="appShell">
      <aside className="sidebar">
        <div className="brand"><div className="logoMark">M</div><div><b>MANARA</b><small>CLOUD PLATFORM</small></div></div>
        <a className="sideLink" href="/" title="نظرة عامة" aria-label="نظرة عامة"><span aria-hidden="true">▦</span>نظرة عامة</a>
        <a className="sideLink" href="/applications" title="التطبيقات والتراخيص" aria-label="التطبيقات والتراخيص"><span aria-hidden="true">◫</span>التطبيقات والتراخيص</a>
        <a className="sideLink activeLink" href="/usage" aria-label="استخدام العملاء" aria-current="page"><span aria-hidden="true">◉</span>استخدام العملاء</a>
        <a className="sideLink" href="/activity" title="سجل النشاط" aria-label="سجل النشاط"><span aria-hidden="true">◷</span>سجل النشاط</a>
        <a className="sideLink" href="/settings" title="إعدادات المنصة" aria-label="إعدادات المنصة"><span aria-hidden="true">⚙</span>إعدادات المنصة</a>
      </aside>
      <section className="mainArea">
        <header className="topbar"><div className="crumb"><a href="/">مساحة العمل</a><b>/</b><strong>استخدام العملاء</strong></div><a className="rowAction" href="/">العودة للوحة ←</a></header>
        <div className="pageWrap">
          <section className="welcome">
            <div><div className="eyebrow">CUSTOMER USAGE TELEMETRY</div><h1>استخدام <em>العملاء.</em></h1><p>سجلات أحداث التطبيقات الواردة من قاعدة بيانات Neon.</p></div>
            <button className="refreshBtn" onClick={() => void refresh()}>↻ تحديث السجلات</button>
          </section>
          {error && <div className="errorBanner" role="alert">{error}</div>}
          <section className="metricGrid">
            <article className="metricCard totalCard"><div className="metricTop"><span>إجمالي الأحداث</span><span className="metricIcon">◷</span></div><strong>{summary?.totals.total_events ?? "—"}</strong><div className="metricFoot">كل السجلات في Neon</div></article>
            <article className="metricCard"><div className="metricTop"><span>تطبيقات ظهرت خلال 24 ساعة</span><span className="metricIcon greenIcon">↗</span></div><strong>{summary?.instance_activity.seen_24h ?? "—"}</strong><div className="metricFoot">حسب آخر ظهور مسجل</div></article>
            <article className="metricCard"><div className="metricTop"><span>تطبيقات ظهرت خلال 7 أيام</span><span className="metricIcon amberIcon">▦</span></div><strong>{summary?.instance_activity.seen_7d ?? "—"}</strong><div className="metricFoot">حسب آخر ظهور مسجل</div></article>
            <article className="metricCard"><div className="metricTop"><span>تطبيقات ظهرت خلال 30 يومًا</span><span className="metricIcon greenIcon">◫</span></div><strong>{summary?.instance_activity.seen_30d ?? "—"}</strong><div className="metricFoot">حسب آخر ظهور مسجل</div></article>
          </section>
          <section className="insightGrid">
            <article className="panel">
              <div className="panelHead"><div><h2>أحداث الاستخدام التفصيلية</h2><p>عدد الأحداث المستلمة في آخر 14 يومًا — من platform_usage_logs</p></div></div>
              {!summary?.daily.length ? <div className="tableState">لا توجد بيانات يومية بعد.</div> : <div className="tableScroll"><table><thead><tr><th>اليوم</th><th>عدد الأحداث</th></tr></thead><tbody>{summary.daily.map(x=><tr key={x.day}><td>{new Date(x.day+"T00:00:00").toLocaleDateString("ar")}</td><td><b>{x.events}</b></td></tr>)}</tbody></table></div>}
            </article>
            <article className="panel">
              <div className="panelHead"><div><h2>آخر ظهور لتطبيقات العملاء</h2><p>يعتمد على platform_app_instances.last_seen_at</p></div></div>
              {!summary?.instance_activity.ever_seen ? <div className="tableState">لا توجد أوقات ظهور مسجلة.</div> : <div className="tableState"><b>{summary.instance_activity.ever_seen} تطبيقات لديها وقت ظهور مسجل</b><span>آخر ظهور مسجل: {summary.instance_activity.latest_seen_at ? new Date(summary.instance_activity.latest_seen_at).toLocaleString("ar") : "—"}</span><span>ظهرت خلال آخر 24 ساعة: {summary.instance_activity.seen_24h} · آخر 7 أيام: {summary.instance_activity.seen_7d} · آخر 30 يومًا: {summary.instance_activity.seen_30d}</span></div>}
            </article>
          </section>
          <section className="panel">
            <div className="panelHead">
              <div><h2>سجل أحداث الاستخدام</h2><p>يتم جلب البيانات مباشرة من جدول platform_usage_logs.</p></div>
              <select aria-label="تصفية نوع الحدث" value={eventType} onChange={e => setEventType(e.target.value)}>
                <option value="all">جميع الأحداث</option>
                {Object.entries(eventLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </div>
            {busy ? <div className="tableState">جارٍ تحميل سجلات Neon…</div> :
              items.length === 0 ? <div className="tableState"><b>لا توجد أحداث تفصيلية في سجل الاستخدام بعد</b><span>توجد أوقات ظهور مسجلة للتطبيقات، وتظهر مؤشرات آخر ظهور أعلاه. أما تفاصيل فتح التطبيق والاتصال واستهلاك البيانات فتحتاج ربط تطبيق العميل بواجهة استقبال الأحداث.</span></div> :
              <div className="tableScroll"><table><thead><tr><th>العميل</th><th>الحدث</th><th>الإصدار</th><th>تفاصيل الحدث</th><th>وقت الحدث</th></tr></thead><tbody>
                {items.map(item => <tr key={item.id}>
                  <td><b>{item.tenant_name || "عميل غير معروف"}</b><small className="tableSubline">{item.instance_id}</small></td>
                  <td><b>{eventLabels[item.event_type] || item.event_type}</b></td>
                  <td>{item.app_version || "—"}</td>
                  <td><small>{JSON.stringify(item.event_data)}</small></td>
                  <td className="dateCell">{new Date(item.occurred_at).toLocaleString("ar")}</td>
                </tr>)}
              </tbody></table></div>}
          </section>
          <footer className="footer"><span>© 2026 MANARA CLOUD. جميع الحقوق محفوظة.</span><span>DATA SOURCE: NEON POSTGRESQL</span></footer>
        </div>
      </section>
    </main>
  );
}
