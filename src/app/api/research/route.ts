import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, killSwitch, audit, deriveStatus } from "@/lib/server";
import { saveOpp } from "@/lib/store";
import { runResearch } from "@/lib/agents/research";
import { runFit } from "@/lib/agents/fit";
import { productById } from "@/lib/kb";
import type { Opportunity } from "@/lib/types";
import { now, uid } from "@/lib/util";

export const maxDuration = 300;
const Body = z.object({
  company: z.string().trim().min(2).max(200), context: z.string().max(2000).optional(),
  mode: z.enum(["new_prospect", "expansion"]), existingProducts: z.array(z.string()).max(30).default([]),
  opportunityId: z.string().optional(),
});

/** Streams real progress events (NDJSON) while the research and technical-fit agents run. */
export async function POST(req: Request) {
  const ks = killSwitch(); if (ks) return ks;
  const user = await requireUser(); if (user instanceof NextResponse) return user;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Enter a company name or website URL (2+ characters)." }, { status: 400 });
  const b = parsed.data;
  const isUrl = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+/i.test(b.company) && !/\s/.test(b.company);
  const url = isUrl ? (b.company.startsWith("http") ? b.company : `https://${b.company}`) : undefined;
  const company = isUrl ? new URL(url!).hostname.replace(/^www\./, "").split(".")[0] : b.company;
  const existing = b.existingProducts.filter((id) => productById(id));

  const t = now();
  const opp: Opportunity = {
    id: b.opportunityId || uid("op_"), userId: user.id, name: `${company} — ${b.mode === "expansion" ? "Expansion" : "New prospect"}`,
    company, url, context: b.context, mode: b.mode, existingProducts: existing, status: "researching", starred: false,
    createdAt: t, updatedAt: t, fits: [], gate1: { approved: false, productIds: [] }, personas: [], emails: {},
    gate2: { approved: false }, audit: [], chat: [],
  };
  audit(opp, "input", `Company: ${b.company}; mode: ${b.mode}; existing: ${existing.join(", ") || "none"}; context: ${b.context || "none"}`);

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      const send = (e: object) => ctrl.enqueue(enc.encode(JSON.stringify(e) + "\n"));
      try {
        await saveOpp(opp);
        send({ type: "created", id: opp.id });
        opp.research = await runResearch({ company, url, context: b.context }, (stage, detail, step) => send({ type: "stage", stage, detail, step }));
        opp.name = `${opp.research.overview.name} — ${b.mode === "expansion" ? "Expansion" : "New prospect"}`;
        audit(opp, "research", `${opp.research.engine}; prompt ${opp.research.promptVersion || "demo"}; ${opp.research.sources.length} sources; ${opp.research.challenges.length} challenges`);
        send({ type: "stage", stage: "fit", detail: "Technical fit agent retrieving from the knowledge base" });
        const fit = await runFit(opp);
        opp.fits = fit.fits; opp.fitTrace = fit.trace; opp.fitNote = fit.note;
        send({ type: "stage", stage: "check", detail: fit.trace.find((t) => t.kind === "guardrail")?.summary || "Catalogue check passed" });
        audit(opp, "recommendation", `${fit.engine}: ${fit.fits.map((f) => `${productById(f.productId)?.name} (${f.confidence})`).join(", ")}${fit.note ? ` — ${fit.note}` : ""}`);
        opp.status = deriveStatus(opp);
        await saveOpp(opp);
        send({ type: "done", id: opp.id, opp });
      } catch (e) {
        audit(opp, "error", (e as Error).message);
        await saveOpp(opp).catch(() => {});
        send({ type: "error", id: opp.id, opp, message: (e as Error).message });
      }
      ctrl.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
}
