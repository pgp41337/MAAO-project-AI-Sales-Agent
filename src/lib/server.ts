import { NextResponse } from "next/server";
import { getUser, type AppUser } from "./auth";
import { getOpp } from "./store";
import type { Opportunity, Status } from "./types";
import { now } from "./util";
import { env, hasSupabase } from "./env";

export const json = (d: unknown, status = 200) => NextResponse.json(d, { status });
export const fail = (msg: string, status = 400) => NextResponse.json({ error: msg }, { status });

export async function requireUser(): Promise<AppUser | NextResponse> {
  const u = await getUser();
  return u ?? fail("Not signed in", 401);
}
export async function loadOwned(id: string, fallback?: unknown): Promise<{ user: AppUser; opp: Opportunity } | NextResponse> {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;
  let opp = await getOpp(user.id, id);
  // Demo mode only: a stateless instance may not have the file; trust the signed-in user's own browser copy.
  const f = fallback as Opportunity | undefined;
  if (!opp && !hasSupabase() && f && typeof f === "object" && f.id === id && f.userId === user.id && Array.isArray(f.fits)) opp = f;
  return opp ? { user, opp } : fail("Opportunity not found", 404);
}
export const killSwitch = () => (env.disabled ? fail("Agent runs are disabled by the administrator (kill switch).", 503) : null);

export function audit(o: Opportunity, type: string, detail: string) {
  o.audit.push({ at: now(), type, detail });
  if (o.audit.length > 500) o.audit = o.audit.slice(-500);
}

export function deriveStatus(o: Opportunity): Status {
  if (o.status === "follow_up") return "follow_up";
  const emails = Object.values(o.emails);
  if (emails.some((e) => e.sentAt)) return "sent";
  if (emails.some((e) => e.gmailDraftId)) return "draft_created";
  if (o.gate2.approved) return "outreach_approved";
  if (emails.length || o.deck) return "outreach_pending";
  if (o.gate1.approved) return "products_approved";
  if (o.fits.length) return "products_pending";
  return "researching";
}
