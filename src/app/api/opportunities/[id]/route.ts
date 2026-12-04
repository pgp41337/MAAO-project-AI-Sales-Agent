import { NextResponse } from "next/server";
import { loadOwned, json, audit, deriveStatus, fail, requireUser } from "@/lib/server";
import { saveOpp, deleteOpp } from "@/lib/store";
import type { AuditEntry, Opportunity } from "@/lib/types";
import { now, uid } from "@/lib/util";

type Ctx = { params: { id: string } };
const EDITABLE: (keyof Opportunity)[] = ["name", "starred", "status", "context", "fits", "personas", "emails", "deck", "research", "existingProducts"];

export async function GET(_: Request, { params }: Ctx) {
  const r = await loadOwned(params.id); if (r instanceof NextResponse) return r;
  return json(r.opp);
}

export async function PATCH(req: Request, { params }: Ctx) {
  const body = (await req.json().catch(() => null)) as { patch?: Partial<Opportunity>; audit?: AuditEntry[]; __opp?: unknown } | null;
  const r = await loadOwned(params.id, body?.__opp); if (r instanceof NextResponse) return r;
  if (!body?.patch) return fail("Missing patch");
  const o = r.opp;
  for (const k of EDITABLE) if (k in body.patch) (o as unknown as Record<string, unknown>)[k] = body.patch[k];
  if (body.patch.status && body.patch.status !== "follow_up" && o.status === "follow_up") o.status = "researching";
  for (const a of body.audit || []) audit(o, String(a.type).slice(0, 40), String(a.detail).slice(0, 1000));
  if ("fits" in body.patch && o.gate1.approved) {
    const sel = o.fits.filter((f) => f.selected).map((f) => f.productId).sort().join();
    if (sel !== [...o.gate1.productIds].sort().join()) { o.gate1 = { approved: false, productIds: o.gate1.productIds }; o.gate2 = { approved: false }; audit(o, "gate1", "Product selection changed after approval — Gate 1 re-opened"); }
  }
  o.status = deriveStatus(o);
  return json(await saveOpp(o));
}

export async function DELETE(_: Request, { params }: Ctx) {
  const user = await requireUser(); if (user instanceof NextResponse) return user;
  await deleteOpp(user.id, params.id);
  return json({ ok: true });
}

/** Duplicate */
export async function POST(req: Request, { params }: Ctx) {
  const body = await req.json().catch(() => ({}));
  const r = await loadOwned(params.id, body.__opp); if (r instanceof NextResponse) return r;
  const copy: Opportunity = { ...structuredClone(r.opp), id: uid("op_"), name: `${r.opp.name} (copy)`, createdAt: now(), updatedAt: now(), audit: [] };
  Object.values(copy.emails).forEach((e) => { delete e.gmailDraftId; delete e.sentAt; });
  audit(copy, "duplicate", `Duplicated from ${r.opp.id}`);
  copy.status = deriveStatus(copy);
  return json(await saveOpp(copy));
}
