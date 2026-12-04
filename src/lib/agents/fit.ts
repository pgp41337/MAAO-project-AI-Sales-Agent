import { hasLLM } from "../env";
import { runAgent, type AgentTool } from "../agentLoop";
import { providerLabel } from "../env";
import { FIT } from "../prompts";
import { CHALLENGE_MAP, PRODUCTS, CASE_STUDIES, DOMAINS, bestCase, casesForProduct, productById } from "../kb";
import { enforceFits } from "../guardrails";
import type { Challenge, Confidence, Fit, Opportunity, TraceStep } from "../types";

const MAX_RETRIEVALS = 6;
import { uid } from "../util";

/** Free-text retrieval over product cards (used by the agent's search_knowledge_base tool). */
export function searchKB(query: string, domain: string | undefined, exclude: string[]) {
  const pseudo = { id: "q", title: query, evidence: "", implication: "", domain: domain || "", certainty: "inference", selected: true } as Challenge;
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 5));
  const base = new Map(retrieve(pseudo, exclude).map((x) => [x.id, x.score]));
  for (const p of PRODUCTS) {
    if (exclude.includes(p.id)) continue;
    const hay = `${p.name} ${p.category} ${p.description} ${p.solves.join(" ")} ${p.domains.join(" ")}`.toLowerCase();
    const s = words.filter((w) => hay.includes(w)).length + (domain && p.domains.includes(domain as never) ? 2 : 0);
    if (s) base.set(p.id, (base.get(p.id) || 0) + s);
  }
  return [...base.entries()].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score);
}

/** Retrieval: rank catalogue products for each challenge by domain + keyword overlap (top-k = 6). */
export function retrieve(ch: Challenge, exclude: string[]): { id: string; score: number }[] {
  const text = `${ch.title} ${ch.evidence} ${ch.implication}`.toLowerCase();
  const scores = new Map<string, number>();
  const add = (id: string, s: number) => !exclude.includes(id) && scores.set(id, (scores.get(id) || 0) + s);
  for (const row of CHALLENGE_MAP) {
    const hitsKw = row.keywords.filter((k) => text.includes(k)).length;
    if (hitsKw) row.productIds.forEach((id, i) => add(id, hitsKw * 2 - i * 0.5));
    if (row.domain === ch.domain) row.productIds.forEach((id, i) => add(id, 2 - i * 0.5));
  }
  for (const p of PRODUCTS) {
    if (p.domains.includes(ch.domain as never)) add(p.id, 1);
    p.solves.forEach((s) => s.split(/\s+/).some((w) => w.length > 5 && text.includes(w)) && add(p.id, 0.5));
  }
  return [...scores.entries()].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score).slice(0, 6);
}

function confidenceFor(ch: Challenge, csIndustry: string | undefined, industry: string): { c: Confidence; why: string } {
  const sameInd = !!csIndustry && industry && csIndustry.split(/[ ()]/)[0].toLowerCase() === industry.split(/[ /(]/)[0].toLowerCase();
  if (ch.certainty !== "hypothesis" && ch.sourceUrl && csIndustry && (sameInd || /automotive|semiconductor/.test(csIndustry)))
    return { c: "high", why: "Company-specific cited evidence and a closely matching published case study." };
  if (ch.certainty === "hypothesis" || !ch.sourceUrl) return { c: "low", why: "Inferred opportunity with weak or industry-level evidence; validate with the account." };
  return { c: "medium", why: "Strong industry relevance; limited company-specific evidence or case-study match." };
}

export async function runFit(o: Opportunity): Promise<{ fits: Fit[]; note: string; engine: string; trace: TraceStep[] }> {
  const r = o.research!;
  const challenges = r.challenges.filter((c) => c.selected);
  const exclude = o.mode === "expansion" ? o.existingProducts : [];
  const existingPortfolios = new Set(o.existingProducts.map((id) => productById(id)?.portfolio));
  const otherBoost = (id: string) => (o.mode === "expansion" && existingPortfolios.size === 1 && !existingPortfolios.has(productById(id)?.portfolio) ? 1.5 : 0);

  const retrieved = challenges.map((ch) => ({ ch, cands: retrieve(ch, exclude).map((x) => ({ ...x, score: x.score + otherBoost(x.id) })).sort((a, b) => b.score - a.score) }));

  if (hasLLM()) {
    const retrieved = new Set<string>(); const seenCases = new Set<string>();
    const tools: AgentTool[] = [
      { name: "search_knowledge_base", costly: true,
        description: "Retrieve up to 6 product cards from the approved catalogue that match an engineering problem. Optionally filter by domain.",
        input_schema: { type: "object", properties: { query: { type: "string" }, domain: { type: "string", enum: DOMAINS } }, required: ["query"] },
        run: async (i) => {
          const hits = searchKB(String(i.query), i.domain as string | undefined, exclude).map((h) => ({ ...h, score: h.score + otherBoost(h.id) })).sort((a, b) => b.score - a.score).slice(0, 6);
          hits.forEach((h) => retrieved.add(h.id));
          if (!hits.length) return "No matching products in the approved catalogue.";
          return hits.map(({ id }) => { const p = productById(id)!; return `id=${p.id} | ${p.name} | ${p.portfolio} | ${p.category} | domains: ${p.domains.join(", ")} | solves: ${p.solves.join("; ")} | industries: ${p.industries.join(", ")}`; }).join("\n");
        } },
      { name: "get_case_studies", costly: true,
        description: "List published customer case studies for a product id returned by search_knowledge_base.",
        input_schema: { type: "object", properties: { product_id: { type: "string" } }, required: ["product_id"] },
        run: async (i) => {
          const id = String(i.product_id); if (!retrieved.has(id)) return "Retrieve this product with search_knowledge_base first.";
          const cs = casesForProduct(id); cs.forEach((c) => seenCases.add(c.id));
          return cs.length ? cs.map((c) => `case_id=${c.id} | ${c.customer} (${c.industry}) | challenge: ${c.challenge} | outcome: ${c.outcome}`).join("\n") : "No published case study for this product.";
        } },
    ];
    const finish: AgentTool = { name: "finish_fits", description: "Return 2-4 fits (fewer if evidence is thin).", run: async () => "",
      input_schema: { type: "object", required: ["fits"], properties: { note: { type: "string" }, fits: { type: "array", items: { type: "object", required: ["productId", "challengeId", "why", "confidence"], properties: {
        productId: { type: "string" }, challengeId: { type: "string" }, why: { type: "string" }, evidence: { type: "string" }, caseStudyId: { type: ["string", "null"] },
        confidence: { type: "string", enum: ["high", "medium", "low"] }, confidenceReason: { type: "string" } } } } } } };
    const chText = challenges.map((c) => `${c.id} [${c.domain}, ${c.certainty}] ${c.title} — evidence: ${c.evidence} (source: ${c.sourceUrl || "none"})`).join("\n");
    const user = `Company: ${r.overview.name} (${r.overview.industry})\nMode: ${o.mode}${o.mode === "expansion" ? ` — already uses: ${o.existingProducts.map((id) => productById(id)?.name).join(", ")}` : ""}\nCHALLENGES:\n${chText}\nRetrieval budget: ${MAX_RETRIEVALS} tool calls.`;
    try {
      const { result, trace, calls } = await runAgent({ name: "Technical fit agent", system: FIT.system, user, tools, finishTool: finish, maxCalls: MAX_RETRIEVALS });
      const out = result as { fits?: Partial<Fit>[]; note?: string };
      const { kept, blocked } = enforceFits((out.fits || []).map((f) => ({ ...f, caseStudyId: f.caseStudyId && seenCases.has(f.caseStudyId) ? f.caseStudyId : undefined, evidenceUrl: challenges.find((c) => c.id === f.challengeId)?.sourceUrl })), retrieved);
      trace.push({ at: new Date().toISOString(), kind: "guardrail", tool: "product-name check", summary: blocked.length ? `Blocked products not retrieved from the catalogue: ${blocked.join(", ")}` : `Passed: all ${kept.length} products came from retrieved catalogue cards` });
      const fits = dedupe(kept).slice(0, 4).map((f) => finalize(f, challenges));
      if (fits.length) return { fits, note: out.note || "", engine: `Technical fit agent (${providerLabel()} tool-use loop, ${calls}/${MAX_RETRIEVALS} retrievals) + product-name check`, trace };
    } catch (e) { console.error("fit agent failed, using rules", e); }
  }

  // Deterministic fallback: best product per challenge, unique, highest score first.
  const used = new Set<string>(); const fits: Fit[] = [];
  for (const { ch, cands } of retrieved) {
    const top = cands.find((c) => !used.has(c.id));
    if (!top) continue; used.add(top.id);
    const p = productById(top.id)!; const cs = bestCase(top.id, r.overview.industry);
    const conf = confidenceFor(ch, cs?.industry, r.overview.industry);
    fits.push({ id: uid("f_"), productId: top.id, challengeId: ch.id, challenge: ch.title,
      why: `${p.name} addresses ${bestSolve(p.solves, ch)} — directly relevant to “${ch.title.toLowerCase()}”.`,
      evidence: ch.evidence, evidenceUrl: ch.sourceUrl, caseStudyId: cs?.id, confidence: conf.c, confidenceReason: conf.why,
      selected: conf.c !== "low", notes: "", origin: "ai", history: [] });
    if (fits.length === 4) break;
  }
  return { fits, note: fits.length < 2 ? "Evidence is thin: fewer than two products could be matched." : "", engine: "Rule-based retrieval (demo mode, no LLM)",
    trace: [{ at: new Date().toISOString(), kind: "info", summary: "Demo mode: deterministic retrieval over the knowledge base (no agent). Add ANTHROPIC_API_KEY for the agentic run." }] };
}

function bestSolve(solves: string[], ch: Challenge) {
  const words = `${ch.title} ${ch.evidence} ${ch.implication} ${ch.domain}`.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 5));
  return [...solves].sort((a, b) => words.filter((w) => b.includes(w)).length - words.filter((w) => a.includes(w)).length)[0];
}
const dedupe = (f: Partial<Fit>[]) => f.filter((x, i) => f.findIndex((y) => y.productId === x.productId) === i);
function finalize(f: Partial<Fit>, chs: Challenge[]): Fit {
  const ch = chs.find((c) => c.id === f.challengeId);
  return { id: uid("f_"), productId: f.productId!, challengeId: ch?.id, challenge: ch?.title || "", why: f.why || "",
    evidence: f.evidence || ch?.evidence || "", evidenceUrl: ch?.sourceUrl, caseStudyId: f.caseStudyId || undefined,
    confidence: f.confidence as Confidence, confidenceReason: f.confidenceReason || "", selected: f.confidence !== "low",
    notes: "", origin: "ai", history: [] };
}

export { CASE_STUDIES };
