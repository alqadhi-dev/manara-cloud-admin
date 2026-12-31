"use client";

type SidebarProps = {
  activePath: "/" | "/applications" | "/usage" | "/settings" | "/activity";
  email?: string;
  onLogout?: () => void;
};

const primaryLinks = [
  { href: "/", label: "نظرة عامة", icon: "▦" },
  { href: "/applications", label: "التطبيقات والتراخيص", icon: "◫" },
  { href: "/usage", label: "استخدام العملاء", icon: "◉" },
] as const;

const adminLinks = [
  { href: "/settings", label: "إعدادات المنصة", icon: "⚙" },
  { href: "/activity", label: "سجل النشاط", icon: "◷" },
] as const;

export default function Sidebar({ activePath, email, onLogout }: SidebarProps) {
  const renderLink = (item: (typeof primaryLinks)[number] | (typeof adminLinks)[number]) => {
    const active = activePath === item.href;
    const mobileLinks = [
    { href: "/", label: "الرئيسية", fullLabel: "نظرة عامة", icon: "▦" },
    { href: "/applications", label: "التراخيص", fullLabel: "التطبيقات والتراخيص", icon: "◫" },
    { href: "/usage", label: "الاستخدام", fullLabel: "استخدام العملاء", icon: "◉" },
    { href: "/settings", label: "الإعدادات", fullLabel: "إعدادات المنصة", icon: "⚙" },
    { href: "/activity", label: "النشاط", fullLabel: "سجل النشاط", icon: "◷" },
  ] as const;

  const mobileLinks = [
    { href: "/", label: "الرئيسية", fullLabel: "نظرة عامة", icon: "▦" },
    { href: "/applications", label: "التراخيص", fullLabel: "التطبيقات والتراخيص", icon: "◫" },
    { href: "/usage", label: "الاستخدام", fullLabel: "استخدام العملاء", icon: "◉" },
    { href: "/settings", label: "الإعدادات", fullLabel: "إعدادات المنصة", icon: "⚙" },
    { href: "/activity", label: "النشاط", fullLabel: "سجل النشاط", icon: "◷" },
  ] as const;
  return (
      <a
        key={item.href}
        className={`sideLink${active ? " activeLink" : ""}`}
        href={item.href}
        title={item.label}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
      >
        <span aria-hidden="true">{item.icon}</span>
        <span className="sideLinkLabel">{item.label}</span>
        {active && <i aria-hidden="true" />}
      </a>
    );
  };

  return (
    <aside className="sidebar" aria-label="التنقل الرئيسي">
      <a className="brand" href="/" aria-label="منارة، الصفحة الرئيسية">
        <div className="logoMark">M</div>
        <div><b>MANARA</b><small>CLOUD PLATFORM</small></div>
      </a>
      <nav className="mobileBottomNav" aria-label="التنقل السريع">
        {mobileLinks.map((item) => {
          const active = activePath === item.href;
          return (
            <a key={item.href} className={`mobileNavLink${active ? " activeLink" : ""}`} href={item.href} aria-label={item.fullLabel} aria-current={active ? "page" : undefined} title={item.fullLabel}>
              <span aria-hidden="true">{item.icon}</span><span>{item.label}</span>
            </a>
          );
        })}
      </nav>
      <div className="workspace">
        <div className="workspaceIcon">M</div>
        <div><small>مساحة العمل</small><b>Manara Workspace</b></div>
        <span aria-hidden="true">⌄</span>
      </div>
      <div className="sideLabel">القائمة الرئيسية</div>
      <nav className="sideNav" aria-label="القائمة الرئيسية">
        {primaryLinks.map(renderLink)}
      </nav>
      <div className="sideLabel second">الإدارة</div>
      <nav className="sideNav" aria-label="الإدارة">
        {adminLinks.map(renderLink)}
      </nav>
      <div className="sidebarBottom">
        <div className="secureBox">
          <span className="secureIcon">◈</span>
          <div><b>بيئتك محمية</b><small>اتصال آمن بقاعدة البيانات</small></div>
          <i aria-hidden="true" />
        </div>
        <div className="profile">
          <div className="avatar">A</div>
          <div className="profileInfo"><b>مدير المنصة</b><small dir="ltr">{email || "Administrator"}</small></div>
          {onLogout && <button type="button" title="تسجيل الخروج" aria-label="تسجيل الخروج" onClick={onLogout}>↪</button>}
        </div>
      </div>
    </aside>
  );
}
