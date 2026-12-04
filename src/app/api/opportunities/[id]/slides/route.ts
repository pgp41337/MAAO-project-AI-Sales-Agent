import { NextResponse } from "next/server";
import { loadOwned, json, audit, deriveStatus, killSwitch, fail } from "@/lib/server";
import { saveOpp } from "@/lib/store";
import { runSlides } from "@/lib/agents/content";

export const maxDuration = 180;
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const ks = killSwitch(); if (ks) return ks;
  const b = await req.json().catch(() => ({}));
  const r = await loadOwned(params.id, b.__opp); if (r instanceof NextResponse) return r;
  const o = r.opp;
  if (!o.gate1.approved) return fail("Approve products (Gate 1) first.");
  const opts = { productIds: (b.productIds?.length ? b.productIds : o.gate1.productIds) as string[], personaId: b.personaId as string | undefined,
    objective: String(b.objective || "Secure a technical discovery meeting"), tone: String(b.tone || "consultative"),
    count: Math.min(12, Math.max(1, Number(b.count) || 5)), instructions: String(b.instructions || "").slice(0, 800) };
  try {
    o.deck = await runSlides(o, opts, typeof b.index === "number" ? b.index : undefined);
    o.gate2 = { approved: false };
    audit(o, "deck", typeof b.index === "number" ? `Regenerated slide ${b.index + 1}` : `Generated ${o.deck.slides.length}-slide deck (${o.deck.engine})`);
    o.status = deriveStatus(o);
    return json(await saveOpp(o));
  } catch (e) { return fail((e as Error).message, 502); }
}
