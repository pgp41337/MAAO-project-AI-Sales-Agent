"use client";
import type { Opportunity } from "./types";
// Demo mode (no Supabase): serverless hosts such as Vercel don't share files between instances,
// so the browser keeps a copy of each opportunity and sends it with requests. With Supabase this is off.
export const DEMO = !process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = "pp_opps_v1";
const read = (): Record<string, Opportunity> => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const write = (m: Record<string, Opportunity>) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* quota or unavailable */ } };
export const getLocal = (id: string): Opportunity | undefined => (DEMO ? read()[id] : undefined);
export const putLocal = (o?: Opportunity | null) => { if (!DEMO || !o?.id) return; const m = read(); m[o.id] = o; write(m); };
export const delLocal = (id: string) => { if (!DEMO) return; const m = read(); delete m[id]; write(m); };
export const allLocal = (): Opportunity[] => (DEMO ? Object.values(read()) : []);
/** Attach the browser copy so a stateless server instance can still act on it. */
export const withOpp = <T extends object>(id: string, body: T, current?: Opportunity) => (DEMO ? { ...body, __opp: current ?? getLocal(id) } : body);
