"use client";
import { useState } from "react";
import { Users, UserCheck, Plus, RefreshCw, Copy, Download, Wand2, ArrowRight, BadgeCheck, AlertTriangle, Trash2, Mail } from "lucide-react";
import { Card, Empty, PortfolioBadge, SourceLink, Spinner, useToast } from "../ui";
import { useWs } from "./context";
import { caseById, productById } from "@/lib/kb";
import { unapprovedMentions } from "@/lib/guardrails";
import { emailFile } from "@/lib/exports";
import type { Persona } from "@/lib/types";
import { cx, fmtDate, uid } from "@/lib/util";

const LEVELS: Record<Persona["level"], string> = { executive: "Senior executive", director: "Director", technical: "Technical manager" };

export function PersonasStage() {
  const { o, update, act, busy, go } = useWs();
  const setP = (id: string, fn: (p: Persona) => void, d?: string) => update((x) => { fn(x.personas.find((p) => p.id === id)!); return x; }, d ? { type: "edit", detail: d } : undefined);
  if (!o.personas.length) return (
    <Empty icon={<Users className="h-8 w-8 text-accent" />} title="Find the right people to approach"
      text={`Recommends roles that influence decisions on ${o.gate1.productIds.map((id) => productById(id)?.name).join(", ")}. Named people are shown only when a public source confirms their role; no personal contact details are collected.`}
      action={<button className="btn-primary mt-3" disabled={!!busy} onClick={() => act("personas", {}, "Personas ready")}>{busy ? <Spinner /> : <Users className="h-4 w-4" />}Discover personas</button>} />
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="muted flex-1">Select the personas to write to. Verified individuals cite a public source; others are suggested target roles.</p>
        <button className="btn-ghost btn-sm" onClick={() => update((x) => { x.personas.push({ id: uid("p_"), role: "New role", level: "director", department: "", focus: "", whyRelevant: "", angle: "", verified: false, selected: true }); return x; }, { type: "edit", detail: "Added custom persona" })}><Plus className="h-3.5 w-3.5" />Add role</button>
        <button className="btn-ghost btn-sm" disabled={!!busy} onClick={() => act("personas", {}, "Personas refreshed")}>{busy ? <Spinner /> : <RefreshCw className="h-3.5 w-3.5" />}Re-discover</button>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {o.personas.map((p) => (
          <article key={p.id} className={cx("glass p-5", p.selected ? "ring-2 ring-accent/40" : "opacity-75")}>
            <div className="flex items-start gap-3">
              <input type="checkbox" checked={p.selected} className="mt-1.5 h-4 w-4 accent-[#3b5bfd]" aria-label="Select persona" onChange={() => setP(p.id, (y) => { y.selected = !y.selected; }, `${p.selected ? "Deselected" : "Selected"} persona ${p.role}`)} />
              <div className="min-w-0 flex-1">
                <input value={p.role} onChange={(e) => setP(p.id, (y) => { y.role = e.target.value; })} className="w-full bg-transparent text-[16px] font-semibold text-navy-900 outline-none" />
                <select value={p.level} onChange={(e) => setP(p.id, (y) => { y.level = e.target.value as Persona["level"]; })} className="bg-transparent text-xs text-ink-muted outline-none">{Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              </div>
              {p.verified ? <span className="chip bg-emerald-50 text-emerald-700"><BadgeCheck className="h-3 w-3" />Verified person</span> : <span className="chip bg-slate-100 text-slate-600">Suggested role</span>}
            </div>
            {p.person && <div className="mt-3 rounded-xl bg-white/70 p-3 text-sm ring-1 ring-slate-100"><div className="font-medium">{p.person.name}</div><div className="text-ink-muted">{p.person.title}</div>
              <div className="mt-1 flex flex-wrap gap-3">{p.person.profileUrl && <a className="link text-xs" href={p.person.profileUrl} target="_blank" rel="noreferrer">Profile</a>}<SourceLink url={p.person.sourceUrl} title="Role source" /></div></div>}
            <div className="mt-3 space-y-2 text-sm">
              {([["focus", "Focus"], ["whyRelevant", "Why relevant"], ["angle", "Pitch angle"]] as const).map(([k, l]) => (
                <label key={k} className="block"><span className="label">{l}</span><textarea rows={2} className="textarea mt-0.5 text-sm" value={p[k]} onChange={(e) => setP(p.id, (y) => { y[k] = e.target.value; })} /></label>))}
            </div>
            <button className="btn-ghost btn-sm mt-3 text-rose-600" onClick={() => update((x) => { x.personas = x.personas.filter((y) => y.id !== p.id); delete x.emails[p.id]; return x; }, { type: "edit", detail: `Removed persona ${p.role}` })}><Trash2 className="h-3.5 w-3.5" />Remove</button>
          </article>
        ))}
      </div>
      <div className="flex justify-end"><button className="btn-primary" disabled={!o.personas.some((p) => p.selected)} onClick={() => go("outreach")}>Write outreach <ArrowRight className="h-4 w-4" /></button></div>
    </div>
  );
}

const TONES = ["professional", "friendly", "direct", "consultative"];
const QUICK = [["Make it shorter", "Make it shorter: under 90 words."], ["More technical", "Make it more technical: name the engineering problem and capability precisely."], ["More business-oriented", "Make it more business-oriented: lead with outcomes, cost and time-to-market."]] as const;

export function OutreachStage() {
  const { o, update, act, busy, go } = useWs(); const toast = useToast();
  const sel = o.personas.filter((p) => p.selected);
  const [pid, setPid] = useState(sel[0]?.id || ""); const [tone, setTone] = useState("professional"); const [instr, setInstr] = useState("");
  const persona = o.personas.find((p) => p.id === pid); const e = persona ? o.emails[persona.id] : undefined;
  if (!sel.length) return <Empty icon={<UserCheck className="h-8 w-8 text-accent" />} title="Select at least one persona" action={<button className="btn-primary mt-3" onClick={() => go("personas")}>Go to personas</button>} />;
  const gen = (body: object, msg: string) => act("email", { personaId: pid, tone, ...body }, msg);
  const bad = e ? unapprovedMentions(e.subject + " " + e.body, o.gate1.productIds) : [];
  const setE = (fn: (x: NonNullable<typeof e>) => void, d?: string) => update((x) => { fn(x.emails[pid]); x.emails[pid].updatedAt = new Date().toISOString(); x.gate2 = { approved: false }; return x; }, d ? { type: "edit", detail: d } : undefined);
  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <div className="space-y-2">
        {sel.map((p) => <button key={p.id} onClick={() => setPid(p.id)} className={cx("glass w-full p-3 text-left transition", pid === p.id ? "ring-2 ring-accent/50" : "hover:bg-white/80")}>
          <div className="text-sm font-medium text-navy-900">{p.person?.name || p.role}</div><div className="text-xs text-ink-muted">{p.person ? p.role : LEVELS[p.level]}</div>
          <div className="mt-1.5 text-[11px]">{o.emails[p.id] ? <span className="text-emerald-700">Draft saved · {fmtDate(o.emails[p.id].updatedAt)}</span> : <span className="text-ink-muted">No draft yet</span>}</div></button>)}
      </div>
      {persona && (!e ? (
        <Empty icon={<Mail className="h-8 w-8 text-accent" />} title={`Write to ${persona.person?.name || persona.role}`} text={`${LEVELS[persona.level]} strategy: ${persona.focus || "tailored to seniority"}`}
          action={<div className="mt-3 flex items-center gap-2"><select className="input h-10 w-40" value={tone} onChange={(x) => setTone(x.target.value)}>{TONES.map((t) => <option key={t}>{t}</option>)}</select><button className="btn-primary" disabled={!!busy} onClick={() => gen({}, "Email drafted")}>{busy ? <Spinner /> : <Wand2 className="h-4 w-4" />}Generate email</button></div>} />
      ) : (
        <Card>
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted"><span>To: <b className="text-ink">{persona.person ? `${persona.person.name}, ${persona.person.title}` : `${persona.role} (role — add the recipient's name)`}</b></span><span className="ml-auto">{e.engine}</span></div>
          {(bad.length > 0 || e.stale) && <div className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200"><AlertTriangle className="h-4 w-4" />Mentions products that are not approved ({bad.map((id) => productById(id)?.name).join(", ")}). Regenerate or edit before approval.</div>}
          <label className="mt-3 block"><span className="label">Subject</span><input className="input mt-1" value={e.subject} onChange={(x) => setE((y) => { y.subject = x.target.value; })} /></label>
          <label className="mt-3 block"><span className="label">Body</span><textarea className="textarea mt-1 min-h-[260px] text-[15px]" value={e.body} onChange={(x) => setE((y) => { y.body = x.target.value; })} /></label>
          <div className="mt-3 flex flex-wrap items-center gap-2"><span className="label">Products referenced</span>
            {o.gate1.productIds.map((id) => { const on = e.productIds.includes(id); return <button key={id} onClick={() => gen({ productIds: on ? e.productIds.filter((x) => x !== id) : [...e.productIds, id] }, on ? "Regenerated without that product" : "Regenerated with that product")} disabled={!!busy || (on && e.productIds.length === 1)} className={cx("chip py-1 ring-1", on ? "bg-navy-900 text-white ring-navy-900" : "bg-white ring-slate-200")}>{productById(id)?.name}</button>; })}
          </div>
          {caseById(e.caseStudyId) && <p className="mt-2 text-xs text-ink-muted">Case study used: {caseById(e.caseStudyId)!.customer} — <SourceLink url={caseById(e.caseStudyId)!.sourceUrl} /></p>}
          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
            <select className="input h-8 w-36 text-xs" value={tone} onChange={(x) => setTone(x.target.value)} aria-label="Tone">{TONES.map((t) => <option key={t}>{t}</option>)}</select>
            <button className="btn-ghost btn-sm" disabled={!!busy} onClick={() => gen({ instruction: `Change the tone to ${tone}.`, revise: true }, "Tone updated")}>Apply tone</button>
            {QUICK.map(([l, i]) => <button key={l} className="btn-ghost btn-sm" disabled={!!busy} onClick={() => gen({ instruction: i, revise: true }, l)}>{l}</button>)}
            <button className="btn-ghost btn-sm" disabled={!!busy} onClick={() => gen({}, "Regenerated")}>{busy ? <Spinner /> : <RefreshCw className="h-3.5 w-3.5" />}Regenerate</button>
          </div>
          <div className="mt-2 flex gap-2"><input className="input h-9 text-sm" placeholder="Custom instruction, e.g. mention their new EV platform" value={instr} onChange={(x) => setInstr(x.target.value)} /><button className="btn-ghost btn-sm h-9" disabled={!instr || !!busy} onClick={() => { gen({ instruction: instr, revise: true }, "Revised"); setInstr(""); }}><Wand2 className="h-3.5 w-3.5" />Revise</button></div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn-ghost btn-sm" onClick={async () => { try { await navigator.clipboard.writeText(`Subject: ${e.subject}\n\n${e.body}`); toast("Copied to clipboard"); } catch { toast("Copy failed — select the text manually", "err"); } }}><Copy className="h-3.5 w-3.5" />Copy</button>
            <button className="btn-ghost btn-sm" onClick={() => emailFile(o, pid)}><Download className="h-3.5 w-3.5" />Download .eml</button>
            <span className="ml-auto text-xs text-ink-muted self-center">Auto-saved as draft · Gmail actions unlock after Gate 2</span>
          </div>
        </Card>
      ))}
      <div className="lg:col-span-2 flex justify-end"><button className="btn-primary" onClick={() => go("pitch")}>Build the pitch <ArrowRight className="h-4 w-4" /></button></div>
    </div>
  );
}

export { PortfolioBadge };
