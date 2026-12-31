"use client";

import { useCallback, useEffect, useState } from "react";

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
  const [eventType, setEventType] = useState("all");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (eventType !== "all") params.set("event_type", eventType);
      const response = await fetch("/api/usage?" + params.toString(), {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (response.status === 401) {
        window.location.href = "/";
        return;
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذر تحميل سجلات الاستخدام");
      setItems(data.items || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تحميل سجلات الاستخدام");
    } finally {
      setBusy(false);
    }
  }, [eventType]);

  useEffect(() => { void refresh(); }, [refresh]);

  const uniqueClients = new Set(items.map(x => x.instance_id)).size;
  const eventCounts = items.reduce<Record<string, number>>((acc, item) => {
    acc[item.event_type] = (acc[item.event_type] || 0) + 1;
    return acc;
  }, {});

  return (
    <main className="appShell">
      <aside className="sidebar">
        <div className="brand"><div className="logoMark">M</div><div><b>MANARA</b><small>CLOUD PLATFORM</small></div></div>
        <a className="sideLink" href="/">▦　نظرة عامة</a>
        <a className="sideLink" href="/applications">◫　التطبيقات والتراخيص</a>
        <a className="sideLink activeLink" href="/usage" aria-current="page">◉　استخدام العملاء</a>
        <a className="sideLink" href="/activity">◷　سجل النشاط</a>
        <a className="sideLink" href="/settings">⚙　إعدادات المنصة</a>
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
            <article className="metricCard totalCard"><div className="metricTop"><span>الأحداث المعروضة</span><span className="metricIcon">◷</span></div><strong>{items.length}</strong><div className="metricFoot">آخر 100 حدث من Neon</div></article>
            <article className="metricCard"><div className="metricTop"><span>التطبيقات الظاهرة</span><span className="metricIcon greenIcon">◫</span></div><strong>{uniqueClients}</strong><div className="metricFoot">عدد التطبيقات المختلفة ضمن النتائج</div></article>
            <article className="metricCard"><div className="metricTop"><span>أنواع الأحداث</span><span className="metricIcon amberIcon">⌁</span></div><strong>{Object.keys(eventCounts).length}</strong><div className="metricFoot">أنواع أحداث ظهرت في النتائج</div></article>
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
              items.length === 0 ? <div className="tableState"><b>لا توجد أحداث استخدام مسجلة بعد</b><span>ستظهر الأحداث هنا بعد ربط تطبيقات العملاء بواجهة استقبال الأحداث.</span></div> :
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
