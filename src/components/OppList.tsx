"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, Copy, Trash2, Pencil, Star, FolderOpen, Plus } from "lucide-react";
import { Empty, Modal, Spinner, api, useToast } from "./ui";
import { productById } from "@/lib/kb";
import { STATUS_LABEL, type Status } from "@/lib/types";
import { cx, fmtDate } from "@/lib/util";
import { allLocal, delLocal, putLocal, withOpp } from "@/lib/localStore";
import { toRow } from "@/lib/rows";
import type { Opportunity } from "@/lib/types";

export type OppRow = { id: string; name: string; company: string; mode: string; status: Status; starred: boolean; createdAt: string; updatedAt: string; industry?: string; provenance?: string; products: string[]; emails: { personaId: string; subject: string; sent: boolean; draft: boolean; role?: string }[]; approvedFits: number; hasDeck: boolean };

export function useOpps() {
  const [rows, setRows] = useState<OppRow[] | null>(null); const [err, setErr] = useState("");
  const load = () => api<OppRow[]>("/api/opportunities").then((server) => {
    const m = new Map<string, OppRow>(); [...allLocal().map(toRow), ...server].forEach((r) => { const p = m.get(r.id); if (!p || p.updatedAt < r.updatedAt) m.set(r.id, r); });
    setRows([...m.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  return { rows, err, reload: load, setRows };
}

export function OppList({ starredOnly }: { starredOnly?: boolean }) {
  const { rows, err, reload } = useOpps(); const toast = useToast();
  const [q, setQ] = useState(""); const [st, setSt] = useState("all"); const [since, setSince] = useState("all");
  const [ren, setRen] = useState<OppRow | null>(null); const [del, setDel] = useState<OppRow | null>(null); const [busy, setBusy] = useState("");
  const list = useMemo(() => (rows || []).filter((r) => (!starredOnly || r.starred) && (st === "all" || r.status === st) && r.name.toLowerCase().includes(q.toLowerCase())
    && (since === "all" || Date.now() - +new Date(r.updatedAt) < Number(since) * 864e5)), [rows, q, st, since, starredOnly]);
  const patch = async (id: string, patch: object, msg: string) => { setBusy(id); try { putLocal(await api<Opportunity>(`/api/opportunities/${id}`, { method: "PATCH", body: withOpp(id, { patch }) })); toast(msg); reload(); } catch (e) { toast((e as Error).message, "err"); } finally { setBusy(""); } };
  if (err) return <Empty title="Could not load opportunities" text={err} />;
  if (!rows) return <div className="flex justify-center py-16"><Spinner className="h-6 w-6 text-accent" /></div>;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <div className="glass flex flex-1 items-center gap-2 px-3"><Search className="h-4 w-4 text-ink-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by company name" className="h-10 flex-1 bg-transparent text-sm outline-none" /></div>
        <select className="glass h-10 px-3 text-sm outline-none" value={st} onChange={(e) => setSt(e.target.value)} aria-label="Status"><option value="all">All statuses</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select className="glass h-10 px-3 text-sm outline-none" value={since} onChange={(e) => setSince(e.target.value)} aria-label="Date"><option value="all">Any date</option><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select>
      </div>
      {!list.length ? <Empty icon={<FolderOpen className="h-8 w-8 text-accent" />} title={rows.length ? "No matches" : starredOnly ? "No saved companies yet" : "No opportunities yet"} text={starredOnly ? "Use “Save company” inside an opportunity." : "Research a company to create your first opportunity."} action={<Link href="/" className="btn-primary mt-3"><Plus className="h-4 w-4" />New pitch</Link>} /> : (
        <div className="glass divide-y divide-slate-100 overflow-hidden">
          {list.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 hover:bg-white/60">
              <button onClick={() => patch(r.id, { starred: !r.starred }, r.starred ? "Removed from saved" : "Saved")} aria-label="Star"><Star className={cx("h-4 w-4", r.starred ? "fill-amber-400 text-amber-400" : "text-slate-300")} /></button>
              <Link href={`/opportunities/${r.id}`} className="min-w-0 flex-1">
                <div className="truncate font-medium text-navy-900">{r.name}</div>
                <div className="truncate text-xs text-ink-muted">{r.industry || "—"} · {r.products.map((p) => productById(p)?.name).filter(Boolean).join(", ") || "no products yet"}</div>
              </Link>
              <span className="chip bg-navy-900/5 text-navy-900">{STATUS_LABEL[r.status]}</span>
              {r.provenance === "demo" && <span className="chip bg-amber-50 text-amber-700">Demo data</span>}
              <span className="w-24 text-right text-xs text-ink-muted">{fmtDate(r.updatedAt)}</span>
              <div className="flex gap-1">
                <button className="rounded-lg p-1.5 hover:bg-white" title="Rename" onClick={() => setRen({ ...r })}><Pencil className="h-4 w-4" /></button>
                <button className="rounded-lg p-1.5 hover:bg-white" title="Duplicate" disabled={busy === r.id} onClick={async () => { setBusy(r.id); try { putLocal(await api<Opportunity>(`/api/opportunities/${r.id}`, { method: "POST", body: withOpp(r.id, {}) })); toast("Duplicated"); reload(); } catch (e) { toast((e as Error).message, "err"); } finally { setBusy(""); } }}><Copy className="h-4 w-4" /></button>
                <button className="rounded-lg p-1.5 text-rose-600 hover:bg-white" title="Delete" onClick={() => setDel(r)}><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>))}
        </div>)}
      <Modal open={!!ren} onClose={() => setRen(null)} title="Rename opportunity" footer={<><button className="btn-ghost" onClick={() => setRen(null)}>Cancel</button><button className="btn-primary" onClick={() => { patch(ren!.id, { name: ren!.name }, "Renamed"); setRen(null); }}>Save</button></>}>
        <input className="input" value={ren?.name || ""} onChange={(e) => setRen((r) => r && { ...r, name: e.target.value })} autoFocus />
      </Modal>
      <Modal open={!!del} onClose={() => setDel(null)} title="Delete opportunity?" footer={<><button className="btn-ghost" onClick={() => setDel(null)}>Cancel</button><button className="btn bg-rose-600 text-white hover:bg-rose-700" onClick={async () => { try { await api(`/api/opportunities/${del!.id}`, { method: "DELETE" }); delLocal(del!.id); toast("Deleted"); reload(); } catch (e) { toast((e as Error).message, "err"); } setDel(null); }}>Delete permanently</button></>}>
        <p className="text-sm">“{del?.name}” and all its research, drafts and approvals will be permanently deleted.</p>
      </Modal>
    </div>
  );
}
