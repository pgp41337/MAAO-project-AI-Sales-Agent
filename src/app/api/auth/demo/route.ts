import { cookies } from "next/headers";
import { DEMO_COOKIE } from "@/lib/auth";
import { hasSupabase } from "@/lib/env";
import { fail, json } from "@/lib/server";
import { uid } from "@/lib/util";

export async function POST() {
  if (hasSupabase()) return fail("Demo login is disabled when Google sign-in is configured.", 403);
  const c = cookies();
  if (!c.get(DEMO_COOKIE)) c.set(DEMO_COOKIE, uid("demo_"), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 90 });
  return json({ ok: true });
}
export async function DELETE() { cookies().delete(DEMO_COOKIE); cookies().delete("pp_g_token"); return json({ ok: true }); }
