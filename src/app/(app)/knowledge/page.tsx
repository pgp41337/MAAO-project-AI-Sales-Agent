"use client";
import { useState } from "react";
import { PRODUCTS, CASE_STUDIES, productById } from "@/lib/kb";
import { PortfolioBadge, SourceLink } from "@/components/ui";
import { cx } from "@/lib/util";

export default function KB() {
  const [tab, setTab] = useState<"products" | "cases">("products"); const [q, setQ] = useState("");
  const m = (s: string) => s.toLowerCase().includes(q.toLowerCase());
  return (
    <div className="mx-auto max-w-[1100px]">
      <h1 className="h1">Knowledge base</h1>
      <p className="muted mt-1">The approved catalogue. The technical-fit agent can only recommend products listed here, and only cite these published case studies.</p>
      <div className="mt-5 flex flex-wrap gap-2"><div className="glass flex gap-1 p-1">{(["products", "cases"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={cx("rounded-lg px-3 py-1.5 text-sm", tab === t ? "bg-navy-900 text-white" : "text-ink-muted")}>{t === "products" ? `Products (${PRODUCTS.length})` : `Case studies (${CASE_STUDIES.length})`}</button>)}</div>
        <input className="input h-10 max-w-xs" placeholder="Filter…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {tab === "products" ? PRODUCTS.filter((p) => m(p.name + p.description + p.domains.join())).map((p) => (
          <div key={p.id} className="glass p-4"><div className="flex items-center gap-2"><b className="text-navy-900">{p.name}</b><PortfolioBadge p={p.portfolio} /><span className="text-xs text-ink-muted">{p.category}</span></div>
            <p className="mt-1 text-sm">{p.description}</p>
            <dl className="mt-2 grid grid-cols-[90px_1fr] gap-1 text-xs"><dt className="text-ink-muted">Domains</dt><dd>{p.domains.join(", ")}</dd><dt className="text-ink-muted">Solves</dt><dd>{p.solves.join("; ")}</dd><dt className="text-ink-muted">Industries</dt><dd>{p.industries.join(", ")}</dd><dt className="text-ink-muted">Buyers</dt><dd>{p.buyers.join(", ")}</dd></dl>
            <div className="mt-2"><SourceLink url={p.sourceUrl} title="Product page" /></div></div>))
        : CASE_STUDIES.filter((c) => m(c.customer + c.industry + c.challenge)).map((c) => (
          <div key={c.id} className="glass p-4"><div className="flex items-center gap-2"><b className="text-navy-900">{c.customer}</b><span className="text-xs text-ink-muted">{c.industry}</span></div>
            <p className="mt-1 text-sm">{c.challenge}</p><p className="mt-1 text-sm text-emerald-800">{c.outcome}</p>
            <div className="mt-2 flex flex-wrap gap-1">{c.productIds.map((id) => <span key={id} className="chip bg-slate-100">{productById(id)?.name}</span>)}</div>
            <div className="mt-2"><SourceLink url={c.sourceUrl} title={c.kind} /></div></div>))}
      </div>
    </div>
  );
}
