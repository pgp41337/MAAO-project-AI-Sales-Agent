// End-to-end smoke test against a running server (default http://localhost:3000). Works in demo mode (no keys).
const BASE = process.env.BASE_URL || "http://localhost:3000";
let ok = 0, bad = 0;
const check = (cond, msg) => { if (cond) { ok++; console.log("  ✓", msg); } else { bad++; console.log("  ✗", msg); } };
async function session() {
  const r = await fetch(`${BASE}/api/auth/demo`, { method: "POST" });
  const cookie = r.headers.get("set-cookie")?.split(";")[0];
  const call = async (path, body, method) => {
    const res = await fetch(BASE + path, { method: method || (body ? "POST" : "GET"), headers: { "content-type": "application/json", cookie }, body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    return { status: res.status, text, json: (() => { try { return JSON.parse(text); } catch { return null; } })() };
  };
  return call;
}
async function research(call, body) {
  const r = await call("/api/research", body);
  const events = r.text.trim().split("\n").map((l) => JSON.parse(l));
  return { events, done: events.find((e) => e.type === "done"), error: events.find((e) => e.type === "error") };
}

const A = await session(), B = await session();
console.log("Scenario 1 — Tata Motors, new prospect");
const t = await research(A, { company: "Tata Motors", mode: "new_prospect" });
check(t.done, "research + fit completed");
check(t.events.filter((e) => e.type === "stage").length >= 4, "real progress stages streamed");
let o1 = (await A(`/api/opportunities/${t.done.id}`)).json;
check(o1.research.sources.every((s) => s.url.startsWith("https://")), "all sources are clickable https URLs");
const names1 = o1.fits.map((f) => f.productId); console.log("    products:", names1.join(", "));
check(o1.fits.length >= 2 && o1.fits.length <= 4, "2–4 recommendations");

console.log("Scenario 2 — Renesas, expansion (uses Fusion Compiler, VCS, PrimeTime)");
const r2 = await research(A, { company: "Renesas", mode: "expansion", existingProducts: ["fusioncompiler", "vcs", "primetime"] });
const o2 = (await A(`/api/opportunities/${r2.done.id}`)).json;
const names2 = o2.fits.map((f) => f.productId); console.log("    products:", names2.join(", "));
check(!names2.some((n) => ["fusioncompiler", "vcs", "primetime"].includes(n)), "existing products excluded");
const overlap = names1.filter((n) => names2.includes(n)).length;
check(overlap < Math.min(names1.length, names2.length) / 2, `bundles differ (overlap ${overlap})`);

console.log("Gates, personas, content");
check((await A(`/api/opportunities/${o1.id}/personas`, {})).status === 400, "personas blocked before Gate 1");
o1 = (await A(`/api/opportunities/${o1.id}/approve`, { gate: 1 })).json;
check(o1.gate1.approved && o1.gate1.productIds.length > 0, "Gate 1 approved");
o1 = (await A(`/api/opportunities/${o1.id}/personas`, {})).json;
check(o1.personas.length >= 2, `${o1.personas.length} personas`);
for (const p of o1.personas) o1 = (await A(`/api/opportunities/${o1.id}/email`, { personaId: p.id })).json;
const bodies = o1.personas.map((p) => o1.emails[p.id]?.body);
check(new Set(bodies).size === bodies.length, "different personas get different emails");
o1 = (await A(`/api/opportunities/${o1.id}/slides`, { count: 5 })).json;
check(o1.deck?.slides.length === 5, "5-slide pitch generated");

console.log("Remove a product → downstream regenerated");
const removed = o1.gate1.productIds[0];
o1.fits = o1.fits.map((f) => (f.productId === removed ? { ...f, selected: false } : f));
o1 = (await A(`/api/opportunities/${o1.id}`, { patch: { fits: o1.fits } }, "PATCH")).json;
check(!o1.gate1.approved, "Gate 1 re-opened after selection change");
o1 = (await A(`/api/opportunities/${o1.id}/approve`, { gate: 1 })).json;
check(!o1.deck.productIds.includes(removed) && Object.values(o1.emails).every((e) => !e.productIds.includes(removed)), `removed product (${removed}) gone from emails and deck`);

console.log("Gate 2 + Gmail");
check((await A("/api/gmail", { opportunityId: o1.id, personaId: o1.personas[0].id, to: "", action: "draft" })).status === 400, "Gmail blocked before Gate 2");
o1 = (await A(`/api/opportunities/${o1.id}/approve`, { gate: 2 })).json;
check(o1.gate2.approved && o1.status === "outreach_approved", "Gate 2 approved, status updated");
const g = await A("/api/gmail", { opportunityId: o1.id, personaId: o1.personas[0].id, to: "", action: "draft" });
check(g.status === 412, "Gmail without credentials fails gracefully (no fake success)");

console.log("Persistence, isolation, errors");
const list = (await A("/api/opportunities")).json;
check(list.length >= 2, "opportunities listed");
check((await B(`/api/opportunities/${o1.id}`)).status === 404, "another user cannot read this opportunity");
const dup = (await A(`/api/opportunities/${o1.id}`, {}, "POST")).json;
check(dup.id !== o1.id, "duplicate works");
check((await A(`/api/opportunities/${dup.id}`, null, "DELETE")).status === 200, "delete works");
const u = await research(A, { company: "Some Unknown Startup", mode: "new_prospect" });
check(!!u.error, `unknown company without keys → clear error: "${u.error?.message.slice(0, 60)}…"`);
check((await A("/api/research", { company: "", mode: "new_prospect" })).status === 400, "input validation");
const ch = (await A(`/api/opportunities/${o1.id}/assistant`, { question: "Which product should I prioritise?" })).json;
check(ch.chat.at(-1).role === "assistant", "assistant answers");
check(o1.audit.some((a) => a.type === "gate1") && o1.audit.some((a) => a.type === "recommendation"), "audit trail logged");
console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
