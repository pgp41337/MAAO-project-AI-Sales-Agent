import { NextResponse } from "next/server";
import { requireUser, json } from "@/lib/server";
import { listOpps } from "@/lib/store";

export async function GET() {
  const user = await requireUser(); if (user instanceof NextResponse) return user;
  try {
    const opps = await listOpps(user.id);
    return json(opps.map((o) => ({ id: o.id, name: o.name, company: o.company, mode: o.mode, status: o.status, starred: o.starred,
      createdAt: o.createdAt, updatedAt: o.updatedAt, industry: o.research?.overview.industry, provenance: o.research?.provenance,
      products: o.gate1.approved ? o.gate1.productIds : o.fits.filter((f) => f.selected).map((f) => f.productId),
      emails: Object.entries(o.emails).map(([pid, e]) => ({ personaId: pid, subject: e.subject, sent: !!e.sentAt, draft: !!e.gmailDraftId, role: o.personas.find((p) => p.id === pid)?.role })),
      approvedFits: o.gate1.productIds.length, hasDeck: !!o.deck })));
  } catch (e) { return json({ error: (e as Error).message }, 500); }
}
