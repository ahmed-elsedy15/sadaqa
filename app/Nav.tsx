"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { content } from "./content";
import { person } from "./config";

const icons: Record<string, string> = {
  "/": "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  "/duas": "M12 21s-8-4.7-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.3-8 11-8 11z",
  "/sebha": "M12 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9zm0 4v2m0 6v2m5-5h-2M9 12H7",
  "/khatma": "M5 3h14v18H5zM8 7h8M8 11h8M8 15h5",
  "/memories": "M4 5h16v12H8l-4 4zM8 9h8M8 13h5",
  "/azkar": "M12 3v18M5 7l14 10M19 7 5 17M4 12h16",
  "/quran": "M4 4h7a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H4zM20 4h-3a3 3 0 0 0-3 3v14a3 3 0 0 1 3-3h3z",
};

function NavIcon({ href }: { href: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icons[href] ?? icons["/"]} /></svg>;
}

export default function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const visibleLinks = content.nav;

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const items = () => drawerRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [];
    items()[0]?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") { setOpen(false); triggerRef.current?.focus(); }
      if (event.key !== "Tab") return;
      const focusable = items();
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", onKeyDown); };
  }, [open]);

  const links = visibleLinks.map(([href, label]) => {
    const isActive = path === href || (href === "/azkar" && path.startsWith("/azkar/"));
    return <Link key={href} href={href} aria-current={isActive ? "page" : undefined} className={isActive ? "active" : undefined} onClick={() => setOpen(false)}><NavIcon href={href} /><span>{label}</span></Link>;
  });

  return <>
    <header className="site-header" dir="rtl">
      <div className="site-header-inner">
        <Link className="site-name" href="/">{person.name}</Link>
        <button ref={triggerRef} className="nav-toggle" type="button" aria-label="فتح القائمة" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={open ? "M6 6l12 12M18 6 6 18" : "M4 6h16M4 12h16M4 18h16"} /></svg>
        </button>
        <nav className="desktop-links" aria-label="التنقل الرئيسي">{links}</nav>
      </div>
    </header>
    {open && <div className="nav-backdrop" onClick={() => setOpen(false)}>
      <nav ref={drawerRef} id="mobile-drawer" className="nav-drawer" aria-label="التنقل الرئيسي" onClick={(event) => event.stopPropagation()}>
        <div className="drawer-heading"><span>{person.name}</span><button type="button" aria-label="إغلاق القائمة" onClick={() => { setOpen(false); triggerRef.current?.focus(); }}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg></button></div>
        {links}
      </nav>
    </div>}
  </>;
}
