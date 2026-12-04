import { cookies } from "next/headers";
import { hasSupabase } from "./env";
import { supabaseServer } from "./supabase/server";

export interface AppUser { id: string; email: string; name: string; demo: boolean }
export const DEMO_COOKIE = "pp_demo_user";

export async function getUser(): Promise<AppUser | null> {
  if (hasSupabase()) {
    const { data } = await supabaseServer().auth.getUser();
    const u = data.user;
    if (!u) return null;
    return { id: u.id, email: u.email || "", name: (u.user_metadata?.full_name as string) || u.email || "User", demo: false };
  }
  const v = cookies().get(DEMO_COOKIE)?.value;
  if (!v) return null;
  return { id: v, email: "demo@pitchpilot.local", name: "Demo Seller", demo: true };
}
