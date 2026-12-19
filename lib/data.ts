import { LANGUAGES, type Call, type Language, type Outcome, type Turn, type Workflow } from "./types";

/**
 * Mock data only. Every name and number here is generated, so the demo never
 * shows a real person. The generator is seeded, so the same id always maps to
 * the same call on every server instance.
 */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = [
  "Aarav",
  "Diya",
  "Rohan",
  "Ananya",
  "Vikram",
  "Meera",
  "Karthik",
  "Sneha",
  "Imran",
  "Pooja",
  "Arjun",
  "Lakshmi",
  "Rahul",
  "Fatima",
  "Suresh",
  "Nisha",
  "Aditya",
  "Kavya",
  "Manoj",
  "Ritika",
];
const LAST = [
  "Sharma",
  "Iyer",
  "Patil",
  "Reddy",
  "Khan",
  "Das",
  "Nair",
  "Gupta",
  "Joshi",
  "Menon",
  "Verma",
  "Rao",
  "Banerjee",
  "Kulkarni",
  "Singh",
];

// Which outcomes each workflow tends to produce, as weights over the outcome list.
const OUTCOME_WEIGHTS: Record<Workflow, [Outcome, number][]> = {
  Collections: [
    ["Promise to pay", 38],
    ["Resolved", 14],
    ["Callback scheduled", 22],
    ["Escalated", 14],
    ["Failed", 12],
  ],
  "KYC verification": [
    ["Resolved", 62],
    ["Callback scheduled", 16],
    ["Escalated", 10],
    ["Failed", 12],
  ],
  "Loan status": [
    ["Resolved", 74],
    ["Callback scheduled", 8],
    ["Escalated", 10],
    ["Failed", 8],
  ],
  "Insurance claim": [
    ["Resolved", 44],
    ["Callback scheduled", 20],
    ["Escalated", 26],
    ["Failed", 10],
  ],
  "Policy renewal": [
    ["Resolved", 48],
    ["Callback scheduled", 26],
    ["Escalated", 8],
    ["Failed", 18],
  ],
};

const WORKFLOW_WEIGHTS: [Workflow, number][] = [
  ["Collections", 34],
  ["Loan status", 22],
  ["KYC verification", 18],
  ["Insurance claim", 14],
  ["Policy renewal", 12],
];

function pickWeighted<T>(rand: () => number, items: [T, number][]): T {
  const sum = items.reduce((s, [, w]) => s + w, 0);
  let r = rand() * sum;
  for (const [item, w] of items) {
    r -= w;
    if (r < 0) return item;
  }
  return items[items.length - 1][0];
}

function pick<T>(rand: () => number, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)];
}

function script(workflow: Workflow, outcome: Outcome, name: string, amount: number | null): string[][] {
  const first = name.split(" ")[0];
  const rupees = amount ? `₹${amount.toLocaleString("en-IN")}` : "";
  const open = [
    "agent",
    `Hello, am I speaking with ${first}? This is an automated assistant calling about your account.`,
  ];
  const ok = ["customer", "Yes, speaking."];

  const body: Record<Workflow, string[][]> = {
    Collections: [
      ["agent", `Your EMI of ${rupees} was due last week. Would you like to clear it today?`],
      ["customer", "My salary got delayed this month."],
      ["agent", "I understand. Can you share a date by which you can make the payment?"],
    ],
    "KYC verification": [
      ["agent", "We need to complete your KYC. Can you confirm the last four digits of your PAN?"],
      ["customer", "Sure, one second."],
      ["agent", "Thank you. I'll also send a link to upload your address proof."],
    ],
    "Loan status": [
      ["customer", "When will my loan amount be credited?"],
      ["agent", "Your application is approved and the disbursal is in process."],
      ["agent", "You should receive the amount within 24 hours."],
    ],
    "Insurance claim": [
      ["agent", "I'm calling about the claim you raised for your hospital bill."],
      ["customer", "Yes, it has been pending for two weeks."],
      ["agent", "Let me check which document is still pending."],
    ],
    "Policy renewal": [
      ["agent", "Your health policy expires in 7 days. Would you like to renew it?"],
      ["customer", "What is the premium this year?"],
      ["agent", "It is the same as last year. I can send a payment link right away."],
    ],
  };

  const close: Record<Outcome, string[][]> = {
    Resolved: [
      ["customer", "Okay, that works."],
      ["agent", "Done. You'll get a confirmation on SMS. Thank you!"],
    ],
    "Promise to pay": [
      ["customer", "I'll pay by the 25th."],
      ["agent", "Noted: payment by the 25th. I've sent a payment link on SMS."],
    ],
    "Callback scheduled": [
      ["customer", "Can you call me tomorrow evening?"],
      ["agent", "Sure, I've scheduled a callback for tomorrow at 6 PM."],
    ],
    Escalated: [
      ["customer", "I want to speak to a person."],
      ["agent", "Connecting you to a relationship manager now."],
    ],
    Failed: [
      ["customer", "I'm busy, don't call again."],
      ["agent", "Understood. Sorry for the trouble."],
    ],
  };

  return [open, ok, ...body[workflow], ...close[outcome]];
}

function makeCall(index: number, anchorMs: number): Call {
  const rand = mulberry32(index * 7919 + 17);
  const workflow = pickWeighted(rand, WORKFLOW_WEIGHTS);
  const outcome = pickWeighted(rand, OUTCOME_WEIGHTS[workflow]);
  const language: Language = pick(rand, LANGUAGES);
  const customerName = `${pick(rand, FIRST)} ${pick(rand, LAST)}`;
  const phone = `+91 9${Math.floor(rand() * 1e9)
    .toString()
    .padStart(9, "0")}`;
  const daysAgo = Math.floor(rand() * 14);
  const minuteOfDay = 9 * 60 + Math.floor(rand() * 11 * 60); // 9 AM to 8 PM
  const startedAt = new Date(anchorMs - daysAgo * 86_400_000 + minuteOfDay * 60_000).toISOString();
  const amountDue = workflow === "Collections" ? Math.round((2000 + rand() * 48000) / 100) * 100 : null;
  const lines = script(workflow, outcome, customerName, amountDue);
  const durationSec = 40 + lines.length * 12 + Math.floor(rand() * 90);
  const step = Math.floor(durationSec / lines.length);
  const transcript: Turn[] = lines.map(([speaker, text], i) => ({
    speaker: speaker as Turn["speaker"],
    atSec: i * step,
    text,
  }));
  const sentiment =
    outcome === "Failed" || outcome === "Escalated" ? "negative" : outcome === "Resolved" ? "positive" : "neutral";

  return {
    id: `CL-${(10000 + index).toString()}`,
    customerName,
    phone,
    workflow,
    outcome,
    language,
    startedAt,
    durationSec,
    amountDue,
    sentiment,
    transcript,
  };
}

/** Builds the dataset relative to `anchor` (defaults to the end of today, UTC). */
export function buildCalls(count = 240, anchor = new Date()): Call[] {
  const end = Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), anchor.getUTCDate());
  const calls = Array.from({ length: count }, (_, i) => makeCall(i, end - 5.5 * 3_600_000));
  return calls.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

let cache: { day: string; calls: Call[] } | null = null;

/** The dataset for today, rebuilt once a day so the dates stay recent. */
export function getCalls(): Call[] {
  const day = new Date().toISOString().slice(0, 10);
  if (!cache || cache.day !== day) cache = { day, calls: buildCalls() };
  return cache.calls;
}
