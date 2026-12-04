"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ChevronDown, Sparkles, Layers, ArrowRight, Check, Circle, AlertTriangle } from "lucide-react";
import { Spinner, useToast } from "@/components/ui";
import { PRODUCTS, productIdByName } from "@/lib/kb";
import { cx } from "@/lib/util";
import { putLocal } from "@/lib/localStore";
import { TraceIcon } from "@/components/TracePanel";
import type { TraceStep } from "@/lib/types";

const STAGES = [
  { key: "research", label: "Research agent: website, business lines, capabilities, news and hiring signals" },
  { key: "challenges", label: "Mapping engineering challenges with evidence" },
  { key: "fit", label: "Technical fit agent: finding relevant product opportunities" },
  { key: "check", label: "Product-name check against the approved catalogue" },
];
const EXAMPLES = ["We already have an existing relationship with this company.", "They currently use competitor products.", "Focus on their EV battery development business.", "We want to pitch our simulation capabilities.", "We are targeting their semiconductor division."];

export default function NewPitch() {
  const router = useRouter(); const toast = useToast();
  const [company, setCompany] = useState(""); const [context, setContext] = useState(""); const [showCtx, setShowCtx] = useState(false);
  const [mode, setMode] = useState<"new_prospect" | "expansion">("new_prospect");
  const [existing, setExisting] = useState<string[]>([]); const [manual, setManual] = useState("");
  const [running, setRunning] = useState(false); const [done, setDone] = useState<Record<string, string>>({}); const [current, setCurrent] = useState("");
  const [error, setError] = useState(""); const [feed, setFeed] = useState<TraceStep[]>([]);

  const addManual = () => {
    const id = productIdByName(manual);
    if (id) { setExisting((e) => [...new Set([...e, id])]); setManual(""); }
    else if (manual.trim()) { setContext((c) => `${c}${c ? "\n" : ""}Customer also uses (not in our catalogue): ${manual.trim()}`); setShowCtx(true); setManual(""); toast("Not in the approved catalogue — added to context notes instead."); }
  };

  const run = async () => {
    if (company.trim().length < 2) { setError("Enter a company name or website URL."); return; }
    if (mode === "expansion" && !existing.length) { setError("Select at least one product the customer already uses."); return; }
    setError(""); setRunning(true); setDone({}); setFeed([]); setCurrent("research");
    let oppId = "";
    try {
      const res = await fetch("/api/research", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ company, context: context || undefined, mode, existingProducts: existing }) });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error || "Research failed to start");
      const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { value, done: end } = await reader.read(); if (end) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n"); buf = lines.pop() || "";
        for (const l of lines) {
          if (!l.trim()) continue; const e = JSON.parse(l);
          if (e.type === "created") oppId = e.id;
          if (e.type === "stage") {
            if (e.step) { setFeed((f) => [...f, e.step].slice(-7)); continue; }
            const i = STAGES.findIndex((s) => s.key === e.stage);
            if (e.stage === "research" && !e.step && i >= 0 && e.detail?.includes("started")) continue;
            setDone((d) => ({ ...d, [e.stage]: e.detail || "" })); setCurrent(STAGES[i + 1]?.key || "");
            if (e.stage === "challenges") setDone((d) => ({ ...d, research: d.research || "Agent finished" }));
          }
          if (e.type === "error") { putLocal(e.opp); throw new Error(e.message); }
          if (e.type === "done") { putLocal(e.opp); router.push(`/opportunities/${e.id}`); return; }
        }
      }
    } catch (e) {
      setError((e as Error).message + (oppId ? " The opportunity was saved; you can retry from My Opportunities." : ""));
      setRunning(false); setCurrent("");
    }
  };

  return (
    <div className="mx-auto max-w-[820px] pt-6 md:pt-14">
      <div className="text-center">
        <span className="chip bg-white/70 text-accent ring-1 ring-accent/15"><Sparkles className="h-3 w-3" />Synopsys + Ansys combined portfolio</span>
        <h1 className="mx-auto mt-5 max-w-2xl text-[34px] font-semibold leading-[1.1] tracking-tight text-navy-900 md:text-[44px]" style={{ textWrap: "balance" } as React.CSSProperties}>Turn any company into your next sales opportunity.</h1>
        <p className="mx-auto mt-4 max-w-xl text-[16px] text-ink-muted">Research prospects, discover product opportunities and create personalised sales pitches — all in one place.</p>
      </div>

      <div className="glass-strong mt-10 p-3">
        <div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 ring-1 ring-slate-200 focus-within:ring-4 focus-within:ring-accent/10">
          <Search className="h-5 w-5 text-ink-muted" />
          <input value={company} onChange={(e) => setCompany(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !running && run()} disabled={running}
            placeholder="Search a company or paste its website URL..." className="h-14 flex-1 bg-transparent text-[16px] outline-none placeholder:text-slate-400" aria-label="Company name or URL" />
        </div>
        <button onClick={() => setShowCtx((s) => !s)} className="mt-2 flex w-full items-center gap-1.5 px-2 py-1.5 text-left text-sm text-ink-muted hover:text-ink">
          <ChevronDown className={cx("h-4 w-4 transition", showCtx && "rotate-180")} />Anything else the AI should know? (Optional)
        </button>
        {showCtx && <div className="px-2 pb-2">
          <textarea value={context} onChange={(e) => setContext(e.target.value)} rows={3} className="textarea" placeholder="e.g. Focus on their EV battery development business." />
          <div className="mt-2 flex flex-wrap gap-1.5">{EXAMPLES.map((x) => <button key={x} onClick={() => setContext((c) => (c ? c + "\n" : "") + x)} className="chip bg-white text-ink-muted ring-1 ring-slate-200 hover:text-ink">{x}</button>)}</div>
        </div>}
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {([["new_prospect", "New Prospect", "For companies we haven't sold to before. Identify which products from the combined portfolio solve their engineering challenges.", Sparkles],
           ["expansion", "Existing Account Expansion", "For customers already using some of our products. Identify products from the acquired portfolio they don't use yet.", Layers]] as const).map(([k, t, d, Icon]) => (
          <button key={k} onClick={() => setMode(k)} disabled={running} className={cx("glass p-4 text-left transition hover:bg-white/80", mode === k && "ring-2 ring-accent/50 bg-white/85")}>
            <div className="flex items-center gap-2"><Icon className={cx("h-4 w-4", mode === k ? "text-accent" : "text-ink-muted")} /><span className="font-medium text-navy-900">{t}</span>
              <span className={cx("ml-auto grid h-4 w-4 place-items-center rounded-full border", mode === k ? "border-accent bg-accent" : "border-slate-300")}>{mode === k && <Check className="h-3 w-3 text-white" />}</span></div>
            <p className="mt-1.5 text-[13px] text-ink-muted">{d}</p>
          </button>
        ))}
      </div>

      {mode === "expansion" && (
        <div className="glass mt-3 p-4">
          <div className="label mb-2">Which products does this customer currently use?</div>
          <div className="flex flex-wrap gap-1.5">
            {PRODUCTS.map((p) => { const on = existing.includes(p.id); return (
              <button key={p.id} onClick={() => setExisting((e) => on ? e.filter((x) => x !== p.id) : [...e, p.id])} className={cx("chip py-1 ring-1 transition", on ? "bg-navy-900 text-white ring-navy-900" : "bg-white text-ink ring-slate-200 hover:ring-slate-300")}>
                {on && <Check className="h-3 w-3" />}{p.name}<span className="opacity-60">· {p.portfolio}</span></button>); })}
          </div>
          <div className="mt-3 flex gap-2"><input value={manual} onChange={(e) => setManual(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addManual()} className="input h-9 text-sm" placeholder="Or type a product name…" /><button onClick={addManual} className="btn-ghost btn-sm h-9">Add</button></div>
        </div>
      )}

      {error && <div className="mt-4 flex items-start gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}

      <div className="mt-6 flex justify-center">
        <button onClick={run} disabled={running} className="btn-primary h-12 px-7 text-[15px]">{running ? <><Spinner />Researching…</> : <>Research Company <ArrowRight className="h-4 w-4" /></>}</button>
      </div>

      {running && (
        <div className="glass mx-auto mt-6 max-w-xl p-5" aria-live="polite">
          {STAGES.map((s) => { const isDone = s.key in done; const isCur = current === s.key; return (
            <div key={s.key} className="flex items-start gap-3 py-1.5">
              <span className="mt-0.5">{isDone ? <Check className="h-4 w-4 text-emerald-600" /> : isCur ? <Spinner className="text-accent" /> : <Circle className="h-4 w-4 text-slate-300" />}</span>
              <div className="min-w-0"><div className={cx("text-sm", isDone || isCur ? "text-ink" : "text-ink-muted")}>{s.label}</div>{isDone && done[s.key] && <div className="text-xs text-ink-muted">{done[s.key]}</div>}
                {s.key === "research" && isCur && feed.length > 0 && <ul className="mt-2 space-y-1">{feed.map((f, j) => <li key={j} className="flex gap-2 text-xs text-ink-muted"><span className="mt-0.5"><TraceIcon s={f} /></span><span className="line-clamp-2">{f.summary}</span></li>)}</ul>}</div>
            </div>); })}
        </div>
      )}
      <p className="mt-8 text-center text-xs text-ink-muted">Try <button className="link" onClick={() => { setCompany("Tata Motors"); setMode("new_prospect"); }}>Tata Motors</button> (new prospect) or <button className="link" onClick={() => { setCompany("Renesas"); setMode("expansion"); setExisting(["fusioncompiler", "vcs", "primetime"]); }}>Renesas</button> (expansion, already on Fusion Compiler, VCS, PrimeTime).</p>
    </div>
  );
}
