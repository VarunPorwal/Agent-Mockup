"use client";
import { customerById, paymentDrafts, replyById, replyDrafts, type DraftSeed } from "./data";
import { day, inr, list } from "./format";
import { getWorld, useStore } from "./store";
import type { Line, Reading, ReplyType, Rule } from "./types";
import { ackReading, decisionId, derive, type Decision, type PaymentView } from "./world";

const S = () => useStore.getState();
const invs = (lines: Line[]) => [...new Set(lines.flatMap((l) => (l.kind === "advance" ? [] : [l.invoiceId])))];

export function confirmPayment(p: PaymentView, customerId: string, lines: Line[]) {
  const c = customerById[customerId];
  const ids = invs(lines);
  const same = p.note.customerId === customerId && JSON.stringify(lines) === JSON.stringify(p.note.lines);
  const id = S().dispatch({ type: "match", paymentId: p.id, customerId, lines },
    `Matched ${inr(p.amount)} from ${c.name}${ids.length ? ` to ${list(ids)}` : " as an advance"}.`,
    { detail: same ? "Agent suggested, Meera confirmed" : p.lines.length ? "Agent suggested, Meera changed it" : "Meera matched it" });
  const l = p.note.learn;
  if (l) {
    const text = l.text.replace("{customer}", c.name);
    S().set({ learning: {
      parent: id, ref: p.id, title: text, customerId, allowAll: false, fallbackEffect: l.effect,
      make: () => ({ id: `rule-${id}`, kind: p.id === "ganga" ? "tds" : "payer", scope: customerId, text, quote: p.narration, correction: `You matched this payment to ${c.name} on 22 Dec.`, sourcePaymentId: p.id, used: 1, on: true, isNew: true, offEffect: "I'll ask you about payments like this one instead of matching them. Matches already made stay as they are." }),
    } });
  }
  return id;
}
export const unmatch = (p: PaymentView) =>
  p.by === "meera" && p.eventId ? S().undo(p.eventId) : S().dispatch({ type: "unmatch", paymentId: p.id }, `${p.note.who}, ${inr(p.amount)}, is back with you to match.`);
export const park = (p: PaymentView, as: "unassigned" | "ignored") =>
  S().dispatch({ type: "park", paymentId: p.id, as }, as === "ignored" ? `${inr(p.amount)} marked as not a customer payment.` : `${inr(p.amount)} kept as unassigned.`,
    { detail: as === "ignored" ? "It no longer counts towards collections" : "It stays in the bank total until you know who paid" });

export const TYPE_NAME: Record<ReplyType, string> = {
  promise: "Promise", dispute: "Dispute", paid: "Already paid", unsure: "Not sure", request: "Request", ack: "Acknowledgement",
  none: "No commitment", away: "Away", auto: "Auto-reply", wrong: "Wrong contact", stop: "Stop request", other: "Something else",
};
const MEANS: Partial<Record<ReplyType, string>> = {
  ack: "is just an acknowledgement", promise: "means a promise to pay", dispute: "means they dispute the invoice", paid: "means they've already paid", other: "needs you to read it",
};
export function setReading(replyId: string, type: ReplyType, extra: Partial<Reading> = {}) {
  const r = replyById[replyId];
  const texts: Partial<Record<ReplyType, string>> = {
    promise: extra.promise?.date ? `Pays ${extra.promise.amount ? inr(extra.promise.amount) : "in full"} on ${day(extra.promise.date)}.` : "A promise to pay, with no date.",
    dispute: extra.reason ? `They dispute the invoice: ${extra.reason}.` : "They dispute the invoice.", paid: "They say it's already paid.", other: extra.reason || "Something else.",
  };
  const reading: Reading = type === "ack" ? ackReading : { type, text: texts[type] ?? TYPE_NAME[type], certainty: "clear", ...extra };
  const id = S().dispatch({ type: "reading", replyId, reading }, `Reply from ${r.customer} is now “${TYPE_NAME[type]}”.`, { detail: `Agent read it as “${TYPE_NAME[r.reading.type]}”, Meera changed it` });
  const short = r.text.length > 42 ? `${r.text.slice(0, 40).trimEnd()}…` : r.text.replace(/\.$/, "");
  const c = customerById[r.customerId];
  S().set({ learning: {
    parent: id, ref: replyId, title: type === "ack" ? `Short replies like “${short}” are just an acknowledgement.` : `“${short}” ${MEANS[type] ?? "means something else"}.`,
    customerId: r.customerId, allowAll: true, fallbackEffect: "Nothing else that's waiting changes now.",
    make: (scope): Rule => ({
      id: `rule-${id}`, kind: type === "ack" ? "ack" : "reading", scope,
      text: type === "ack" ? `Short replies like “${short}” ${scope === "all" ? "" : `from ${c.name} `}are just an acknowledgement.` : `“${short}” ${scope === "all" ? "" : `from ${c.name} `}${MEANS[type] ?? "means something else"}.`,
      quote: r.text, correction: `You changed this from “${TYPE_NAME[r.reading.type]}” to “${TYPE_NAME[type]}” on 22 Dec.`, sourceReplyId: replyId, used: 1, on: true, isNew: true,
      offEffect: type === "ack" ? "I'll ask you about short replies like this again. Any I settled with this rule come back to you." : "I'll go back to reading replies like this on my own, and ask when I'm not sure.",
    }),
  } });
  return id;
}
/** What a new rule would settle right now, worked out before it is saved. */
export function ruleEffect(l: { make: (s: string) => Rule; parent: string; fallbackEffect: string }, scope: string) {
  const { events } = S();
  const before = getWorld();
  const after = derive([...events, { id: "preview", label: "", action: { type: "learn", rule: l.make(scope) } }]);
  const hit = after.replies.filter((r) => r.correctedBy === "rule" && !before.reply[r.id].correctedBy);
  if (!hit.length) return l.fallbackEffect;
  const names = hit.map((r) => `${customerById[r.customerId].short}'s “${r.text.replace(/\.$/, "")}”`);
  return `This also settles ${hit.length} waiting ${hit.length === 1 ? "reply" : "replies"}: ${list(names)}.`;
}
export function saveRule(scope: string) {
  const l = S().learning; if (!l) return;
  const rule = l.make(scope);
  const effect = ruleEffect(l, scope);
  S().set({ learning: null });
  S().dispatch({ type: "learn", rule }, "I'll remember that.", { parent: l.parent, detail: effect });
}

export function sendDraft(seed: { subject: string; body: string }, ref: { customerId: string; replyId?: string; paymentId?: string }) {
  const c = customerById[ref.customerId];
  const invoiceIds = ref.replyId ? replyById[ref.replyId].invoiceIds : ref.paymentId ? invs(getWorld().payment[ref.paymentId].lines) : [];
  const id = S().dispatch({ type: "email", customerId: ref.customerId, subject: seed.subject, body: seed.body, replyId: ref.replyId, paymentId: ref.paymentId, invoiceIds, decisionId: ref.replyId ? decisionId("reply", ref.replyId) : undefined },
    `Email to ${c.contact} at ${c.name} sent.`, { detail: "This is a demo, so nothing really left your outbox" });
  if (ref.replyId === "r25") {
    S().dispatch({ type: "reading", replyId: "r25", reading: { type: "promise", text: "You agreed to 15 more days, so 1 Jan.", certainty: "clear", promise: { date: "2027-01-01" } } }, "INV-125 is now promised for 1 Jan.", { quiet: true, parent: id });
  }
  return id;
}
export function approveEmail() {
  return S().dispatch({ type: "decide", decisionId: decisionId("reply", "r15"), contact: { customerId: "sai-krishna-textiles", value: "payables@saikrishnatex.example.com" } }, "New email address saved for Sai Krishna Textiles.", { detail: "Agent suggested, Meera approved" });
}
export const settle = (replyId: string, label: string) => S().dispatch({ type: "decide", decisionId: decisionId("reply", replyId) }, label);

export function askDraft(p: PaymentView): DraftSeed & { customerId?: string } {
  if (paymentDrafts[p.id]) return paymentDrafts[p.id];
  const cid = p.note.customerId;
  const c = cid ? customerById[cid] : undefined;
  return { customerId: cid, label: "Ask customer", subject: `Your payment of ${inr(p.amount)} on ${day(p.date)}`,
    body: `Dear ${c?.contact ?? "customer"},\n\nWe received ${inr(p.amount)} on ${day(p.date)}. The bank shows it as “${p.narration}”.\n\nCould you please tell us which invoices this covers${p.id === "bharat-glass" ? ", and send us the credit note you mentioned" : p.id === "ganga" ? ", and confirm the TDS you deducted" : ""}?\n\nRegards,\nAccounts Receivable`,
    why: "The bank line leaves something open, and the customer can settle it in one reply. The payment stays unmatched until then." };
}
export const hasDraft = (replyId: string) => !!replyDrafts[replyId];

/** The main button for a decision. Returns true when it settled the decision at once. */
export function runPrimary(d: Decision): boolean {
  const w = getWorld();
  if (d.kind === "payment") {
    const p = w.payment[d.ref];
    if (p.note.action.kind === "confirm" && p.customerId) { confirmPayment(p, p.customerId, p.lines); return true; }
    S().set({ panel: { kind: "payment", ref: d.ref, draft: p.note.action.kind === "ask" } });
    return false;
  }
  if (d.ref === "r15") { approveEmail(); return true; }
  S().set({ panel: { kind: "reply", ref: d.ref, draft: true } });
  return false;
}
