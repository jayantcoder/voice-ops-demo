export const WORKFLOWS = [
  "Collections",
  "KYC verification",
  "Loan status",
  "Insurance claim",
  "Policy renewal",
] as const;

export const OUTCOMES = [
  "Resolved",
  "Promise to pay",
  "Callback scheduled",
  "Escalated",
  "Failed",
] as const;

export const LANGUAGES = [
  "Hindi",
  "English",
  "Tamil",
  "Marathi",
  "Kannada",
  "Bengali",
] as const;

export type Workflow = (typeof WORKFLOWS)[number];
export type Outcome = (typeof OUTCOMES)[number];
export type Language = (typeof LANGUAGES)[number];
export type Role = "admin" | "agent";

export type Turn = {
  speaker: "agent" | "customer";
  atSec: number;
  text: string;
};

export type Call = {
  id: string;
  customerName: string;
  phone: string;
  workflow: Workflow;
  outcome: Outcome;
  language: Language;
  startedAt: string; // ISO
  durationSec: number;
  amountDue: number | null; // rupees, collections only
  sentiment: "positive" | "neutral" | "negative";
  transcript: Turn[];
};

/** A call as listed in the table: no transcript, so list responses stay small. */
export type CallRow = Omit<Call, "transcript">;

export type SortKey = "startedAt" | "durationSec" | "amountDue";

export type CallQuery = {
  q?: string;
  workflows?: Workflow[];
  outcomes?: Outcome[];
  languages?: Language[];
  from?: string; // YYYY-MM-DD, inclusive
  to?: string; // YYYY-MM-DD, inclusive
  sort?: SortKey;
  dir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
};

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
};

export type DaySeries = { day: string; counts: Record<Outcome, number> };

export type Stats = {
  total: number;
  successRate: number; // 0..1, Resolved + Promise to pay
  avgDurationSec: number;
  escalations: number;
  promisedAmount: number; // sum of amountDue on "Promise to pay"
  byDay: DaySeries[];
  byWorkflow: { workflow: Workflow; total: number; success: number }[];
};
