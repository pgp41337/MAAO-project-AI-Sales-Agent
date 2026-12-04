import { NextResponse } from "next/server";
import { loadOwned, json, audit, deriveStatus, fail } from "@/lib/server";
import { saveOpp } from "@/lib/store";
import { runEmail, runSlides } from "@/lib/agents/content";
import { productById } from "@/lib/kb";
import { unapprovedMentions } from "@/lib/guardrails";

export const maxDuration = 300;
type Ctx = { params: { id: string } };

export async function POST(req: Request, { params }: Ctx) {
  const body = await req.json().catch(() => ({}));
  const r = await loadOwned(params.id, body.__opp); if (r instanceof NextResponse) return r;
  const o = r.opp; const { gate, approve = true } = body;
  if (gate === 1) {
    if (!approve) { o.gate1.approved = false; o.gate2 = { approved: false }; audit(o, "gate1", "Product approval withdrawn"); }
    else {
      const ids = o.fits.filter((f) => f.selected).map((f) => f.productId);
      if (!ids.length) return fail("Select at least one product before approving.");
      const removed = o.gate1.productIds.filter((id) => !ids.includes(id));
      o.gate1 = { approved: true, approvedAt: new Date().toISOString(), productIds: ids };
      o.gate2 = { approved: false };
      audit(o, "gate1", `Approved: ${ids.map((id) => productById(id)?.name).join(", ")}${removed.length ? `; removed: ${removed.map((id) => productById(id)?.name).join(", ")}` : ""}`);
      // Regenerate downstream content that references removed or unapproved products.
      for (const [pid, e] of Object.entries(o.emails)) {
        if (unapprovedMentions(e.subject + e.body, ids).length || e.productIds.some((x) => !ids.includes(x))) {
          const persona = o.personas.find((p) => p.id === pid);
          if (persona) { o.emails[pid] = await runEmail(o, persona, { tone: e.tone }); audit(o, "regenerate", `Email for ${persona.role} regenerated after product change`); }
        }
      }
      if (o.deck && (o.deck.productIds.some((x) => !ids.includes(x)) || unapprovedMentions(JSON.stringify(o.deck.slides), ids).length)) {
        o.deck = await runSlides(o, { ...o.deck, productIds: o.deck.productIds.filter((x) => ids.includes(x)).length ? o.deck.productIds.filter((x) => ids.includes(x)) : ids });
        audit(o, "regenerate", "Pitch deck regenerated after product change");
      }
    }
  } else if (gate === 2) {
    if (!o.gate1.approved) return fail("Approve the product selection (Gate 1) first.");
    if (approve && !Object.keys(o.emails).length) return fail("Generate at least one email before approving outreach.");
    o.gate2 = approve ? { approved: true, approvedAt: new Date().toISOString() } : { approved: false };
    audit(o, "gate2", approve ? `Outreach approved (${Object.keys(o.emails).length} email(s), deck: ${o.deck ? "yes" : "no"})` : "Outreach approval withdrawn");
  } else return fail("Unknown gate");
  o.status = deriveStatus(o);
  return json(await saveOpp(o));
}
