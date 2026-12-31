"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Status = "active" | "pending" | "suspended" | "expired";
type Instance = {
  id:string; tenant_name:string|null; contact_email:string|null; contact_phone?:string|null;
  hostname:string|null; app_version:string|null; install_channel:string|null; status:Status;
  plan:string; features:Record<string,boolean>|null; max_devices:number;
  subscription_expires_at:string|null; activated_at?:string|null; support_note?:string|null; created_at?:string; updated_at?:string; last_seen_at:string|null;
};
const statusInfo:Record<Status,{label:string;cls:string}> = {
  active:{label:"نشط",cls:"active"}, pending:{label:"بانتظار التفعيل",cls:"pending"},
  suspended:{label:"موقوف",cls:"suspended"}, expired:{label:"منتهي",cls:"expired"}
};
const featureNames:Record<string,string>={channels:"القنوات",iptv:"IPTV",media:"الوسائط",webAdmin:"إدارة الويب",analytics:"التحليلات",branding:"الهوية المخصصة",recording:"التسجيل",multiDevice:"تعدد الأجهزة",support:"الدعم"};
const dateText=(v?:string|null)=>v?new Date(v).toLocaleDateString("ar",{year:"numeric",month:"short",day:"numeric"}):"—";
const initial=(v?:string|null)=>v?.trim().slice(0,1)||"م";

export default function ApplicationsPage(){
 const [email,setEmail]=useState("");
 const [authChecking,setAuthChecking]=useState(true);
 const [authenticated,setAuthenticated]=useState(false);
 const [items,setItems]=useState<Instance[]>([]);
 const [total,setTotal]=useState(0);
 const [query,setQuery]=useState("");
 const [status,setStatus]=useState("all");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [selected,setSelected]=useState<Instance|null>(null);
 const [notice,setNotice]=useState("");
 const refresh=useCallback(async()=>{
  setBusy(true);setError("");
  try{
   const r=await fetch("/api/instances?q="+encodeURIComponent(query)+"&status="+status,{cache:"no-store",credentials:"same-origin"});
   if(r.status===401){setAuthenticated(false);return;}
   const d=await r.json();if(!r.ok)throw new Error(d.error||"تعذر تحميل التطبيقات");
   setItems(d.items||[]);setTotal(d.stats?.total??d.items?.length??0);
  }catch(e){setError(e instanceof Error?e.message:"تعذر تحميل التطبيقات");}
  finally{setBusy(false);}
 },[query,status]);
 useEffect(()=>{
  let live=true;
  fetch("/api/auth/session",{cache:"no-store",credentials:"same-origin"})
   .then(async r=>{if(!live)return;if(r.ok){const d=await r.json();if(d.authenticated){setEmail(d.email||"");setAuthenticated(true);}}})
   .catch(()=>{if(live)setError("تعذر التحقق من جلسة الإدارة");})
   .finally(()=>{if(live)setAuthChecking(false);});
  return()=>{live=false;};
 },[]);
 useEffect(()=>{if(authenticated)void refresh();},[authenticated,refresh]);
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!selected)return;
  const fd=new FormData(e.currentTarget);setBusy(true);setError("");
  try{
   const r=await fetch("/api/instances/"+selected.id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    status:fd.get("status"),plan:fd.get("plan"),max_devices:Number(fd.get("max_devices")),
    subscription_expires_at:fd.get("expires")||null,features:Object.fromEntries([...new Set([...Object.keys(featureNames),...Object.keys(selected.features||{})])].map(k=>[k,fd.get("feature-"+k)==="on"]))
   })});
   const d=await r.json();if(!r.ok)throw new Error(d.error||"تعذر حفظ التغييرات");
   setNotice("تم تحديث الترخيص بنجاح");setSelected(null);await refresh();
  }catch(e){setError(e instanceof Error?e.message:"تعذر الحفظ");}
  finally{setBusy(false);}
 }
 if(authChecking)return <main className="authPage" aria-busy="true"><section className="authCard sessionChecking"><div className="authBrand"><div className="logoMark">M</div><div><b>MANARA</b><small>CLOUD PLATFORM</small></div></div><div className="sessionSpinner"/><p>جارٍ التحقق من جلسة الإدارة…</p></section></main>;
 if(!authenticated)return <main className="authPage"><section className="authCard"><div className="authBrand"><div className="logoMark">M</div><div><b>MANARA</b><small>CLOUD PLATFORM</small></div></div><h2>انتهت جلسة الإدارة</h2><p>يرجى تسجيل الدخول من الصفحة الرئيسية للمتابعة.</p><a className="primary" href="/">العودة لتسجيل الدخول</a></section></main>;
 return <main className="appShell">
  <aside className="sidebar">
   <div className="brand"><div className="logoMark">M</div><div><b>MANARA</b><small>CLOUD PLATFORM</small></div></div>
   <div className="workspace"><div className="workspaceIcon">M</div><div><small>مساحة العمل</small><b>Manara Workspace</b></div></div>
   <div className="sideLabel">القائمة الرئيسية</div>
   <a className="sideLink" href="/"><span>▦</span> نظرة عامة</a>
   <a className="sideLink activeLink" href="/applications" aria-label="التطبيقات والتراخيص" aria-current="page"><span aria-hidden="true">◫</span> التطبيقات والتراخيص</a><a className="sideLink" href="/usage" title="استخدام العملاء" aria-label="استخدام العملاء"><span aria-hidden="true">◉</span>استخدام العملاء</a>
   <div className="sideLabel second">الإدارة</div>
   <a className="sideLink" href="/settings"><span>⚙</span> إعدادات المنصة</a>
   <a className="sideLink" href="/activity"><span>◷</span> سجل النشاط</a>
   <div className="sidebarBottom"><div className="secureBox"><span className="secureIcon">◈</span><div><b>بيئتك محمية</b><small>اتصال آمن بقاعدة البيانات</small></div><i/></div><div className="profile"><div className="avatar">A</div><div className="profileInfo"><b>مدير المنصة</b><small>{email}</small></div></div></div>
  </aside>
  <section className="mainArea">
   <header className="topbar"><div className="crumb"><a href="/">مساحة العمل</a><b>/</b><strong>التطبيقات والتراخيص</strong></div><div className="topActions"><span className="live"><i/> النظام يعمل</span><button className="iconButton" aria-label="تحديث" onClick={()=>void refresh()}>↻</button><div className="topAvatar">A</div></div></header>
   <div className="pageWrap">
    <section className="welcome"><div><div className="eyebrow"><i/> APPLICATION MANAGEMENT</div><h1>التطبيقات <em>والتراخيص.</em></h1><p>إدارة مركزية لكل التطبيقات والعملاء وحالات الاشتراك.</p></div><button className="refreshBtn" onClick={()=>void refresh()}>↻　تحديث البيانات</button></section>
    {error&&<div className="errorBanner" role="alert">{error}</div>}
    {notice&&<div className="successBanner" role="status" onClick={()=>setNotice("")}>✓　{notice}　×</div>}
    <section className="appsSection applicationsPage">
     <div className="sectionHead"><div><h2>سجل التطبيقات</h2><p>ابحث وصنّف السجلات، ثم افتح تفاصيل الترخيص لتحديثه.</p></div><div className="countPill"><b>{items.length}</b> من {total} سجل</div></div>
     <div className="tablePanel">
      <div className="tableToolbar"><div className="searchBox"><span>⌕</span><input aria-label="البحث عن تطبيق" placeholder="ابحث باسم العميل أو البريد أو الجهاز…" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==="Enter"&&void refresh()}/><kbd>Enter</kbd></div><div className="filterGroup"><select aria-label="تصفية حسب الحالة" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">كل الحالات</option>{Object.entries(statusInfo).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select><button className="tableRefresh" aria-label="تحديث الجدول" onClick={()=>void refresh()}>↻</button></div></div>
      <div className="tableScroll"><table className="applicationsTable"><thead><tr><th>العميل وبيانات التواصل</th><th>الجهاز والإصدار</th><th>قناة التثبيت</th><th>الخطة والأجهزة</th><th>الحالة</th><th>انتهاء الترخيص</th><th>آخر اتصال</th><th>الإجراء</th></tr></thead><tbody>{items.map(x=><tr key={x.id}>
       <td><div className="clientCell"><div className="clientAvatar">{initial(x.tenant_name)}</div><div><b>{x.tenant_name||"عميل بدون اسم"}</b><small>{x.contact_email||"—"}</small><small>{x.contact_phone||"لا يوجد هاتف"}</small></div></div></td>
       <td><b>{x.hostname||"غير محدد"}</b><small className="tableSubline">الإصدار {x.app_version||"—"}</small></td><td><span className="planName">{x.install_channel||"—"}</span></td><td><span className="planName">{x.plan==="lifetime_enterprise"?"Enterprise Lifetime":x.plan}</span><small className="tableSubline">{x.max_devices} جهاز</small></td>
       <td><span className={"statusPill "+(statusInfo[x.status]?.cls||"")}><i/>{statusInfo[x.status]?.label||x.status}</span></td>
       <td className="dateCell">{dateText(x.subscription_expires_at)}</td><td className="dateCell">{dateText(x.last_seen_at)}</td>
       <td><button className="rowAction" onClick={()=>setSelected(x)}>إدارة الترخيص <span>←</span></button></td>
      </tr>)}</tbody></table>
      <div className="applicationCards">{items.map(x=><article className="applicationCard" key={x.id}>
       <div className="applicationCardHead"><div className="clientCell"><div className="clientAvatar">{initial(x.tenant_name)}</div><div><b>{x.tenant_name||"عميل بدون اسم"}</b><small>{x.contact_email||"—"}</small></div></div><span className={"statusPill "+(statusInfo[x.status]?.cls||"")}><i/>{statusInfo[x.status]?.label||x.status}</span></div>
       <div className="applicationMeta"><div><small>الهاتف</small><b>{x.contact_phone||"—"}</b></div><div><small>الجهاز / الإصدار</small><b>{x.hostname||"—"} · {x.app_version||"—"}</b></div><div><small>قناة التثبيت</small><b>{x.install_channel||"—"}</b></div><div><small>الخطة / الأجهزة</small><b>{x.plan} · {x.max_devices}</b></div><div><small>تاريخ الانتهاء</small><b>{dateText(x.subscription_expires_at)}</b></div><div><small>آخر اتصال</small><b>{dateText(x.last_seen_at)}</b></div></div>
       <button className="primary applicationManage" onClick={()=>setSelected(x)}>إدارة الترخيص <span>←</span></button>
      </article>)}</div>
      {busy&&<div className="tableState">جارٍ تحديث البيانات…</div>}
      {!items.length&&!busy&&<div className="tableState"><div>⌕</div><b>لا توجد نتائج</b><span>جرّب تغيير عبارة البحث أو فلتر الحالة.</span></div>}
      </div>
      <div className="tableFoot"><span>يتم عرض أول 250 سجلًا كحد أقصى</span><span>مزامنة مباشرة مع Neon <i/></span></div>
     </div>
    </section>
    <footer className="footer"><span>© 2026 MANARA CLOUD. جميع الحقوق محفوظة.</span><span>BUILT FOR CLARITY ✦</span></footer>
   </div>
  </section>
  {selected&&<div className="overlay" onClick={()=>setSelected(null)}><aside className="detailDrawer" onClick={e=>e.stopPropagation()}><div className="drawerTop"><div><span className="eyebrow">APPLICATION PROFILE</span><h2>إدارة الترخيص</h2></div><button className="closeBtn" aria-label="إغلاق" onClick={()=>setSelected(null)}>×</button></div><div className="detailIdentity"><div className="detailAvatar">{initial(selected.tenant_name)}</div><div><h3>{selected.tenant_name||"عميل بدون اسم"}</h3><p>{selected.contact_email}</p></div></div><form onSubmit={save}><div className="detailSection"><h4>بيانات قاعدة البيانات</h4><div className="detailGrid"><div><small>تاريخ التفعيل</small><b>{dateText(selected.activated_at)}</b></div><div><small>تاريخ التسجيل</small><b>{dateText(selected.created_at)}</b></div><div><small>آخر تحديث للسجل</small><b>{dateText(selected.updated_at)}</b></div></div><label>ملاحظة الدعم</label><p>{selected.support_note||"لا توجد ملاحظات دعم مسجلة."}</p></div><div className="detailSection"><h4>إعدادات الترخيص</h4><label htmlFor="edit-status">حالة الترخيص</label><select id="edit-status" name="status" defaultValue={selected.status}>{Object.entries(statusInfo).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select><label htmlFor="edit-plan">الخطة</label><select id="edit-plan" name="plan" defaultValue={selected.plan}><option value="pending">غير محدد</option><option value="lifetime_enterprise">Enterprise Lifetime</option></select><label htmlFor="edit-devices">الحد الأقصى للأجهزة</label><input id="edit-devices" name="max_devices" type="number" min="1" max="10000" defaultValue={selected.max_devices} required/><label htmlFor="edit-expires">تاريخ انتهاء الاشتراك</label><input id="edit-expires" name="expires" type="date" defaultValue={selected.subscription_expires_at?new Date(selected.subscription_expires_at).toISOString().slice(0,10):""}/></div><div className="detailSection"><h4>الميزات المفعّلة</h4><div className="featureList">{Array.from(new Set([...Object.keys(featureNames),...Object.keys(selected.features||{})])).map(k=><label className="featureItem" key={k}><span>{featureNames[k]||k}</span><input type="checkbox" name={"feature-"+k} defaultChecked={!!selected.features?.[k]}/></label>)}</div></div><div className="drawerActions"><button className="primary" disabled={busy}>{busy?"جارٍ الحفظ…":"حفظ التغييرات"}</button><button type="button" className="cancelBtn" onClick={()=>setSelected(null)}>إلغاء</button></div></form><p className="drawerNote">تُحفظ التعديلات مباشرة في قاعدة بيانات Neon.</p></aside></div>}
 </main>;
}
