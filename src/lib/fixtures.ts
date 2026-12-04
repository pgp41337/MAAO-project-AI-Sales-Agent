import type { Research } from "./types";

// DEMONSTRATION DATA. Used only when no AI key is configured, for the two PRD demo companies.
// Every fact below was checked against the linked public source on 2026-12-04.
// Challenges are labelled as inferences/hypotheses, never as confirmed customer problems.

const T = "2026-12-04T00:00:00.000Z";

export const FIXTURES: Record<string, Research> = {
  "tata motors": {
    overview: {
      name: "Tata Motors (Passenger Vehicles)", website: "https://www.tatamotors.com", hq: "Mumbai, India", industry: "Automotive / EV",
      description: "Indian automaker. Since the demerger effective 1 October 2025, the listed Tata Motors Passenger Vehicles Ltd holds the passenger car, EV and Jaguar Land Rover businesses; commercial vehicles sit in a separately listed Tata Motors Ltd.",
      segments: ["Passenger vehicles (ICE)", "Electric vehicles", "Jaguar Land Rover", "Commercial vehicles (separate listed entity since Oct 2025)"],
      keyProducts: ["Harrier.ev", "Nexon / Punch / Tiago EV ranges", "Jaguar Land Rover vehicles"],
      geography: "India-led, global through JLR", subsidiaries: ["Jaguar Land Rover", "Tata Motors Ltd (commercial vehicles, demerged)"],
    },
    portfolio: {
      offerings: "Passenger cars and SUVs across ICE and battery-electric powertrains, plus JLR premium vehicles.",
      productLines: ["Harrier.ev (75 kWh pack, acti.ev+ architecture)", "EV portfolio across hatchback to SUV", "JLR"],
      capabilities: ["Dedicated EV platform engineering (acti.ev+)", "Vehicle safety engineering (5-star Bharat NCAP on Harrier.ev)", "Battery pack integration"],
      rnd: ["Pune manufacturing and engineering base", "Group battery cell venture Agratas (Sanand, Gujarat)"],
    },
    facts: [
      { claim: "The CV/PV demerger took effect on 1 October 2025; the PV company keeps EVs and JLR.", sourceUrl: "https://www.business-standard.com/companies/news/tata-motors-demerger-commercial-passenger-vehicles-cv-pv-125093000214_1.html", sourceTitle: "Business Standard", date: "2025-09-30", verified: true },
      { claim: "Harrier.ev launched with a 75 kWh pack and an ARAI-certified range of 627 km.", sourceUrl: "https://www.autocarpro.in/news/tata-motors-announces-introductory-prices-for-harrierev-starting-at-%e2%82%b92149-lakh-127121", sourceTitle: "Autocar Professional", date: "2025-06-03", verified: true },
      { claim: "Harrier.ev is built on the dedicated acti.ev+ EV architecture.", sourceUrl: "https://www.tatamotors.com/press-releases/delete-impossible-harrier-ev-unleashes-a-bold-new-league-of-suvs/", sourceTitle: "Tata Motors press release", date: "2025-06-03", verified: true },
      { claim: "Production of Harrier.ev began in Pune; the model has a 5-star Bharat NCAP rating.", sourceUrl: "https://www.autocarpro.in/news/tata-motors-launches-production-of-harrierev-in-india-after-10000-bookings-on-day-one-127359?amp=1", sourceTitle: "Autocar Professional", date: "2025-07", verified: true },
      { claim: "Tata Group's battery venture Agratas is building a US$1.5bn gigafactory; Tata Motors and JLR are initial customers.", sourceUrl: "https://apps.digitimes.com/news/a20250123VL202.html", sourceTitle: "DIGITIMES Asia", date: "2025-01-23", verified: true },
      { claim: "Tata's share of India's EV market fell to 62% in 2024 from 73% a year earlier as rivals launched EVs.", sourceUrl: "https://www.autocarpro.in/news/tata-motors-eyes-local-battery-play-as-ev-competition-intensifies-report--124547", sourceTitle: "Autocar Professional (Reuters)", date: "2025-01", verified: true },
    ],
    challenges: [
      { id: "c1", title: "Battery pack thermal management on large-format EV packs", domain: "battery", certainty: "inference", selected: true,
        evidence: "Harrier.ev uses a 75 kWh pack with fast charging and a lifetime battery warranty, which raises the stakes on pack temperature control over the vehicle's life.",
        sourceUrl: "https://www.tatamotors.com/press-releases/delete-impossible-harrier-ev-unleashes-a-bold-new-league-of-suvs/",
        implication: "Thermal behaviour drives range, charge speed and warranty cost on the flagship EV line." },
      { id: "c2", title: "Pack and cell integration as in-house cell supply arrives (Agratas)", domain: "systems/digital twin", certainty: "inference", selected: true,
        evidence: "Agratas is building a gigafactory with Tata Motors and JLR as initial customers, so new cell formats will need to be integrated into packs.",
        sourceUrl: "https://apps.digitimes.com/news/a20250123VL202.html",
        implication: "Electro-thermal system models shorten validation of new cells in existing platforms." },
      { id: "c3", title: "Crash safety of EV structures and battery protection", domain: "structural", certainty: "inference", selected: true,
        evidence: "The new acti.ev+ platform is engineered around the battery and Harrier.ev holds a 5-star Bharat NCAP rating, which must be sustained across new EV models.",
        sourceUrl: "https://www.autocarpro.in/news/tata-motors-launches-production-of-harrierev-in-india-after-10000-bookings-on-day-one-127359?amp=1",
        implication: "Each new derivative needs crash validation; physical tests are costly and slow." },
      { id: "c4", title: "Faster EV development cycles under rising competition", domain: "systems/digital twin", certainty: "hypothesis", selected: true,
        evidence: "EV market share fell from 73% to 62% in 2024 as competitors launched EVs. A link to engineering cycle time is a hypothesis the seller should validate.",
        sourceUrl: "https://www.autocarpro.in/news/tata-motors-eyes-local-battery-play-as-ev-competition-intensifies-report--124547",
        implication: "Shorter design cycles help defend share; needs seller validation." },
      { id: "c5", title: "Thermal design of power electronics and ECUs in EVs", domain: "thermal", certainty: "hypothesis", selected: false,
        evidence: "Industry-level inference for any EV maker; no company-specific source found.",
        implication: "Inverter and ECU temperatures affect reliability; validate with the account team." },
    ],
    signals: [
      { type: "Corporate restructuring", title: "PV/EV/JLR business demerged into its own listed company", date: "2025-10-01", explanation: "New, focused PV entity may revisit engineering tooling and budgets.", sourceUrl: "https://www.business-standard.com/markets/news/tata-motors-demerger-key-things-every-investors-should-know-before-listing-125110300494_1.html" },
      { type: "Product launch", title: "Harrier.ev flagship EV launched", date: "2025-06-03", explanation: "New dedicated EV platform with large battery pack.", sourceUrl: "https://www.tata.com/newsroom/business/tata-harrier-ev-launch" },
      { type: "Engineering investment", title: "Agratas battery gigafactory (US$1.5bn)", date: "2025-01-23", explanation: "In-house cell supply for Tata Motors and JLR.", sourceUrl: "https://apps.digitimes.com/news/a20250123VL202.html" },
    ],
    sources: [],
    provenance: "demo", engine: "Demonstration data (no AI key configured)", generatedAt: T,
    notes: ["Hiring signals were not verified for this demo dataset; live mode searches job postings.", "Configure ANTHROPIC_API_KEY (and optionally TAVILY_API_KEY) for live research on any company."],
  },
  renesas: {
    overview: {
      name: "Renesas Electronics", website: "https://www.renesas.com", hq: "Tokyo, Japan", industry: "Semiconductors (automotive and embedded)",
      description: "Supplier of microcontrollers, SoCs, analog, power and connectivity semiconductors, with a strong automotive franchise (R-Car SoCs). Owns PCB design software company Altium since 2024.",
      segments: ["Automotive", "Industrial / Infrastructure / IoT", "Software & Digitalization (Altium)"],
      keyProducts: ["R-Car Gen 5 SoCs (R-Car X5H)", "Microcontrollers", "Analog and power ICs"],
      geography: "Global", subsidiaries: ["Altium"],
    },
    portfolio: {
      offerings: "Automotive and embedded semiconductors plus electronics design software.",
      productLines: ["R-Car X5H 3nm multi-domain SoC", "MCUs", "Power and analog"],
      capabilities: ["Advanced-node SoC design (3nm)", "Chiplet integration via UCIe", "Automotive functional safety silicon"],
      rnd: ["Chiplet architecture with Freedom from Interference for automotive SoCs (ISSCC 2026)"],
    },
    facts: [
      { claim: "R-Car X5H is an automotive multi-domain SoC built on 3nm with optional chiplet expansion over UCIe.", sourceUrl: "https://www.renesas.com/en/about/newsroom/renesas-unveils-industry-s-first-automotive-multi-domain-soc-built-3-nm-process-technology", sourceTitle: "Renesas newsroom", date: "2024-11-13", verified: true },
      { claim: "R-Car X5H was planned to sample in 1H 2025 with production scheduled in 2H 2027.", sourceUrl: "https://embeddedcomputing.com/application/automotive/infotainment/renesas-announces-automotive-multi-domain-soc-built-with-3-nm-process-technology", sourceTitle: "Embedded Computing Design", date: "2024-11-25", verified: true },
      { claim: "Renesas claims up to 35% lower power than its previous 5nm solutions and is sampling Gen 5 silicon.", sourceUrl: "https://www.renesas.com/en/about/newsroom/renesas-fast-tracks-sdv-innovation-r-car-gen-5-soc-based-end-end-multi-domain-solution-platform", sourceTitle: "Renesas newsroom", verified: true },
      { claim: "Renesas completed its acquisition of Altium on 1 August 2024 (approx. A$9.1bn).", sourceUrl: "https://www.altium.com/company/newsroom/press-releases/renesas-completes-acquisition-altium", sourceTitle: "Altium newsroom", date: "2024-08-01", verified: true },
      { claim: "Renesas validated Synopsys Fusion Compiler on production automotive designs.", sourceUrl: "https://news.synopsys.com/2019-03-14-Synopsys-Fusion-Compiler-Enables-Renesas-to-Accelerate-Delivery-of-Next-Generation-Automotive-Designs", sourceTitle: "Synopsys news", date: "2019-03-14", verified: true },
    ],
    challenges: [
      { id: "c1", title: "Power integrity (IR drop / EM) signoff at 3nm", domain: "power integrity", certainty: "inference", selected: true,
        evidence: "R-Car X5H moves to 3nm with high integration; voltage-drop and electromigration margins tighten at advanced nodes.",
        sourceUrl: "https://www.renesas.com/en/about/newsroom/renesas-unveils-industry-s-first-automotive-multi-domain-soc-built-3-nm-process-technology",
        implication: "IR-induced timing failures risk silicon respins on a 2H 2027 production schedule." },
      { id: "c2", title: "Thermal and power co-analysis of chiplet / multi-die systems", domain: "thermal", certainty: "inference", selected: true,
        evidence: "X5H offers chiplet expansion via UCIe for AI and graphics, which adds die-to-die thermal coupling.",
        sourceUrl: "https://www.renesas.com/en/about/newsroom/renesas-unveils-industry-s-first-automotive-multi-domain-soc-built-3-nm-process-technology",
        implication: "Automotive temperature ranges make multi-die hotspots a reliability and qualification risk." },
      { id: "c3", title: "Package and board signal integrity for high-bandwidth chiplet links", domain: "electromagnetics", certainty: "hypothesis", selected: true,
        evidence: "UCIe die-to-die interconnect is referenced; specific SI issues are not public and need seller validation.",
        sourceUrl: "https://www.renesas.com/en/about/newsroom/renesas-unveils-industry-s-first-automotive-multi-domain-soc-built-3-nm-process-technology",
        implication: "Link margins affect the scalable AI performance Renesas markets." },
      { id: "c4", title: "Electronics reliability across system design (Altium)", domain: "structural", certainty: "hypothesis", selected: false,
        evidence: "Altium is now part of Renesas' design platform; whether reliability simulation is a priority is unknown.",
        sourceUrl: "https://www.altium.com/company/newsroom/press-releases/renesas-completes-acquisition-altium",
        implication: "Possible longer-term partnership angle; validate first." },
    ],
    signals: [
      { type: "Product launch", title: "R-Car X5H 3nm multi-domain SoC unveiled", date: "2024-11-13", explanation: "Advanced node plus chiplets raises multiphysics signoff needs.", sourceUrl: "https://www.renesas.com/en/about/newsroom/renesas-unveils-industry-s-first-automotive-multi-domain-soc-built-3-nm-process-technology" },
      { type: "Acquisition", title: "Altium acquisition completed", date: "2024-08-01", explanation: "Building an electronics system design platform.", sourceUrl: "https://www.renesas.com/en/about/newsroom/renesas-completes-acquisition-altium" },
      { type: "R&D", title: "Chiplet architecture papers at ISSCC 2026", date: "2026", explanation: "Continued investment in automotive chiplet SoCs.", sourceUrl: "https://autotechinsight.spglobal.com/news/5286780/renesas-unveils-new-system-on-chip-technologies-for-automotive-multidomain-electronic-control-units-with-enhanced-ai-processing" },
    ],
    sources: [],
    provenance: "demo", engine: "Demonstration data (no AI key configured)", generatedAt: T,
    notes: ["Existing products in this demo are seller-entered inputs, not public facts.", "Configure ANTHROPIC_API_KEY for live research on any company."],
  },
};

for (const r of Object.values(FIXTURES)) {
  const seen = new Map<string, { title: string; url: string; date?: string }>();
  r.facts.forEach((f) => f.sourceUrl && seen.set(f.sourceUrl, { title: f.sourceTitle || f.sourceUrl, url: f.sourceUrl, date: f.date }));
  r.signals.forEach((s) => s.sourceUrl && !seen.has(s.sourceUrl) && seen.set(s.sourceUrl, { title: s.title, url: s.sourceUrl, date: s.date }));
  r.challenges.forEach((c) => c.sourceUrl && !seen.has(c.sourceUrl) && seen.set(c.sourceUrl, { title: c.title, url: c.sourceUrl }));
  r.sources = [...seen.values()];
}

export function fixtureFor(company: string): Research | null {
  const k = company.toLowerCase();
  const key = Object.keys(FIXTURES).find((f) => k.includes(f) || (f === "tata motors" && k.includes("tatamotors")));
  return key ? structuredClone(FIXTURES[key]) : null;
}
