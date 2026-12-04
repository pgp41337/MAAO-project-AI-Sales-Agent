import Anthropic from "@anthropic-ai/sdk";
import { env } from "./env";
import { xaiChat } from "./llm";
import type { TraceStep } from "./types";
import { now } from "./util";

export interface AgentTool {
  name: string; description: string; input_schema: Record<string, unknown>;
  /** Counts against the agent's tool budget (finish tools don't). */
  costly?: boolean;
  run: (input: Record<string, unknown>) => Promise<string>;
}

let client: Anthropic | null = null;
const ai = () => (client ??= new Anthropic({ apiKey: env.anthropicKey }));

/**
 * A bounded tool-use loop: Claude chooses which tool to call next and when it is done.
 * The run ends when it calls `finishTool` (whose input is the structured result) or when the budget is spent,
 * in which case it is forced to call `finishTool` with what it has.
 */
export async function runAgent(opts: {
  name: string; system: string; user: string; tools: AgentTool[]; finishTool: AgentTool;
  maxCalls: number; onStep?: (s: TraceStep) => void; maxTokens?: number;
}): Promise<{ result: Record<string, unknown>; trace: TraceStep[]; calls: number }> {
  if (env.provider === "xai" || env.provider === "groq") return runAgentXai(opts);
  const trace: TraceStep[] = [];
  const log = (s: Omit<TraceStep, "at">) => { const step = { at: now(), ...s }; trace.push(step); opts.onStep?.(step); };
  const all = [...opts.tools, opts.finishTool];
  const defs = all.map(({ name, description, input_schema }) => ({ name, description, input_schema }));
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: opts.user }];
  let calls = 0;

  for (let turn = 0; turn < opts.maxCalls + 3; turn++) {
    const exhausted = calls >= opts.maxCalls;
    const res = await ai().messages.create({
      model: env.model, max_tokens: opts.maxTokens ?? 4000, system: opts.system, messages,
      tools: defs as Anthropic.Tool[],
      tool_choice: exhausted ? { type: "tool", name: opts.finishTool.name } : { type: "auto" },
    });
    messages.push({ role: "assistant", content: res.content });
    for (const b of res.content) if (b.type === "text" && b.text.trim()) log({ kind: "thought", summary: b.text.trim().slice(0, 600) });

    const uses = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (!uses.length) {
      // Model stopped without finishing: ask it to finish explicitly.
      messages.push({ role: "user", content: `Call ${opts.finishTool.name} now with your final answer.` });
      calls = opts.maxCalls;
      continue;
    }
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const u of uses) {
      const input = (u.input || {}) as Record<string, unknown>;
      if (u.name === opts.finishTool.name) {
        log({ kind: "final", tool: u.name, summary: "Agent decided it had enough evidence and returned its result." });
        return { result: input, trace, calls };
      }
      const tool = all.find((t) => t.name === u.name);
      if (!tool) { results.push({ type: "tool_result", tool_use_id: u.id, content: `Unknown tool ${u.name}`, is_error: true }); continue; }
      if (tool.costly && calls >= opts.maxCalls) {
        results.push({ type: "tool_result", tool_use_id: u.id, content: `Tool budget of ${opts.maxCalls} calls is spent. Call ${opts.finishTool.name} now.`, is_error: true });
        log({ kind: "guardrail", tool: u.name, summary: `Blocked: budget of ${opts.maxCalls} tool calls reached` });
        continue;
      }
      if (tool.costly) calls++;
      log({ kind: "tool_call", tool: u.name, input: JSON.stringify(input).slice(0, 300), summary: describe(u.name, input) });
      let out: string;
      try { out = await tool.run(input); } catch (e) { out = `Error: ${(e as Error).message}`; }
      log({ kind: "tool_result", tool: u.name, summary: out.split("\n")[0].slice(0, 200) });
      results.push({ type: "tool_result", tool_use_id: u.id, content: out.slice(0, 12000) });
    }
    messages.push({ role: "user", content: results });
  }
  throw new Error(`${opts.name} did not finish within its budget`);
}

/** Same loop over xAI's OpenAI-compatible function calling. */
async function runAgentXai(opts: Parameters<typeof runAgent>[0]): ReturnType<typeof runAgent> {
  const trace: TraceStep[] = [];
  const log = (s: Omit<TraceStep, "at">) => { const step = { at: now(), ...s }; trace.push(step); opts.onStep?.(step); };
  const all = [...opts.tools, opts.finishTool];
  const defs = all.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.input_schema } }));
  const messages: Record<string, unknown>[] = [{ role: "system", content: opts.system }, { role: "user", content: opts.user }];
  let calls = 0;
  for (let turn = 0; turn < opts.maxCalls + 3; turn++) {
    const exhausted = calls >= opts.maxCalls;
    const j = await xaiChat({ max_tokens: opts.maxTokens ?? 4000, messages, tools: defs,
      tool_choice: exhausted ? { type: "function", function: { name: opts.finishTool.name } } : "auto" });
    const m = j.choices[0]?.message || {};
    messages.push({ role: "assistant", content: m.content || "", ...(m.tool_calls?.length ? { tool_calls: m.tool_calls } : {}) });
    if (m.content?.trim()) log({ kind: "thought", summary: m.content.trim().slice(0, 600) });
    if (!m.tool_calls?.length) { messages.push({ role: "user", content: `Call ${opts.finishTool.name} now with your final answer.` }); calls = opts.maxCalls; continue; }
    for (const tc of m.tool_calls) {
      let input: Record<string, unknown> = {};
      try { input = JSON.parse(tc.function.arguments || "{}"); } catch { /* malformed arguments */ }
      if (tc.function.name === opts.finishTool.name) { log({ kind: "final", tool: tc.function.name, summary: "Agent decided it had enough evidence and returned its result." }); return { result: input, trace, calls }; }
      const tool = all.find((t) => t.name === tc.function.name);
      let out: string;
      if (!tool) out = `Unknown tool ${tc.function.name}`;
      else if (tool.costly && calls >= opts.maxCalls) { out = `Tool budget of ${opts.maxCalls} calls is spent. Call ${opts.finishTool.name} now.`; log({ kind: "guardrail", tool: tool.name, summary: `Blocked: budget of ${opts.maxCalls} tool calls reached` }); }
      else {
        if (tool.costly) calls++;
        log({ kind: "tool_call", tool: tool.name, input: JSON.stringify(input).slice(0, 300), summary: describe(tool.name, input) });
        try { out = await tool.run(input); } catch (e) { out = `Error: ${(e as Error).message}`; }
        log({ kind: "tool_result", tool: tool.name, summary: out.split("\n")[0].slice(0, 200) });
      }
      messages.push({ role: "tool", tool_call_id: tc.id, content: out.slice(0, 12000) });
    }
  }
  throw new Error(`${opts.name} did not finish within its budget`);
}

function describe(tool: string, input: Record<string, unknown>) {
  if (input.query) return `${tool}: “${String(input.query)}”`;
  if (input.url) return `${tool}: ${String(input.url)}`;
  if (input.product_id) return `${tool}: ${String(input.product_id)}`;
  return tool;
}
