"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { Loader2, X, ExternalLink, CheckCircle2, AlertTriangle } from "lucide-react";
import { cx, isHttps } from "@/lib/util";
import type { Confidence, Certainty } from "@/lib/types";

export function Logo({ small }: { small?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-8 w-8 place-items-center rounded-[10px] bg-gradient-to-br from-navy-900 to-accent text-white shadow-glass">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 18 L12 4 L20 18 Z" /><path d="M8.5 12.5h7" /></svg>
      </div>
      {!small && <div className="leading-tight"><div className="text-[15px] font-semibold text-navy-900">PitchPilot</div><div className="text-[10.5px] text-ink-muted">AI sales agent</div></div>}
    </div>
  );
}

export const Spinner = ({ className }: { className?: string }) => <Loader2 className={cx("h-4 w-4 animate-spin", className)} />;

export function Card({ children, className, title, action }: { children: React.ReactNode; className?: string; title?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className={cx("glass p-5", className)}>
      {(title || action) && <div className="mb-3 flex items-center justify-between gap-3"><h3 className="h2 text-[15px]">{title}</h3>{action}</div>}
      {children}
    </section>
  );
}

const CONF: Record<Confidence, string> = { high: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200", medium: "bg-amber-50 text-amber-700 ring-1 ring-amber-200", low: "bg-rose-50 text-rose-700 ring-1 ring-rose-200" };
export const ConfidenceBadge = ({ c }: { c: Confidence }) => (
  <span className={cx("chip", CONF[c])}><span className="flex gap-0.5">{[0, 1, 2].map((i) => <span key={i} className={cx("h-1.5 w-1.5 rounded-full", i < ({ high: 3, medium: 2, low: 1 } as const)[c] ? "bg-current" : "bg-current/20 opacity-30")} />)}</span>{c[0].toUpperCase() + c.slice(1)} confidence</span>
);
const CERT: Record<Certainty, [string, string]> = { fact: ["Verified fact", "bg-emerald-50 text-emerald-700"], inference: ["Evidence-backed inference", "bg-accent-soft text-accent"], hypothesis: ["Hypothesis — validate", "bg-amber-50 text-amber-700"] };
export const CertaintyBadge = ({ c }: { c: Certainty }) => <span className={cx("chip", CERT[c][1])}>{CERT[c][0]}</span>;
export const PortfolioBadge = ({ p }: { p: "Synopsys" | "Ansys" }) => <span className={cx("chip", p === "Synopsys" ? "bg-violet-soft text-violet" : "bg-sky-50 text-sky-700")}>{p}</span>;

export function SourceLink({ url, title, date }: { url?: string; title?: string; date?: string }) {
  if (!isHttps(url)) return <span className="chip bg-slate-100 text-slate-500"><AlertTriangle className="h-3 w-3" />Unverified — no source</span>;
  let host = url!; try { host = new URL(url!).hostname.replace(/^www\./, ""); } catch {}
  return <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-accent hover:underline"><ExternalLink className="h-3 w-3" />{title ? `${title.slice(0, 60)} · ` : ""}{host}{date ? ` · ${date.slice(0, 10)}` : ""}</a>;
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-navy-900/20 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div className={cx("glass-strong w-full p-6", wide ? "max-w-3xl" : "max-w-lg")} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <div className="mb-4 flex items-center justify-between"><h3 className="h2">{title}</h3><button onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100" aria-label="Close"><X className="h-4 w-4" /></button></div>
        <div className="max-h-[65vh] overflow-y-auto">{children}</div>
        {footer && <div className="mt-5 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

type Toast = { id: number; msg: string; kind: "ok" | "err" };
const ToastCtx = createContext<(msg: string, kind?: "ok" | "err") => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    const id = Date.now() + Math.random(); setList((l) => [...l, { id, msg, kind }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), kind === "err" ? 7000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2">
        {list.map((t) => <div key={t.id} className={cx("glass-strong flex max-w-sm items-start gap-2 px-4 py-3 text-sm", t.kind === "err" && "border-rose-200")}>{t.kind === "ok" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />}<span>{t.msg}</span></div>)}
      </div>
    </ToastCtx.Provider>
  );
}

export async function api<T = unknown>(url: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(url, { method: opts.method || (opts.body ? "POST" : "GET"), headers: { "content-type": "application/json" }, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `Request failed (${res.status})`);
  return j as T;
}

export const Empty = ({ icon, title, text, action }: { icon?: React.ReactNode; title: string; text?: string; action?: React.ReactNode }) => (
  <div className="glass flex flex-col items-center gap-2 px-6 py-14 text-center">{icon}<div className="font-medium text-navy-900">{title}</div>{text && <p className="muted max-w-md">{text}</p>}{action}</div>
);
