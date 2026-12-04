"use client";
import { useEffect, useState } from "react";
import { Presentation, ArrowUp, ArrowDown, Trash2, Plus, RefreshCw, Download, ShieldCheck, CheckCircle2, Undo2, Mail, Send, FileDown, Pencil, AlertTriangle } from "lucide-react";
import { Card, Empty, Modal, Spinner, api, useToast } from "../ui";
import { useWs } from "./context";
import { productById, caseById } from "@/lib/kb";
import { outline, pdfDeck, pptxDeck, pdfResearch, pdfRecommendations, pdfPackage, jsonPackage, emailFile } from "@/lib/exports";
import { unapprovedMentions } from "@/lib/guardrails";
import type { Opportunity } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/types";
import { cx, uid } from "@/lib/util";
import { withOpp } from "@/lib/localStore";

export function PitchStage() {
  const { o, update, act, busy } = useWs();
  const [opts, setOpts] = useState({ productIds: o.deck?.productIds || o.gate1.productIds, personaId: o.deck?.personaId || o.personas.find((p) => p.selected)?.id || "",
    objective: o.deck?.objective || "Secure a technical discovery meeting", count: o.deck?.count || 5, tone: o.deck?.tone || "consultative", instructions: o.deck?.instructions || "" });
  const d = o.deck;
  const setS = (fn: (x: Opportunity) => void, detail?: string) => update((x) => { fn(x); x.gate2 = { approved: false }; return x; }, detail ? { type: "edit", detail } : undefined);
  const bad = d ? unapprovedMentions(JSON.stringify(d.slides), o.gate1.productIds) : [];
  return (
    <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
      <Card title="Presentation settings">
        <div className="space-y-3 text-sm">
          <div><div className="label mb-1">Products to include</div><div className="flex flex-wrap gap-1.5">{o.gate1.productIds.map((id) => { const on = opts.productIds.includes(id); return <button key={id} onClick={() => setOpts((s) => ({ ...s, productIds: on ? s.productIds.filter((x) => x !== id) : [...s.productIds, id] }))} className={cx("chip py-1 ring-1", on ? "bg-navy-900 text-white ring-navy-900" : "bg-white ring-slate-200")}>{productById(id)?.name}</button>; })}</div></div>
          <label className="block"><span className="label">Target persona</span><select className="input mt-1 h-10" value={opts.personaId} onChange={(e) => setOpts((s) => ({ ...s, personaId: e.target.value }))}><option value="">General engineering leadership</option>{o.personas.map((p) => <option key={p.id} value={p.id}>{p.person?.name ? `${p.person.name} — ` : ""}{p.role}</option>)}</select></label>
          <label className="block"><span className="label">Objective</span><input className="input mt-1 h-10" value={opts.objective} onChange={(e) => setOpts((s) => ({ ...s, objective: e.target.value }))} /></label>
          <div className="grid grid-cols-2 gap-2">
            <label><span className="label">Slides</span><input type="number" min={1} max={12} className="input mt-1 h-10" value={opts.count} onChange={(e) => setOpts((s) => ({ ...s, count: Number(e.target.value) }))} /></label>
            <label><span className="label">Tone</span><select className="input mt-1 h-10" value={opts.tone} onChange={(e) => setOpts((s) => ({ ...s, tone: e.target.value }))}>{["consultative", "executive", "technical", "concise"].map((t) => <option key={t}>{t}</option>)}</select></label>
          </div>
          <label className="block"><span className="label">Additional instructions</span><textarea rows={3} className="textarea mt-1 text-sm" value={opts.instructions} onChange={(e) => setOpts((s) => ({ ...s, instructions: e.target.value }))} placeholder="Optional" /></label>
          <button className="btn-primary w-full" disabled={!opts.productIds.length || !!busy} onClick={() => act("slides", opts, "Pitch generated")}>{busy === "slides" ? <Spinner /> : <Presentation className="h-4 w-4" />}{d ? "Regenerate deck" : "Generate pitch"}</button>
        </div>
      </Card>
      {!d ? <Empty icon={<Presentation className="h-8 w-8 text-accent" />} title="No pitch yet" text="Default: 5 slides — business, challenge, solution, customer proof, value and next steps. Only approved products and cited facts are used." /> : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-ink-muted">{d.engine}</span>
            <div className="ml-auto flex flex-wrap gap-2">
              <button className="btn-ghost btn-sm" onClick={() => pdfDeck(o)}><Download className="h-3.5 w-3.5" />PDF</button>
              <button className="btn-ghost btn-sm" onClick={() => pptxDeck(o)}><Download className="h-3.5 w-3.5" />PowerPoint</button>
              <button className="btn-ghost btn-sm" onClick={() => outline(o)}><Download className="h-3.5 w-3.5" />Outline (.md)</button>
            </div>
          </div>
          {bad.length > 0 && <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200"><AlertTriangle className="h-4 w-4" />Slides mention unapproved products ({bad.map((id) => productById(id)?.name).join(", ")}). Regenerate or edit.</div>}
          {d.slides.map((s, i) => (
            <div key={s.id} className="glass p-4">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-navy-900 text-xs font-semibold text-white">{i + 1}</span>
                <input value={s.title} onChange={(e) => setS((x) => { x.deck!.slides[i].title = e.target.value; })} className="min-w-0 flex-1 bg-transparent text-[16px] font-semibold text-navy-900 outline-none" aria-label="Slide title" />
                <button className="rounded-lg p-1.5 hover:bg-white disabled:opacity-30" disabled={i === 0} aria-label="Move up" onClick={() => setS((x) => { const a = x.deck!.slides; [a[i - 1], a[i]] = [a[i], a[i - 1]]; }, `Moved slide ${i + 1} up`)}><ArrowUp className="h-4 w-4" /></button>
                <button className="rounded-lg p-1.5 hover:bg-white disabled:opacity-30" disabled={i === d.slides.length - 1} aria-label="Move down" onClick={() => setS((x) => { const a = x.deck!.slides; [a[i + 1], a[i]] = [a[i], a[i + 1]]; }, `Moved slide ${i + 1} down`)}><ArrowDown className="h-4 w-4" /></button>
                <button className="rounded-lg p-1.5 hover:bg-white" aria-label="Regenerate slide" disabled={!!busy} onClick={() => act("slides", { ...opts, index: i }, `Slide ${i + 1} regenerated`)}><RefreshCw className="h-4 w-4" /></button>
                <button className="rounded-lg p-1.5 text-rose-600 hover:bg-white" aria-label="Delete slide" onClick={() => setS((x) => { x.deck!.slides.splice(i, 1); }, `Deleted slide ${i + 1}`)}><Trash2 className="h-4 w-4" /></button>
              </div>
              <textarea rows={Math.max(3, s.bullets.length + 1)} className="textarea mt-2 text-sm" value={s.bullets.join("\n")} onChange={(e) => setS((x) => { x.deck!.slides[i].bullets = e.target.value.split("\n"); })} aria-label="Slide bullets, one per line" />
              <input className="input mt-2 h-9 text-xs" placeholder="Speaker notes" value={s.notes} onChange={(e) => setS((x) => { x.deck!.slides[i].notes = e.target.value; })} />
            </div>
          ))}
          <button className="btn-ghost w-full" onClick={() => setS((x) => { x.deck!.slides.push({ id: uid("s_"), title: "New slide", bullets: [""], notes: "" }); }, "Added slide")}><Plus className="h-4 w-4" />Add slide</button>
          <p className="text-xs text-ink-muted">Customer results come only from published case studies; value statements without a source are labelled illustrative.</p>
        </div>
      )}
    </div>
  );
}

export function ReviewStage() {
  const { o, act, update, busy, go } = useWs(); const toast = useToast();
  const [status, setStatus] = useState<{ gmailConnected: boolean; sendEnabled: boolean; gmail: string } | null>(null);
  const [to, setTo] = useState<Record<string, string>>({}); const [confirm, setConfirm] = useState<string | null>(null); const [g, setG] = useState("");
  useEffect(() => { api<NonNullable<typeof status>>("/api/status").then(setStatus).catch(() => setStatus({ gmailConnected: false, sendEnabled: false, gmail: "unavailable" })); }, []);
  const fits = o.fits.filter((f) => o.gate1.productIds.includes(f.productId));
  const gmail = async (pid: string, action: "draft" | "send") => {
    setG(pid + action);
    try { const r = await api<Opportunity>("/api/gmail", { body: withOpp(o.id, { opportunityId: o.id, personaId: pid, to: to[pid] || "", action, confirm: action === "send" }, o) });
      update(() => r); toast(action === "draft" ? "Gmail draft created — confirmed by the Gmail API" : "Email sent — confirmed by the Gmail API"); }
    catch (e) { toast((e as Error).message, "err"); } finally { setG(""); setConfirm(null); }
  };
  const Sec = ({ title, stage, children }: { title: string; stage: string; children: React.ReactNode }) => (
    <Card title={title} action={<button className="btn-ghost btn-sm" onClick={() => go(stage)}><Pencil className="h-3.5 w-3.5" />Edit</button>}>{children}</Card>);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Sec title="Company research" stage="research"><p className="text-sm">{o.research?.overview.description}</p><p className="mt-2 text-xs text-ink-muted">{o.research?.sources.length} sources · {o.research?.provenance === "demo" ? "demonstration data" : "live research"}</p></Sec>
        <Sec title="Selected engineering challenges" stage="research"><ul className="space-y-1 text-sm">{o.research?.challenges.filter((c) => c.selected).map((c) => <li key={c.id}>• {c.title} <span className="text-xs text-ink-muted">({c.certainty})</span></li>)}</ul></Sec>
        <Sec title="Approved products & evidence" stage="products"><ul className="space-y-2 text-sm">{fits.map((f) => <li key={f.id}><b>{productById(f.productId)?.name}</b> <span className="text-xs text-ink-muted">· {f.confidence}</span><div className="text-xs text-ink-muted">{f.challenge}{caseById(f.caseStudyId) ? ` · Proof: ${caseById(f.caseStudyId)!.customer}` : ""}</div></li>)}</ul></Sec>
        <Sec title="Personas" stage="personas"><ul className="space-y-1 text-sm">{o.personas.filter((p) => p.selected).map((p) => <li key={p.id}>• {p.person?.name ? `${p.person.name}, ` : ""}{p.role}</li>)}</ul></Sec>
        <Sec title={`Email drafts (${Object.keys(o.emails).length})`} stage="outreach"><ul className="space-y-1 text-sm">{Object.entries(o.emails).map(([pid, e]) => <li key={pid}>• <b>{o.personas.find((p) => p.id === pid)?.role}</b>: {e.subject}</li>)}{!Object.keys(o.emails).length && <li className="text-ink-muted">No emails yet</li>}</ul></Sec>
        <Sec title="Sales pitch" stage="pitch">{o.deck ? <ol className="space-y-1 text-sm">{o.deck.slides.map((s, i) => <li key={s.id}>{i + 1}. {s.title}</li>)}</ol> : <p className="muted">No pitch yet (optional).</p>}</Sec>
      </div>

      <div className="glass-strong p-5">
        <div className="flex flex-wrap items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-accent" />
          <div className="flex-1"><div className="font-medium text-navy-900">Gate 2 · Approve outreach</div><div className="text-sm text-ink-muted">Nothing leaves PitchPilot without this approval. Sending always needs a second explicit confirmation. Status: {STATUS_LABEL[o.status]}.</div></div>
          {o.gate2.approved
            ? <><span className="chip bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"><CheckCircle2 className="h-3 w-3" />Approved</span><button className="btn-ghost btn-sm" onClick={() => act("approve", { gate: 2, approve: false }, "Approval withdrawn")}><Undo2 className="h-3.5 w-3.5" />Withdraw</button></>
            : <button className="btn-accent h-11" disabled={!!busy || !Object.keys(o.emails).length} onClick={() => act("approve", { gate: 2 }, "Outreach approved")}>{busy ? <Spinner /> : <ShieldCheck className="h-4 w-4" />}Approve Outreach</button>}
        </div>
      </div>

      {o.gate2.approved && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Send via Gmail">
            {!status?.gmailConnected && <p className="mb-3 rounded-xl bg-slate-50 p-3 text-xs text-ink-muted">Gmail is {status?.gmail === "unavailable" ? "not configured in this deployment (local demo)" : "not connected — sign out and sign in again with Google to grant Gmail access"}. You can still copy or download each email.</p>}
            <div className="space-y-3">{Object.entries(o.emails).map(([pid, e]) => (
              <div key={pid} className="rounded-xl bg-white/70 p-3 ring-1 ring-slate-100">
                <div className="text-sm font-medium">{o.personas.find((p) => p.id === pid)?.role} <span className="text-xs text-ink-muted">· {e.subject}</span></div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <input type="email" className="input h-9 min-w-[200px] flex-1 text-sm" placeholder="Recipient email (entered by you)" value={to[pid] || ""} onChange={(x) => setTo((s) => ({ ...s, [pid]: x.target.value }))} />
                  <button className="btn-ghost btn-sm h-9" disabled={!status?.gmailConnected || !!g} onClick={() => gmail(pid, "draft")}>{g === pid + "draft" ? <Spinner /> : <Mail className="h-3.5 w-3.5" />}Create Gmail draft</button>
                  {status?.sendEnabled && <button className="btn-primary btn-sm h-9" disabled={!status?.gmailConnected || !to[pid] || !!g} onClick={() => setConfirm(pid)}><Send className="h-3.5 w-3.5" />Send…</button>}
                  <button className="btn-ghost btn-sm h-9" onClick={() => emailFile(o, pid)}><FileDown className="h-3.5 w-3.5" />.eml</button>
                </div>
                <div className="mt-1 text-xs">{e.sentAt ? <span className="text-emerald-700">Sent {new Date(e.sentAt).toLocaleString()}</span> : e.gmailDraftId ? <span className="text-emerald-700">Gmail draft created (id {e.gmailDraftId})</span> : null}</div>
              </div>))}</div>
          </Card>
          <Card title="Downloads & next steps">
            <div className="grid gap-2 sm:grid-cols-2">
              <button className="btn-ghost justify-start" onClick={() => pdfResearch(o)}><Download className="h-4 w-4" />Research report</button>
              <button className="btn-ghost justify-start" onClick={() => pdfRecommendations(o)}><Download className="h-4 w-4" />Product recommendations</button>
              <button className="btn-ghost justify-start" disabled={!o.deck} onClick={() => pptxDeck(o)}><Download className="h-4 w-4" />Pitch (.pptx)</button>
              <button className="btn-ghost justify-start" disabled={!o.deck} onClick={() => pdfDeck(o)}><Download className="h-4 w-4" />Pitch (PDF)</button>
              <button className="btn-ghost justify-start" onClick={() => pdfPackage(o)}><Download className="h-4 w-4" />Full package (PDF)</button>
              <button className="btn-ghost justify-start" onClick={() => jsonPackage(o)}><Download className="h-4 w-4" />Full package (JSON)</button>
            </div>
            <button className="btn-ghost mt-3 w-full" onClick={() => update((x) => { x.status = "follow_up"; return x; }, { type: "status", detail: "Marked follow-up required" })}>Mark follow-up required</button>
            <p className="mt-2 text-xs text-ink-muted">The opportunity is saved automatically; all assets stay editable.</p>
          </Card>
        </div>
      )}
      <Modal open={!!confirm} onClose={() => setConfirm(null)} title="Send this email now?"
        footer={<><button className="btn-ghost" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" disabled={!!g} onClick={() => gmail(confirm!, "send")}>{g ? <Spinner /> : <Send className="h-4 w-4" />}Yes, send to {to[confirm || ""]}</button></>}>
        {confirm && <div className="text-sm"><p>This sends from your Gmail account immediately. It cannot be undone.</p><div className="mt-3 rounded-xl bg-white p-3 ring-1 ring-slate-100"><b>{o.emails[confirm].subject}</b><pre className="mt-2 whitespace-pre-wrap font-sans text-sm">{o.emails[confirm].body}</pre></div></div>}
      </Modal>
    </div>
  );
}
