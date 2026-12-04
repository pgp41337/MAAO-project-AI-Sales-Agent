export const env = {
  anthropicKey: process.env.ANTHROPIC_API_KEY || "",
  xaiKey: process.env.XAI_API_KEY || "",
  xaiBase: process.env.XAI_BASE_URL || "https://api.x.ai/v1",
  groqKey: process.env.GROQ_API_KEY || "",
  groqBase: process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1",
  tavilyKey: process.env.TAVILY_API_KEY || "",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseAnon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  disabled: process.env.PITCHPILOT_DISABLED === "true",
  get provider(): "anthropic" | "xai" | "groq" | "none" { return this.anthropicKey ? "anthropic" : this.xaiKey ? "xai" : this.groqKey ? "groq" : "none"; },
  get model() {
    if (this.provider === "xai") return process.env.XAI_MODEL || "grok-4.7";
    if (this.provider === "groq") return process.env.GROQ_MODEL || "openai/gpt-oss-120b";
    return process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
  },
  /** OpenAI-compatible endpoint (xAI or Groq). */
  get compat() { return this.provider === "groq" ? { base: this.groqBase, key: this.groqKey } : { base: this.xaiBase, key: this.xaiKey }; },
};
export const providerLabel = () => ({ xai: "Grok", groq: "Groq", anthropic: "Claude", none: "Demo" })[env.provider];
export const hasLLM = () => env.provider !== "none";
/** Web search: Tavily, or Claude's server-side web search when Claude is the provider. */
export const hasSearch = () => !!env.tavilyKey || env.provider === "anthropic";
export const hasSupabase = () => !!env.supabaseUrl && !!env.supabaseAnon;

export function integrationStatus() {
  return {
    ai: hasLLM() ? "live" : "demo",
    provider: env.provider,
    search: env.tavilyKey ? "tavily" : env.provider === "anthropic" ? "claude-web-search" : "demo",
    auth: hasSupabase() ? "google" : "demo",
    database: hasSupabase() ? "supabase" : "local-file",
    gmail: hasSupabase() ? "google-oauth" : "unavailable",
    model: env.model,
    killSwitch: env.disabled,
  } as const;
}
