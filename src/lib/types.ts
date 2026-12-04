export type Mode = "new_prospect" | "expansion";
export type Certainty = "fact" | "inference" | "hypothesis";
export type Confidence = "high" | "medium" | "low";
export type Status =
  | "researching" | "products_pending" | "products_approved" | "outreach_pending"
  | "outreach_approved" | "draft_created" | "sent" | "follow_up";

export const STATUS_LABEL: Record<Status, string> = {
  researching: "Researching", products_pending: "Products pending approval", products_approved: "Products approved",
  outreach_pending: "Outreach pending", outreach_approved: "Outreach approved", draft_created: "Draft created",
  sent: "Sent", follow_up: "Follow-up required",
};

export interface TraceStep {
  at: string; kind: "thought" | "tool_call" | "tool_result" | "final" | "guardrail" | "info";
  tool?: string; input?: string; summary: string;
}
export interface Source { title: string; url: string; date?: string }
export interface Fact { claim: string; sourceUrl?: string; sourceTitle?: string; date?: string; verified: boolean }
export interface Challenge {
  id: string; title: string; evidence: string; sourceUrl?: string; implication: string;
  domain: string; certainty: Certainty; selected: boolean;
}
export interface Signal { type: string; title: string; date?: string; explanation: string; sourceUrl?: string }
export interface Research {
  overview: { name: string; website?: string; hq?: string; industry: string; description: string;
    segments: string[]; keyProducts: string[]; geography?: string; subsidiaries: string[] };
  portfolio: { offerings: string; productLines: string[]; capabilities: string[]; rnd: string[] };
  facts: Fact[]; challenges: Challenge[]; signals: Signal[]; sources: Source[];
  provenance: "live" | "demo"; engine: string; generatedAt: string; notes: string[];
  trace?: TraceStep[]; promptVersion?: string;
}
export interface ConfidenceChange { from: Confidence; to: Confidence; reason: string; at: string }
export interface Fit {
  id: string; productId: string; challengeId?: string; challenge: string; why: string;
  evidence: string; evidenceUrl?: string; caseStudyId?: string; confidence: Confidence; confidenceReason: string;
  selected: boolean; notes: string; origin: "ai" | "manual"; history: ConfidenceChange[]; rating?: number; feedback?: string;
}
export interface Persona {
  id: string; role: string; level: "executive" | "director" | "technical"; department: string;
  focus: string; whyRelevant: string; angle: string; verified: boolean;
  person?: { name: string; title: string; profileUrl?: string; sourceUrl: string }; selected: boolean;
}
export interface Email {
  subject: string; body: string; productIds: string[]; caseStudyId?: string; tone: string;
  updatedAt: string; stale?: boolean; gmailDraftId?: string; sentAt?: string; engine: string;
}
export interface Slide { id: string; title: string; bullets: string[]; notes: string }
export interface Deck {
  productIds: string[]; personaId?: string; objective: string; tone: string; count: number;
  instructions: string; slides: Slide[]; stale?: boolean; engine: string; updatedAt: string;
}
export interface AuditEntry { at: string; type: string; detail: string }
export interface ChatMsg { role: "user" | "assistant"; content: string }

export interface Opportunity {
  id: string; userId: string; name: string; company: string; url?: string; context?: string;
  mode: Mode; existingProducts: string[]; status: Status; starred: boolean;
  createdAt: string; updatedAt: string;
  research?: Research; fits: Fit[];
  gate1: { approved: boolean; approvedAt?: string; productIds: string[] };
  personas: Persona[]; emails: Record<string, Email>; deck?: Deck;
  gate2: { approved: boolean; approvedAt?: string };
  audit: AuditEntry[]; chat: ChatMsg[];
  fitTrace?: TraceStep[]; fitNote?: string;
}
