"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Plus, LayoutDashboard, Star, FileText, Library, Settings, ChevronsLeft, ChevronsRight, LogOut, FolderKanban } from "lucide-react";
import { Logo } from "./ui";
import { cx } from "@/lib/util";

const NAV = [
  { href: "/", label: "New Pitch", icon: Plus },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/opportunities", label: "My Opportunities", icon: FolderKanban },
  { href: "/saved", label: "Saved Companies", icon: Star },
  { href: "/drafts", label: "Drafts", icon: FileText },
  { href: "/knowledge", label: "Knowledge Base", icon: Library },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ user }: { user: { name: string; email: string; demo: boolean } }) {
  const path = usePathname(); const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => { try { setCollapsed(localStorage.getItem("pp_sidebar") === "1"); } catch {} }, []);
  const toggle = () => { setCollapsed((c) => { try { localStorage.setItem("pp_sidebar", c ? "0" : "1"); } catch {} return !c; }); };
  const signOut = async () => {
    if (user.demo) await fetch("/api/auth/demo", { method: "DELETE" });
    else { const { supabaseBrowser } = await import("@/lib/supabase/client"); await supabaseBrowser().auth.signOut(); await fetch("/api/auth/demo", { method: "DELETE" }); }
    router.push("/login"); router.refresh();
  };
  return (
    <aside className={cx("glass sticky top-3 m-3 flex h-[calc(100vh-24px)] shrink-0 flex-col p-3 transition-all", collapsed ? "w-[68px]" : "w-[236px]")}>
      <div className="flex items-center justify-between px-1.5 py-1.5">
        <Link href="/"><Logo small={collapsed} /></Link>
        {!collapsed && <button onClick={toggle} className="rounded-lg p-1 text-ink-muted hover:bg-white" aria-label="Collapse sidebar"><ChevronsLeft className="h-4 w-4" /></button>}
      </div>
      {collapsed && <button onClick={toggle} className="mx-auto mt-1 rounded-lg p-1 text-ink-muted hover:bg-white" aria-label="Expand sidebar"><ChevronsRight className="h-4 w-4" /></button>}
      <nav className="mt-4 flex flex-col gap-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} href={href} title={label}
              className={cx("flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition", active ? "bg-navy-900 text-white shadow-glass" : "text-ink hover:bg-white/80", href === "/" && !active && "text-accent font-medium")}>
              <Icon className="h-[18px] w-[18px] shrink-0" />{!collapsed && label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto rounded-xl bg-white/60 p-2.5">
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent">{user.name.slice(0, 1).toUpperCase()}</div>
          {!collapsed && <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{user.name}</div><div className="truncate text-[11px] text-ink-muted">{user.demo ? "Local demo account" : user.email}</div></div>}
          {!collapsed && <button onClick={signOut} title="Sign out" className="rounded-lg p-1 text-ink-muted hover:bg-white"><LogOut className="h-4 w-4" /></button>}
        </div>
      </div>
    </aside>
  );
}
