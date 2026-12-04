"use client";
import { useMemo, useState } from "react";
import { Plus, Trash2, Pencil, ShieldCheck, Download, AlertTriangle, Star, ChevronDown, BookOpen, CheckCircle2, Undo2 } from "lucide-react";
import { ConfidenceBadge, Modal, PortfolioBadge, SourceLink, Spinner, api, useToast } from "../ui";
import { useWs } from "./context";
import { PRODUCTS, DOMAINS, caseById, casesForProduct, productById, bestCase } from "@/lib/kb";
import { csvProducts, pdfRecommendations } from "@/lib/exports";
import type { Confidence, Fit, Opportunity } from "@/lib/types";
import { cx, uid } from "@/lib/util";
import { withOpp } from "@/lib/localStore";
import { TracePanel } from "../TracePanel";

export function ProductsStage() {
  const { o, update, act, busy, go } = useWs(); const toast = useToast();
  const [fPort, setFPort] = useState("all"); const [fDom, setFDom] = useState("all"); const [fConf, setFConf] = useState("all");
  const [adding, setAdding] = useState(false); const [confEdit, setConfEdit] = useState<{ fit: Fit; to: Confidence; reason: string } | null>(null);

  const list = useMemo(() => o.fits.filter((f) => { const p = productById(f.productId)!;
    return (fPort === "all" || p.portfolio === fPort) && (fDom === "all" || p.domains.includes(fDom as never)) && (fConf === "all" || f.confidence === fConf); }), [o.fits, fPort, fDom, fConf]);
  const selected = o.fits.filter((f) => f.selected);
  const lowSel = selected.filter((f) => f.confidence === "low");
  const setFit = (id: string, fn: (f: Fit) => void, detail?: string) => update((x) => { const f = x.fits.find((y) => y.id === id)!; fn(f); return x; }, detail ? { type: "edit", detail } : undefined);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {[["Portfolio", fPort, setFPort, ["all", "Synopsys", "Ansys"]], ["Domain", fDom, setFDom, ["all", ...DOMAINS]], ["Confidence", fConf, setFConf, ["all", "high", "medium", "low"]]].map(([label, v, set, opts]) => (
          <label key={label as string} className="glass flex items-center gap-2 px-3 py-1.5 text-sm"><span className="text-ink-muted">{label as string}</span>
            <select value={v as string} onChange={(e) => (set as (s: string) => void)(e.target.value)} className="bg-transparent outline-none">{(opts as string[]).map((x) => <option key={x} value={x}>{x === "all" ? "All" : x}</option>)}</select></label>
        ))}
        <div className="ml-auto flex flex-wrap gap-2">
          <button className="btn-ghost btn-sm" onClick={() => setAdding(true)}><Plus className="h-3.5 w-3.5" />Add from catalogue</button>
          <button className="btn-ghost btn-sm" onClick={() => pdfRecommendations(o)}><Download className="h-3.5 w-3.5" />Report PDF</button>
          <button className="btn-ghost btn-sm" onClick={() => csvProducts(o, true)}><Download className="h-3.5 w-3.5" />Selected CSV</button>
          <button className="btn-ghost btn-sm" onClick={() => csvProducts(o, false)}><Download className="h-3.5 w-3.5" />Evidence CSV</button>
        </div>
      </div>
      {o.mode === "expansion" && <p className="muted">Expansion mode — excluding products already in use: {o.existingProducts.map((id) => productById(id)?.name).join(", ")}.</p>}
      {(o.fitTrace?.length || o.fitNote) && <details className="glass p-4"><summary className="cursor-pointer text-sm font-medium text-navy-900">How the technical fit agent decided{o.fitNote ? ` — ${o.fitNote}` : ""}</summary><div className="mt-3"><TracePanel trace={o.fitTrace} /></div></details>}
      {!list.length && <div className="glass p-8 text-center muted">No recommendations match these filters{o.fits.length ? "" : " — evidence may be too thin. Add a product manually or re-run research"}.</div>}

      <div className="grid gap-4 xl:grid-cols-2">
        {list.map((f) => <FitCard key={f.id} f={f} o={o} setFit={setFit} onConf={(to) => setConfEdit({ fit: f, to, reason: "" })}
          onRemove={() => update((x) => { x.fits = x.fits.filter((y) => y.id !== f.id); return x; }, { type: "edit", detail: `Removed ${productById(f.productId)?.name}` })}
          onRate={async (rating, comment) => { try { await api("/api/feedback", { body: withOpp(o.id, { opportunityId: o.id, productId: f.productId, rating, comment }, o) }); setFit(f.id, (y) => { y.rating = rating; y.feedback = comment; }); toast("Feedback saved"); } catch (e) { toast((e as Error).message, "err"); } }} />)}
      </div>

      <div className="glass-strong sticky bottom-3 flex flex-wrap items-center gap-3 p-4">
        <ShieldCheck className="h-5 w-5 text-accent" />
        <div className="min-w-0 flex-1 text-sm">
          <div className="font-medium text-navy-900">Gate 1 · Approve product selection</div>
          <div className="text-ink-muted">{selected.length} selected: {selected.map((f) => productById(f.productId)?.name).join(", ") || "none"}. Only approved products reach personas, emails and the pitch.</div>
          {lowSel.length > 0 && <div className="mt-1 flex items-center gap-1 text-amber-700"><AlertTriangle className="h-3.5 w-3.5" />{lowSel.length} low-confidence product(s) selected — keep only if you have validated the opportunity.</div>}
        </div>
        {o.gate1.approved
          ? <><span className="chip bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"><CheckCircle2 className="h-3 w-3" />Approved</span>
              <button className="btn-ghost btn-sm" onClick={() => act("approve", { gate: 1, approve: false }, "Approval withdrawn")}><Undo2 className="h-3.5 w-3.5" />Revise</button>
              <button className="btn-primary" onClick={() => go("personas")}>Continue to personas</button></>
          : <button className="btn-accent h-11" disabled={!selected.length || !!busy} onClick={async () => { const r = await act("approve", { gate: 1 }, "Product selection approved"); if (r) go("personas"); }}>{busy === "approve" ? <Spinner /> : <ShieldCheck className="h-4 w-4" />}Approve Product Selection</button>}
      </div>

      <AddModal open={adding} onClose={() => setAdding(false)} o={o} onAdd={(fit) => { update((x) => { x.fits.push(fit); return x; }, { type: "edit", detail: `Manually added ${productById(fit.productId)?.name}` }); setAdding(false); }} />
      <Modal open={!!confEdit} onClose={() => setConfEdit(null)} title="Change confidence"
        footer={<><button className="btn-ghost" onClick={() => setConfEdit(null)}>Cancel</button><button className="btn-primary" disabled={!confEdit?.reason.trim()} onClick={() => {
          const c = confEdit!; setFit(c.fit.id, (y) => { y.history.push({ from: y.confidence, to: c.to, reason: c.reason, at: new Date().toISOString() }); y.confidence = c.to; }, `Confidence for ${productById(c.fit.productId)?.name}: ${c.fit.confidence} → ${c.to} (${c.reason})`); setConfEdit(null); }}>Save change</button></>}>
        <p className="text-sm">From <b>{confEdit?.fit.confidence}</b> to <b>{confEdit?.to}</b>. The reason is stored in the audit trail.</p>
        <textarea className="textarea mt-3" rows={3} placeholder="Why are you changing this? (required)" value={confEdit?.reason || ""} onChange={(e) => setConfEdit((c) => c && { ...c, reason: e.target.value })} />
      </Modal>
    </div>
  );
}

function FitCard({ f, o, setFit, onConf, onRemove, onRate }: { f: Fit; o: Opportunity; setFit: (id: string, fn: (f: Fit) => void, d?: string) => void; onConf: (c: Confidence) => void; onRemove: () => void; onRate: (r: number, c: string) => void }) {
  const p = productById(f.productId)!; const cs = caseById(f.caseStudyId);
  const [edit, setEdit] = useState(false); const [open, setOpen] = useState(false); const [rating, setRating] = useState(f.rating || 0); const [fb, setFb] = useState(f.feedback || "");
  return (
    <article className={cx("glass flex flex-col p-5 transition", f.selected ? "ring-2 ring-accent/40" : "opacity-75")}>
      <div className="flex items-start gap-3">
        <input type="checkbox" checked={f.selected} aria-label={`Select ${p.name}`} className="mt-1.5 h-4 w-4 accent-[#3b5bfd]" onChange={() => setFit(f.id, (y) => { y.selected = !y.selected; }, `${f.selected ? "Unselected" : "Selected"} ${p.name}`)} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h3 className="text-[17px] font-semibold text-navy-900">{p.name}</h3><PortfolioBadge p={p.portfolio} />{f.origin === "manual" && <span className="chip bg-slate-100 text-slate-600">Added by seller</span>}</div>
          <div className="text-xs text-ink-muted">{p.category} · {p.domains.join(", ")}</div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <ConfidenceBadge c={f.confidence} />
          <select aria-label="Change confidence" value="" onChange={(e) => e.target.value && onConf(e.target.value as Confidence)} className="bg-transparent text-[11px] text-ink-muted outline-none"><option value="">Change…</option>{(["high", "medium", "low"] as const).filter((c) => c !== f.confidence).map((c) => <option key={c} value={c}>{c}</option>)}</select>
        </div>
      </div>
      <p className="mt-3 text-sm text-ink-muted">{p.description}</p>
      <div className="mt-3 space-y-3 text-sm">
        <div><div className="label">Engineering challenge</div>{edit ? <textarea className="textarea mt-1" rows={2} value={f.challenge} onChange={(e) => setFit(f.id, (y) => { y.challenge = e.target.value; })} /> : <p>{f.challenge}</p>}</div>
        <div><div className="label">Why this product, for this company</div>{edit ? <textarea className="textarea mt-1" rows={3} value={f.why} onChange={(e) => setFit(f.id, (y) => { y.why = e.target.value; })} /> : <p>{f.why}</p>}</div>
        <div><div className="label">Company-specific evidence</div><p>{f.evidence}</p><SourceLink url={f.evidenceUrl} /></div>
        <div className="rounded-xl bg-white/70 p-3 ring-1 ring-slate-100">
          <div className="label flex items-center gap-1"><BookOpen className="h-3 w-3" />Customer proof</div>
          {cs ? <><p className="mt-0.5"><b>{cs.customer}</b> <span className="text-ink-muted">({cs.industry})</span> — {cs.challenge}</p><p className="mt-1 text-emerald-800">Outcome: {cs.outcome}</p><SourceLink url={cs.sourceUrl} title={cs.kind} /></> : <p className="text-ink-muted">No matching published case study in the knowledge base.</p>}
          {casesForProduct(p.id).length > 1 && <select className="mt-2 w-full bg-transparent text-xs text-ink-muted outline-none" value={f.caseStudyId || ""} onChange={(e) => setFit(f.id, (y) => { y.caseStudyId = e.target.value || undefined; }, `Case study for ${p.name} changed`)}>{casesForProduct(p.id).map((c) => <option key={c.id} value={c.id}>Use: {c.customer} ({c.industry})</option>)}</select>}
        </div>
        <p className="text-xs text-ink-muted">Confidence rationale: {f.confidenceReason}{f.history.length > 0 && ` · ${f.history.length} manual change(s): ${f.history.map((h) => `${h.from}→${h.to} “${h.reason}”`).join("; ")}`}</p>
      </div>
      <button onClick={() => setOpen((x) => !x)} className="mt-3 flex items-center gap-1 text-xs text-ink-muted hover:text-ink"><ChevronDown className={cx("h-3.5 w-3.5 transition", open && "rotate-180")} />Notes & feedback</button>
      {open && <div className="mt-2 space-y-2">
        <textarea className="textarea text-sm" rows={2} placeholder="Personal notes" value={f.notes} onChange={(e) => setFit(f.id, (y) => { y.notes = e.target.value; })} />
        <div className="flex flex-wrap items-center gap-2"><span className="label">Rate this recommendation</span>{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setRating(n)} aria-label={`${n} stars`}><Star className={cx("h-4 w-4", n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300")} /></button>)}</div>
        <div className="flex gap-2"><input className="input h-9 text-sm" placeholder="What was right or wrong?" value={fb} onChange={(e) => setFb(e.target.value)} /><button className="btn-ghost btn-sm h-9" disabled={!rating} onClick={() => onRate(rating, fb)}>Submit</button></div>
      </div>}
      <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
        <button className="btn-ghost btn-sm" onClick={() => setEdit((e) => !e)}><Pencil className="h-3.5 w-3.5" />{edit ? "Done" : "Edit"}</button>
        <a className="btn-ghost btn-sm" href={p.sourceUrl} target="_blank" rel="noreferrer">Product page</a>
        <button className="btn-ghost btn-sm ml-auto text-rose-600" onClick={onRemove}><Trash2 className="h-3.5 w-3.5" />Remove</button>
      </div>
    </article>
  );
}

function AddModal({ open, onClose, o, onAdd }: { open: boolean; onClose: () => void; o: Opportunity; onAdd: (f: Fit) => void }) {
  const [pid, setPid] = useState(""); const [chId, setChId] = useState("");
  const avail = PRODUCTS.filter((p) => !o.fits.some((f) => f.productId === p.id) && !(o.mode === "expansion" && o.existingProducts.includes(p.id)));
  const chs = o.research?.challenges || [];
  const add = () => { const p = productById(pid)!; const ch = chs.find((c) => c.id === chId); const cs = bestCase(pid, o.research?.overview.industry || "");
    onAdd({ id: uid("f_"), productId: pid, challengeId: ch?.id, challenge: ch?.title || "Seller-identified opportunity", why: `${p.name}: ${p.solves.join(", ")}.`, evidence: ch?.evidence || "Added manually by the seller.", evidenceUrl: ch?.sourceUrl,
      caseStudyId: cs?.id, confidence: ch?.sourceUrl && cs ? "medium" : "low", confidenceReason: "Added manually by the seller; review evidence.", selected: true, notes: "", origin: "manual", history: [] }); setPid(""); setChId(""); };
  return (
    <Modal open={open} onClose={onClose} title="Add product from approved catalogue" footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={!pid} onClick={add}>Add product</button></>}>
      <label className="label">Product</label>
      <select className="input mt-1" value={pid} onChange={(e) => setPid(e.target.value)}><option value="">Choose…</option>{(["Ansys", "Synopsys"] as const).map((pf) => <optgroup key={pf} label={pf}>{avail.filter((p) => p.portfolio === pf).map((p) => <option key={p.id} value={p.id}>{p.name} — {p.category}</option>)}</optgroup>)}</select>
      <label className="label mt-4 block">Challenge it addresses</label>
      <select className="input mt-1" value={chId} onChange={(e) => setChId(e.target.value)}><option value="">Seller-identified (no research link)</option>{chs.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
      {pid && <p className="mt-3 text-sm text-ink-muted">{productById(pid)!.description}</p>}
    </Modal>
  );
}
