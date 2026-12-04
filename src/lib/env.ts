export const env = {
  anthropicKey: process.env.ANTHROPIC_API_KEY || "",
  model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
  tavilyKey: process.env.TAVILY_API_KEY || "",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseAnon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  disabled: process.env.PITCHPILOT_DISABLED === "true",
};
export const hasLLM = () => !!env.anthropicKey;
export const hasSearch = () => !!env.tavilyKey || !!env.anthropicKey;
export const hasSupabase = () => !!env.supabaseUrl && !!env.supabaseAnon;

export function integrationStatus() {
  return {
    ai: hasLLM() ? "live" : "demo",
    search: env.tavilyKey ? "tavily" : env.anthropicKey ? "claude-web-search" : "demo",
    auth: hasSupabase() ? "google" : "demo",
    database: hasSupabase() ? "supabase" : "local-file",
    gmail: hasSupabase() ? "google-oauth" : "unavailable",
    model: env.model,
    killSwitch: env.disabled,
  } as const;
}
