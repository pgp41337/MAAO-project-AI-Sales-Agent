import { NextResponse } from "next/server";
import { loadOwned, json, audit, deriveStatus, killSwitch, fail } from "@/lib/server";
import { saveOpp } from "@/lib/store";
import { runPersonas } from "@/lib/agents/content";

export const maxDuration = 120;
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const ks = killSwitch(); if (ks) return ks;
  const body = await req.json().catch(() => ({}));
  const r = await loadOwned(params.id, body.__opp); if (r instanceof NextResponse) return r;
  const o = r.opp;
  if (!o.gate1.approved) return fail("Approve products (Gate 1) before discovering personas.");
  try {
    const out = await runPersonas(o);
    o.personas = [...o.personas.filter((p) => Object.keys(o.emails).includes(p.id)), ...out.personas];
    audit(o, "personas", `${out.engine}: ${out.personas.map((p) => p.role + (p.verified ? ` (${p.person?.name}, sourced)` : "")).join(", ")}`);
    o.status = deriveStatus(o);
    return json(await saveOpp(o));
  } catch (e) { return fail((e as Error).message, 502); }
}
