import Anthropic from "@anthropic-ai/sdk";
import { env } from "./env";

let client: Anthropic | null = null;
const ai = () => (client ??= new Anthropic({ apiKey: env.anthropicKey }));

export function extractJSON<T>(text: string): T {
  const s = text.replace(/```json|```/g, "");
  const start = s.search(/[\[{]/);
  if (start < 0) throw new Error("Model returned no JSON");
  const open = s[start], close = open === "{" ? "}" : "]";
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return JSON.parse(s.slice(start, i + 1)) as T;
  }
  throw new Error("Model returned truncated JSON");
}

/** OpenAI-compatible chat completions (xAI Grok or Groq). */
export async function xaiChat(body: Record<string, unknown>) {
  const res = await fetch(`${env.compat.base}/chat/completions`, {
    method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${env.compat.key}` },
    body: JSON.stringify({ model: env.model, ...body }), signal: AbortSignal.timeout(240000),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${env.provider} API ${res.status}: ${j.error?.message || j.error || JSON.stringify(j).slice(0, 200)}`);
  return j as { choices: { message: { content?: string | null; tool_calls?: { id: string; function: { name: string; arguments: string } }[] }; finish_reason: string }[] };
}

export async function claudeText(system: string, messages: { role: "user" | "assistant"; content: string }[], maxTokens = 2000) {
  if (env.provider === "xai" || env.provider === "groq") {
    const j = await xaiChat({ max_tokens: maxTokens, messages: [{ role: "system", content: system }, ...messages] });
    return (j.choices[0]?.message.content || "").trim();
  }
  const r = await ai().messages.create({ model: env.model, max_tokens: maxTokens, system, messages });
  return r.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
}

export async function claudeJSON<T>(system: string, user: string, maxTokens = 4000): Promise<T> {
  const text = await claudeText(system + "\nRespond with a single valid JSON value and nothing else.", [{ role: "user", content: user }], maxTokens);
  return extractJSON<T>(text);
}

/** Claude server-side web search; returns only URLs the tool actually returned. */
export async function claudeWebSearch(query: string, max = 5) {
  const r = await ai().messages.create({
    model: env.model, max_tokens: 2500,
    tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 2 } as never],
    messages: [{ role: "user", content: `Search the web for: ${query}\nThen return a JSON array (max ${max}) of {"title","url","date","snippet"} where snippet is 1-3 factual sentences from that page relevant to the query, and date is the page's publication date if shown. JSON only.` }],
  });
  const seen = new Set<string>();
  for (const b of r.content as unknown as { type: string; content?: { url?: string }[] }[]) {
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) b.content.forEach((x) => x.url && seen.add(x.url));
  }
  const text = r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  let arr: { title: string; url: string; date?: string; snippet: string }[] = [];
  try { arr = extractJSON(text); } catch { arr = []; }
  return arr.filter((h) => seen.has(h.url));
}
