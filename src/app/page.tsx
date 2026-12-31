"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type Status = "active" | "pending" | "suspended" | "expired";
type Instance = {
  id: string; tenant_name: string | null; contact_email: string | null; contact_phone?: string | null;
  hostname: string | null; app_version: string | null; install_channel: string | null;
  status: Status; plan: string; features: Record<string, boolean> | null; max_devices: number;
  subscription_expires_at: string | null; activated_at?: string | null; last_seen_at: string | null;
  created_at?: string;
};
type Stats = { total: number; active: number; pending: number; suspended: number; expired: number };
const emptyStats: Stats = { total: 0, active: 0, pending: 0, suspended: 0, expired: 0 };
const statusInfo: Record<Status, { label: string; cls: string }> = {
  active: { label: "نشط", cls: "active" }, pending: { label: "بانتظار التفعيل", cls: "pending" },
  suspended: { label: "موقوف", cls: "suspended" }, expired: { label: "منتهي", cls: "expired" },
};
const featureNames: Record<string, string> = {
  channels: "القنوات", iptv: "IPTV", media: "الوسائط", webAdmin: "إدارة الويب",
  analytics: "التحليلات", branding: "الهوية المخصصة", recording: "التسجيل",
  multiDevice: "تعدد الأجهزة", support: "الدعم",
};
const dateText = (value?: string | null) => value ? new Date(value).toLocaleDateString("ar", { year: "numeric", month: "short", day: "numeric" }) : "—";
const initial = (value?: string | null) => value?.trim().slice(0, 1) || "م";

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [items, setItems] = useState<Instance[]>([]);
  const [stats, setStats] = useState<Stats>(emptyStats);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<Instance | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/instances?q=" + encodeURIComponent(query) + "&status=" + status, { cache: "no-store" });
      if (response.status === 401) { setAuthenticated(false); return; }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذر تحميل البيانات");
      setItems(data.items || []); setStats(data.stats || emptyStats);
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تحميل البيانات"); }
    finally { setBusy(false); }
  }, [query, status]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const watchdog = window.setTimeout(() => {
      if (active) {
        controller.abort();
        setError("استغرق التحقق من الجلسة وقتًا أطول من المتوقع. يمكنك تسجيل الدخول مجددًا.");
        setAuthChecking(false);
      }
    }, 8000);
    fetch("/api/auth/session", {
      cache: "no-store",
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async response => {
        if (!active) return;
        if (response.ok) {
          const data = await response.json();
          if (active && data.authenticated) {
            setEmail(data.email || "");
            setAuthenticated(true);
          }
        }
      })
      .catch(() => {
        if (active && !controller.signal.aborted) {
          setError("تعذر التحقق من جلسة الإدارة. تحقق من الاتصال ثم حاول مجددًا.");
        }
      })
      .finally(() => {
        window.clearTimeout(watchdog);
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
      window.clearTimeout(watchdog);
      controller.abort();
    };
  }, []);

  useEffect(() => { if (authenticated) void refresh(); }, [authenticated, status, refresh]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذر تسجيل الدخول");
      setAuthenticated(true); setPassword("");
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تسجيل الدخول"); }
    finally { setBusy(false); }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false); setEmail(""); setItems([]); setStats(emptyStats); setSelected(null);
  }

  async function saveChanges(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return;
    const form = new FormData(event.currentTarget);
    const features = { ...(selected.features || {}) };
    new Set([...Object.keys(featureNames), ...Object.keys(selected.features || {})]).forEach(key => { features[key] = form.get("feature-" + key) === "on"; });
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/instances/" + selected.id, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: form.get("status"), plan: form.get("plan"), max_devices: Number(form.get("max_devices")),
          subscription_expires_at: form.get("expires") || null, features,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذر حفظ التغييرات");
      setNotice("تم حفظ التغييرات بنجاح"); setSelected(null); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر حفظ التغييرات"); }
    finally { setBusy(false); }
  }

  const activePercent = stats.total ? Math.round(stats.active / stats.total * 100) : 0;
  const legend = useMemo(() => [
    { label: "نشطة", value: stats.active, cls: "barBlue" },
    { label: "بانتظار التفعيل", value: stats.pending, cls: "barAmber" },
    { label: "موقوفة", value: stats.suspended, cls: "barRed" },
    { label: "منتهية", value: stats.expired, cls: "barGray" },
  ], [stats]);

  if (authChecking) return (
    <main className="authPage" aria-busy="true">
      <section className="authCard sessionChecking">
        <div className="authBrand"><div className="logoMark">M</div><div><b>MANARA</b><small>CLOUD PLATFORM</small></div></div>
        <div className="sessionSpinner" aria-hidden="true" />
        <p role="status">جارٍ التحقق من جلسة الإدارة…</p>
      </section>
    </main>
  );

  if (!authenticated) return (
    <main className="authPage">
      <div className="authGlow g1" /><div className="authGlow g2" />
      <form className="authCard" onSubmit={login}>
        <div className="authBrand"><div className="logoMark">M</div><div><b>MANARA</b><small>CLOUD PLATFORM</small></div></div>
        <div className="authIntro"><span className="eyebrow"><i /> SECURE ADMIN ACCESS</span><h1>مساحة التحكم،<br /><em>بوضوح أكبر.</em></h1><p>أهلًا بك مجددًا. سجّل الدخول للوصول إلى مركز إدارة منارة.</p></div>
        <label htmlFor="email">البريد الإلكتروني</label><div className="field"><span>✉</span><input id="email" type="email" autoComplete="username" placeholder="name@company.com" value={email} onChange={e => setEmail(e.target.value)} required /></div>
        <label htmlFor="password">كلمة المرور</label><div className="field"><span>⌑</span><input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="أدخل كلمة المرور" value={password} onChange={e => setPassword(e.target.value)} required /><button type="button" className="showPass" onClick={() => setShowPassword(v => !v)}>{showPassword ? "إخفاء" : "إظهار"}</button></div>
        {error && <p className="errorMsg" role="alert">{error}</p>}
        <button className="primary authSubmit" disabled={busy}>{busy ? "جارٍ التحقق…" : "الدخول إلى لوحة التحكم"} <b>←</b></button>
        <div className="authFoot"><span>◈ اتصال آمن ومشفّر</span><span>MANARA CLOUD · ADMIN</span></div>
      </form>
      <div className="authSide"><div className="orb orbA" /><div className="orb orbB" /><div className="sideContent"><div className="sideKicker">YOUR CLOUD. YOUR CONTROL.</div><h2>كل خدماتك السحابية،<br />تحت <span>سيطرتك.</span></h2><p>إدارة موحّدة للتطبيقات والتراخيص والاشتراكات، صُممت لتمنحك رؤية كاملة وتحكمًا أدق.</p><div className="sideStats"><div><b>01</b><small>رؤية موحّدة</small></div><div><b>02</b><small>تحكم مرن</small></div><div><b>03</b><small>إدارة آمنة</small></div></div></div><div className="sideBottom"><span>MANARA / CONTROL CENTER</span><span>EST. 2026</span></div></div>
    </main>
  );

  return (
    <main className="appShell">
      <aside className="sidebar">
        <div className="brand"><div className="logoMark">M</div><div><b>MANARA</b><small>CLOUD PLATFORM</small></div><span className="collapse">‹</span></div>
        <div className="workspace"><div className="workspaceIcon">M</div><div><small>مساحة العمل</small><b>Manara Workspace</b></div><span>⌄</span></div>
        <div className="sideLabel">القائمة الرئيسية</div>
        <button className="sideLink activeLink" title="نظرة عامة"><span>▦</span> نظرة عامة <i /></button>
        <button className="sideLink" title="التطبيقات والتراخيص" onClick={() => document.getElementById("apps")?.scrollIntoView({ behavior: "smooth" })}><span>◫</span> التطبيقات والتراخيص</button>
        <div className="sideLabel second">الإدارة</div>
        <a className="sideLink" href="/settings" title="إعدادات المنصة"><span>⚙</span> إعدادات المنصة</a>
        <a className="sideLink" href="/activity" title="سجل النشاط"><span>◷</span> سجل النشاط</a>
        <div className="sidebarBottom"><div className="secureBox"><span className="secureIcon">◈</span><div><b>بيئتك محمية</b><small>اتصال آمن بقاعدة البيانات</small></div><i /></div><div className="profile"><div className="avatar">A</div><div className="profileInfo"><b>مدير المنصة</b><small>{email || "Administrator"}</small></div><button title="تسجيل الخروج" aria-label="تسجيل الخروج" onClick={logout}>↪</button></div></div>
      </aside>
      <section className="mainArea">
        <header className="topbar"><div className="crumb"><span>مساحة العمل</span><b>/</b><strong>نظرة عامة</strong></div><div className="topActions"><span className="live"><i /> النظام يعمل</span><button className="iconButton" title="تحديث" aria-label="تحديث البيانات" onClick={() => void refresh()}>↻</button><div className="topAvatar">A</div></div></header>
        <div className="pageWrap">
          <section className="welcome"><div><div className="eyebrow"><i /> CONTROL CENTER <span>·</span> 2026</div><h1>صباح التحكم، <em>مدير المنصة.</em></h1><p>هذه نظرة شاملة على حالة تطبيقاتك وتراخيصك. كل شيء في مكانه.</p></div><button className="refreshBtn" onClick={() => void refresh()}><span>↻</span> تحديث البيانات</button></section>
          {error && <div className="errorBanner" role="alert">!　{error}</div>}
          {notice && <div className="successBanner" role="status" onClick={() => setNotice("")}>✓　{notice}　×</div>}
          <section className="metricGrid">
            <article className="metricCard totalCard"><div className="metricTop"><span>إجمالي التطبيقات</span><span className="metricIcon">◫</span></div><strong>{stats.total.toLocaleString("en")}</strong><div className="metricFoot"><span className="trend">●</span> إجمالي التطبيقات المسجلة</div><div className="metricLine" /></article>
            <article className="metricCard"><div className="metricTop"><span>التراخيص النشطة</span><span className="metricIcon greenIcon">✓</span></div><strong>{stats.active.toLocaleString("en")}</strong><div className="metricFoot"><span className="greenText">{activePercent}%</span> من إجمالي التطبيقات</div><div className="miniTrack"><i style={{ width: activePercent + "%" }} /></div></article>
            <article className="metricCard"><div className="metricTop"><span>بانتظار التفعيل</span><span className="metricIcon amberIcon">◷</span></div><strong>{stats.pending.toLocaleString("en")}</strong><div className="metricFoot">تطبيقات تحتاج إلى مراجعة</div><div className="miniTrack amberTrack"><i style={{ width: (stats.total ? stats.pending / stats.total * 100 : 0) + "%" }} /></div></article>
            <article className="metricCard"><div className="metricTop"><span>تحتاج إلى متابعة</span><span className="metricIcon redIcon">!</span></div><strong>{(stats.suspended + stats.expired).toLocaleString("en")}</strong><div className="metricFoot">{stats.suspended} موقوفة · {stats.expired} منتهية</div><div className="miniTrack redTrack"><i style={{ width: (stats.total ? (stats.suspended + stats.expired) / stats.total * 100 : 0) + "%" }} /></div></article>
          </section>
          <section className="insightGrid">
            <article className="panel statusPanel"><div className="panelHead"><div><h2>توزيع حالة التراخيص</h2><p>ملخص الحالة الحالية لجميع التطبيقات</p></div><span className="subtleTag">LIVE DATA</span></div><div className="statusBody"><div className="donutWrap"><div className="donut" style={{ background: "conic-gradient(#5478ed 0 " + (stats.total ? stats.active / stats.total * 100 : 0) + "%, #e6a94c 0 " + (stats.total ? (stats.active + stats.pending) / stats.total * 100 : 0) + "%, #e36b72 0 " + (stats.total ? (stats.active + stats.pending + stats.suspended) / stats.total * 100 : 0) + "%, #a8b1c0 0 100%)" }}><div><b>{stats.total}</b><small>تطبيق</small></div></div></div><div className="legend">{legend.map(row => <div className="legendRow" key={row.label}><span className={"legendDot " + row.cls} /><span>{row.label}</span><b>{row.value}</b><small>{stats.total ? Math.round(row.value / stats.total * 100) : 0}%</small></div>)}</div></div></article>
            <article className="panel healthPanel"><div className="panelHead"><div><h2>حالة المنصة</h2><p>مؤشرات الاتصال والتشغيل</p></div><span className="healthBadge"><i /> متصل</span></div><div className="healthMain"><div className="healthSymbol">⌘</div><div><b>قاعدة البيانات متاحة</b><small>تم التحقق من اتصال Neon بنجاح</small></div></div><div className="healthDetails"><div><span>البيئة</span><b>Production</b></div><div><span>المنطقة</span><b>Frankfurt · FRA1</b></div><div><span>مصدر البيانات</span><b>Neon PostgreSQL</b></div></div><div className="healthFoot"><i /> بيانات اللوحة تُحمّل مباشرة من قاعدة البيانات</div></article>
          </section>
          <section className="appsSection" id="apps"><div className="sectionHead"><div><div className="eyebrow">APPLICATION MANAGEMENT</div><h2>التطبيقات والتراخيص</h2><p>تحكم في اشتراكات التطبيقات وحالة التفعيل والميزات المتاحة.</p></div><div className="countPill"><b>{items.length}</b> سجل معروض</div></div>
            <div className="tablePanel"><div className="tableToolbar"><div className="searchBox"><span>⌕</span><input aria-label="البحث عن تطبيق" placeholder="ابحث باسم العميل، البريد أو اسم الجهاز…" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && void refresh()} /><kbd>Enter</kbd></div><div className="filterGroup"><select aria-label="تصفية حسب الحالة" value={status} onChange={e => setStatus(e.target.value)}><option value="all">كل الحالات</option>{Object.entries(statusInfo).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}</select><button className="tableRefresh" aria-label="تحديث الجدول" onClick={() => void refresh()}>↻</button></div></div>
              <div className="tableScroll"><table><thead><tr><th>التطبيق / العميل</th><th>الجهاز</th><th>الخطة</th><th>الحالة</th><th>تاريخ الانتهاء</th><th>آخر اتصال</th><th>التفاصيل</th></tr></thead><tbody>{items.map(item => <tr key={item.id}><td><div className="clientCell"><div className="clientAvatar">{initial(item.tenant_name)}</div><div><b>{item.tenant_name || "عميل بدون اسم"}</b><small>{item.contact_email || "—"}</small></div></div></td><td><span className="deviceName">{item.hostname || "غير محدد"}</span></td><td><span className="planName">{item.plan === "lifetime_enterprise" ? "Enterprise Lifetime" : item.plan}</span></td><td><span className={"statusPill " + (statusInfo[item.status]?.cls || "")}><i />{statusInfo[item.status]?.label || item.status}</span></td><td className="dateCell">{dateText(item.subscription_expires_at)}</td><td className="dateCell">{dateText(item.last_seen_at)}</td><td><button className="rowAction" onClick={() => setSelected(item)}>التفاصيل <span>←</span></button></td></tr>)}</tbody></table>{busy && <div className="tableState">جارٍ تحديث البيانات…</div>}{!items.length && !busy && <div className="tableState"><div>⌕</div><b>لا توجد نتائج</b><span>جرّب تغيير عبارة البحث أو فلتر الحالة.</span></div>}</div>
              <div className="tableFoot"><span>يتم عرض أول 250 سجلًا كحد أقصى</span><span>مزامنة مباشرة مع Neon <i /></span></div>
            </div>
          </section>
          <footer className="footer"><span>© 2026 MANARA CLOUD. جميع الحقوق محفوظة.</span><span>BUILT FOR CLARITY <b>✦</b></span></footer>
        </div>
      </section>
      {selected && <div className="overlay" onClick={() => setSelected(null)}><aside className="detailDrawer" onClick={e => e.stopPropagation()}><div className="drawerTop"><div><span className="eyebrow">APPLICATION PROFILE</span><h2>تفاصيل التطبيق</h2></div><button className="closeBtn" aria-label="إغلاق" onClick={() => setSelected(null)}>×</button></div><div className="detailIdentity"><div className="detailAvatar">{initial(selected.tenant_name)}</div><div><h3>{selected.tenant_name}</h3><p>{selected.contact_email}</p></div></div><div className="detailSection"><h4>معلومات التطبيق</h4><div className="detailGrid"><div><small>اسم الجهاز</small><b>{selected.hostname || "—"}</b></div><div><small>إصدار التطبيق</small><b>{selected.app_version || "—"}</b></div><div><small>قناة التثبيت</small><b>{selected.install_channel || "—"}</b></div><div><small>آخر اتصال</small><b>{dateText(selected.last_seen_at)}</b></div></div></div>
        <form onSubmit={saveChanges}><div className="detailSection"><h4>إعدادات الترخيص</h4><label htmlFor="edit-status">حالة الترخيص</label><select id="edit-status" name="status" defaultValue={selected.status}>{Object.entries(statusInfo).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}</select><label htmlFor="edit-plan">الخطة</label><select id="edit-plan" name="plan" defaultValue={selected.plan}><option value="pending">غير محدد</option><option value="lifetime_enterprise">Enterprise Lifetime</option></select><label htmlFor="edit-devices">الحد الأقصى للأجهزة</label><input id="edit-devices" name="max_devices" type="number" min="1" max="10000" defaultValue={selected.max_devices} required /><label htmlFor="edit-expires">تاريخ انتهاء الاشتراك</label><input id="edit-expires" name="expires" type="date" defaultValue={selected.subscription_expires_at ? new Date(selected.subscription_expires_at).toISOString().slice(0, 10) : ""} /></div><div className="detailSection"><h4>الميزات المتاحة</h4><div className="featureList">{Array.from(new Set([...Object.keys(featureNames), ...Object.keys(selected.features || {})])).map(key => <label className="featureItem" key={key}><span>{featureNames[key] || key}</span><input type="checkbox" name={"feature-" + key} defaultChecked={!!selected.features?.[key]} /></label>)}</div></div><div className="drawerActions"><button className="primary" disabled={busy}>{busy ? "جارٍ الحفظ…" : "حفظ التغييرات"} <span>←</span></button><button type="button" className="cancelBtn" onClick={() => setSelected(null)}>إلغاء</button></div></form><p className="drawerNote">تُحفظ التعديلات مباشرة في قاعدة بيانات Neon. لا تتوفر عملية حذف من هذه الواجهة.</p></aside></div>}
    </main>
  );
}
