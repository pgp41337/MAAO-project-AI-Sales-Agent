import { PRODUCTS, CASE_STUDIES, productById } from "./kb";
import type { Fit, Confidence } from "./types";

/** Every catalogue product name (and short forms) that appear in a text. */
export function mentionedProducts(text: string): string[] {
  const t = text.toLowerCase();
  return PRODUCTS.filter((p) => {
    const short = p.name.replace(/^(Ansys|Synopsys)\s+/, "").toLowerCase();
    return t.includes(p.name.toLowerCase()) || new RegExp(`\\b${short.replace(/[-/]/g, "[-/ ]?")}\\b`, "i").test(t);
  }).map((p) => p.id);
}

/** Products mentioned in generated content that the seller did not approve. */
export function unapprovedMentions(text: string, approved: string[]) {
  return mentionedProducts(text).filter((id) => !approved.includes(id));
}

/** Product-name check: block anything not in the catalogue, enforce case-study/product match and confidence rules. */
export function enforceFits(fits: Partial<Fit>[], allowed: Set<string>): { kept: Partial<Fit>[]; blocked: string[] } {
  const kept: Partial<Fit>[] = [], blocked: string[] = [];
  for (const f of fits) {
    if (!f.productId || !productById(f.productId) || !allowed.has(f.productId)) { blocked.push(String(f.productId)); continue; }
    const cs = CASE_STUDIES.find((c) => c.id === f.caseStudyId);
    if (!cs || !cs.productIds.includes(f.productId)) f.caseStudyId = undefined;
    let conf: Confidence = (["high", "medium", "low"].includes(f.confidence as string) ? f.confidence : "medium") as Confidence;
    if (!f.caseStudyId && conf === "high") { conf = "medium"; f.confidenceReason = (f.confidenceReason || "") + " (capped: no matching published case study)"; }
    if (!f.evidenceUrl && conf === "high") { conf = "medium"; f.confidenceReason = (f.confidenceReason || "") + " (capped: no company-specific source)"; }
    f.confidence = conf;
    kept.push(f);
  }
  return { kept, blocked };
}
