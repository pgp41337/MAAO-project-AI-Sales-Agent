import { promises as fs } from "fs";
import path from "path";
import { hasSupabase } from "./env";
import { supabaseServer } from "./supabase/server";
import type { Opportunity } from "./types";

// Persistence layer. Supabase/Postgres (with RLS) when configured; otherwise a local JSON file
// for the documented demo fallback. Every call is scoped by userId.
// On Vercel only /tmp is writable (ephemeral) — fine for demo mode; use Supabase for real persistence.
const FILE = process.env.VERCEL ? "/tmp/pitchpilot/db.json" : path.join(process.cwd(), ".data", "db.json");
type LocalDB = { opportunities: Opportunity[]; feedback: Record<string, unknown>[] };

async function readLocal(): Promise<LocalDB> {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")); } catch { return { opportunities: [], feedback: [] }; }
}
async function writeLocal(db: LocalDB) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = FILE + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(db, null, 1));
  await fs.rename(tmp, FILE);
}
let chain: Promise<unknown> = Promise.resolve();
const serial = <T>(fn: () => Promise<T>) => { const p = chain.then(fn, fn); chain = p.catch(() => {}); return p; };

const row = (o: Opportunity) => ({
  id: o.id, user_id: o.userId, name: o.name, company: o.company, status: o.status, mode: o.mode,
  starred: o.starred, data: o, created_at: o.createdAt, updated_at: o.updatedAt,
});

export async function listOpps(userId: string): Promise<Opportunity[]> {
  if (hasSupabase()) {
    const { data, error } = await supabaseServer().from("opportunities").select("data").eq("user_id", userId).order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((r) => r.data as Opportunity);
  }
  const db = await readLocal();
  return db.opportunities.filter((o) => o.userId === userId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getOpp(userId: string, id: string): Promise<Opportunity | null> {
  if (hasSupabase()) {
    const { data } = await supabaseServer().from("opportunities").select("data").eq("user_id", userId).eq("id", id).maybeSingle();
    return (data?.data as Opportunity) || null;
  }
  const db = await readLocal();
  return db.opportunities.find((o) => o.id === id && o.userId === userId) || null;
}

export async function saveOpp(o: Opportunity): Promise<Opportunity> {
  o.updatedAt = new Date().toISOString();
  if (hasSupabase()) {
    const { error } = await supabaseServer().from("opportunities").upsert(row(o));
    if (error) throw new Error(error.message);
    return o;
  }
  return serial(async () => {
    const db = await readLocal();
    const i = db.opportunities.findIndex((x) => x.id === o.id);
    if (i >= 0 && db.opportunities[i].userId !== o.userId) throw new Error("forbidden");
    if (i >= 0) db.opportunities[i] = o; else db.opportunities.push(o);
    await writeLocal(db);
    return o;
  });
}

export async function deleteOpp(userId: string, id: string) {
  if (hasSupabase()) {
    const { error } = await supabaseServer().from("opportunities").delete().eq("user_id", userId).eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  await serial(async () => {
    const db = await readLocal();
    db.opportunities = db.opportunities.filter((o) => !(o.id === id && o.userId === userId));
    await writeLocal(db);
  });
}

export async function addFeedback(userId: string, f: { opportunityId: string; productId: string; rating: number; comment: string }) {
  const rec = { user_id: userId, opportunity_id: f.opportunityId, product_id: f.productId, rating: f.rating, comment: f.comment, created_at: new Date().toISOString() };
  if (hasSupabase()) {
    const { error } = await supabaseServer().from("feedback").insert(rec);
    if (error) throw new Error(error.message);
    return;
  }
  await serial(async () => { const db = await readLocal(); db.feedback.push(rec); await writeLocal(db); });
}
