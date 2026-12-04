import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { loadOwned, json, audit, deriveStatus, fail } from "@/lib/server";
import { saveOpp } from "@/lib/store";

const B = z.object({ opportunityId: z.string(), personaId: z.string(), to: z.string().email().or(z.literal("")), action: z.enum(["draft", "send"]), confirm: z.boolean().optional() });

function mime(to: string, subject: string, body: string) {
  const raw = [to ? `To: ${to}` : "", `Subject: =?UTF-8?B?${Buffer.from(subject).toString("base64")}?=`, "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8", "", body].filter((l, i) => l || i > 0).join("\r\n");
  return Buffer.from(raw).toString("base64url");
}

export async function POST(req: Request) {
  const raw = await req.json().catch(() => ({}));
  const p = B.safeParse(raw);
  if (!p.success) return fail("Enter a valid recipient email address.");
  const r = await loadOwned(p.data.opportunityId, raw.__opp); if (r instanceof NextResponse) return r;
  const o = r.opp; const email = o.emails[p.data.personaId];
  if (!email) return fail("No email draft for this persona.");
  if (!o.gate2.approved) return fail("Approve outreach (Gate 2) before creating Gmail drafts or sending.");
  const token = cookies().get("pp_g_token")?.value;
  if (!token) return fail("Gmail is not connected. Sign in with Google (Gmail scope) or copy/download the email instead.", 412);
  const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };

  if (p.data.action === "draft") {
    const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/drafts", { method: "POST", headers, body: JSON.stringify({ message: { raw: mime(p.data.to, email.subject, email.body) } }) });
    const j = await res.json();
    if (!res.ok) return fail(`Gmail API: ${j.error?.message || res.status}`, 502);
    email.gmailDraftId = j.id; audit(o, "gmail", `Draft created (id ${j.id}) for ${p.data.personaId}`);
  } else {
    if (process.env.NEXT_PUBLIC_GMAIL_SEND_ENABLED !== "true") return fail("Sending is disabled in this deployment.", 403);
    if (!p.data.confirm || !p.data.to) return fail("Sending needs a recipient and explicit confirmation.");
    const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", { method: "POST", headers, body: JSON.stringify({ raw: mime(p.data.to, email.subject, email.body) }) });
    const j = await res.json();
    if (!res.ok) return fail(`Gmail API: ${j.error?.message || res.status}`, 502);
    email.sentAt = new Date().toISOString(); audit(o, "gmail", `Email sent to ${p.data.to} after explicit confirmation (message ${j.id})`);
  }
  o.status = deriveStatus(o);
  return json(await saveOpp(o));
}
