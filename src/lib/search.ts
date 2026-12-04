import { env } from "./env";
import { claudeWebSearch } from "./llm";

export interface Hit { title: string; url: string; content: string; date?: string; query: string }

export async function webSearch(query: string, opts: { max?: number; news?: boolean; days?: number } = {}): Promise<Hit[]> {
  const max = opts.max ?? 5;
  if (env.tavilyKey) {
    const res = await fetch(`${process.env.TAVILY_BASE_URL || "https://api.tavily.com"}/search`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ api_key: env.tavilyKey, query, max_results: max, search_depth: "basic",
        topic: opts.news ? "news" : "general", ...(opts.news && opts.days ? { days: opts.days } : {}) }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`Tavily ${res.status}`);
    const j = await res.json();
    return (j.results || []).map((r: { title: string; url: string; content: string; published_date?: string }) => ({
      title: r.title, url: r.url, content: (r.content || "").slice(0, 900), date: r.published_date, query,
    }));
  }
  if (env.provider === "anthropic") {
    const r = await claudeWebSearch(query, max);
    return r.map((h) => ({ title: h.title, url: h.url, content: h.snippet, date: h.date, query }));
  }
  return [];
}

/** Fetch a public page and reduce it to readable text. */
export async function fetchPage(url: string): Promise<string> {
  try {
    const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 PitchPilot research agent" }, signal: AbortSignal.timeout(12000), redirect: "follow" });
    if (!res.ok) return "";
    const html = await res.text();
    return html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<[^>]+>/g, " ").replace(/&nbsp;|&amp;|&#\d+;/g, " ").replace(/\s+/g, " ").trim().slice(0, 6000);
  } catch { return ""; }
}
