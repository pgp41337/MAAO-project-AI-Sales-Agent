import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  if (code) {
    const { data, error } = await supabaseServer().auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(error.message)}`, url.origin));
    // Google access token (Gmail scopes) is only returned at sign-in; keep it server-side, httpOnly.
    if (data.session?.provider_token)
      cookies().set("pp_g_token", data.session.provider_token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 3300 });
  }
  return NextResponse.redirect(new URL("/", url.origin));
}
