import { cookies } from "next/headers";
import { integrationStatus } from "@/lib/env";
import { json } from "@/lib/server";
export async function GET() {
  return json({ ...integrationStatus(), gmailConnected: !!cookies().get("pp_g_token"), sendEnabled: process.env.NEXT_PUBLIC_GMAIL_SEND_ENABLED === "true" });
}
