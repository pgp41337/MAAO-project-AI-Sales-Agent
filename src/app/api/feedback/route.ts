import { NextResponse } from "next/server";
import { z } from "zod";
import { loadOwned, json, audit, fail } from "@/lib/server";
import { addFeedback, saveOpp } from "@/lib/store";

const B = z.object({ opportunityId: z.string(), productId: z.string(), rating: z.number().int().min(1).max(5), comment: z.string().max(1000).default("") });
export async function POST(req: Request) {
  const raw = await req.json().catch(() => ({}));
  const p = B.safeParse(raw);
  if (!p.success) return fail("Invalid feedback");
  const r = await loadOwned(p.data.opportunityId, raw.__opp); if (r instanceof NextResponse) return r;
  await addFeedback(r.user.id, p.data);
  const f = r.opp.fits.find((x) => x.productId === p.data.productId);
  if (f) { f.rating = p.data.rating; f.feedback = p.data.comment; }
  audit(r.opp, "feedback", `${p.data.productId}: ${p.data.rating}/5 ${p.data.comment}`);
  return json(await saveOpp(r.opp));
}
