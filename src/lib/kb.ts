// Approved product catalogue + published customer case studies (the RAG corpus).
// Product names may ONLY come from this file. Case studies are summarised from public pages;
// every entry carries its source URL. Owner: update `reviewed` when a card is re-checked.

export type Portfolio = "Synopsys" | "Ansys";
export type Domain =
  | "thermal" | "structural" | "fluids" | "electromagnetics" | "battery" | "optics"
  | "semiconductor design" | "verification" | "power integrity" | "systems/digital twin" | "embedded software";

export const DOMAINS: Domain[] = [
  "thermal", "structural", "fluids", "electromagnetics", "battery", "optics",
  "semiconductor design", "verification", "power integrity", "systems/digital twin", "embedded software",
];

export interface Product {
  id: string; name: string; portfolio: Portfolio; category: string; description: string;
  domains: Domain[]; solves: string[]; industries: string[]; buyers: string[]; sourceUrl: string; reviewed: string;
}

export interface CaseStudy {
  id: string; customer: string; industry: string; challenge: string; productIds: string[];
  outcome: string; sourceUrl: string; kind: "case study" | "press release" | "customer story";
}

export const PRODUCTS: Product[] = [
  { id: "fluent", name: "Ansys Fluent", portfolio: "Ansys", category: "Computational fluid dynamics",
    description: "General-purpose CFD solver for flow, heat transfer, combustion and battery thermal models.",
    domains: ["fluids", "thermal", "battery"], solves: ["aerodynamics", "battery pack cooling", "thermal-fluid behaviour", "HVAC and underhood flow"],
    industries: ["automotive", "aerospace", "energy", "industrial"], buyers: ["Head of CAE", "CFD lead", "Thermal engineering manager"],
    sourceUrl: "https://www.ansys.com/products/fluids/ansys-fluent", reviewed: "2026-12-04" },
  { id: "mechanical", name: "Ansys Mechanical", portfolio: "Ansys", category: "Structural FEA",
    description: "Finite element analysis for structural, thermal, acoustic, transient and nonlinear problems.",
    domains: ["structural", "thermal"], solves: ["body durability and stiffness", "NVH", "component strength", "package warpage and thermal stress"],
    industries: ["automotive", "industrial", "semiconductor packaging", "aerospace"], buyers: ["Head of CAE", "Structural analysis lead", "VP Engineering"],
    sourceUrl: "https://www.ansys.com/products/structures/ansys-mechanical", reviewed: "2026-12-04" },
  { id: "lsdyna", name: "Ansys LS-DYNA", portfolio: "Ansys", category: "Explicit dynamics / crash",
    description: "Nonlinear explicit and implicit solver for crash, impact and occupant safety.",
    domains: ["structural"], solves: ["vehicle crash safety", "battery pack crush and impact", "passive safety systems"],
    industries: ["automotive", "motorsport", "aerospace", "defence"], buyers: ["Head of crash safety", "Head of CAE", "Passive safety manager"],
    sourceUrl: "https://www.ansys.com/products/structures/ansys-ls-dyna", reviewed: "2026-12-04" },
  { id: "hfss", name: "Ansys HFSS", portfolio: "Ansys", category: "High-frequency electromagnetics",
    description: "3D electromagnetic simulation for antennas, radar, RF, signal integrity and EMI.",
    domains: ["electromagnetics"], solves: ["radar and antenna placement", "EMI/EMC", "high-speed package and board signal integrity"],
    industries: ["automotive", "semiconductor", "telecom", "aerospace"], buyers: ["RF/EM lead", "ADAS sensor engineering manager", "Package design lead"],
    sourceUrl: "https://www.ansys.com/products/electronics/ansys-hfss", reviewed: "2026-12-04" },
  { id: "icepak", name: "Ansys Icepak", portfolio: "Ansys", category: "Electronics cooling",
    description: "CFD for electronics thermal management of ICs, packages, PCBs, enclosures and power electronics.",
    domains: ["thermal"], solves: ["overheating of boards, chips and enclosures", "power electronics cooling", "ECU and inverter thermal design"],
    industries: ["automotive electronics", "semiconductor", "consumer devices", "power electronics"], buyers: ["Thermal engineer", "Hardware engineering manager", "Head of CAE"],
    sourceUrl: "https://www.ansys.com/products/electronics/ansys-icepak", reviewed: "2026-12-04" },
  { id: "twinbuilder", name: "Ansys Twin Builder", portfolio: "Ansys", category: "System simulation / digital twin",
    description: "System-level multiphysics simulation and reduced-order models for digital twins.",
    domains: ["systems/digital twin", "battery"], solves: ["battery electro-thermal system models", "reduced-order models of 3D physics", "predictive maintenance twins"],
    industries: ["automotive", "energy", "industrial"], buyers: ["Systems engineering lead", "Battery engineering head", "Digital engineering head"],
    sourceUrl: "https://www.ansys.com/products/digital-twin/ansys-twin-builder", reviewed: "2026-12-04" },
  { id: "maxwell", name: "Ansys Maxwell", portfolio: "Ansys", category: "Low-frequency electromagnetics",
    description: "Electromagnetic field simulation for electric motors, transformers and actuators.",
    domains: ["electromagnetics"], solves: ["e-motor design and efficiency", "inverter magnetics", "actuators and sensors"],
    industries: ["automotive", "industrial", "energy"], buyers: ["E-drive engineering lead", "Powertrain engineering manager"],
    sourceUrl: "https://www.ansys.com/products/electronics/ansys-maxwell", reviewed: "2026-12-04" },
  { id: "speos", name: "Ansys Speos", portfolio: "Ansys", category: "Optical simulation",
    description: "Optical and lighting simulation including perceived light, headlamps, displays and camera sensors.",
    domains: ["optics"], solves: ["lighting and headlamp design", "cockpit display visibility", "camera sensor simulation"],
    industries: ["automotive", "consumer electronics"], buyers: ["Lighting engineering lead", "HMI/display lead"],
    sourceUrl: "https://www.ansys.com/products/optics/ansys-speos", reviewed: "2026-12-04" },
  { id: "scade", name: "Ansys SCADE Suite", portfolio: "Ansys", category: "Embedded software",
    description: "Model-based development and certified code generation for safety-critical embedded software.",
    domains: ["embedded software"], solves: ["ISO 26262 safety-critical control software", "certified code generation"],
    industries: ["automotive", "aerospace", "rail"], buyers: ["Embedded software head", "Functional safety manager"],
    sourceUrl: "https://www.ansys.com/products/embedded-software/ansys-scade-suite", reviewed: "2026-12-04" },
  { id: "sherlock", name: "Ansys Sherlock", portfolio: "Ansys", category: "Electronics reliability",
    description: "Electronics reliability prediction for PCBs: thermal cycling, vibration and solder fatigue.",
    domains: ["structural", "thermal"], solves: ["PCB and solder joint fatigue", "vibration durability of control boards"],
    industries: ["automotive electronics", "industrial", "aerospace"], buyers: ["Electronics reliability lead", "Hardware engineering manager"],
    sourceUrl: "https://www.ansys.com/products/structures/ansys-sherlock", reviewed: "2026-12-04" },
  { id: "redhawksc", name: "RedHawk-SC", portfolio: "Ansys", category: "Power integrity signoff",
    description: "Digital power integrity signoff: dynamic voltage drop (IR) and electromigration for SoCs and multi-die designs.",
    domains: ["power integrity", "semiconductor design"], solves: ["IR drop and EM signoff", "multi-die power integrity", "chip power noise at advanced nodes"],
    industries: ["semiconductor", "automotive semiconductors", "HPC/AI silicon"], buyers: ["Physical design director", "Signoff lead", "VP Silicon Engineering"],
    sourceUrl: "https://www.synopsys.com/implementation-and-signoff/signoff/redhawk-sc.html", reviewed: "2026-12-04" },
  { id: "redhawksc-et", name: "RedHawk-SC Electrothermal", portfolio: "Ansys", category: "Multi-die thermal & PI",
    description: "Thermal and power integrity co-simulation for chips and 2.5D/3D IC packages.",
    domains: ["thermal", "power integrity", "semiconductor design"], solves: ["chiplet and 3D-IC thermal hotspots", "thermal-induced stress and reliability"],
    industries: ["semiconductor", "HPC/AI silicon", "automotive semiconductors"], buyers: ["Package/3D-IC lead", "Physical design director"],
    sourceUrl: "https://www.synopsys.com/implementation-and-signoff/signoff/redhawk-sc.html", reviewed: "2026-12-04" },
  { id: "totem", name: "Ansys Totem", portfolio: "Ansys", category: "Analog/mixed-signal power integrity",
    description: "Transistor-level power noise and reliability signoff for analog, mixed-signal and custom IP.",
    domains: ["power integrity"], solves: ["analog and PMIC power integrity", "custom IP EM/IR"],
    industries: ["semiconductor", "power management ICs"], buyers: ["Analog design manager", "Signoff lead"],
    sourceUrl: "https://www.ansys.com/products/semiconductors/ansys-totem", reviewed: "2026-12-04" },
  { id: "fusioncompiler", name: "Fusion Compiler", portfolio: "Synopsys", category: "RTL-to-GDSII implementation",
    description: "Unified synthesis, place-and-route and signoff-correlated optimisation for best PPA.",
    domains: ["semiconductor design"], solves: ["timing closure", "power/performance/area (PPA)", "implementation turnaround time"],
    industries: ["semiconductor", "automotive semiconductors", "HPC/AI silicon"], buyers: ["Physical design director", "VP Silicon Engineering"],
    sourceUrl: "https://www.synopsys.com/implementation-and-signoff/physical-implementation/fusion-compiler.html", reviewed: "2026-12-04" },
  { id: "primetime", name: "PrimeTime", portfolio: "Synopsys", category: "Timing signoff",
    description: "Golden static timing, signal integrity and power signoff, including multiphysics-aware timing.",
    domains: ["semiconductor design"], solves: ["timing signoff", "variation and IR-aware timing", "ECO closure"],
    industries: ["semiconductor", "automotive semiconductors"], buyers: ["Signoff lead", "Physical design director"],
    sourceUrl: "https://www.synopsys.com/implementation-and-signoff/signoff/primetime.html", reviewed: "2026-12-04" },
  { id: "vcs", name: "VCS", portfolio: "Synopsys", category: "Functional verification",
    description: "High-performance RTL and gate-level simulation for SoC verification.",
    domains: ["verification"], solves: ["verification throughput", "regression turnaround", "first-silicon success"],
    industries: ["semiconductor", "automotive semiconductors", "AI accelerators"], buyers: ["Verification director", "VP Silicon Engineering"],
    sourceUrl: "https://www.synopsys.com/verification/simulation/vcs.html", reviewed: "2026-12-04" },
  { id: "3dic", name: "3DIC Compiler", portfolio: "Synopsys", category: "Multi-die design",
    description: "Unified exploration-to-signoff platform for 2.5D/3D multi-die and chiplet systems.",
    domains: ["semiconductor design"], solves: ["chiplet and multi-die integration", "HBM / UCIe routing", "die-to-die bump planning"],
    industries: ["semiconductor", "HPC/AI silicon", "automotive semiconductors"], buyers: ["Package/3D-IC lead", "VP Silicon Engineering"],
    sourceUrl: "https://www.synopsys.com/3dic.html", reviewed: "2026-12-04" },
];

export const CASE_STUDIES: CaseStudy[] = [
  { id: "cs-wartsila", customer: "Wärtsilä", industry: "energy storage", productIds: ["twinbuilder", "fluent"], kind: "case study",
    challenge: "Model the thermal management and life expectancy of complex battery storage systems.",
    outcome: "Saved six months of development time and three physical prototypes; reduced-order models cut simulation time from one day to 10 minutes.",
    sourceUrl: "https://www.ansys.com/resource-center/case-study/wartsila" },
  { id: "cs-ktm", customer: "KTM", industry: "automotive (two-wheeler EV)", productIds: ["twinbuilder", "mechanical"], kind: "case study",
    challenge: "Thermal management of an e-ride traction battery: hotspots, temperature distribution and charging.",
    outcome: "Electro-thermal pack model predicted temperatures within 2 °C and single-cell voltage within 20 mV over real drive cycles.",
    sourceUrl: "https://www.ansys.com/resource-center/case-study/ansys-ktm-motorcross" },
  { id: "cs-vw", customer: "Volkswagen Motorsport", industry: "automotive (EV motorsport)", productIds: ["fluent", "twinbuilder"], kind: "customer story",
    challenge: "Design and validate the battery pack cooling of the all-electric I.D. R Pikes Peak car.",
    outcome: "Coupled electro-thermal simulation gave engineers confidence in charge and thermal margins; the car set the Pikes Peak record.",
    sourceUrl: "https://www.ansys.com/resource-center/webinar/fluent-battery-cooling-system-vw-motorsport" },
  { id: "cs-nascar", customer: "NASCAR", industry: "automotive (motorsport)", productIds: ["lsdyna"], kind: "press release",
    challenge: "Verify crash safety of the Next Gen car while physical crash facilities were closed.",
    outcome: "More than 5,000 LS-DYNA crash simulations; only two physical crash tests needed; about $1M saved in physical testing.",
    sourceUrl: "https://www.ansys.com/news-center/press-releases/7-14-22-ansys-validates-safety-of-nascars-next-gen-race-car-with-simulated-crash-tests-that-enable-cost-savings" },
  { id: "cs-hyundai", customer: "Hyundai Motor Company", industry: "automotive", productIds: ["mechanical", "lsdyna"], kind: "press release",
    challenge: "Body durability, stiffness and strength analysis for next-generation vehicles.",
    outcome: "Named Ansys Mechanical and LS-DYNA its preferred structural analysis solutions after an 18-month competitive evaluation (selection, no performance figures published).",
    sourceUrl: "https://www.ansys.com/news-center/press-releases/3-5-24-ansys-named-preferred-supplier-hyundai-motors" },
  { id: "cs-elausa", customer: "Elausa", industry: "automotive electronics", productIds: ["icepak"], kind: "case study",
    challenge: "Thermal optimisation of PCBs in automotive interior lighting.",
    outcome: "Kept operating temperatures low to improve reliability and lifespan; saved design time (no figures published).",
    sourceUrl: "https://www.ansys.com/resource-center/case-study/elausa" },
  { id: "cs-abb", customer: "ABB", industry: "power electronics", productIds: ["icepak"], kind: "case study",
    challenge: "Predict and control heat in HiPak power-electronics modules across cooling systems.",
    outcome: "Modelled maximum package temperatures and thermal behaviour of IGBTs, diodes and heat exchangers.",
    sourceUrl: "https://www.casestudies.com/company/ansys/case-study/abb-customer-case-study" },
  { id: "cs-continental", customer: "Continental", industry: "automotive (ADAS radar)", productIds: ["hfss"], kind: "case study",
    challenge: "Integrate short-range radar behind bumpers and chassis parts without ghost targets.",
    outcome: "HFSS SBR revealed ghost targets and scattering previously seen only in measurement; optimised sensor placement and reduced prototyping.",
    sourceUrl: "https://www.ansys.com/resource-center/case-study/continental" },
  { id: "cs-arbe", customer: "Arbe", industry: "automotive semiconductors (radar chipset)", productIds: ["hfss"], kind: "case study",
    challenge: "Design a 4D imaging radar chipset package with high channel density.",
    outcome: "4X channels per chip versus competing solutions, 25% lower cost and faster time to market (customer-reported).",
    sourceUrl: "https://www.ansys.com/resource-center/case-study/arbe" },
  { id: "cs-renesas-fc", customer: "Renesas", industry: "automotive semiconductors", productIds: ["fusioncompiler"], kind: "press release",
    challenge: "Accelerate delivery of next-generation automotive SoC designs.",
    outcome: "Fusion Compiler delivered better timing and power QoR, smaller area and faster time-to-results on multiple production designs.",
    sourceUrl: "https://news.synopsys.com/2019-03-14-Synopsys-Fusion-Compiler-Enables-Renesas-to-Accelerate-Delivery-of-Next-Generation-Automotive-Designs" },
  { id: "cs-arm-fc", customer: "Arm", industry: "semiconductor IP", productIds: ["fusioncompiler"], kind: "press release",
    challenge: "Reach best PPA for Neoverse platforms.",
    outcome: "Arm used Fusion Compiler to enable best PPA for its latest Neoverse platforms.",
    sourceUrl: "https://www.nasdaq.com/press-release/arm-leverages-synopsys-fusion-compiler-to-enable-best-ppa-for-latest-neoverse" },
  { id: "cs-guc-3dic", customer: "GUC", industry: "semiconductor (ASIC services)", productIds: ["3dic"], kind: "customer story",
    challenge: "Floorplanning, bump assignment and connectivity checks for 2.5D/3D CoWoS multi-die designs.",
    outcome: "Shortened chip design cycles for multi-die tape-outs presented at SNUG Silicon Valley 2024.",
    sourceUrl: "https://www.synopsys.com/blogs/chip-design/3dic-packaging-design-tools-guc.html" },
  { id: "cs-samsung-3dic", customer: "Samsung Foundry customer (HBM3 on SF2)", industry: "semiconductor (HPC/AI)", productIds: ["3dic"], kind: "press release",
    challenge: "Tape out an HBM3 design using I-CubeS 2.5D packaging.",
    outcome: "3DIC Compiler reduced turnaround time by 10X.",
    sourceUrl: "https://www.engineering.com/synopsys-samsung-collaborate-on-advanced-ai-and-hpc-designs/" },
  { id: "cs-guc-rh", customer: "GUC", industry: "semiconductor (ASIC services)", productIds: ["redhawksc"], kind: "press release",
    challenge: "Full-chip power integrity and reliability signoff for designs with over one billion instances.",
    outcome: "Selected RedHawk-SC to complete full-chip SoC power integrity and reliability signoff at that scale.",
    sourceUrl: "https://www.ansys.com/news-center/press-releases/12-10-19-ansys-accelerates-electronic-product-design" },
  { id: "cs-cisco-rh", customer: "Cisco Silicon One", industry: "semiconductor (networking)", productIds: ["redhawksc", "primetime"], kind: "press release",
    challenge: "Converge on power integrity issues during design closure.",
    outcome: "Multiphysics Fusion (RedHawk-SC inside signoff optimisation) helped converge on IR issues faster with better PPA and faster runtime.",
    sourceUrl: "https://news.synopsys.com/2026-06-17-Synopsys-Announces-Availability-of-the-First-Wave-of-Multiphysics-Fusion-Solutions" },
  { id: "cs-aimotive", customer: "AImotive", industry: "automotive semiconductors (AI accelerator IP)", productIds: ["vcs"], kind: "press release",
    challenge: "Verify the aiWare neural-network accelerator IP for automated driving.",
    outcome: "VCS and Verdi significantly improved design verification quality and team productivity.",
    sourceUrl: "https://news.synopsys.com/2020-12-09-AImotive-Deploys-Synopsys-VCS-to-Verify-Next-Generation-Automated-Driving-Technologies" },
];

// Hand-written challenge-to-domain map (keyword → domain → candidate products)
export const CHALLENGE_MAP: { keywords: string[]; domain: Domain; productIds: string[] }[] = [
  { keywords: ["battery", "cell", "thermal runaway", "pack", "gigafactory", "charging"], domain: "battery", productIds: ["fluent", "twinbuilder"] },
  { keywords: ["crash", "ncap", "safety rating", "impact", "occupant"], domain: "structural", productIds: ["lsdyna", "mechanical"] },
  { keywords: ["durability", "stiffness", "platform", "chassis", "nvh", "body"], domain: "structural", productIds: ["mechanical", "lsdyna"] },
  { keywords: ["aerodynamic", "drag", "range", "cooling", "hvac", "airflow"], domain: "fluids", productIds: ["fluent"] },
  { keywords: ["electronics", "ecu", "inverter", "power electronics", "pcb", "overheat"], domain: "thermal", productIds: ["icepak", "sherlock"] },
  { keywords: ["radar", "antenna", "adas", "emi", "connectivity", "rf"], domain: "electromagnetics", productIds: ["hfss"] },
  { keywords: ["motor", "e-drive", "drivetrain", "traction"], domain: "electromagnetics", productIds: ["maxwell"] },
  { keywords: ["headlamp", "lighting", "display", "camera"], domain: "optics", productIds: ["speos"] },
  { keywords: ["software-defined", "sdv", "embedded software", "iso 26262", "autosar"], domain: "embedded software", productIds: ["scade"] },
  { keywords: ["ir drop", "power integrity", "voltage drop", "electromigration", "3nm", "advanced node"], domain: "power integrity", productIds: ["redhawksc", "totem"] },
  { keywords: ["chiplet", "multi-die", "3d-ic", "ucie", "hbm", "2.5d"], domain: "semiconductor design", productIds: ["3dic", "redhawksc-et"] },
  { keywords: ["timing", "ppa", "tapeout", "tape-out", "place-and-route", "soc"], domain: "semiconductor design", productIds: ["fusioncompiler", "primetime"] },
  { keywords: ["verification", "regression", "first silicon", "rtl"], domain: "verification", productIds: ["vcs"] },
  { keywords: ["digital twin", "system simulation", "reduced-order"], domain: "systems/digital twin", productIds: ["twinbuilder"] },
];

export const productById = (id: string) => PRODUCTS.find((p) => p.id === id);
export const caseById = (id?: string | null) => CASE_STUDIES.find((c) => c.id === id);
export const casesForProduct = (pid: string) => CASE_STUDIES.filter((c) => c.productIds.includes(pid));
export const productIdByName = (name: string) => {
  const n = name.toLowerCase().replace(/^(ansys|synopsys)\s+/, "").trim();
  return PRODUCTS.find((p) => p.name.toLowerCase().replace(/^(ansys|synopsys)\s+/, "") === n || p.id === n)?.id;
};

/** Pick the best case study for a product, preferring the prospect's industry. */
export function bestCase(pid: string, industry: string): CaseStudy | undefined {
  const all = casesForProduct(pid);
  const ind = industry.toLowerCase();
  const key = ind.includes("semi") || ind.includes("chip") ? "semi" : ind.includes("auto") || ind.includes("vehicle") || ind.includes("ev") ? "auto" : "";
  return all.find((c) => key && c.industry.toLowerCase().includes(key === "semi" ? "semiconductor" : "automotive")) ?? all[0];
}
