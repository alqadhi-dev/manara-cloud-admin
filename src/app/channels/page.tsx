"use client";

import Sidebar from "../../components/Sidebar";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Channel = { id:string; name:string; url:string; logo_url:string|null; category:string|null; headers:Record<string,string>; is_active:boolean; sort_order:number; transfer_limit_bytes:number; created_at:string; updated_at:string };
const blank = { name:"", url:"", logo_url:"", category:"", headers:"{}", is_active:true, sort_order:100, transfer_limit_bytes:0 };
type Draft = typeof blank;

export default function ChannelsPage() {
  const [items,setItems] = useState<Channel[]>([]);
  const [draft,setDraft] = useState<Draft>(blank);
  const [editing,setEditing] = useState<string|null>(null);
  const [search,setSearch] = useState("");
  const [filter,setFilter] = useState("all");
  const [busy,setBusy] = useState(false);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const r = await fetch("/api/channels",{cache:"no-store",credentials:"same-origin"});
      if (r.status===401) { window.location.href="/"; return; }
      const d = await r.json(); if (!r.ok) throw new Error(d.error || "تعذر تحميل القنوات");
      setItems(d.items || []);
    } catch(e) { setError(e instanceof Error ? e.message : "تعذر تحميل القنوات"); }
    finally { setLoading(false); }
  },[]);
  useEffect(()=>{void refresh()},[refresh]);

  function startEdit(x:Channel) {
    setEditing(x.id);
    setDraft({name:x.name,url:x.url,logo_url:x.logo_url||"",category:x.category||"",headers:JSON.stringify(x.headers||{},null,2),is_active:x.is_active,sort_order:x.sort_order,transfer_limit_bytes:Number(x.transfer_limit_bytes||0)});
    setError(""); setNotice("");
    document.getElementById("channel-editor")?.scrollIntoView({behavior:"smooth",block:"start"});
  }
  function reset() { setEditing(null); setDraft(blank); }
  async function save(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      let headers:unknown;
      try { headers=JSON.parse(draft.headers || "{}"); } catch { throw new Error("صيغة Headers غير صحيحة؛ أدخل JSON صالحاً."); }
      if (!headers || typeof headers!=="object" || Array.isArray(headers)) throw new Error("يجب أن تكون Headers كائن JSON.");
      const payload={...draft,logo_url:draft.logo_url.trim()||null,category:draft.category.trim()||null,headers,sort_order:Number(draft.sort_order),transfer_limit_bytes:Number(draft.transfer_limit_bytes)};
      const r=await fetch(editing?"/api/channels/"+editing:"/api/channels",{method:editing?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),credentials:"same-origin"});
      const d=await r.json(); if(!r.ok) throw new Error(d.error||"تعذر حفظ القناة");
      setNotice(editing?"تم تحديث القناة بنجاح.":"تمت إضافة القناة بنجاح."); reset(); await refresh();
    } catch(e) { setError(e instanceof Error?e.message:"تعذر حفظ القناة"); }
    finally { setBusy(false); }
  }
  async function remove(x:Channel) {
    if(!window.confirm("هل تريد حذف القناة «"+x.name+"» نهائياً؟")) return;
    setBusy(true);setError("");setNotice("");
    try { const r=await fetch("/api/channels/"+x.id,{method:"DELETE",credentials:"same-origin"});const d=await r.json();if(!r.ok)throw new Error(d.error||"تعذر الحذف");setNotice("تم حذف القناة.");if(editing===x.id)reset();await refresh(); }
    catch(e){setError(e instanceof Error?e.message:"تعذر حذف القناة")}finally{setBusy(false)}
  }
  async function toggle(x:Channel) {
    setBusy(true);setError("");setNotice("");
    try { const r=await fetch("/api/channels/"+x.id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({...x,is_active:!x.is_active,transfer_limit_bytes:Number(x.transfer_limit_bytes||0)}),credentials:"same-origin"});const d=await r.json();if(!r.ok)throw new Error(d.error||"تعذر تغيير الحالة");setItems(old=>old.map(c=>c.id===x.id?d.item:c));setNotice(x.is_active?"تم تعطيل القناة.":"تم تفعيل القناة."); }
    catch(e){setError(e instanceof Error?e.message:"تعذر تغيير الحالة")}finally{setBusy(false)}
  }
  const visible=items.filter(x=>(filter==="all"||(filter==="active"&&x.is_active)||(filter==="inactive"&&!x.is_active))&&[x.name,x.url,x.category||""].join(" ").toLowerCase().includes(search.toLowerCase()));
  const active=items.filter(x=>x.is_active).length;

  return <main className="appShell">
    <Sidebar activePath="/channels" />
    <section className="mainArea">
      <header className="topbar"><div className="crumb"><a href="/">مساحة العمل</a><b>/</b><strong>إدارة القنوات</strong></div><div className="topActions"><span className="live"><i/> النظام يعمل</span><button className="iconButton" aria-label="تحديث" onClick={()=>void refresh()}>↻</button><div className="topAvatar">A</div></div></header>
      <div className="pageWrap">
        <section className="welcome"><div><div className="eyebrow">CHANNEL MANAGEMENT</div><h1>روابط <em>القنوات.</em></h1><p>إدارة روابط البث والشعارات والتصنيفات وحالة ظهور القنوات.</p></div><button className="refreshBtn" onClick={()=>{reset();document.getElementById("channel-editor")?.scrollIntoView({behavior:"smooth"})}}>＋　إضافة قناة</button></section>
        {error&&<div className="errorBanner" role="alert">{error}</div>}
        {notice&&<div className="successBanner" role="status">{notice}</div>}
        <section className="metricGrid">
          <article className="metricCard"><small>إجمالي القنوات</small><strong>{items.length}</strong><span>كل القنوات المسجلة</span></article>
          <article className="statCard"><small>القنوات المفعّلة</small><strong>{active}</strong><span>متاحة حسب إعداداتها</span></article>
          <article className="statCard"><small>القنوات المعطّلة</small><strong>{items.length-active}</strong><span>غير مفعّلة حالياً</span></article>
        </section>
        <section className="appsSection applicationsPage">
          <div className="sectionHead"><div><h2>سجل القنوات</h2><p>يمكنك تعديل الرابط أو تعطيل القناة أو حذفها.</p></div><div className="countPill"><b>{visible.length}</b> قناة</div></div>
          <div className="tablePanel">
            <div className="tableToolbar"><div className="searchBox"><span>⌕</span><input aria-label="البحث عن قناة" placeholder="ابحث باسم القناة أو الرابط أو التصنيف…" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="filterGroup"><select aria-label="تصفية القنوات" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">كل القنوات</option><option value="active">المفعّلة</option><option value="inactive">المعطّلة</option></select><button className="tableRefresh" aria-label="تحديث الجدول" onClick={()=>void refresh()}>↻</button></div></div>
            <div className="tableScroll"><table className="applicationsTable"><thead><tr><th>القناة</th><th>رابط البث</th><th>التصنيف</th><th>الترتيب</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>
              {visible.map(x=><tr key={x.id}><td><div className="clientCell">{x.logo_url?<img src={x.logo_url} alt="" className="channelLogo"/>:<div className="clientAvatar">{x.name.slice(0,1)}</div>}<div><b>{x.name}</b><small>{x.id.slice(0,8)}</small></div></div></td><td><a className="channelUrl" href={x.url} target="_blank" rel="noreferrer" title={x.url}>{x.url}</a></td><td>{x.category||"—"}</td><td>{x.sort_order}</td><td><span className={"statusPill "+(x.is_active?"active":"suspended")}><i/>{x.is_active?"مفعّلة":"معطّلة"}</span></td><td><div className="channelActions"><button className="rowAction" disabled={busy} onClick={()=>startEdit(x)}>تعديل</button><button className="rowAction" disabled={busy} onClick={()=>void toggle(x)}>{x.is_active?"تعطيل":"تفعيل"}</button><button className="rowAction dangerAction" disabled={busy} onClick={()=>void remove(x)}>حذف</button></div></td></tr>)}
            </tbody></table>
            {loading&&<div className="tableState">جارٍ تحميل القنوات…</div>}
            {!loading&&!visible.length&&<div className="tableState"><div>⌕</div><b>لا توجد قنوات</b><span>أضف قناة جديدة أو غيّر عوامل البحث.</span></div>}
            </div><div className="tableFoot"><span>الترتيب حسب الرقم ثم الاسم</span><span>مزامنة مباشرة مع Neon <i/></span></div>
          </div>
        </section>
        <section className="panel channelEditor" id="channel-editor">
          <div className="panelHead"><div><h2>{editing?"تعديل بيانات القناة":"إضافة قناة جديدة"}</h2><p>أدخل بيانات القناة. يقبل النظام روابط HTTP و HTTPS فقط.</p></div>{editing&&<button className="cancelBtn" type="button" onClick={reset}>إلغاء التعديل</button>}</div>
          <form onSubmit={save}>
            <div className="channelFormGrid">
              <label>اسم القناة<input required maxLength={120} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} placeholder="مثال: قناة الأخبار"/></label>
              <label>التصنيف<input maxLength={80} value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})} placeholder="مثال: أخبار"/></label>
              <label className="wideField">رابط البث<input required type="url" maxLength={2048} value={draft.url} onChange={e=>setDraft({...draft,url:e.target.value})} placeholder="https://example.com/stream.m3u8"/></label>
              <label className="wideField">رابط الشعار (اختياري)<input type="url" maxLength={2048} value={draft.logo_url} onChange={e=>setDraft({...draft,logo_url:e.target.value})} placeholder="https://example.com/logo.png"/></label>
              <label>ترتيب الظهور<input type="number" min="0" max="100000" value={draft.sort_order} onChange={e=>setDraft({...draft,sort_order:Number(e.target.value)})}/></label>
              <label>حد النقل بالبايت (0 = دون حد)<input type="number" min="0" value={draft.transfer_limit_bytes} onChange={e=>setDraft({...draft,transfer_limit_bytes:Number(e.target.value)})}/></label>
              <label className="wideField">HTTP Headers بصيغة JSON<textarea rows={4} value={draft.headers} onChange={e=>setDraft({...draft,headers:e.target.value})} spellCheck={false}/></label>
            </div>
            <label className="featureItem channelActiveToggle"><span>القناة مفعّلة ومتاحة للتطبيقات</span><input type="checkbox" checked={draft.is_active} onChange={e=>setDraft({...draft,is_active:e.target.checked})}/></label>
            <div className="drawerActions"><button className="primary" disabled={busy}>{busy?"جارٍ الحفظ…":editing?"حفظ التعديلات":"إضافة القناة"}</button><button className="cancelBtn" type="button" onClick={reset}>إعادة تعيين</button></div>
          </form>
        </section>
        <footer className="footer"><span>© 2026 MANARA CLOUD. جميع الحقوق محفوظة.</span><span>BUILT FOR CLARITY ✦</span></footer>
      </div>
    </section>
  </main>;
}
