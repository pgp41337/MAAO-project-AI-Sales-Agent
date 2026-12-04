"use client";
import type { Opportunity } from "./types";
import { caseById, productById } from "./kb";
import { STATUS_LABEL } from "./types";

const slug = (s: string) => s.replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
export function download(name: string, data: Blob | string, type = "text/plain") {
  const blob = typeof data === "string" ? new Blob([data], { type }) : data;
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function pdfDoc(title: string, sub: string) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 48;
  let y = M;
  const ensure = (h: number) => { if (y + h > H - M) { doc.addPage(); y = M; } };
  const text = (t: string, size = 10.5, opts: { bold?: boolean; color?: [number, number, number]; gap?: number; indent?: number } = {}) => {
    doc.setFont("helvetica", opts.bold ? "bold" : "normal"); doc.setFontSize(size); doc.setTextColor(...(opts.color || [31, 36, 48]));
    const lines = doc.splitTextToSize(t.replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ]/g, (c) => ({ "—": "-", "–": "-", "’": "'", "‘": "'", "“": '"', "”": '"', "…": "...", "•": "-", "≥": ">=", "→": "->", "°": " deg" } as Record<string, string>)[c] ?? ""), W - M * 2 - (opts.indent || 0));
    for (const l of lines) { ensure(size * 1.35); doc.text(l, M + (opts.indent || 0), y); y += size * 1.35; }
    y += opts.gap ?? 4;
  };
  const h = (t: string) => { y += 8; ensure(30); text(t, 13, { bold: true, color: [11, 21, 51], gap: 6 }); };
  doc.setFillColor(11, 21, 51); doc.rect(0, 0, W, 6, "F");
  text(title, 20, { bold: true, color: [11, 21, 51] }); text(sub, 9.5, { color: [107, 114, 128], gap: 12 });
  return { doc, text, h, save: (n: string) => doc.save(n) };
}

function researchSections(o: Opportunity, p: Awaited<ReturnType<typeof pdfDoc>>) {
  const r = o.research!; const { text, h } = p;
  if (r.provenance === "demo") text("DEMONSTRATION DATA - pre-verified public facts used because no AI key is configured.", 9, { color: [180, 83, 9] });
  h("Company overview");
  text(r.overview.description);
  text(`Website: ${r.overview.website || "-"}   HQ: ${r.overview.hq || "-"}   Industry: ${r.overview.industry}`, 9.5);
  if (r.overview.segments.length) text(`Segments: ${r.overview.segments.join("; ")}`, 9.5);
  h("Key facts (with sources)");
  r.facts.forEach((f) => text(`- ${f.claim}  [${f.verified ? f.sourceUrl : "UNVERIFIED"}${f.date ? `, ${f.date}` : ""}]`, 9.5, { indent: 6 }));
  h("Engineering challenges");
  r.challenges.forEach((c) => { text(`${c.title}  (${c.certainty}, ${c.domain})`, 10.5, { bold: true }); text(`Evidence: ${c.evidence}`, 9.5, { indent: 8 }); text(`Business implication: ${c.implication}`, 9.5, { indent: 8 }); text(`Source: ${c.sourceUrl || "unverified"}`, 8.5, { indent: 8, color: [59, 91, 253], gap: 8 }); });
  h("Buying signals");
  r.signals.forEach((s) => text(`- ${s.date || "n.d."} - ${s.type}: ${s.title}. ${s.explanation} [${s.sourceUrl}]`, 9.5, { indent: 6 }));
  h("Sources"); r.sources.forEach((s, i) => text(`${i + 1}. ${s.title} - ${s.url}${s.date ? ` (${s.date})` : ""}`, 8.5));
  if (r.notes.length) { h("Could not verify"); r.notes.forEach((n) => text(`- ${n}`, 9.5)); }
}

function recSections(o: Opportunity, p: Awaited<ReturnType<typeof pdfDoc>>, onlySelected = false) {
  const { text, h } = p;
  h(onlySelected ? "Selected products" : "Product recommendations");
  o.fits.filter((f) => !onlySelected || f.selected).forEach((f) => {
    const pr = productById(f.productId)!; const cs = caseById(f.caseStudyId);
    text(`${pr.name} (${pr.portfolio} - ${pr.category}) - ${f.confidence.toUpperCase()} confidence${f.selected ? "" : " - not selected"}`, 11, { bold: true });
    text(`Challenge: ${f.challenge}`, 9.5, { indent: 8 }); text(`Why: ${f.why}`, 9.5, { indent: 8 });
    text(`Evidence: ${f.evidence} [${f.evidenceUrl || "unverified"}]`, 9.5, { indent: 8 });
    text(`Confidence rationale: ${f.confidenceReason}`, 9.5, { indent: 8 });
    if (cs) text(`Customer proof: ${cs.customer} (${cs.industry}) - ${cs.outcome} [${cs.sourceUrl}]`, 9.5, { indent: 8 });
    if (f.notes) text(`Seller notes: ${f.notes}`, 9.5, { indent: 8 });
    text(`Product page: ${pr.sourceUrl}`, 8.5, { indent: 8, color: [59, 91, 253], gap: 10 });
  });
}

function deckSections(o: Opportunity, p: Awaited<ReturnType<typeof pdfDoc>>) {
  if (!o.deck) return; const { text, h } = p;
  o.deck.slides.forEach((s, i) => { h(`Slide ${i + 1}: ${s.title}`); s.bullets.forEach((b) => text(`- ${b}`, 10.5, { indent: 8 })); if (s.notes) text(`Notes: ${s.notes}`, 9, { color: [107, 114, 128] }); });
}

const sub = (o: Opportunity) => `${o.company} - ${o.mode === "expansion" ? "Existing account expansion" : "New prospect"} - generated ${new Date().toLocaleDateString()} by PitchPilot`;

export async function pdfResearch(o: Opportunity) { const p = await pdfDoc(`Account research: ${o.research?.overview.name}`, sub(o)); researchSections(o, p); p.save(`${slug(o.company)}-research.pdf`); }
export async function pdfRecommendations(o: Opportunity) { const p = await pdfDoc(`Product recommendations: ${o.research?.overview.name}`, sub(o)); recSections(o, p); p.save(`${slug(o.company)}-recommendations.pdf`); }
export async function pdfDeck(o: Opportunity) { const p = await pdfDoc(`Pitch: ${o.research?.overview.name}`, sub(o)); deckSections(o, p); p.save(`${slug(o.company)}-pitch.pdf`); }
export async function pdfPackage(o: Opportunity) {
  const p = await pdfDoc(`Sales preparation package: ${o.research?.overview.name}`, sub(o) + ` - status: ${STATUS_LABEL[o.status]}`);
  researchSections(o, p); recSections(o, p, true);
  p.h("Personas"); o.personas.filter((x) => x.selected).forEach((x) => p.text(`- ${x.role}${x.person ? ` (${x.person.name}, source: ${x.person.sourceUrl})` : " (suggested role)"}: ${x.angle}`, 9.5));
  Object.entries(o.emails).forEach(([pid, e]) => { p.h(`Email - ${o.personas.find((x) => x.id === pid)?.role || "persona"}`); p.text(`Subject: ${e.subject}`, 10, { bold: true }); p.text(e.body, 10); });
  deckSections(o, p);
  p.h("Approval history"); o.audit.filter((a) => /gate|gmail|input/.test(a.type)).forEach((a) => p.text(`${a.at.slice(0, 16).replace("T", " ")} - ${a.type}: ${a.detail}`, 8.5));
  p.save(`${slug(o.company)}-package.pdf`);
}

export async function pptxDeck(o: Opportunity) {
  if (!o.deck) return;
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS(); pptx.layout = "LAYOUT_WIDE";
  const t = pptx.addSlide(); t.background = { color: "0B1533" };
  t.addText(o.research?.overview.name || o.company, { x: 0.6, y: 2.4, w: 12, h: 1, fontSize: 40, bold: true, color: "FFFFFF", fontFace: "Arial" });
  t.addText(o.deck.objective, { x: 0.6, y: 3.4, w: 12, h: 0.6, fontSize: 18, color: "C7D2FE", fontFace: "Arial" });
  o.deck.slides.forEach((s, i) => {
    const sl = pptx.addSlide(); sl.background = { color: "F4F6FB" };
    sl.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.12, fill: { color: "3B5BFD" } });
    sl.addText(`${i + 1}`, { x: 0.6, y: 0.4, w: 0.6, h: 0.4, fontSize: 12, color: "6B7280" });
    sl.addText(s.title, { x: 0.6, y: 0.7, w: 12, h: 0.9, fontSize: 30, bold: true, color: "0B1533", fontFace: "Arial" });
    sl.addText(s.bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })), { x: 0.8, y: 1.8, w: 11.6, h: 4.8, fontSize: 18, color: "1F2430", valign: "top", paraSpaceAfter: 10, fontFace: "Arial" });
    if (s.notes) sl.addNotes(s.notes);
  });
  await pptx.writeFile({ fileName: `${slug(o.company)}-pitch.pptx` });
}

const csvCell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
export function csvProducts(o: Opportunity, selectedOnly = true) {
  const rows = [["Product", "Portfolio", "Category", "Challenge", "Why", "Evidence", "Evidence URL", "Case study", "Case outcome", "Case URL", "Confidence", "Selected", "Approved"]];
  o.fits.filter((f) => !selectedOnly || f.selected).forEach((f) => { const p = productById(f.productId)!; const c = caseById(f.caseStudyId);
    rows.push([p.name, p.portfolio, p.category, f.challenge, f.why, f.evidence, f.evidenceUrl || "", c?.customer || "", c?.outcome || "", c?.sourceUrl || "", f.confidence, String(f.selected), String(o.gate1.productIds.includes(f.productId))]); });
  download(`${slug(o.company)}-${selectedOnly ? "selected-products" : "evidence"}.csv`, rows.map((r) => r.map(csvCell).join(",")).join("\n"), "text/csv");
}
export function jsonPackage(o: Opportunity) { download(`${slug(o.company)}-package.json`, JSON.stringify(o, null, 2), "application/json"); }
export function outline(o: Opportunity) {
  if (!o.deck) return;
  download(`${slug(o.company)}-outline.md`, `# ${o.research?.overview.name} — ${o.deck.objective}\n\n` + o.deck.slides.map((s, i) => `## ${i + 1}. ${s.title}\n${s.bullets.map((b) => `- ${b}`).join("\n")}${s.notes ? `\n\n> Notes: ${s.notes}` : ""}`).join("\n\n"), "text/markdown");
}
export function emailFile(o: Opportunity, pid: string) {
  const e = o.emails[pid]; if (!e) return;
  download(`${slug(o.company)}-${slug(o.personas.find((p) => p.id === pid)?.role || "email")}.eml`, `Subject: ${e.subject}\nContent-Type: text/plain; charset=UTF-8\n\n${e.body}`, "message/rfc822");
}
