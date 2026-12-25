export type Certainty = "clear" | "likely" | "cant";

export interface Invoice {
  id: string; customerId: string; customer: string; contact: string;
  invoiceDate: string; dueDate: string; amount: number;
}
export interface Customer { id: string; name: string; short: string; contact: string; invoiceIds: string[] }

export type Line =
  | { kind: "invoice"; invoiceId: string; amount: number }
  | { kind: "tds"; invoiceId: string; amount: number }
  | { kind: "credit"; invoiceId: string; amount: number }
  | { kind: "advance"; amount: number };

/** A reason, linked to the exact words it came from. */
export interface Fact { ok: boolean; text: string; bank?: string; reply?: { id: string; words: string } }

export interface PaymentNote {
  who: string;
  certainty: Certainty;
  customerId?: string;
  lines: Line[];
  reason: string;
  view: string;
  facts: Fact[];
  replyIds: string[];
  others: { text: string; customerId?: string }[];
  action: { kind: "confirm" | "ask" | "find"; label: string };
  start: "matched" | "waiting" | "ignored";
  learn?: { text: string; effect: string };
}
export interface Payment { id: string; date: string; narration: string; ref: string | null; amount: number; note: PaymentNote }

export type ReplyType =
  | "promise" | "dispute" | "paid" | "unsure" | "request" | "ack"
  | "none" | "away" | "auto" | "wrong" | "stop" | "other";

export interface PromiseInfo { date?: string; approx?: string; amount?: number }

export interface Reading {
  type: ReplyType; text: string; certainty: Certainty;
  promise?: PromiseInfo; reason?: string; wants?: string;
}
export interface Draft { to: string; customerId: string; subject: string; body: string; why: string }
export interface Reply {
  id: string; customerId: string; customer: string; invoiceIds: string[]; text: string;
  received: string; reading: Reading; words: string[]; next?: string;
}

export type Tone = "Friendly" | "Neutral" | "Firm";
export type Freedom = "suggest" | "ask" | "auto";
export interface Step { id: string; name: string; day: number; tone: Tone; freedom: Freedom; subject: string; body: string }
export interface Plan { id: string; name: string; steps: Step[] }

export interface Rule {
  id: string; text: string; kind: "payer" | "phrase" | "ignore" | "ack" | "reading" | "tds";
  scope: string; // "all" or a customer id
  quote: string; correction: string; sourceReplyId?: string; sourcePaymentId?: string;
  used: number; on: boolean; offEffect: string; isNew?: boolean;
}

export type Action =
  | { type: "match"; paymentId: string; customerId: string; lines: Line[] }
  | { type: "unmatch"; paymentId: string }
  | { type: "park"; paymentId: string; as: "unassigned" | "ignored" }
  | { type: "email"; customerId: string; subject: string; body: string; replyId?: string; paymentId?: string; invoiceIds: string[]; decisionId?: string }
  | { type: "reading"; replyId: string; reading: Reading; decisionId?: string }
  | { type: "learn"; rule: Rule }
  | { type: "rule"; ruleId: string; patch: Partial<Rule> & { deleted?: boolean } }
  | { type: "decide"; decisionId: string; contact?: { customerId: string; value: string } }
  | { type: "plan"; plan: Plan; apply: boolean }
  | { type: "start"; planId: string; invoiceIds: string[] }
  | { type: "pause"; customerId?: string; paused: boolean };

export interface Event { id: string; action: Action; label: string; detail?: string; undone?: boolean; parent?: string }
