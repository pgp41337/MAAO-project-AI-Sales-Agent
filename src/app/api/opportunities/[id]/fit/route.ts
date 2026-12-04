import { NextResponse } from "next/server";
import { loadOwned, json, audit, deriveStatus, killSwitch, fail } from "@/lib/server";
import { saveOpp } from "@/lib/store";
import { runFit } from "@/lib/agents/fit";
import { runResearch } from "@/lib/agents/research";
import { productById } from "@/lib/kb";

export const maxDuration = 300;
type Ctx = { params: { id: string } };

/** Re-run the technical-fit agent (optionally re-running research first). Manual fits are kept. */
export async function POST(req: Request, { params }: Ctx) {
  const ks = killSwitch(); if (ks) return ks;
  const body = await req.json().catch(() => ({}));
  const r = await loadOwned(params.id, body.__opp); if (r instanceof NextResponse) return r;
  const o = r.opp; const { rerunResearch } = body;
  try {
    if (rerunResearch || !o.research) { o.research = await runResearch({ company: o.company, url: o.url, context: o.context }, () => {}); audit(o, "research", `Re-run: ${o.research.engine}`); }
    const out = await runFit(o);
    o.fitTrace = out.trace; o.fitNote = out.note;
    o.fits = [...o.fits.filter((f) => f.origin === "manual"), ...out.fits.filter((f) => !o.fits.some((m) => m.origin === "manual" && m.productId === f.productId))];
    o.gate1 = { approved: false, productIds: o.gate1.productIds }; o.gate2 = { approved: false };
    audit(o, "recommendation", `${out.engine}: ${out.fits.map((f) => `${productById(f.productId)?.name} (${f.confidence})`).join(", ")}`);
    o.status = deriveStatus(o);
    return json(await saveOpp(o));
  } catch (e) { return fail((e as Error).message, 502); }
}
