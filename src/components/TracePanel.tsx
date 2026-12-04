"use client";
import { Brain, Search, FileText, ShieldCheck, Flag, Info, Database, BookOpen } from "lucide-react";
import type { TraceStep } from "@/lib/types";
import { cx } from "@/lib/util";

const ICON: Record<string, typeof Brain> = { web_search: Search, fetch_page: FileText, search_knowledge_base: Database, get_case_studies: BookOpen };
export function TraceIcon({ s }: { s: TraceStep }) {
  const I = s.kind === "thought" ? Brain : s.kind === "guardrail" ? ShieldCheck : s.kind === "final" ? Flag : s.kind === "info" ? Info : ICON[s.tool || ""] || Search;
  return <I className={cx("h-3.5 w-3.5 shrink-0", s.kind === "guardrail" ? "text-emerald-600" : s.kind === "thought" ? "text-violet" : "text-accent")} />;
}

/** Shows every decision an agent made: its reasoning, each tool it chose, what came back, and guardrail checks. */
export function TracePanel({ trace, empty = "No agent trace recorded for this run." }: { trace?: TraceStep[]; empty?: string }) {
  if (!trace?.length) return <p className="muted">{empty}</p>;
  const calls = trace.filter((t) => t.kind === "tool_call").length;
  return (
    <div>
      <p className="mb-3 text-xs text-ink-muted">{calls} tool call{calls === 1 ? "" : "s"} chosen by the agent · {trace.filter((t) => t.kind === "thought").length} reasoning steps</p>
      <ol className="space-y-1.5">
        {trace.map((s, i) => (
          <li key={i} className={cx("flex gap-2.5 rounded-lg px-2.5 py-1.5 text-sm", s.kind === "tool_result" ? "ml-6 bg-white/50 text-xs text-ink-muted" : s.kind === "thought" ? "bg-violet-soft/60" : s.kind === "guardrail" ? "bg-emerald-50" : "bg-white/70")}>
            <span className="mt-0.5"><TraceIcon s={s} /></span>
            <span className="min-w-0 flex-1 break-words">{s.kind === "tool_result" ? `↳ ${s.summary}` : s.summary}</span>
            <span className="shrink-0 text-[10px] text-ink-muted">{new Date(s.at).toLocaleTimeString()}</span>
          </li>))}
      </ol>
    </div>
  );
}
