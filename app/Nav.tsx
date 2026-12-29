"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { content } from "./content";

export default function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const visibleLinks = content.nav.filter(([href]) => href !== "/memories" || content.features.memoriesEnabled);
  return <nav aria-label="التنقل الرئيسي">
    <button className="nav-toggle" type="button" aria-expanded={open} aria-controls="primary-links" onClick={() => setOpen((value) => !value)}>
      <span aria-hidden="true">☰</span> القائمة
    </button>
    <div className={`nav-links${open ? " open" : ""}`} id="primary-links">
      {visibleLinks.map(([href, label]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={path === href ? "active" : undefined} onClick={() => setOpen(false)}>{label}</Link>)}
    </div>
  </nav>;
}
