"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, Boxes, Users, Mail, Presentation, ClipboardCheck, Lock, Star, MessageSquare, X, Send, ChevronLeft, Download, History, Check } from "lucide-react";
import { WorkspaceProvider, useWs } from "./context";
import { ResearchStage } from "./ResearchStage";
import { ProductsStage } from "./ProductsStage";
import { PersonasStage, OutreachStage } from "./OutreachStages";
import { PitchStage, ReviewStage } from "./PitchReview";
import { Modal, Spinner } from "../ui";
import { pdfPackage, jsonPackage } from "@/lib/exports";
import type { Opportunity } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/types";
import { cx } from "@/lib/util";

const STAGES = [
  { key: "research", label: "Research", icon: Search },
  { key: "products", label: "Products", icon: Boxes },
  { key: "personas", label: "Personas", icon: Users, gate: 1 },
  { key: "outreach", label: "Outreach", icon: Mail, gate: 1 },
  { key: "pitch", label: "Pitch", icon: Presentation, gate: 1 },
  { key: "review", label: "Review & approve", icon: ClipboardCheck, gate: 1 },
];

export function Workspace({ initial }: { initial: Opportunity }) {
  const [stage, setStage] = useState(initial.fits.length ? "products" : "research");
  useEffect(() => { const h = location.hash.slice(1); if (STAGES.some((s) => s.key === h)) setStage(h); }, []);
  const go = (s: string) => { setStage(s); history.replaceState(null, "", `#${s}`); window.scrollTo({ top: 0, behavior: "smooth" }); };
  return <WorkspaceProvider initial={initial} go={go}><Shell stage={stage} go={go} /></WorkspaceProvider>;
}

function Shell({ stage, go }: { stage: string; go: (s: string) => void }) {
  const { o, update, saving } = useWs();
  const [chat, setChat] = useState(false); const [audit, setAudit] = useState(false);
  const done = (k: string) => ({ research: !!o.research, products: o.gate1.approved, personas: o.personas.some((p) => p.selected), outreach: Object.keys(o.emails).length > 0, pitch: !!o.deck, review: o.gate2.approved } as Record<string, boolean>)[k];
  return (
    <div className="mx-auto max-w-[1280px]">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/opportunities" className="rounded-lg p-1.5 text-ink-muted hover:bg-white" aria-label="Back"><ChevronLeft className="h-5 w-5" /></Link>
        <div className="min-w-0 basis-full flex-1 xl:basis-auto">
          <input value={o.name} onChange={(e) => update((x) => { x.name = e.target.value; return x; })} className="w-full bg-transparent text-[22px] font-semibold tracking-tight text-navy-900 outline-none" aria-label="Opportunity name" />
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
            <span className="chip bg-navy-900/5 text-navy-900">{STATUS_LABEL[o.status]}</span>
            <span className="chip bg-white text-ink-muted ring-1 ring-slate-200">{o.mode === "expansion" ? "Existing account expansion" : "New prospect"}</span>
            {o.research?.provenance === "demo" && <span className="chip bg-amber-50 text-amber-700">Demonstration data</span>}
            <span className="text-ink-muted">{saving ? "Saving…" : "All changes saved"}</span>
          </div>
        </div>
        <button className="btn-ghost btn-sm" onClick={() => update((x) => { x.starred = !x.starred; return x; }, { type: "edit", detail: o.starred ? "Unsaved company" : "Saved company" })}><Star className={cx("h-3.5 w-3.5", o.starred && "fill-amber-400 text-amber-400")} />{o.starred ? "Saved" : "Save company"}</button>
        <button className="btn-ghost btn-sm" onClick={() => setAudit(true)}><History className="h-3.5 w-3.5" />Audit trail</button>
        <button className="btn-ghost btn-sm" onClick={() => pdfPackage(o)} disabled={!o.research}><Download className="h-3.5 w-3.5" />Package PDF</button>
        <button className="btn-ghost btn-sm" onClick={() => jsonPackage(o)}><Download className="h-3.5 w-3.5" />JSON</button>
        <button className="btn-primary btn-sm" onClick={() => setChat(true)} disabled={!o.research}><MessageSquare className="h-3.5 w-3.5" />Ask AI</button>
      </div>

      <nav className="glass mt-5 flex gap-1 overflow-x-auto p-1.5" aria-label="Stages">
        {STAGES.map((s, i) => { const locked = s.gate === 1 && !o.gate1.approved; const Icon = s.icon; return (
          <button key={s.key} disabled={locked} onClick={() => go(s.key)} title={locked ? "Approve products (Gate 1) to unlock" : s.label}
            className={cx("flex h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-sm transition", stage === s.key ? "bg-navy-900 text-white shadow-glass" : locked ? "text-slate-400" : "text-ink hover:bg-white/80")}>
            <span className={cx("grid h-5 w-5 place-items-center rounded-full text-[10px]", stage === s.key ? "bg-white/20" : done(s.key) ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500")}>{done(s.key) && stage !== s.key ? <Check className="h-3 w-3" /> : i + 1}</span>
            <Icon className="h-4 w-4" />{s.label}{locked && <Lock className="h-3 w-3" />}
          </button>); })}
      </nav>

      <div className="mt-5">
        {stage === "research" && <ResearchStage />}
        {stage === "products" && <ProductsStage />}
        {stage === "personas" && <PersonasStage />}
        {stage === "outreach" && <OutreachStage />}
        {stage === "pitch" && <PitchStage />}
        {stage === "review" && <ReviewStage />}
      </div>
      {chat && <Assistant onClose={() => setChat(false)} />}
      <Modal open={audit} onClose={() => setAudit(false)} title="Audit trail" wide>
        <ol className="space-y-2 text-sm">{[...o.audit].reverse().map((a, i) => <li key={i} className="grid grid-cols-[130px_100px_1fr] gap-2 border-b border-slate-100 pb-2"><span className="text-xs text-ink-muted">{new Date(a.at).toLocaleString()}</span><span className="chip h-fit bg-slate-100 text-slate-600">{a.type}</span><span>{a.detail}</span></li>)}</ol>
      </Modal>
    </div>
  );
}

const PROMPTS = ["Why are you recommending the top product?", "What evidence supports these recommendations?", "What other products could solve these challenges?", "What should I say if the customer already uses a competitor?", "Which product should I prioritise?"];

function Assistant({ onClose }: { onClose: () => void }) {
  const { o, act, busy } = useWs(); const [q, setQ] = useState(""); const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [o.chat.length, busy]);
  const ask = async (text: string) => { if (!text.trim()) return; setQ(""); await act("assistant", { question: text }); };
  return (
    <div className="fixed inset-y-3 right-3 z-40 flex w-[min(420px,calc(100vw-24px))] flex-col glass-strong">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><div><div className="font-medium text-navy-900">Opportunity assistant</div><div className="text-xs text-ink-muted">Answers from this opportunity’s research and the approved catalogue</div></div><button onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100" aria-label="Close"><X className="h-4 w-4" /></button></div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {!o.chat.length && <div className="space-y-2">{PROMPTS.map((p) => <button key={p} onClick={() => ask(p)} className="block w-full rounded-xl bg-white/80 px-3 py-2 text-left text-sm ring-1 ring-slate-100 hover:ring-accent/30">{p}</button>)}</div>}
        {o.chat.map((m, i) => <div key={i} className={cx("max-w-[92%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm", m.role === "user" ? "ml-auto bg-navy-900 text-white" : "bg-white ring-1 ring-slate-100")}>{m.content}</div>)}
        {busy === "assistant" && <div className="flex items-center gap-2 text-sm text-ink-muted"><Spinner />Thinking…</div>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex gap-2 border-t border-slate-100 p-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} className="input h-10" placeholder="Ask about this opportunity…" /><button className="btn-primary h-10 px-3" disabled={!q.trim() || !!busy} aria-label="Send"><Send className="h-4 w-4" /></button>
      </form>
    </div>
  );
}
