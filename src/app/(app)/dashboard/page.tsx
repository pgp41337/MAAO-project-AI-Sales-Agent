"use client";
import Link from "next/link";
import { Building2, Activity, CheckCircle2, Mail, Send, Plus } from "lucide-react";
import { useOpps } from "@/components/OppList";
import { Spinner } from "@/components/ui";
import { STATUS_LABEL, type Status } from "@/lib/types";
import { productById } from "@/lib/kb";
import { fmtDate } from "@/lib/util";

export default function Dashboard() {
  const { rows } = useOpps();
  if (!rows) return <div className="flex justify-center py-20"><Spinner className="h-6 w-6 text-accent" /></div>;
  const active = rows.filter((r) => !["sent"].includes(r.status));
  const tiles = [
    { label: "Researched companies", v: rows.length, icon: Building2 },
    { label: "Active opportunities", v: active.length, icon: Activity },
    { label: "Approved product recommendations", v: rows.reduce((a, r) => a + r.approvedFits, 0), icon: CheckCircle2 },
    { label: "Outreach drafts", v: rows.reduce((a, r) => a + r.emails.length, 0), icon: Mail },
    { label: "Emails sent (Gmail)", v: rows.reduce((a, r) => a + r.emails.filter((e) => e.sent).length, 0), icon: Send },
  ];
  const byStatus = (Object.keys(STATUS_LABEL) as Status[]).map((s) => ({ s, n: rows.filter((r) => r.status === s).length })).filter((x) => x.n);
  const prodCount = new Map<string, number>(); rows.forEach((r) => r.products.forEach((p) => prodCount.set(p, (prodCount.get(p) || 0) + 1)));
  const topProducts = [...prodCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  return (
    <div className="mx-auto max-w-[1100px] space-y-5">
      <div className="flex items-end justify-between"><div><h1 className="h1">Dashboard</h1><p className="muted mt-1">Your pipeline of researched accounts.</p></div><Link href="/" className="btn-primary"><Plus className="h-4 w-4" />New pitch</Link></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{tiles.map(({ label, v, icon: Icon }) => <div key={label} className="glass p-4"><Icon className="h-4 w-4 text-accent" /><div className="mt-3 text-[28px] font-semibold text-navy-900">{v}</div><div className="text-xs text-ink-muted">{label}</div></div>)}</div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="glass p-5 lg:col-span-2"><h2 className="h2 text-[15px]">Recent opportunities</h2>
          <div className="mt-3 divide-y divide-slate-100">{rows.slice(0, 6).map((r) => <Link key={r.id} href={`/opportunities/${r.id}`} className="flex items-center gap-3 py-2.5 text-sm hover:text-accent"><span className="flex-1 truncate">{r.name}</span><span className="chip bg-navy-900/5 text-navy-900">{STATUS_LABEL[r.status]}</span><span className="w-24 text-right text-xs text-ink-muted">{fmtDate(r.updatedAt)}</span></Link>)}{!rows.length && <p className="muted py-6">Nothing yet — research your first company.</p>}</div></section>
        <section className="glass p-5"><h2 className="h2 text-[15px]">Pipeline by stage</h2>
          <div className="mt-3 space-y-2">{byStatus.map(({ s, n }) => <div key={s}><div className="flex justify-between text-xs"><span>{STATUS_LABEL[s]}</span><span>{n}</span></div><div className="mt-1 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-accent" style={{ width: `${(n / rows.length) * 100}%` }} /></div></div>)}{!byStatus.length && <p className="muted">No data</p>}</div>
          <h2 className="h2 mt-6 text-[15px]">Most recommended</h2>
          <ul className="mt-2 space-y-1 text-sm">{topProducts.map(([p, n]) => <li key={p} className="flex justify-between"><span>{productById(p)?.name}</span><span className="text-ink-muted">{n}</span></li>)}</ul></section>
      </div>
    </div>
  );
}
