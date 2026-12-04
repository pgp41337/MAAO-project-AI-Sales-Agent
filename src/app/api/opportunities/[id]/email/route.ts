import { NextResponse } from "next/server";
import { loadOwned, json, audit, deriveStatus, killSwitch, fail } from "@/lib/server";
import { saveOpp } from "@/lib/store";
import { runEmail } from "@/lib/agents/content";

export const maxDuration = 120;
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const ks = killSwitch(); if (ks) return ks;
  const b = await req.json().catch(() => ({})) as { __opp?: unknown; personaId?: string; tone?: string; instruction?: string; productIds?: string[]; revise?: boolean };
  const r = await loadOwned(params.id, b.__opp); if (r instanceof NextResponse) return r;
  const o = r.opp;
  const persona = o.personas.find((p) => p.id === b.personaId);
  if (!persona) return fail("Choose a persona first.");
  if (!o.gate1.approved) return fail("Approve products (Gate 1) first.");
  try {
    const prev = o.emails[persona.id];
    o.emails[persona.id] = { ...await runEmail(o, persona, { tone: b.tone, instruction: b.instruction?.slice(0, 500), productIds: b.productIds, current: b.revise ? prev : undefined }) };
    o.gate2 = { approved: false };
    audit(o, "email", `${prev ? "Regenerated" : "Generated"} email for ${persona.role}${b.instruction ? ` — instruction: ${b.instruction}` : ""}`);
    o.status = deriveStatus(o);
    return json(await saveOpp(o));
  } catch (e) { return fail((e as Error).message, 502); }
}
