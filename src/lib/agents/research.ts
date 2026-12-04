import { env, hasLLM, hasSearch, providerLabel } from "../env";
import { runAgent, type AgentTool } from "../agentLoop";
import { fetchPage, webSearch } from "../search";
import { fixtureFor } from "../fixtures";
import { DOMAINS } from "../kb";
import { RESEARCH } from "../prompts";
import type { Research, Certainty, TraceStep, Source } from "../types";
import { now } from "../util";

export type Progress = (stage: string, detail?: string, step?: TraceStep) => void;
interface Input { company: string; url?: string; context?: string }

const MAX_CALLS = 8;

export async function runResearch(input: Input, progress: Progress): Promise<Research> {
  if (!hasLLM()) {
    const fx = fixtureFor(input.company);
    progress("research", "Loaded demonstration dataset (no AI key configured)");
    progress("challenges", "From demonstration dataset");
    if (fx) return { ...fx, trace: [{ at: now(), kind: "info", summary: "Demo mode: no agent run. Pre-verified demonstration dataset loaded." }] };
    throw new Error("Live research needs ANTHROPIC_API_KEY (and optionally TAVILY_API_KEY). Without keys, demo research is available for 'Tata Motors' and 'Renesas'.");
  }

  if (!hasSearch()) throw new Error("Live research with Grok or Groq needs a web-search key: add TAVILY_API_KEY (free at tavily.com) and redeploy.");

  // Source registry: every page the agent sees gets a stable id it must cite.
  const sources: (Source & { id: string })[] = [];
  const reg = (url: string, title: string, date?: string) => {
    const hit = sources.find((s) => s.url === url); if (hit) return hit.id;
    const id = `S${sources.length + 1}`; sources.push({ id, url, title, date }); return id;
  };

  const tools: AgentTool[] = [
    { name: "web_search", costly: true,
      description: "Search the web. Use focused queries (company + topic). Set recent=true for news from the last 12 months.",
      input_schema: { type: "object", properties: { query: { type: "string" }, recent: { type: "boolean" } }, required: ["query"] },
      run: async (i) => {
        const hits = await webSearch(String(i.query), { max: 5, news: !!i.recent, days: 365 });
        if (!hits.length) return "No results.";
        return hits.map((h) => `[${reg(h.url, h.title, h.date)}] ${h.title} | ${h.url} | date: ${h.date || "unknown"}\n${h.content}`).join("\n\n");
      } },
    { name: "fetch_page", costly: true,
      description: "Read the text of a public web page (e.g. the company website, a newsroom post, a careers page).",
      input_schema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] },
      run: async (i) => {
        const url = String(i.url); if (!/^https?:\/\//.test(url)) return "Invalid URL.";
        const text = await fetchPage(url);
        if (!text) return "Could not read this page (blocked, empty or timed out).";
        return `[${reg(url, new URL(url).hostname)}] ${url}\n${text.slice(0, 5000)}`;
      } },
  ];
  const finish: AgentTool = {
    name: "finish_research", description: "Return the final cited account brief. Cite source ids (e.g. \"S2\") you have seen.",
    input_schema: { type: "object", required: ["overview", "facts", "challenges", "signals"], properties: {
      overview: { type: "object", properties: { name: { type: "string" }, website: { type: "string" }, hq: { type: "string" }, industry: { type: "string" }, description: { type: "string" },
        segments: { type: "array", items: { type: "string" } }, keyProducts: { type: "array", items: { type: "string" } }, geography: { type: "string" }, subsidiaries: { type: "array", items: { type: "string" } } } },
      portfolio: { type: "object", properties: { offerings: { type: "string" }, productLines: { type: "array", items: { type: "string" } }, capabilities: { type: "array", items: { type: "string" } }, rnd: { type: "array", items: { type: "string" } } } },
      facts: { type: "array", items: { type: "object", properties: { claim: { type: "string" }, source: { type: ["string", "null"] }, date: { type: "string" } }, required: ["claim"] } },
      challenges: { type: "array", items: { type: "object", required: ["title", "evidence", "implication", "domain", "certainty"], properties: {
        title: { type: "string" }, evidence: { type: "string" }, source: { type: ["string", "null"] }, implication: { type: "string" },
        domain: { type: "string", enum: DOMAINS }, certainty: { type: "string", enum: ["fact", "inference", "hypothesis"] } } } },
      signals: { type: "array", items: { type: "object", properties: { type: { type: "string" }, title: { type: "string" }, date: { type: "string" }, explanation: { type: "string" }, source: { type: ["string", "null"] } } } },
      notes: { type: "array", items: { type: "string" }, description: "What could not be verified" },
    } },
    run: async () => "",
  };

  if (input.url) reg(input.url, "Company website");
  progress("research", "Research agent started");
  const user = `Target company: ${input.company}\n${input.url ? `Website: ${input.url} (source S1)\n` : ""}Seller context: ${input.context || "none"}\nToday: ${new Date().toISOString().slice(0, 10)}\nTool budget: ${MAX_CALLS} calls. Start by planning in one or two sentences.`;
  const { result: raw, trace, calls } = await runAgent({ name: "Research agent", system: RESEARCH.system, user, tools, finishTool: finish, maxCalls: MAX_CALLS, maxTokens: 6000,
    onStep: (s) => { if (s.kind !== "tool_result") progress("research", s.summary, s); } }) as unknown as { result: Raw; trace: TraceStep[]; calls: number };
  progress("challenges", `${raw.challenges?.length || 0} challenges mapped from ${sources.length} sources in ${calls} tool calls`);

  const pick = (id?: string | null) => (id ? sources.find((s) => s.id === String(id).trim().toUpperCase()) : undefined);
  const website = raw.overview?.website?.startsWith("http") ? raw.overview.website : input.url;
  return {
    overview: { name: raw.overview?.name || input.company, website, hq: raw.overview?.hq, industry: raw.overview?.industry || "Unknown",
      description: raw.overview?.description || "", segments: raw.overview?.segments || [], keyProducts: raw.overview?.keyProducts || [],
      geography: raw.overview?.geography, subsidiaries: raw.overview?.subsidiaries || [] },
    portfolio: { offerings: raw.portfolio?.offerings || "", productLines: raw.portfolio?.productLines || [], capabilities: raw.portfolio?.capabilities || [], rnd: raw.portfolio?.rnd || [] },
    facts: (raw.facts || []).map((f) => { const s = pick(f.source); return { claim: f.claim, sourceUrl: s?.url, sourceTitle: s?.title, date: f.date || s?.date, verified: !!s }; }),
    challenges: (raw.challenges || []).map((ch, i) => { const s = pick(ch.source);
      const certainty: Certainty = !s ? "hypothesis" : ((ch.certainty as Certainty) || "inference");
      return { id: `c${i + 1}`, title: ch.title, evidence: ch.evidence, sourceUrl: s?.url, implication: ch.implication,
        domain: DOMAINS.includes(ch.domain as never) ? ch.domain : "systems/digital twin", certainty, selected: certainty !== "hypothesis" || i < 3 }; }),
    signals: (raw.signals || []).map((g) => { const s = pick(g.source); return { type: g.type, title: g.title, date: g.date || s?.date, explanation: g.explanation, sourceUrl: s?.url }; }).filter((g) => g.sourceUrl),
    sources: sources.map(({ title, url, date }) => ({ title, url, date })),
    provenance: "live", engine: `Research agent (${providerLabel()} ${env.model} tool-use loop, ${calls}/${MAX_CALLS} calls, ${env.tavilyKey ? "Tavily" : "Claude web search"})`,
    generatedAt: now(), notes: raw.notes || [], trace, promptVersion: RESEARCH.version,
  };
}

interface Raw {
  overview?: Partial<Research["overview"]>; portfolio?: Partial<Research["portfolio"]>;
  facts?: { claim: string; source?: string | null; date?: string }[];
  challenges?: { title: string; evidence: string; source?: string | null; implication: string; domain: string; certainty: string }[];
  signals?: { type: string; title: string; date?: string; explanation: string; source?: string | null }[];
  notes?: string[];
}
