import { baseRules, customerById, customers, defaultPlan, firstEmail, invoiceById, invoices, payments, paymentDrafts, replies, replyById, replyDrafts } from "./data";
import { addDays, BANK_UP_TO, day, daysBetween, inr, TODAY } from "./format";
import type { Certainty, Customer, Event, Invoice, Line, Payment, Plan, Reading, Reply, Rule, Step } from "./types";

export type PayState = "matched" | "waiting" | "asked" | "unassigned" | "ignored";
export interface PaymentView extends Payment { state: PayState; by: "agent" | "meera"; customerId?: string; lines: Line[]; eventId?: string }
export interface ReplyView extends Reply { now: Reading; correctedBy?: "meera" | "rule"; ruleId?: string; status: string; eventId?: string }

export type InvoiceStatus = "paid" | "waiting" | "disputed" | "broken" | "promised" | "unsure" | "stopped" | "claims" | "request" | "chasing";
export interface Chase { state: "running" | "paused" | "stopped" | "done"; why: string; next?: { step: Step; date: string }; stage: string[]; planId: string }
export interface InvoiceView extends Invoice {
  paid: number; tds: number; credit: number; open: number; waiting: number; days: number;
  status: InvoiceStatus; statusText: string;
  promise?: { date?: string; approx?: string; amount: number; broken: boolean; replyId: string };
  dispute?: { reason: string; wants?: string; replyId: string };
  replies: ReplyView[]; chase: Chase;
}
export interface CustomerView extends Customer {
  list: InvoiceView[]; invoiced: number; open: number; waiting: number; promised: number; disputed: number; advance: number;
  paused: boolean; oldestDue?: string; latest?: ReplyView; decisions: Decision[]; email?: string;
}
export interface Decision {
  id: string; kind: "payment" | "reply"; ref: string; customerId?: string;
  who: string; what: string; reason: string; amount: number; certainty: Certainty; action: string; urgent: boolean;
}
export interface SentEmail { id: string; customerId: string; invoiceIds: string[]; subject: string; body: string; date: string; time?: string; by: "agent" | "meera"; eventId?: string; step?: string }

export interface World {
  invoices: InvoiceView[]; invoice: Record<string, InvoiceView>;
  payments: PaymentView[]; payment: Record<string, PaymentView>;
  replies: ReplyView[]; reply: Record<string, ReplyView>;
  customers: CustomerView[]; customer: Record<string, CustomerView>;
  decisions: Decision[]; later: Decision[];
  rules: Rule[]; plans: Plan[]; emails: SentEmail[]; pausedAll: boolean;
  totals: {
    invoiced: number; open: number; matched: number; waiting: number; promised: number; expected: number; unknownPayer: number;
    disputes: InvoiceView[]; disputed: number; broken: InvoiceView[]; brokenTotal: number; promisedInvoices: InvoiceView[];
  };
}

const MONTH_END = "2026-12-31";
const START_TOTAL = 12;
export const startingDecisions = START_TOTAL;
export const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);

/** The 12 decisions for today, in order, then the 10 that can wait. */
type Seed = { p: string } | { r: string; what: string; reason: string; certainty: Certainty; action: string };
const seeds: Seed[] = [
  { p: "trident" }, { p: "bharat-glass" }, { p: "cheque" },
  { r: "r38", what: "Broken promise on INV-140", reason: "Due by 19 Dec, and nothing had arrived by 21 Dec", certainty: "clear", action: "Send follow-up" },
  { p: "ccc" },
  { r: "r18", what: "“Noted.” on INV-118", reason: "Probably only an acknowledgement, not a promise", certainty: "cant", action: "Read reply" },
  { r: "r27", what: "“Ok” on INV-127", reason: "Probably only an acknowledgement, not a promise", certainty: "cant", action: "Read reply" },
  { r: "r4", what: "Says INV-103 is disputed, and paid", reason: "Two replies that don't agree, and no payment in the bank", certainty: "cant", action: "Ask for the UTR" },
  { p: "ganga" }, { p: "sri-venkateswara" }, { p: "mehta" },
  { r: "r15", what: "New email address for INV-115", reason: "I don't change where emails go without your approval", certainty: "likely", action: "Approve new email" },
];
const laterSeeds: [string, string, string][] = [
  ["r7", "Rate dispute on INV-106", "Reply"], ["r13", "Temperature dispute on INV-113", "Reply"], ["r16", "Missing challan for INV-116", "Reply"],
  ["r23", "Short shipment on INV-123", "Reply"], ["r37", "Freight dispute on INV-139", "Reply"], ["r22", "Wrong contact for INV-122", "Reply"],
  ["r25", "Wants 15 more days on INV-125", "Reply"], ["r29", "Speak to Mr. Verma about INV-129", "Reply"],
  ["r30", "Says an advance covers INV-130", "Reply"], ["r40", "“Unsubscribe” on INV-142", "Reply"],
];
export const decisionId = (kind: "payment" | "reply", ref: string) => `${kind}:${ref}`;

const cover = (l: Line, id: string) => (l.kind !== "advance" && l.invoiceId === id ? l.amount : 0);
const lineSum = (ps: PaymentView[], id: string) => sum(ps, (p) => sum(p.lines, (l) => cover(l, id)));

export function derive(events: Event[]): World {
  const live = events.filter((e) => !e.undone);
  const pay: Record<string, PaymentView> = {};
  for (const p of payments) pay[p.id] = { ...p, state: p.note.start, by: "agent", customerId: p.note.customerId, lines: p.note.lines };
  const readings: Record<string, { reading: Reading; eventId: string }> = {};
  const decided = new Set<string>();
  let rules: Rule[] = [...baseRules];
  let plans: Plan[] = [defaultPlan];
  const runs: Record<string, { planId: string; steps: Step[]; start: string; manual: boolean }> = {};
  for (const i of invoices) runs[i.id] = { planId: "default", steps: defaultPlan.steps, start: firstEmail(i.id), manual: false };
  const pausedCustomers = new Set<string>();
  const contacts: Record<string, string> = {};
  let pausedAll = false;
  const emails: SentEmail[] = [];

  for (const { id, action: a } of live) {
    switch (a.type) {
      case "match": pay[a.paymentId] = { ...pay[a.paymentId], state: "matched", by: "meera", customerId: a.customerId, lines: a.lines, eventId: id }; break;
      case "unmatch": {
        const base = pay[a.paymentId];
        pay[a.paymentId] = { ...base, state: "waiting", by: "agent", customerId: base.note.customerId, lines: base.note.lines, eventId: id }; break;
      }
      case "park": pay[a.paymentId] = { ...pay[a.paymentId], state: a.as, by: "meera", eventId: id }; break;
      case "email":
        emails.push({ id, eventId: id, customerId: a.customerId, invoiceIds: a.invoiceIds, subject: a.subject, body: a.body, date: TODAY, time: "9:10 AM", by: "meera" });
        if (a.decisionId) decided.add(a.decisionId);
        if (a.paymentId && pay[a.paymentId].state === "waiting") pay[a.paymentId] = { ...pay[a.paymentId], state: "asked", by: "meera", eventId: id };
        break;
      case "reading": readings[a.replyId] = { reading: a.reading, eventId: id }; decided.add(decisionId("reply", a.replyId)); break;
      case "learn": rules = [a.rule, ...rules]; break;
      case "rule": rules = a.patch.deleted ? rules.filter((r) => r.id !== a.ruleId) : rules.map((r) => (r.id === a.ruleId ? { ...r, ...a.patch } : r)); break;
      case "decide": decided.add(a.decisionId); if (a.contact) contacts[a.contact.customerId] = a.contact.value; break;
      case "plan":
        plans = plans.some((p) => p.id === a.plan.id) ? plans.map((p) => (p.id === a.plan.id ? a.plan : p)) : [...plans, a.plan];
        if (a.apply) for (const r of Object.values(runs)) if (r.planId === a.plan.id) r.steps = a.plan.steps;
        break;
      case "start": {
        const plan = plans.find((p) => p.id === a.planId) ?? plans[0];
        for (const i of a.invoiceIds) { runs[i] = { planId: plan.id, steps: plan.steps, start: TODAY, manual: true }; decided.add(`chase:${i}`); }
        break;
      }
      case "pause":
        if (!a.customerId) pausedAll = a.paused;
        else if (a.paused) pausedCustomers.add(a.customerId); else pausedCustomers.delete(a.customerId);
    }
  }

  const ps = payments.map((p) => pay[p.id]);
  const matched = ps.filter((p) => p.state === "matched");
  const waiting = ps.filter((p) => p.state === "waiting" || p.state === "asked" || p.state === "unassigned");
  // Count how often a new rule has settled something on its own.
  const usedBy: Record<string, number> = {};

  const reply: Record<string, ReplyView> = {};
  for (const r of replies) {
    const fix = readings[r.id];
    let now = r.reading; let correctedBy: ReplyView["correctedBy"]; let ruleId: string | undefined;
    if (fix) { now = fix.reading; correctedBy = "meera"; }
    else if (now.type === "unsure") {
      const rule = rules.find((x) => x.kind === "ack" && x.on && (x.scope === "all" || x.scope === r.customerId));
      if (rule) { now = ackReading; correctedBy = "rule"; ruleId = rule.id; usedBy[rule.id] = (usedBy[rule.id] ?? 0) + 1; }
    }
    reply[r.id] = { ...r, now, correctedBy, ruleId, status: "", eventId: fix?.eventId };
  }
  rules = rules.map((r) => (r.isNew ? { ...r, used: r.used + (usedBy[r.id] ?? 0) } : r));

  const views: InvoiceView[] = invoices.map((i) => {
    const mine = replies.filter((r) => r.invoiceIds.includes(i.id)).map((r) => reply[r.id]);
    const cash = sum(matched, (p) => sum(p.lines, (l) => (l.kind === "invoice" ? cover(l, i.id) : 0)));
    const tds = sum(matched, (p) => sum(p.lines, (l) => (l.kind === "tds" ? cover(l, i.id) : 0)));
    const credit = sum(matched, (p) => sum(p.lines, (l) => (l.kind === "credit" ? cover(l, i.id) : 0)));
    const open = Math.max(0, i.amount - cash - tds - credit);
    const wait = Math.min(open, lineSum(waiting, i.id));
    const latest = mine[mine.length - 1];
    const left = open - wait;

    const pr = [...mine].reverse().find((r) => r.now.promise);
    const promise = pr && open > 0 && (left > 0 || !wait)
      ? { ...pr.now.promise, amount: Math.min(left, pr.now.promise!.amount ?? left), broken: !!pr.now.promise!.date && pr.now.promise!.date < TODAY, replyId: pr.id } : undefined;
    const dr = mine.find((r) => r.now.type === "dispute");
    const dispute = dr && open > 0 ? { reason: dr.now.reason ?? "Reason not given", wants: dr.now.wants, replyId: dr.id } : undefined;

    let status: InvoiceStatus; let statusText: string;
    if (open === 0) [status, statusText] = ["paid", "Paid"];
    else if (dispute) [status, statusText] = ["disputed", "Disputed"];
    else if (wait > 0) [status, statusText] = ["waiting", "Payment waiting"];
    else if (promise?.broken) [status, statusText] = ["broken", "Broken promise"];
    else if (promise) [status, statusText] = ["promised", promise.date ? `Promised ${promise.approx ?? day(promise.date)}` : "Promised, no date"];
    else if (latest.now.type === "unsure") [status, statusText] = ["unsure", "Reply not clear"];
    else if (latest.now.type === "stop" || latest.now.type === "wrong") [status, statusText] = ["stopped", "Asked us to stop"];
    else if (latest.now.type === "paid") [status, statusText] = ["claims", "Says it's paid"];
    else if (latest.now.type === "request" && !latest.next) [status, statusText] = ["request", "Has a request"];
    else [status, statusText] = ["chasing", "Following up"];

    /* Follow-ups: what is running, and why anything is not. */
    const run = runs[i.id];
    const sentUpTo = run.manual ? TODAY : BANK_UP_TO;
    const runs3 = !run.manual && ["none", "auto"].includes(latest.reading.type) && i.id !== "INV-108";
    const last = run.manual || runs3 ? sentUpTo : run.start;
    const sent = run.steps.filter((s) => s.freedom === "auto" && addDays(run.start, s.day) <= last);
    const stage = sent.map((s) => s.name);
    sent.forEach((s) => emails.push({
      id: `auto-${i.id}-${s.id}-${run.start}`, customerId: i.customerId, invoiceIds: [i.id], date: addDays(run.start, s.day), time: run.manual ? "9:10 AM" : undefined, by: "agent", step: s.name, subject: s.subject, body: s.body,
    }));
    const next = run.steps.find((s) => !sent.includes(s));
    const due = next ? addDays(run.start, next.day) : "";
    const chase = ((): Chase => {
      const base = { stage, planId: run.planId };
      const no = (state: Chase["state"], why: string): Chase => ({ ...base, state, why });
      if (open === 0) return no("done", "Paid in full");
      if (dispute) return no("paused", "Dispute raised");
      if (status === "stopped") return no("stopped", "They asked us to stop");
      if (wait > 0) return no("paused", "A payment is waiting to be matched");
      if (pausedAll) return no("paused", "You paused all follow-ups");
      if (pausedCustomers.has(i.customerId)) return no("paused", "You paused this customer");
      if (!run.manual) {
        if (promise?.broken) return no("paused", `Promise for ${day(promise.date!)} was broken`);
        if (promise?.date) return no("paused", `Promised ${promise.approx ?? day(promise.date)}`);
        if (promise) return no("paused", `Promised ${promise.approx ?? "with no date"}`);
        if (status === "claims") return no("stopped", "They say they've paid");
        if (status === "unsure") return no("paused", `You haven't told me what “${latest.text.replace(/\.$/, "")}” means`);
        if (status === "request") return no("paused", decided.has(decisionId("reply", latest.id)) ? "Waiting for their answer" : `They want ${(latest.now.wants ?? "an answer").replace(/^./, (x) => x.toLowerCase())}`);
      }
      if (!next) return no("done", "Every step has been sent");
      return { ...base, state: "running", why: next.freedom === "auto" ? "Sends automatically" : next.freedom === "ask" ? "Asks you first" : "Only a suggestion", next: { step: next, date: due < TODAY ? TODAY : due } };
    })();
    return { ...i, paid: cash, tds, credit, open, waiting: wait, days: daysBetween(i.dueDate, TODAY), status, statusText, promise, dispute, replies: mine, chase };
  });
  const invoice = Object.fromEntries(views.map((v) => [v.id, v]));

  /* A reply's status follows the money. */
  for (const r of replies) {
    const v = reply[r.id]; const inv = r.invoiceIds.map((x) => invoice[x]);
    const did = decided.has(decisionId("reply", r.id));
    if (inv.every((x) => x.open === 0)) {
      const p = matched.filter((x) => x.lines.some((l) => l.kind !== "advance" && r.invoiceIds.includes(l.invoiceId))).at(-1);
      v.status = p ? `Paid ${day(p.date)}` : "Paid";
    } else if (r.id === "r3") v.status = "Doesn't agree with their 19 Dec reply";
    else if (did && v.eventId === undefined) v.status = r.id === "r15" ? "New email approved" : "You replied";
    else if (v.now.type === "dispute") v.status = "Chasing paused";
    else if (inv.some((x) => x.waiting > 0) || r.id === "r20" && pay.cheque.state !== "matched") v.status = "Payment waiting";
    else if (inv.some((x) => x.promise?.broken)) v.status = "Broken promise";
    else if (v.now.type === "ack") v.status = "Follow-ups continue";
    else if (inv.some((x) => x.paid > 0)) v.status = "Part paid";
    else if (r.next) v.status = r.next;
    else if (v.now.type === "promise") v.status = "Chasing paused";
    else if (v.now.type === "none" || v.now.type === "auto") v.status = "Follow-ups continue";
    else v.status = "Needs you";
  }

  /* Decisions still open */
  const decisions: Decision[] = [];
  const fromPayment = (p: PaymentView): Decision => ({
    id: decisionId("payment", p.id), kind: "payment", ref: p.id, customerId: p.note.customerId, who: p.note.who,
    what: "", reason: p.note.reason, amount: p.amount, certainty: p.note.certainty, action: p.note.action.label, urgent: true,
  });
  for (const s of seeds) {
    if ("p" in s) { if (pay[s.p].state === "waiting") decisions.push(fromPayment(pay[s.p])); continue; }
    const r = reply[s.r]; const inv = invoice[r.invoiceIds[0]]; const id = decisionId("reply", s.r);
    if (decided.has(id) || r.correctedBy || inv.open === 0 || decided.has(`chase:${inv.id}`)) continue;
    decisions.push({ id, kind: "reply", ref: s.r, customerId: r.customerId, who: r.customer, what: s.what, reason: s.reason, amount: inv.open, certainty: s.certainty, action: s.action, urgent: true });
  }
  for (const p of ps) if (p.state === "waiting" && !decisions.some((d) => d.ref === p.id)) decisions.push(fromPayment(p));
  const later: Decision[] = laterSeeds.flatMap(([ref, what, action]) => {
    const r = reply[ref]; const inv = invoice[r.invoiceIds[0]]; const id = decisionId("reply", ref);
    if (decided.has(id) || r.correctedBy || inv.open === 0) return [];
    return [{ id, kind: "reply" as const, ref, customerId: r.customerId, who: r.customer, what, reason: r.now.text, amount: inv.open, certainty: r.now.certainty, action, urgent: false }];
  });

  const cv: CustomerView[] = customers.map((c) => {
    const l = c.invoiceIds.map((x) => invoice[x]);
    const mine = replies.filter((r) => r.customerId === c.id).map((r) => reply[r.id]).sort((a, b) => a.received.localeCompare(b.received));
    const openOnes = l.filter((i) => i.open > 0);
    return {
      ...c, list: l, invoiced: sum(l, (i) => i.amount), open: sum(l, (i) => i.open), waiting: sum(waiting.filter((p) => p.customerId === c.id), (p) => p.amount),
      promised: sum(l, (i) => (i.promise && !i.promise.broken && !i.dispute ? i.promise.amount : 0)), disputed: sum(l, (i) => (i.dispute ? i.open : 0)),
      advance: sum(matched.filter((p) => p.customerId === c.id), (p) => sum(p.lines, (x) => (x.kind === "advance" ? x.amount : 0))),
      paused: pausedCustomers.has(c.id), oldestDue: openOnes.map((i) => i.dueDate).sort()[0], latest: mine.at(-1), email: contacts[c.id],
      decisions: [...decisions, ...later].filter((d) => d.customerId === c.id),
    };
  });

  const promisedInvoices = views.filter((i) => i.promise?.date && !i.promise.broken && !i.dispute && i.promise.date <= MONTH_END && i.promise.amount > 0);
  const disputes = views.filter((i) => i.dispute);
  const broken = views.filter((i) => i.status === "broken");
  const m = sum(matched, (p) => p.amount); const w = sum(waiting, (p) => p.amount); const pr = sum(promisedInvoices, (i) => i.promise!.amount);
  return {
    invoices: views, invoice, payments: ps, payment: pay, replies: replies.map((r) => reply[r.id]), reply,
    customers: cv, customer: Object.fromEntries(cv.map((c) => [c.id, c])), decisions, later, rules, plans, emails, pausedAll,
    totals: {
      invoiced: sum(invoices, (i) => i.amount), open: sum(views, (i) => i.open), matched: m, waiting: w, promised: pr, expected: m + w + pr,
      unknownPayer: sum(waiting.filter((p) => !p.customerId && p.id === "sri-venkateswara"), (p) => p.amount),
      disputes, disputed: sum(disputes, (i) => i.open), broken, brokenTotal: sum(broken, (i) => i.open), promisedInvoices,
    },
  };
}

export const ackReading: Reading = { type: "ack", text: "Just an acknowledgement. It isn't a promise, so follow-ups continue.", certainty: "clear" };

/* ---------- Dry run ---------- */
export interface DryRow { invoice: InvoiceView; send: boolean; why: string; canInclude: boolean }
export function dryRun(w: World, ids: string[], include: Set<string>): DryRow[] {
  return ids.map((id) => {
    const i = w.invoice[id]; const s = i.status;
    const skip = (why: string, canInclude = false): DryRow => (canInclude && include.has(id) ? { invoice: i, send: true, why: "You chose to include it", canInclude } : { invoice: i, send: false, why, canInclude });
    if (i.open === 0) return skip("Already paid");
    if (i.dispute) return skip(`Dispute: ${i.dispute.reason.replace(/^./, (x) => x.toLowerCase())}`);
    if (s === "stopped") return skip("They asked us to stop");
    if (i.waiting > 0) return skip("A payment is waiting to be matched");
    if (w.customer[i.customerId].paused) return skip("You paused this customer");
    if (i.chase.state === "running") return skip(`Already running, ${i.chase.next!.step.name.toLowerCase()} on ${day(i.chase.next!.date)}`);
    if (i.id === "INV-120" && w.payment.cheque.state !== "matched") return skip("Promised a cheque, and one for this amount is waiting", true);
    if (i.promise && !i.promise.broken) return skip(i.promise.date ? `Promised ${i.promise.approx ?? day(i.promise.date)}` : "Promised, no exact date", true);
    if (s === "claims") return skip("They say they've paid");
    if (s === "request") return skip(i.id === "INV-115" && !w.customer[i.customerId].email ? "New email address needs your approval" : i.chase.why, i.id !== "INV-115");
    if (i.promise?.broken) return { invoice: i, send: true, why: `Promise for ${day(i.promise.date!)} was broken`, canInclude: false };
    return { invoice: i, send: true, why: s === "unsure" ? "Last reply wasn't a promise" : "No payment date yet", canInclude: false };
  });
}

export const invoiceName = (id: string) => `${invoiceById[id].customer}, ${id}`;
export const waitingInvoices = (w: World) => w.payments.filter((p) => ["waiting", "asked", "unassigned"].includes(p.state));
export const draftForReply = (id: string) => replyDrafts[id];
export const draftForPayment = (id: string) => paymentDrafts[id];
export const custName = (id?: string) => (id ? customerById[id].name : "Unknown payer");
export const replyWords = (id: string) => replyById[id];
export const money = inr;
