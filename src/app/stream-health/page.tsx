"use client";

import Sidebar from "../../components/Sidebar";
import { useCallback, useEffect, useState } from "react";

type Client = {
  id: string; tenant_name: string; hostname: string | null; app_version: string | null;
  install_channel: string; status: string; plan: string; last_seen_at: string | null;
};
type Data = {
  summary: { total_clients: number; online_clients: number; idle_clients: number; offline_clients: number; latest_seen_at: string | null };
  clients: Client[];
  playback: { playback_events: number; channel_events: number; error_events: number; heartbeat_events: number };
  sampled_at: string;
  quality_measurement_available: boolean;
};

function connectionState(value: string | null) {
  if (!value) return { label: "لم يتصل", tone: "offline" };
  const age = Date.now() - new Date(value).getTime();
  if (age <= 5 * 60 * 1000) return { label: "متصل مؤخراً", tone: "online" };
  if (age <= 24 * 60 * 60 * 1000) return { label: "غير نشط", tone: "idle" };
  return { label: "غير متصل", tone: "offline" };
}
const dateText = (value: string | null) => value ? new Date(value).toLocaleString("ar", { dateStyle: "medium", timeStyle: "short" }) : "لا يوجد سجل";

export default function StreamHealthPage() {
  const [data, setData] = useState<Data | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const refresh = useCallback(async () => {
    try {
      setError("");
      const response = await fetch("/api/stream-health", { cache: "no-store", credentials: "same-origin" });
      if (response.status === 401) { window.location.href = "/"; return; }
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "تعذر تحميل البيانات");
      setData(body);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تحميل البيانات");
    } finally { setBusy(false); }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const clients = (data?.clients || []).filter(client => {
    const q = search.trim().toLowerCase();
    const matches = !q || [client.tenant_name, client.hostname || "", client.app_version || ""].some(v => v.toLowerCase().includes(q));
    const state = connectionState(client.last_seen_at).tone;
    return matches && (filter === "all" || state === filter);
  });

  return (
    <main className="appShell">
      <Sidebar activePath="/stream-health" />
      <section className="mainArea">
        <header className="topbar"><div className="crumb"><a href="/">مساحة العمل</a><b>/</b><strong>مراقبة البث والاتصال</strong></div><button className="rowAction" onClick={() => void refresh()}>↻ تحديث الآن</button></header>
        <div className="pageWrap streamHealthPage">
          <section className="welcome">
            <div><div className="eyebrow">CUSTOMER CONNECTIVITY & STREAM HEALTH</div><h1>مراقبة <em>البث والعملاء.</em></h1><p>متابعة اتصال تطبيقات العملاء ووقت آخر ظهور من Neon.</p></div>
            <span className="monitoringPulse"><i /> تحديث تلقائي كل 30 ثانية</span>
          </section>

          {error && <div className="errorBanner" role="alert">{error}</div>}

          <section className="streamNotice">
            <div className="noticeIcon">i</div>
            <div><b>حالة الاتصال متاحة، أما جودة البث فلا تُقاس بعد</b><p>البيانات الحالية تثبت آخر ظهور للتطبيق فقط. لا توجد أحداث تشغيل أو تقطيع مسجلة، لذلك لن نعرض نسب جودة أو أرقام buffering غير حقيقية. يلزم ربط مشغل الفيديو في تطبيق العميل لإرسال هذه القياسات.</p></div>
          </section>

          <section className="metricGrid streamMetrics">
            <article className="metricCard"><div className="metricTop"><span>إجمالي التطبيقات النشطة</span><span className="metricIcon">▣</span></div><strong>{data?.summary.total_clients ?? "—"}</strong><div className="metricFoot">حسب حالة الترخيص</div></article>
            <article className="metricCard"><div className="metricTop"><span>ظهرت خلال 5 دقائق</span><span className="metricIcon greenIcon">●</span></div><strong>{data?.summary.online_clients ?? "—"}</strong><div className="metricFoot">اتصال حديث، وليس دليلاً على مشاهدة بث</div></article>
            <article className="metricCard"><div className="metricTop"><span>آخر ظهور خلال 24 ساعة</span><span className="metricIcon amberIcon">◷</span></div><strong>{data?.summary.idle_clients ?? "—"}</strong><div className="metricFoot">لم ترسل ظهوراً خلال آخر 5 دقائق</div></article>
            <article className="metricCard"><div className="metricTop"><span>لم تظهر خلال 24 ساعة</span><span className="metricIcon">○</span></div><strong>{data?.summary.offline_clients ?? "—"}</strong><div className="metricFoot">أو لا يوجد وقت ظهور مسجل</div></article>
          </section>

          <section className="panel streamClientsPanel">
            <div className="panelHead streamTableHead">
              <div><h2>اتصال تطبيقات العملاء</h2><p>الحالة محسوبة من last_seen_at — آخر قراءة: {data ? dateText(data.sampled_at) : "—"}</p></div>
              <div className="streamFilters">
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="ابحث عن عميل أو جهاز…" aria-label="البحث عن عميل أو جهاز" />
                <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="تصفية حالة الاتصال">
                  <option value="all">كل الحالات</option><option value="online">اتصال حديث</option><option value="idle">غير نشط</option><option value="offline">غير متصل</option>
                </select>
              </div>
            </div>
            {busy ? <div className="tableState">جارٍ قراءة بيانات Neon…</div> : clients.length === 0 ? <div className="tableState">لا توجد نتائج مطابقة.</div> :
              <div className="tableScroll"><table className="streamClientsTable"><thead><tr><th>العميل</th><th>الجهاز</th><th>حالة الاتصال</th><th>آخر ظهور</th><th>الإصدار</th><th>قناة التحديث</th></tr></thead><tbody>
                {clients.map(client => { const state = connectionState(client.last_seen_at); return <tr key={client.id}>
                  <td><b>{client.tenant_name}</b><small className="tableSubline">{client.plan}</small></td>
                  <td dir="ltr">{client.hostname || "—"}</td>
                  <td><span className={"streamState " + state.tone}><i />{state.label}</span></td>
                  <td>{dateText(client.last_seen_at)}</td>
                  <td dir="ltr">{client.app_version || "—"}</td>
                  <td dir="ltr">{client.install_channel || "—"}</td>
                </tr>; })}
              </tbody></table></div>}
          </section>

          <section className="streamBottomGrid">
            <article className="panel"><div className="panelHead"><div><h2>أحداث البث المسجلة</h2><p>آخر 24 ساعة</p></div></div>
              <div className="streamEventStats"><div><span>كل الأحداث</span><b>{data?.playback.playback_events ?? "—"}</b></div><div><span>بدء / إيقاف القنوات</span><b>{data?.playback.channel_events ?? "—"}</b></div><div><span>أخطاء</span><b>{data?.playback.error_events ?? "—"}</b></div><div><span>نبضات الاتصال</span><b>{data?.playback.heartbeat_events ?? "—"}</b></div></div>
              <p className="streamFootnote">هذه أعداد أحداث مسجلة فقط، وليست مؤشرات جودة تشغيل.</p>
            </article>
            <article className="panel"><div className="panelHead"><div><h2>مؤشرات جودة البث</h2><p>بانتظار تكامل مشغل العميل</p></div><span className="pendingTag">غير متاح</span></div>
              <div className="qualityList"><div><span>مرات التقطيع (Buffering)</span><b>غير متاح</b></div><div><span>مدة التقطيع</span><b>غير متاح</b></div><div><span>زمن بدء التشغيل</span><b>غير متاح</b></div><div><span>نسبة نجاح التشغيل</span><b>غير متاح</b></div></div>
            </article>
          </section>
          <footer className="footer"><span>© 2027 MANARA CLOUD. جميع الحقوق محفوظة.</span><span>LIVE DATA: NEON POSTGRESQL</span></footer>
        </div>
      </section>
    </main>
  );
}
