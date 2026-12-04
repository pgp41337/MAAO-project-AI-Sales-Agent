import { hasLLM } from "../env";
import { claudeJSON } from "../llm";
import { CHALLENGE_MAP, PRODUCTS, CASE_STUDIES, bestCase, casesForProduct, productById } from "../kb";
import { enforceFits } from "../guardrails";
import type { Challenge, Confidence, Fit, Opportunity } from "../types";
import { uid } from "../util";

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

export async function runFit(o: Opportunity): Promise<{ fits: Fit[]; note: string; engine: string }> {
  const r = o.research!;
  const challenges = r.challenges.filter((c) => c.selected);
  const exclude = o.mode === "expansion" ? o.existingProducts : [];
  const existingPortfolios = new Set(o.existingProducts.map((id) => productById(id)?.portfolio));
  const otherBoost = (id: string) => (o.mode === "expansion" && existingPortfolios.size === 1 && !existingPortfolios.has(productById(id)?.portfolio) ? 1.5 : 0);

  const retrieved = challenges.map((ch) => ({ ch, cands: retrieve(ch, exclude).map((x) => ({ ...x, score: x.score + otherBoost(x.id) })).sort((a, b) => b.score - a.score) }));
  const allowed = new Set(retrieved.flatMap((x) => x.cands.map((c) => c.id)));

  if (hasLLM() && allowed.size) {
    const cards = [...allowed].map((id) => { const p = productById(id)!;
      return `PRODUCT id=${p.id} | ${p.name} | ${p.portfolio} | domains: ${p.domains.join(", ")} | solves: ${p.solves.join("; ")} | industries: ${p.industries.join(", ")}\n  CASE STUDIES: ${casesForProduct(id).map((c) => `${c.id}: ${c.customer} (${c.industry}) — ${c.challenge} → ${c.outcome}`).join(" || ") || "none"}`; }).join("\n");
    const chText = challenges.map((c) => `${c.id} [${c.domain}, ${c.certainty}] ${c.title} — evidence: ${c.evidence} (source: ${c.sourceUrl || "none"})`).join("\n");
    const system = `You are a solutions engineer for a company selling both chip-design (EDA, Synopsys) and multiphysics simulation (Ansys) software.
Choose products ONLY from the retrieved PRODUCT ids. Never name any other product. Attach one retrieved case study id that lists that product, from the same or a nearby industry, or null.
${o.mode === "expansion" ? `Expansion mode: the customer already uses ${o.existingProducts.map((id) => productById(id)?.name).join(", ")}. Exclude those and prefer products from the other portfolio.` : "New prospect mode."}
Confidence: high = direct company evidence + matching case study; medium = industry-level relevance or weaker evidence; low = weak evidence/hypothesis.
Return 2-4 fits. If evidence is thin, return fewer and say why in "note".`;
    const user = `Company: ${r.overview.name} (${r.overview.industry})\nCHALLENGES:\n${chText}\n\nRETRIEVED KNOWLEDGE BASE:\n${cards}\n\nReturn {"fits":[{"productId":"","challengeId":"","why":"","evidence":"","caseStudyId":"","confidence":"high|medium|low","confidenceReason":""}],"note":""}`;
    try {
      const out = await claudeJSON<{ fits: Partial<Fit>[]; note?: string }>(system, user, 3000);
      const { kept, blocked } = enforceFits(out.fits.map((f) => ({ ...f, evidenceUrl: challenges.find((c) => c.id === f.challengeId)?.sourceUrl })), allowed);
      const fits = dedupe(kept).slice(0, 4).map((f) => finalize(f, challenges));
      if (fits.length) return { fits, note: [out.note, blocked.length ? `Product-name check blocked: ${blocked.join(", ")}` : ""].filter(Boolean).join(" "), engine: "Claude technical-fit agent + product-name check" };
    } catch (e) { console.error("fit llm failed, using rules", e); }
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
  return { fits, note: fits.length < 2 ? "Evidence is thin: fewer than two products could be matched." : "", engine: "Rule-based retrieval (demo mode, no LLM)" };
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
