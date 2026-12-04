import { NextResponse } from "next/server";
import { loadOwned, json, killSwitch, fail } from "@/lib/server";
import { saveOpp } from "@/lib/store";
import { runAssistant } from "@/lib/agents/content";

export const maxDuration = 120;
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const ks = killSwitch(); if (ks) return ks;
  const body = await req.json().catch(() => ({}));
  const r = await loadOwned(params.id, body.__opp); if (r instanceof NextResponse) return r;
  const { question } = body;
  if (!question || typeof question !== "string") return fail("Ask a question");
  const o = r.opp;
  if (!o.research) return fail("Research is not available yet.");
  try {
    const answer = await runAssistant(o, question.slice(0, 1000));
    o.chat.push({ role: "user", content: question.slice(0, 1000) }, { role: "assistant", content: answer });
    o.chat = o.chat.slice(-40);
    return json(await saveOpp(o));
  } catch (e) { return fail((e as Error).message, 502); }
}
