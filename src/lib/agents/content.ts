import { env, hasLLM } from "../env";
import { claudeJSON, claudeText } from "../llm";
import { webSearch } from "../search";
import { caseById, productById, PRODUCTS, CASE_STUDIES } from "../kb";
import { unapprovedMentions } from "../guardrails";
import type { Deck, Email, Opportunity, Persona, Slide } from "../types";
import { now, uid } from "../util";

const approvedFits = (o: Opportunity) => o.fits.filter((f) => o.gate1.productIds.includes(f.productId));
const factsBlock = (o: Opportunity) => {
  const r = o.research!;
  return [
    `Company: ${r.overview.name} — ${r.overview.description}`,
    `Facts (cite only these): ${r.facts.filter((f) => f.verified).map((f) => f.claim).join(" | ")}`,
    `Approved products and fits:\n${approvedFits(o).map((f) => { const p = productById(f.productId)!; const cs = caseById(f.caseStudyId);
      return `- ${p.name} (${p.portfolio}) for "${f.challenge}" — ${f.why}${cs ? ` | Case study: ${cs.customer}: ${cs.outcome}` : ""}`; }).join("\n")}`,
  ].join("\n");
};
const GUARD = "Mention ONLY the approved products listed. Never invent statistics, ROI, customer names or results; use only the case-study outcomes given. Label any assumption as illustrative.";

// ---------------- Personas ----------------
const LEVEL_FOCUS = {
  executive: "Business impact, competitive advantage, cost and time-to-market.",
  director: "Department-level outcomes, engineering productivity and project delivery.",
  technical: "Technical capability, workflow fit, accuracy and relevant use cases.",
} as const;

export async function runPersonas(o: Opportunity): Promise<{ personas: Persona[]; engine: string }> {
  const fits = approvedFits(o);
  const buyers = [...new Set(fits.flatMap((f) => productById(f.productId)!.buyers))];
  let personas: Persona[] = [];
  let engine = "Rule-based (demo mode)";
  if (hasLLM()) {
    try {
      const out = await claudeJSON<{ personas: Omit<Persona, "id" | "verified" | "selected">[] }>(
        "You identify B2B buyer personas for engineering software. Recommend roles (not named people). Return 3 personas: one executive, one director, one technical, chosen for the approved products.",
        `${factsBlock(o)}\nTypical buyer roles from product cards: ${buyers.join(", ")}\nReturn {"personas":[{"role":"","level":"executive|director|technical","department":"","focus":"","whyRelevant":"","angle":""}]}`, 1500);
      personas = out.personas.slice(0, 4).map((p) => ({ ...p, id: uid("p_"), verified: false, selected: true }));
      engine = "Claude persona step";
    } catch (e) { console.error(e); }
  }
  if (!personas.length) {
    const pick = (lvl: Persona["level"], role: string, dept: string): Persona => ({ id: uid("p_"), role, level: lvl, department: dept, focus: LEVEL_FOCUS[lvl],
      whyRelevant: `Owns decisions on ${fits.map((f) => productById(f.productId)!.category.toLowerCase()).slice(0, 2).join(" and ")}.`,
      angle: lvl === "executive" ? "Faster, safer launches with fewer physical prototypes" : lvl === "director" ? "Shorter validation cycles for the team" : "Accuracy and workflow fit for the specific challenge", verified: false, selected: true });
    const semi = fits.some((f) => productById(f.productId)!.domains.some((d) => ["power integrity", "semiconductor design", "verification"].includes(d)));
    personas = semi
      ? [pick("executive", "VP Silicon Engineering", "Engineering"), pick("director", "Director of Physical Design", "SoC implementation"), pick("technical", buyers.find((b) => /package|signoff|thermal/i.test(b)) || "Signoff Lead", "Signoff")]
      : [pick("executive", "Chief Technology Officer", "Engineering"), pick("director", "Head of CAE", "Simulation / CAE"), pick("technical", buyers.find((b) => /thermal|battery|crash/i.test(b)) || "Thermal Engineering Manager", "Vehicle engineering")];
  }
  // Public professional discovery (roles only unless a source explicitly names the person)
  if (hasLLM() && (env.tavilyKey || env.anthropicKey)) {
    try {
      const hits = await webSearch(`"${o.research!.overview.name}" ${personas.map((p) => p.role).slice(0, 2).join(" OR ")} appointed OR head`, { max: 5 });
      if (hits.length) {
        const ok = new Set(hits.map((h) => h.url));
        const out = await claudeJSON<{ matches: { role: string; name: string; title: string; sourceUrl: string; profileUrl?: string }[] }>(
          "Extract named people ONLY if a source snippet explicitly states the person's name AND their current title at the company. Do not guess. Never output emails or phone numbers.",
          `Company: ${o.research!.overview.name}\nRoles: ${personas.map((p) => p.role).join(", ")}\nSources:\n${hits.map((h) => `${h.url}\n${h.content}`).join("\n\n")}\nReturn {"matches":[{"role":"(one of the roles)","name":"","title":"","sourceUrl":"","profileUrl":""}]}`, 800);
        for (const m of out.matches || []) {
          const p = personas.find((x) => x.role === m.role && !x.person);
          if (p && ok.has(m.sourceUrl)) { p.person = { name: m.name, title: m.title, sourceUrl: m.sourceUrl, profileUrl: m.profileUrl?.startsWith("https://") ? m.profileUrl : undefined }; p.verified = true; }
        }
      }
    } catch (e) { console.error("people search", e); }
  }
  return { personas, engine };
}

// ---------------- Email ----------------
export async function runEmail(o: Opportunity, persona: Persona, opts: { tone?: string; instruction?: string; productIds?: string[]; current?: Email }): Promise<Email> {
  const productIds = (opts.productIds?.length ? opts.productIds : o.gate1.productIds).filter((id) => o.gate1.productIds.includes(id));
  const fits = o.fits.filter((f) => productIds.includes(f.productId));
  const cs = caseById(fits.find((f) => f.caseStudyId)?.caseStudyId);
  const tone = opts.tone || "professional";
  if (hasLLM()) {
    const style = { executive: "Business-oriented: strategic value, cost and time-to-market, competitive advantage. 90-130 words.",
      director: "Department-level: engineering productivity, project outcomes, operational efficiency. 110-150 words.",
      technical: "Technical: the specific engineering problem, product capability, relevant case study. 120-170 words." }[persona.level];
    const prompt = `${factsBlock(o)}\nProducts to pitch in this email: ${productIds.map((id) => productById(id)!.name).join(", ")}\nRecipient: ${persona.person ? `${persona.person.name}, ${persona.person.title}` : persona.role} (${persona.level}). Focus: ${persona.focus}. Angle: ${persona.angle}\nStyle: ${style} Tone: ${tone}.\n${opts.current ? `Current draft to revise:\nSubject: ${opts.current.subject}\n${opts.current.body}\n` : ""}${opts.instruction ? `Seller instruction: ${opts.instruction}\n` : ""}${GUARD} No "I hope this email finds you well". Open with a company-specific observation. End with a low-friction ask for a 20-minute conversation. Sign off as "[Your name]".\nReturn {"subject":"","body":""}`;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const out = await claudeJSON<{ subject: string; body: string }>("You write concise, personalised B2B outreach for enterprise engineering software sellers.", prompt + (attempt ? "\nYOUR PREVIOUS DRAFT MENTIONED UNAPPROVED PRODUCTS. Remove them." : ""), 1200);
        if (!unapprovedMentions(out.subject + out.body, productIds).length)
          return { ...out, productIds, caseStudyId: cs?.id, tone, updatedAt: now(), engine: "Claude content step" };
      } catch (e) { console.error(e); break; }
    }
  }
  return { ...templateEmail(o, persona, productIds, tone, opts.instruction), productIds, caseStudyId: cs?.id, tone, updatedAt: now(), engine: "Template (demo mode, no LLM)" };
}

function templateEmail(o: Opportunity, p: Persona, ids: string[], tone: string, instruction?: string) {
  const r = o.research!; const fits = o.fits.filter((f) => ids.includes(f.productId));
  const names = ids.map((id) => productById(id)!.name);
  const fact = r.facts.find((f) => f.verified)?.claim || r.overview.description;
  const cs = caseById(fits.find((f) => f.caseStudyId)?.caseStudyId);
  const short = /short/i.test(instruction || "") ;
  const greet = p.person ? `Hi ${p.person.name.split(" ")[0]},` : `Hi [First name],`;
  const opener = `${fact.replace(/\.$/, "")} — that caught my attention.`;
  let mid: string;
  if (p.level === "executive" || /business/i.test(instruction || ""))
    mid = `Teams in your position are using ${names.join(" and ")} to cut physical prototypes and bring validation forward, so launches carry less risk.`;
  else if (p.level === "director")
    mid = `For ${fits.map((f) => f.challenge.toLowerCase()).slice(0, 2).join(" and ")}, ${names.join(" and ")} let simulation teams run more design variants per cycle and catch issues before hardware.`;
  else mid = fits.map((f) => `${productById(f.productId)!.name}: ${productById(f.productId)!.description}`).join(" ");
  const proof = cs ? `\n\nFor context, ${cs.customer} used ${productById(cs.productIds[0])!.name} for a similar problem: ${cs.outcome}` : "";
  const body = short ? `${greet}\n\n${opener} ${mid}\n\nOpen to a 20-minute conversation next week?\n\nBest,\n[Your name]`
    : `${greet}\n\n${opener}\n\n${mid}${proof}\n\nWould a 20-minute conversation in the next two weeks be useful? I can bring a short walkthrough specific to ${r.overview.name}.\n\nBest regards,\n[Your name]`;
  return { subject: `${r.overview.name}: ${fits[0]?.challenge || "engineering simulation"}`.slice(0, 90) + (tone === "friendly" ? " — quick idea" : ""), body };
}

// ---------------- Slides ----------------
export async function runSlides(o: Opportunity, d: Pick<Deck, "productIds" | "personaId" | "objective" | "tone" | "count" | "instructions">, onlyIndex?: number): Promise<Deck> {
  const productIds = d.productIds.filter((id) => o.gate1.productIds.includes(id));
  const persona = o.personas.find((p) => p.id === d.personaId);
  let slides: Slide[] | null = null; let engine = "Template (demo mode, no LLM)";
  if (hasLLM()) {
    try {
      const existing = o.deck?.slides || [];
      const out = await claudeJSON<{ slides: { title: string; bullets: string[]; notes: string }[] }>(
        "You build concise enterprise sales pitch outlines. 3-5 bullets per slide, max 18 words each.",
        `${factsBlock(o)}\nProducts in deck: ${productIds.map((id) => productById(id)!.name).join(", ")}\nAudience: ${persona?.role || "engineering leadership"} (${persona?.level || "director"})\nObjective: ${d.objective}\nTone: ${d.tone}\nSlides: ${d.count}. Default structure: 1 Understanding Your Business, 2 The Engineering Challenge, 3 Our Proposed Solution, 4 Customer Proof, 5 Business Value and Next Steps.\n${d.instructions ? `Extra instructions: ${d.instructions}\n` : ""}${onlyIndex !== undefined ? `Regenerate ONLY slide ${onlyIndex + 1} ("${existing[onlyIndex]?.title}") — return an array with exactly one slide.\n` : ""}${GUARD}\nReturn {"slides":[{"title":"","bullets":[""],"notes":""}]}`, 3000);
      const txt = JSON.stringify(out);
      if (!unapprovedMentions(txt, productIds).length) { slides = out.slides.map((s) => ({ ...s, id: uid("s_") })); engine = "Claude content step"; }
    } catch (e) { console.error(e); }
  }
  if (!slides) slides = templateSlides(o, productIds, d.count);
  let final = slides;
  if (onlyIndex !== undefined && o.deck) { final = [...o.deck.slides]; final[onlyIndex] = (slides.length === 1 ? slides[0] : slides[onlyIndex]) || final[onlyIndex]; }
  return { ...d, productIds, slides: final, engine, updatedAt: now(), stale: false };
}

function templateSlides(o: Opportunity, ids: string[], count: number): Slide[] {
  const r = o.research!; const fits = o.fits.filter((f) => ids.includes(f.productId));
  const s = (title: string, bullets: string[], notes = ""): Slide => ({ id: uid("s_"), title, bullets: bullets.filter(Boolean), notes });
  const base = [
    s("Understanding Your Business", [r.overview.description, ...r.overview.segments.slice(0, 3).map((x) => `Segment: ${x}`)], "Confirm priorities with the customer before moving on."),
    s("The Engineering Challenge", fits.map((f) => `${f.challenge} — ${f.evidence}`).slice(0, 4), "Challenges are evidence-backed inferences, not confirmed customer problems."),
    s("Our Proposed Solution", fits.map((f) => `${productById(f.productId)!.name} (${productById(f.productId)!.portfolio}): ${f.why}`)),
    s("Customer Proof", fits.map((f) => caseById(f.caseStudyId)).filter(Boolean).map((c) => `${c!.customer} (${c!.industry}): ${c!.outcome}`), "All outcomes are from published sources; see references."),
    s("Business Value and Next Steps", ["Illustrative value: fewer physical prototypes and earlier design validation (to be quantified jointly)", "Proposed: 60-minute technical deep-dive with your CAE / engineering team", "Pilot scope agreed against one challenge above", "Success criteria defined before the pilot starts"], "Illustrative assumptions — no ROI figures claimed."),
  ];
  while (base.length < count) base.splice(base.length - 1, 0, s("Implementation Approach", ["Discovery workshop", "Pilot on one programme", "Scale across teams"]));
  return base.slice(0, Math.max(1, count));
}

// ---------------- Assistant ----------------
export async function runAssistant(o: Opportunity, question: string): Promise<string> {
  const ctx = `${factsBlock(o)}\nAll fits (approved or not): ${o.fits.map((f) => `${productById(f.productId)!.name} [${f.confidence}; ${f.confidenceReason}] evidence: ${f.evidence} (${f.evidenceUrl || "no source"})`).join("\n")}\nCatalogue (only these products exist): ${PRODUCTS.map((p) => `${p.name}: ${p.solves.join(", ")}`).join("; ")}\nCase studies: ${CASE_STUDIES.map((c) => `${c.customer} — ${c.outcome}`).join("; ")}`;
  if (hasLLM()) {
    const hist = o.chat.slice(-8);
    return claudeText(`You are PitchPilot's in-opportunity sales assistant. Answer using ONLY this opportunity's research and the approved knowledge base below. Cite source URLs when you rely on evidence. If something is unknown, say so. Never invent products, customers or numbers.\n\n${ctx}`,
      [...hist, { role: "user", content: question }], 900);
  }
  const q = question.toLowerCase();
  const fit = o.fits.find((f) => q.includes(productById(f.productId)!.name.toLowerCase().replace(/^(ansys|synopsys) /, "")));
  if (fit) { const p = productById(fit.productId)!; const cs = caseById(fit.caseStudyId);
    return `**${p.name}** is recommended for “${fit.challenge}”.\n\nWhy: ${fit.why}\nEvidence: ${fit.evidence}${fit.evidenceUrl ? ` (${fit.evidenceUrl})` : ""}\nConfidence: ${fit.confidence} — ${fit.confidenceReason}${cs ? `\nCustomer proof: ${cs.customer}: ${cs.outcome} (${cs.sourceUrl})` : ""}\n\n_Demo mode: rule-based answer. Add ANTHROPIC_API_KEY for full conversational answers._`; }
  if (q.includes("priorit")) { const top = [...o.fits].sort((a, b) => "hml".indexOf(a.confidence[0]) - "hml".indexOf(b.confidence[0]))[0];
    return top ? `Start with **${productById(top.productId)!.name}** — it has the strongest confidence (${top.confidence}): ${top.confidenceReason}` : "No fits yet."; }
  if (q.includes("competitor")) return "Acknowledge their current tool, ask what it does not cover well today, and offer a side-by-side on one challenge using the case study as reference. Avoid disparaging the competitor.\n\n_Demo mode answer._";
  return "In demo mode I can explain any recommended product (name it), suggest which to prioritise, or how to handle a competitor objection. Add ANTHROPIC_API_KEY for full answers.";
}
