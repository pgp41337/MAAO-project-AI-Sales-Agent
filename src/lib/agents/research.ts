import { hasLLM } from "../env";
import { claudeJSON } from "../llm";
import { fetchPage, webSearch, type Hit } from "../search";
import { fixtureFor } from "../fixtures";
import { DOMAINS } from "../kb";
import type { Research, Certainty } from "../types";
import { now } from "../util";

export type Progress = (stage: string, detail?: string) => void;

interface Input { company: string; url?: string; context?: string }

const SYSTEM = `You are the Account Research agent of PitchPilot, a sales-intelligence tool for a company selling Synopsys chip-design (EDA) and Ansys simulation software.
Rules:
- Use ONLY the numbered sources provided. Every fact, challenge and signal must cite a source number (e.g. 3). If nothing supports a claim, omit it or set source to null.
- Distinguish certainty: "fact" (stated in a source), "inference" (reasoned from cited evidence), "hypothesis" (industry-level guess needing seller validation). Never present an inferred problem as confirmed.
- Domains must be one of: ${DOMAINS.join(", ")}.
- Prefer recent sources (last 12 months). Copy dates from the sources when given.`;

const SCHEMA = `{
 "overview":{"name":"","website":"","hq":"","industry":"","description":"","segments":[""],"keyProducts":[""],"geography":"","subsidiaries":[""]},
 "portfolio":{"offerings":"","productLines":[""],"capabilities":[""],"rnd":[""]},
 "facts":[{"claim":"","source":1,"date":""}],
 "challenges":[{"title":"","evidence":"","source":1,"implication":"","domain":"","certainty":"fact|inference|hypothesis"}],
 "signals":[{"type":"Hiring|Product launch|Acquisition|Engineering investment|Expansion|Competitor reference|R&D","title":"","date":"","explanation":"","source":1}],
 "notes":["what could not be verified"]
}`;

export async function runResearch(input: Input, progress: Progress): Promise<Research> {
  if (!hasLLM()) {
    const fx = fixtureFor(input.company);
    for (const s of ["website", "business", "capabilities", "signals", "challenges"]) progress(s, "Loaded demonstration dataset");
    if (fx) return fx;
    throw new Error("Live research needs ANTHROPIC_API_KEY (and optionally TAVILY_API_KEY). Without keys, demo research is available for 'Tata Motors' and 'Renesas'.");
  }

  const c = input.company.trim();
  const hits: Hit[] = [];
  const safe = async (q: string, o?: Parameters<typeof webSearch>[1]) => { try { return await webSearch(q, o); } catch { return []; } };

  // 1. Website
  let website = input.url?.trim();
  if (!website) {
    const r = await safe(`${c} official website`, { max: 3 });
    website = r[0]?.url;
    hits.push(...r.slice(0, 1));
  }
  const siteText = website ? await fetchPage(website) : "";
  progress("website", website ? `Read ${website}` : "No website found");

  // 2-4. Fixed research queries (bounded tool budget)
  const [biz, eng] = await Promise.all([
    safe(`${c} annual report business segments products`, { max: 5 }),
    safe(`${c} engineering R&D technology ${input.context || ""}`.trim(), { max: 5 }),
  ]);
  hits.push(...biz); progress("business", `${biz.length} sources`);
  hits.push(...eng); progress("capabilities", `${eng.length} sources`);
  const [news, jobs] = await Promise.all([
    safe(`${c} news engineering investment launch`, { max: 5, news: true, days: 365 }),
    safe(`${c} hiring CAE OR CFD OR thermal OR simulation OR "physical design" engineer`, { max: 4 }),
  ]);
  hits.push(...news, ...jobs); progress("signals", `${news.length} news, ${jobs.length} job results`);

  const uniq = [...new Map(hits.filter((h) => h.url).map((h) => [h.url, h])).values()].slice(0, 18);
  if (!uniq.length && !siteText) throw new Error("No public information could be retrieved for this company. Check the name or paste its website URL.");

  const src = uniq.map((h, i) => `[${i + 1}] ${h.title} | ${h.url} | date: ${h.date || "unknown"}\n${h.content}`).join("\n\n");
  const user = `Company: ${c}\nWebsite: ${website || "unknown"}\nSeller context: ${input.context || "none"}\n\nWEBSITE TEXT (source 0 = website):\n${siteText.slice(0, 4000)}\n\nSOURCES:\n${src}\n\nReturn JSON matching:\n${SCHEMA}\nGive 4-6 facts, 3-5 challenges, up to 5 signals.`;
  const raw = await claudeJSON<RawResearch>(SYSTEM, user, 5000);
  progress("challenges", `${raw.challenges?.length || 0} challenges mapped`);

  const pick = (n?: number | null) => (n === 0 && website ? { url: website, title: "Company website", date: undefined } : n ? uniq[n - 1] : undefined);
  const research: Research = {
    overview: { name: raw.overview?.name || c, website, hq: raw.overview?.hq, industry: raw.overview?.industry || "Unknown",
      description: raw.overview?.description || "", segments: raw.overview?.segments || [], keyProducts: raw.overview?.keyProducts || [],
      geography: raw.overview?.geography, subsidiaries: raw.overview?.subsidiaries || [] },
    portfolio: { offerings: raw.portfolio?.offerings || "", productLines: raw.portfolio?.productLines || [], capabilities: raw.portfolio?.capabilities || [], rnd: raw.portfolio?.rnd || [] },
    facts: (raw.facts || []).map((f) => { const s = pick(f.source); return { claim: f.claim, sourceUrl: s?.url, sourceTitle: s?.title, date: f.date || s?.date, verified: !!s }; }),
    challenges: (raw.challenges || []).map((ch, i) => { const s = pick(ch.source);
      const certainty: Certainty = !s && ch.certainty !== "hypothesis" ? "hypothesis" : (ch.certainty as Certainty) || "inference";
      return { id: `c${i + 1}`, title: ch.title, evidence: ch.evidence, sourceUrl: s?.url, implication: ch.implication,
        domain: DOMAINS.includes(ch.domain as never) ? ch.domain : "systems/digital twin", certainty, selected: certainty !== "hypothesis" || i < 3 }; }),
    signals: (raw.signals || []).map((g) => { const s = pick(g.source); return { type: g.type, title: g.title, date: g.date || s?.date, explanation: g.explanation, sourceUrl: s?.url }; }).filter((g) => g.sourceUrl),
    sources: [...(website ? [{ title: "Company website", url: website }] : []), ...uniq.map((h) => ({ title: h.title, url: h.url, date: h.date }))],
    provenance: "live", engine: `Claude + ${process.env.TAVILY_API_KEY ? "Tavily" : "Claude web search"}`, generatedAt: now(),
    notes: raw.notes || [],
  };
  return research;
}

interface RawResearch {
  overview?: Partial<Research["overview"]>; portfolio?: Partial<Research["portfolio"]>;
  facts?: { claim: string; source?: number | null; date?: string }[];
  challenges?: { title: string; evidence: string; source?: number | null; implication: string; domain: string; certainty: string }[];
  signals?: { type: string; title: string; date?: string; explanation: string; source?: number | null }[];
  notes?: string[];
}
