"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, ClipboardCheck, FileText, LayoutDashboard, Menu, Plus, Settings, ShieldCheck, UserRound, X } from "lucide-react";
import { Brand } from "./brand";

const items = [
  ["Overview", "/dashboard", LayoutDashboard],
  ["Work entries", "/entries", BookOpen],
  ["Competencies", "/competencies", BarChart3],
  ["Reviews", "/reviews", ClipboardCheck],
  ["Reports", "/reports", FileText],
  ["Profile", "/profile", UserRound],
  ["Settings", "/settings", Settings],
] as const;

export function AppShell({ title, eyebrow, actions, children }: { title: string; eyebrow?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="workspace">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="mobile-bar"><Brand /><button className="icon-button" onClick={() => setOpen(true)} aria-label="Open navigation" aria-expanded={open}><Menu /></button></header>
      {open && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <aside className={`app-sidebar ${open ? "is-open" : ""}`} aria-label="Application navigation">
        <div className="sidebar-head"><Brand /><button ref={closeRef} className="icon-button sidebar-close" onClick={() => setOpen(false)} aria-label="Close navigation"><X /></button></div>
        <Link className="record-button" href="/entries/new"><Plus aria-hidden="true" />Record work</Link>
        <nav className="side-nav">
          {items.map(([label, href, Icon]) => {
            const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
            return <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}><Icon aria-hidden="true" /><span>{label}</span></Link>;
          })}
        </nav>
        <div className="preview-note"><ShieldCheck aria-hidden="true" /><div><strong>Open preview</strong><span>Records stay in this browser. Export backups regularly.</span></div></div>
      </aside>
      <main className="app-main" id="main-content">
        <header className="page-head"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1></div>{actions && <div className="page-actions">{actions}</div>}</header>
        {children}
      </main>
    </div>
  );
}
