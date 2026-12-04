"use client";
import { useState } from "react";
import { Download, RefreshCw, Building2, Globe, MapPin, Factory, ArrowRight, Info } from "lucide-react";
import { Card, CertaintyBadge, SourceLink, Spinner } from "../ui";
import { useWs } from "./context";
import { pdfResearch } from "@/lib/exports";
import { TracePanel } from "../TracePanel";
import { cx, fmtDate, isHttps } from "@/lib/util";

const TABS = ["Overview", "Business & portfolio", "Engineering challenges", "Buying signals", "Sources", "Agent trace"] as const;

export function ResearchStage() {
  const { o, update, act, busy, go } = useWs();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const r = o.research;
  if (!r) return <Card><p className="muted">Research did not complete for this opportunity.</p><button className="btn-primary mt-3" disabled={!!busy} onClick={() => act("fit", { rerunResearch: true }, "Research complete")}>{busy ? <Spinner /> : <RefreshCw className="h-4 w-4" />}Retry research</button></Card>;
  const L = ({ items }: { items: string[] }) => items.length ? <ul className="mt-1 space-y-1 text-sm">{items.map((x) => <li key={x} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />{x}</li>)}</ul> : <p className="muted">Not found in public sources.</p>;

  return (
    <div className="space-y-4">
      {r.provenance === "demo" && <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200"><Info className="mt-0.5 h-4 w-4 shrink-0" />Demonstration data: pre-verified public facts with sources (checked 4 Dec 2026). Add an Anthropic API key for live research on any company.</div>}
      <div className="flex flex-wrap items-center gap-2">
        <div className="glass flex gap-1 p-1">{TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={cx("rounded-lg px-3 py-1.5 text-sm transition", tab === t ? "bg-navy-900 text-white" : "text-ink-muted hover:text-ink")}>{t}</button>)}</div>
        <div className="ml-auto flex gap-2">
          <button className="btn-ghost btn-sm" disabled={!!busy} onClick={() => act("fit", { rerunResearch: true }, "Research refreshed")}>{busy === "fit" ? <Spinner /> : <RefreshCw className="h-3.5 w-3.5" />}Re-run research</button>
          <button className="btn-ghost btn-sm" onClick={() => pdfResearch(o)}><Download className="h-3.5 w-3.5" />Research PDF</button>
        </div>
      </div>

      {tab === "Overview" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2" title={<span className="flex items-center gap-2"><Building2 className="h-4 w-4 text-accent" />{r.overview.name}</span>}>
            <p className="text-[15px] leading-relaxed">{r.overview.description}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3 text-sm">
              <div><div className="label flex items-center gap-1"><Globe className="h-3 w-3" />Website</div>{isHttps(r.overview.website) ? <a className="link" href={r.overview.website} target="_blank" rel="noreferrer">{r.overview.website}</a> : "—"}</div>
              <div><div className="label flex items-center gap-1"><MapPin className="h-3 w-3" />Headquarters</div>{r.overview.hq || "—"}</div>
              <div><div className="label flex items-center gap-1"><Factory className="h-3 w-3" />Industry</div>{r.overview.industry}</div>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><div className="label">Business segments</div><L items={r.overview.segments} /></div>
              <div><div className="label">Key products & services</div><L items={r.overview.keyProducts} /></div>
              <div><div className="label">Geographic presence</div><p className="text-sm">{r.overview.geography || "—"}</p></div>
              <div><div className="label">Subsidiaries / divisions</div><L items={r.overview.subsidiaries} /></div>
            </div>
          </Card>
          <Card title="Key facts">
            <ul className="space-y-3">{r.facts.map((f, i) => <li key={i} className="text-sm"><p>{f.claim}</p><div className="mt-1"><SourceLink url={f.verified ? f.sourceUrl : undefined} title={f.sourceTitle} date={f.date} /></div></li>)}</ul>
          </Card>
        </div>
      )}

      {tab === "Business & portfolio" && (
        <Card><p className="text-[15px]">{r.portfolio.offerings}</p>
          <div className="mt-4 grid gap-5 md:grid-cols-3">
            <div><div className="label">Major product lines</div><L items={r.portfolio.productLines} /></div>
            <div><div className="label">Engineering & technology capabilities</div><L items={r.portfolio.capabilities} /></div>
            <div><div className="label">Manufacturing / R&D activities</div><L items={r.portfolio.rnd} /></div>
          </div></Card>
      )}

      {tab === "Engineering challenges" && (
        <div className="space-y-3">
          <p className="muted">Selected challenges feed the technical-fit agent. Inferences and hypotheses are not confirmed customer problems — validate them in discovery.</p>
          {r.challenges.map((c, i) => (
            <div key={c.id} className={cx("glass p-4", !c.selected && "opacity-60")}>
              <div className="flex flex-wrap items-start gap-3">
                <input type="checkbox" className="mt-1 h-4 w-4 accent-[#3b5bfd]" checked={c.selected} aria-label="Use this challenge"
                  onChange={() => update((x) => { x.research!.challenges[i].selected = !c.selected; return x; }, { type: "edit", detail: `Challenge "${c.title}" ${c.selected ? "deselected" : "selected"}` })} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-medium text-navy-900">{c.title}</span><CertaintyBadge c={c.certainty} /><span className="chip bg-slate-100 text-slate-600">{c.domain}</span></div>
                  <dl className="mt-2 grid gap-1.5 text-sm md:grid-cols-[130px_1fr]">
                    <dt className="label pt-0.5">Evidence</dt><dd>{c.evidence}</dd>
                    <dt className="label pt-0.5">Business implication</dt><dd>{c.implication}</dd>
                    <dt className="label pt-0.5">Source</dt><dd><SourceLink url={c.sourceUrl} /></dd>
                  </dl>
                </div>
              </div>
            </div>
          ))}
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" disabled={!!busy} onClick={() => act("fit", {}, "Recommendations refreshed")}>{busy === "fit" ? <Spinner /> : <RefreshCw className="h-4 w-4" />}Re-match products</button>
            <button className="btn-primary" onClick={() => go("products")}>Review product recommendations <ArrowRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      {tab === "Buying signals" && (
        <Card>{r.signals.length ? <ol className="relative space-y-4 border-l border-slate-200 pl-5">{r.signals.map((s, i) => (
          <li key={i}><span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-accent" /><div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted"><span>{fmtDate(s.date) || "Date not stated"}</span><span className="chip bg-violet-soft text-violet">{s.type}</span></div>
            <div className="mt-0.5 font-medium text-navy-900">{s.title}</div><p className="text-sm">{s.explanation}</p><SourceLink url={s.sourceUrl} /></li>))}</ol>
          : <p className="muted">No dated public buying signals found.</p>}
          {r.notes.length > 0 && <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-ink-muted"><b>Could not verify:</b> {r.notes.join(" ")}</div>}
        </Card>
      )}

      {tab === "Agent trace" && <Card title="How the research agent worked" action={<span className="text-xs text-ink-muted">{r.engine}{r.promptVersion ? ` · ${r.promptVersion}` : ""}</span>}><TracePanel trace={r.trace} /></Card>}

      {tab === "Sources" && (
        <Card title={`${r.sources.length} sources`} action={<span className="text-xs text-ink-muted">Engine: {r.engine} · {fmtDate(r.generatedAt)}</span>}>
          <ol className="space-y-2">{r.sources.map((s, i) => <li key={i} className="flex gap-3 text-sm"><span className="w-5 shrink-0 text-right text-ink-muted">{i + 1}</span><SourceLink url={s.url} title={s.title} date={s.date} /></li>)}</ol>
        </Card>
      )}
    </div>
  );
}
