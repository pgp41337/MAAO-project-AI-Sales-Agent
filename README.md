# PitchPilot — AI sales agent for multi-portfolio companies

**Enter a company name → understand the opportunity → pick the right products → find the right people → create a personalised pitch → reach out.**

PitchPilot helps sellers at companies whose catalogue grew through acquisitions (reference case: **Synopsys + Ansys**) prepare a new account in minutes instead of hours. It researches a prospect, infers engineering challenges with cited evidence, maps them to products from an **approved catalogue only**, finds buyer personas, and drafts persona-specific emails and a 5-slide pitch. The seller approves at two gates; nothing is ever sent automatically.

> Built from the PRD *“Portfolio Pitch Agent”* (MAAO project). Synopsys is not involved; this is a prototype.

---

## Features

| Stage | What you get |
|---|---|
| **1. Company discovery** | Name or URL, optional context, **New Prospect** or **Existing Account Expansion** (pick products already in use). Real, streamed progress stages — no fake percentages. |
| **2. Company intelligence** | Overview, business & portfolio, **engineering challenges** (evidence · source · business implication · domain), labelled *verified fact / evidence-backed inference / hypothesis*, dated buying signals, full source list, PDF export. |
| **3. Product recommendations** | 2–4 products from the catalogue, each with challenge, company-specific rationale, evidence link, **published case study + outcome**, confidence (High/Medium/Low). Select/unselect, remove, add from catalogue, edit problem/rationale, change confidence **with audit reason**, notes, 1–5 rating & feedback, filters (portfolio/domain/confidence). Downloads: report PDF, selected-products CSV, evidence CSV. |
| **Gate 1** | Approve product selection. Only approved products flow downstream. Changing the selection re-opens the gate; re-approving **regenerates emails and slides** that referenced removed products. |
| **4. Personas** | 2–4 roles tuned to the approved products. A named person is shown only when a public source states their name and current title (source linked). No emails/phone numbers are discovered (PRD privacy rule). |
| **5. Outreach** | Different strategy per seniority (executive / director / technical). Edit subject & body, regenerate, tone, shorter, more technical, more business-oriented, add/remove product references, custom instruction, copy, `.eml` download, auto-saved drafts. A guardrail flags any unapproved product named in a draft. |
| **6. Pitch** | Choose products, persona, objective, slide count (default 5), tone, instructions. Edit titles/bullets/notes, add/delete/reorder, regenerate one slide. Export **PDF, PowerPoint (.pptx), Markdown outline**. |
| **7. Review & Gate 2** | Consolidated review with edit links. After approval: **Gmail draft**, **send only after a second explicit confirmation**, all downloads, full package (PDF/JSON), mark follow-up. |
| Workspace | Sidebar (collapsible), dashboard, my opportunities (search, filter by status/date, rename, duplicate, delete with confirmation), saved companies, drafts, knowledge base browser, settings/integration status, per-opportunity **audit trail**, contextual **AI assistant**. |

## Architecture

```
Browser (Next.js App Router, React, Tailwind)
   │  streamed NDJSON progress
   ▼
Next.js API routes ──► Account Research agent ──► Tavily search / Claude web search + page fetch
                   ──► Technical Fit agent ─────► retrieval over knowledge base (src/lib/kb.ts)
                   │        └─► product-name check (code, no LLM) + confidence caps
                   ──► Persona step, Content step (email, slides), Assistant
                   ──► Gmail API (draft / confirmed send)
   ▼
Supabase Postgres (RLS)  ·  or local JSON file store in demo mode
```

### Agentic loops
Two components are true agents: they decide their own next step in a bounded Claude tool-use loop (`src/lib/agentLoop.ts`).

| Agent | Tools it chooses between | Budget | Ends when |
|---|---|---|---|
| **Account Research** | `web_search` (Tavily or Claude web search), `fetch_page`, `finish_research` | 8 tool calls | it judges the brief complete, or the budget is spent (then it is forced to finish) |
| **Technical Fit** | `search_knowledge_base`, `get_case_studies`, `finish_fits` | 6 retrievals | it has 2–4 evidence-backed matches, or drops weak ones and says why |

Everything else (personas, email, slides, assistant) is a fixed LLM step, and the product-name check is plain code — autonomy only where the path can't be known in advance, as the PRD specifies. Every reasoning step, tool choice, result and guardrail decision is stored and shown in the app (**Research → Agent trace**, **Products → How the technical fit agent decided**, plus a live activity feed while research runs). Prompt versions are written to each run's audit trail, and all prompts are listed under **Settings → Prompts** for the appendix.

Offline test of the loops without an API key: `node scripts/mock-anthropic.mjs`, then start the app with `ANTHROPIC_API_KEY=mock ANTHROPIC_BASE_URL=http://localhost:4010`.

* **Grounding:** the research agent gets a source id (S1, S2…) for every result and page it reads and must cite those ids for each fact, challenge and signal; anything without a valid source is shown as *unverified* and challenges without one are downgraded to *hypothesis*.
* **Technical fit:** the agent retrieves candidate product cards itself (domain + keyword search, top‑k 6) and may only choose product and case-study IDs it actually retrieved; `enforceFits()` blocks any product not in the catalogue, drops case studies that don't list the product, and caps confidence to *Medium* without a case study or a company-specific source. Expansion mode excludes products already in use and boosts the other portfolio.
* **Content guardrail:** `unapprovedMentions()` scans every generated email/deck for catalogue products the seller did not approve; the LLM is retried once, and the UI flags any remaining mention.
* **Kill switch:** `PITCHPILOT_DISABLED=true` disables all agent runs.

### Knowledge base
`src/lib/kb.ts` — 17 product cards (13 Ansys, 4 Synopsys EDA; name, portfolio, description, domains, what it solves, industries, buyer roles, source URL) and 16 **public** customer case studies/press releases (customer, industry, challenge, products, documented outcome, source URL), plus a challenge→domain→product map. Case studies were summarised from the linked pages on 4 Dec 2026; no case study is invented. Extend by adding entries — the UI, retrieval and guardrails pick them up automatically.

## One-click deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/pgp41337/MAAO-project-AI-Sales-Agent)

With no env vars it deploys in demo mode: serverless instances don't share storage, so each browser keeps its own copy of its opportunities (localStorage) and sends it with requests. Data stays in that browser only. Add the Supabase and Anthropic keys for a persistent, live deployment.

## Quick start (local, zero keys)

```bash
git clone https://github.com/pgp41337/MAAO-project-AI-Sales-Agent.git
cd MAAO-project-AI-Sales-Agent
npm install
cp .env.example .env.local      # leave empty for demo mode
npm run dev                     # http://localhost:3000
```

Without keys, PitchPilot runs in a **clearly labelled demo mode**: local demo login, file store in `.data/`, demonstration research datasets (real, sourced facts) for **Tata Motors** and **Renesas**, rule-based technical fit, template emails/slides. Any other company returns a clear “needs API key” message.

Add **one** AI key to enable live research on **any** company and all AI agents:

| Provider | Env var | Default model | Web search |
|---|---|---|---|
| Anthropic Claude | `ANTHROPIC_API_KEY` | `claude-sonnet-5-5` | built in, or `TAVILY_API_KEY` |
| xAI Grok (`xai-…` key) | `XAI_API_KEY` | `grok-4.7` | needs `TAVILY_API_KEY` |
| Groq (`gsk_…` key) | `GROQ_API_KEY` | `openai/gpt-oss-120b` | needs `TAVILY_API_KEY` |

If several are set, Claude is used first, then Grok, then Groq. Override the model with `ANTHROPIC_MODEL`, `XAI_MODEL` or `GROQ_MODEL`.

### Demo scenarios (PRD §16)
1. **Tata Motors — New Prospect** → battery thermal (Fluent), electro-thermal system models (Twin Builder), crash safety (LS-DYNA), electronics cooling (Icepak, low confidence, unselected).
2. **Renesas — Expansion** (already uses Fusion Compiler, VCS, PrimeTime) → RedHawk-SC, RedHawk-SC Electrothermal, HFSS. **Zero overlap** with scenario 1.

### Tests
```bash
npm run build && npm start &      # or npm run dev
npm run test:smoke                # 24 end-to-end API checks (demo mode)
```
Covers: both scenarios, clickable sources, catalogue-only products, differentiated bundles, gate enforcement, persona-specific emails, 5-slide deck, **removing a product regenerates email and deck**, Gmail failure without credentials (no fake success), persistence, duplicate/delete, **cross-user isolation**, input validation, unknown-company error, assistant, audit trail.

## Production setup

1. **Supabase**: create a project → run `supabase/schema.sql` in the SQL editor.
2. **Google OAuth**: Google Cloud Console → OAuth client (Web). Authorised redirect URI: `https://<project>.supabase.co/auth/v1/callback`. Enable the **Gmail API**. Add scope `https://www.googleapis.com/auth/gmail.compose` (and `gmail.send` if you enable sending) to the OAuth consent screen.
3. Supabase → Authentication → Providers → Google: paste client ID/secret. Add your site URL and `https://<your-domain>/auth/callback` to Redirect URLs.
4. Set env vars (see `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ANTHROPIC_API_KEY`, optional `TAVILY_API_KEY`, `ANTHROPIC_MODEL`, `NEXT_PUBLIC_GMAIL_SEND_ENABLED`.

### Deploy to Vercel
```bash
npm i -g vercel && vercel        # import the repo, add the env vars above, deploy
```
Agent routes declare `maxDuration` up to 300 s (Vercel Pro allows this; on Hobby, research may need to finish within 60 s — set `ANTHROPIC_MODEL` to a faster model if needed). The local file store is for demo mode only; production uses Supabase.

## Integration status

| Integration | Status |
|---|---|
| AI agents (research, fit, personas, email, slides, assistant) | ✅ Implemented — needs `ANTHROPIC_API_KEY`, `XAI_API_KEY` or `GROQ_API_KEY` |
| Web search | ✅ Tavily (`TAVILY_API_KEY`) or Claude server-side web search |
| Google login + Postgres + RLS | ✅ Implemented — needs Supabase + Google credentials |
| Gmail drafts / confirmed send | ✅ Implemented — needs Google OAuth with Gmail scopes; success shown only after the Gmail API confirms |
| PDF, PPTX, CSV, Markdown, JSON, .eml exports | ✅ Fully functional (client-side) |
| Demo mode (no keys) | ✅ Fully functional, labelled throughout |
| Google Sheets log, follow-up agent, CRM | ⏳ P2 — not built (audit trail is stored per opportunity instead) |

## Known limitations
* Demo research exists only for Tata Motors and Renesas; live research needs an Anthropic key.
* The Google access token is captured at sign-in (≈1 h). After it expires, sign in again to create Gmail drafts.
* Hiring signals depend on what the search provider indexes; job boards behind logins are not scraped.
* Product cards and case studies are a curated prototype corpus (17 + 16); retrieval is keyword/domain-based rather than vector embeddings, which is adequate at this size and fully deterministic.
* Named contacts appear only when a search snippet states name and title; most runs return suggested roles.
* Confidence and relevance have not yet been evaluated on the PRD’s 10-company test set.

## Project structure
```
src/app/(app)/…            pages: new pitch, dashboard, opportunities, workspace, saved, drafts, knowledge, settings
src/app/api/…              research (streaming), opportunities CRUD, fit, approve (gates), personas, email, slides, assistant, gmail, feedback
src/lib/agents/            research.ts · fit.ts · content.ts (personas, email, slides, assistant)
src/lib/kb.ts              approved product catalogue + case studies
src/lib/guardrails.ts      product-name check, unapproved-mention scan, confidence caps
src/lib/store.ts           Supabase / local persistence (user-scoped)
src/lib/exports.ts         PDF, PPTX, CSV, Markdown, JSON, .eml
supabase/schema.sql        database schema + RLS
scripts/smoke.mjs          end-to-end tests
```
