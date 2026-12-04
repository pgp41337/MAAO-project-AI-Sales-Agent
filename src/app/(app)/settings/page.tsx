"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, CircleDashed } from "lucide-react";
import { Card, Spinner, api } from "@/components/ui";
import { ALL_PROMPTS } from "@/lib/prompts";

type S = Record<string, string | boolean>;
export default function Settings() {
  const [s, setS] = useState<S | null>(null);
  useEffect(() => { api<S>("/api/status").then(setS); }, []);
  if (!s) return <div className="flex justify-center py-20"><Spinner className="h-6 w-6 text-accent" /></div>;
  const rows: [string, boolean, string][] = [
    ["AI agents", s.ai === "live", s.ai === "live" ? `Live · ${({ xai: "xAI Grok", groq: "Groq", anthropic: "Anthropic Claude" } as Record<string, string>)[String(s.provider)]} · model ${s.model}` : "Demo mode — rule-based fit, templates, demo research for Tata Motors & Renesas. Set ANTHROPIC_API_KEY, XAI_API_KEY or GROQ_API_KEY."],
    ["Web research", s.search !== "demo", s.search === "tavily" ? "Tavily search API" : s.search === "claude-web-search" ? "Claude server-side web search (set TAVILY_API_KEY to use Tavily)" : s.provider === "xai" || s.provider === "groq" ? "Needed for live research with Grok/Groq — set TAVILY_API_KEY (free at tavily.com)" : "Not configured"],
    ["Authentication", s.auth === "google", s.auth === "google" ? "Google OAuth via Supabase" : "Local demo account (set Supabase keys for Google sign-in)"],
    ["Database", s.database === "supabase", s.database === "supabase" ? "Supabase Postgres with row-level security" : "Local file store (.data/db.json) — per-user isolation enforced server-side"],
    ["Gmail", !!s.gmailConnected, s.gmailConnected ? `Connected${s.sendEnabled ? " · sending enabled (explicit confirmation required)" : " · drafts only"}` : s.gmail === "unavailable" ? "Awaiting Supabase + Google credentials" : "Sign in again with Google to grant Gmail access"],
    ["Kill switch", !s.killSwitch, s.killSwitch ? "Agent runs are DISABLED" : "Agents enabled (PITCHPILOT_DISABLED=false)"],
  ];
  return (
    <div className="mx-auto max-w-[800px] space-y-4"><h1 className="h1">Settings</h1>
      <Card title="Integrations"><ul className="divide-y divide-slate-100">{rows.map(([k, ok, d]) => <li key={k} className="flex items-start gap-3 py-3">{ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" /> : <CircleDashed className="mt-0.5 h-4 w-4 text-amber-500" />}<div><div className="text-sm font-medium">{k}</div><div className="text-xs text-ink-muted">{d}</div></div></li>)}</ul></Card>
      <Card title="Guardrails"><ul className="list-disc space-y-1 pl-5 text-sm"><li>Products may only come from the approved catalogue; a code check blocks anything else.</li><li>Every claim about a prospect carries a source or is marked unverified.</li><li>Low-confidence products are highlighted at Gate 1 and only reach outreach if you keep them.</li><li>No personal emails or phone numbers are discovered — roles, plus named people only when a public source confirms the role.</li><li>Nothing is sent automatically. Gmail drafts need Gate 2; sending needs a second confirmation.</li><li>All inputs, recommendations, edits and approvals are written to each opportunity’s audit trail.</li></ul></Card>
      <Card title="Prompts (for the report appendix)" action={<button className="btn-ghost btn-sm" onClick={() => navigator.clipboard.writeText(ALL_PROMPTS.map((p) => `## ${p.version}\n${p.system}`).join("\n\n")).catch(() => {})}>Copy all</button>}>
        <p className="muted mb-3">Every system prompt the agents use, with its version. Each run records the version in its audit trail.</p>
        <div className="space-y-2">{ALL_PROMPTS.map((p) => <details key={p.id} className="rounded-xl bg-white/70 p-3 ring-1 ring-slate-100"><summary className="cursor-pointer text-sm font-medium">{p.version}</summary><pre className="mt-2 whitespace-pre-wrap font-sans text-xs text-ink-muted">{p.system}</pre></details>)}</div>
      </Card>
    </div>
  );
}
