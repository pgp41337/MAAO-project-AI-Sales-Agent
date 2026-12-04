// Minimal stand-in for the Anthropic Messages API, used only to test PitchPilot's agent loops offline.
// Run: node scripts/mock-anthropic.mjs  then start the app with ANTHROPIC_API_KEY=mock ANTHROPIC_BASE_URL=http://localhost:4010
import http from "node:http";
const msg = (content, stop = "tool_use") => ({ id: "msg_" + Date.now(), type: "message", role: "assistant", model: "mock", content, stop_reason: stop, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } });
const tool = (name, input) => ({ type: "tool_use", id: "tu_" + Math.random().toString(36).slice(2), name, input });
const text = (t) => ({ type: "text", text: t });
const forced = (b) => b.tool_choice?.type === "tool";

function reply(b) {
  const names = (b.tools || []).map((t) => t.name || t.type);
  const turn = (b.messages || []).filter((m) => m.role === "assistant").length;
  if (names.includes("finish_research")) {
    if (forced(b) || turn >= 3) return msg([tool("finish_research", {
      overview: { name: "Mock Motors", website: "https://example.com", hq: "Pune, India", industry: "Automotive / EV", description: "EV maker (mock).", segments: ["EV"], keyProducts: ["Model E"], subsidiaries: [] },
      portfolio: { offerings: "EVs", productLines: ["Model E"], capabilities: ["Battery packs"], rnd: [] },
      facts: [{ claim: "Launched a 75 kWh EV.", source: "S1" }, { claim: "Uncited claim.", source: null }, { claim: "Cites unknown source.", source: "S99" }],
      challenges: [{ title: "Battery pack thermal management", evidence: "Large pack, fast charging.", source: "S1", implication: "Range and warranty", domain: "battery", certainty: "inference" },
        { title: "Crash safety of EV structures", evidence: "New platform.", source: "S2", implication: "NCAP", domain: "structural", certainty: "inference" },
        { title: "Faster development", evidence: "Competition.", source: null, implication: "Share", domain: "systems/digital twin", certainty: "inference" }],
      signals: [{ type: "Product launch", title: "Model E launch", date: "2026-06-01", explanation: "New EV", source: "S2" }], notes: ["Hiring not verified"] })]);
    if (turn === 0) return msg([text("Plan: find the company's business lines, then recent EV news, then read the newsroom."), tool("web_search", { query: "Mock Motors annual report business segments" })]);
    if (turn === 1) return msg([tool("web_search", { query: "Mock Motors EV launch news", recent: true })]);
    return msg([text("The newsroom should confirm the launch."), tool("fetch_page", { url: "https://example.invalid/newsroom" })]);
  }
  if (names.includes("finish_fits")) {
    if (forced(b) || turn >= 4) return msg([tool("finish_fits", { note: "Mock run", fits: [
      { productId: "fluent", challengeId: "c1", why: "CFD for pack cooling.", caseStudyId: "cs-vw", confidence: "high", confidenceReason: "Direct evidence" },
      { productId: "lsdyna", challengeId: "c2", why: "Crash.", caseStudyId: "cs-nascar", confidence: "high", confidenceReason: "Evidence" },
      { productId: "ansys-hyperdrive-ai", challengeId: "c1", why: "Hallucinated product", confidence: "high" }] })]);
    if (turn === 0) return msg([text("Start with the battery challenge."), tool("search_knowledge_base", { query: "battery pack thermal management cooling", domain: "battery" })]);
    if (turn === 1) return msg([tool("get_case_studies", { product_id: "fluent" })]);
    if (turn === 2) return msg([tool("search_knowledge_base", { query: "vehicle crash safety", domain: "structural" })]);
    return msg([tool("get_case_studies", { product_id: "lsdyna" })]);
  }
  if (names.includes("web_search")) return msg([
    { type: "web_search_tool_result", tool_use_id: "srv", content: [{ type: "web_search_result", url: "https://example.com/a", title: "A" }, { type: "web_search_result", url: "https://example.com/b", title: "B" }] },
    text(JSON.stringify([{ title: "Mock Motors annual report", url: "https://example.com/a", date: "2026-05-01", snippet: "Mock Motors launched a 75 kWh EV." }, { title: "Mock Motors news", url: "https://example.com/b", snippet: "New EV platform launched." }, { title: "Fake", url: "https://not-returned.example/x", snippet: "should be filtered" }]))], "end_turn");
  const sys = typeof b.system === "string" ? b.system : "";
  if (sys.includes("buyer personas")) return msg([text(JSON.stringify({ personas: [{ role: "CTO", level: "executive", department: "Eng", focus: "ROI", whyRelevant: "Owns budget", angle: "Speed" }, { role: "Head of CAE", level: "director", department: "CAE", focus: "Throughput", whyRelevant: "Runs sims", angle: "Productivity" }, { role: "Battery Thermal Lead", level: "technical", department: "Battery", focus: "Accuracy", whyRelevant: "Owns pack", angle: "Fidelity" }] }))], "end_turn");
  if (sys.includes("Extract named people")) return msg([text('{"matches":[]}')], "end_turn");
  if (sys.includes("outreach")) { const u = JSON.stringify(b.messages); const who = /Recipient: ([^(]+)/.exec(u)?.[1] || "you"; return msg([text(JSON.stringify({ subject: `Mock subject for ${who.trim()}`, body: `Hi, a note for ${who.trim()} about Ansys Fluent.` }))], "end_turn"); }
  if (sys.includes("pitch outlines")) return msg([text(JSON.stringify({ slides: [1, 2, 3, 4, 5].map((i) => ({ title: `Slide ${i}`, bullets: ["Point"], notes: "" })) }))], "end_turn");
  return msg([text("Mock assistant answer.")], "end_turn");
}
// OpenAI-compatible (xAI / Groq) shape: translate to the same decisions as above.
function compat(b) {
  const sys = b.messages.find((m) => m.role === "system")?.content || "";
  const msgs = b.messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role === "tool" ? "user" : m.role, content: m.content }));
  const tools = (b.tools || []).map((t) => ({ name: t.function.name }));
  const tc = b.tool_choice && b.tool_choice !== "auto" ? { type: "tool" } : undefined;
  const r = reply({ system: sys, messages: msgs, tools, tool_choice: tc });
  const txt = r.content.filter((c) => c.type === "text").map((c) => c.text).join("");
  const calls = r.content.filter((c) => c.type === "tool_use").map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: JSON.stringify(c.input) } }));
  return { id: "cmpl", object: "chat.completion", choices: [{ index: 0, finish_reason: calls.length ? "tool_calls" : "stop", message: { role: "assistant", content: txt, ...(calls.length ? { tool_calls: calls } : {}) } }] };
}
http.createServer((req, res) => { let d = ""; req.on("data", (c) => (d += c)); req.on("end", () => {
  const b = JSON.parse(d || "{}"); res.writeHead(200, { "content-type": "application/json" });
  if (req.url.startsWith("/search")) return res.end(JSON.stringify({ results: [{ title: "Mock Motors annual report", url: "https://example.com/a", content: "Mock Motors launched a 75 kWh EV.", published_date: "2026-05-01" }, { title: "Mock Motors news", url: "https://example.com/b", content: "New EV platform." }] }));
  res.end(JSON.stringify(req.url.includes("chat/completions") ? compat(b) : reply(b))); }); }).listen(4010, () => console.log("mock LLM on :4010"));
