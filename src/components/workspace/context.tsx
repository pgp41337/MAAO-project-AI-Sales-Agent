"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { AuditEntry, Opportunity } from "@/lib/types";
import { api, useToast } from "../ui";
import { putLocal, withOpp } from "@/lib/localStore";

type Ctx = {
  o: Opportunity;
  update: (fn: (o: Opportunity) => Opportunity, audit?: { type: string; detail: string }) => void;
  act: (path: string, body?: unknown, okMsg?: string) => Promise<Opportunity | null>;
  busy: string; saving: boolean; go: (stage: string) => void;
};
const C = createContext<Ctx | null>(null);
export const useWs = () => useContext(C)!;

const EDITABLE = ["name", "starred", "status", "fits", "personas", "emails", "deck", "research"] as const;

export function WorkspaceProvider({ initial, children, go }: { initial: Opportunity; children: React.ReactNode; go: (s: string) => void }) {
  const [o, setO] = useState(initial);
  const [busy, setBusy] = useState(""); const [saving, setSaving] = useState(false);
  const toast = useToast();
  const cur = useRef(initial);
  useEffect(() => { cur.current = o; putLocal(o); }, [o]);
  const pending = useRef<{ o: Opportunity | null; audit: AuditEntry[]; t?: ReturnType<typeof setTimeout> }>({ o: null, audit: [] });

  const flush = useCallback(async () => {
    const p = pending.current; if (p.t) clearTimeout(p.t);
    if (!p.o) return; const snap = p.o, audit = p.audit; pending.current = { o: null, audit: [] };
    setSaving(true);
    try {
      const patch = Object.fromEntries(EDITABLE.map((k) => [k, snap[k]]));
      const saved = await api<Opportunity>(`/api/opportunities/${snap.id}`, { method: "PATCH", body: withOpp(snap.id, { patch, audit }, snap) });
      setO((cur) => ({ ...cur, status: saved.status, gate1: saved.gate1, gate2: saved.gate2, audit: saved.audit, updatedAt: saved.updatedAt }));
    } catch (e) { toast((e as Error).message, "err"); } finally { setSaving(false); }
  }, [toast]);

  const update: Ctx["update"] = useCallback((fn, a) => {
    setO((cur) => {
      const next = fn(structuredClone(cur));
      pending.current.o = next;
      if (a) pending.current.audit.push({ at: new Date().toISOString(), ...a });
      if (pending.current.t) clearTimeout(pending.current.t);
      pending.current.t = setTimeout(flush, 700);
      return next;
    });
  }, [flush]);

  const act: Ctx["act"] = useCallback(async (path, body, okMsg) => {
    await flush(); setBusy(path);
    try {
      const r = await api<Opportunity>(path.startsWith("/") ? path : `/api/opportunities/${o.id}/${path}`, { method: "POST", body: withOpp(o.id, (body ?? {}) as object, cur.current) });
      setO(r); if (okMsg) toast(okMsg); return r;
    } catch (e) { toast((e as Error).message, "err"); return null; } finally { setBusy(""); }
  }, [flush, o.id, toast]);

  useEffect(() => { const h = () => { if (pending.current.o) flush(); }; window.addEventListener("beforeunload", h); return () => { window.removeEventListener("beforeunload", h); h(); }; }, [flush]);

  return <C.Provider value={{ o, update, act, busy, saving, go }}>{children}</C.Provider>;
}
