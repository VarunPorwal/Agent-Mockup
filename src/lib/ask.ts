import { addDays, day, inr, plural, TODAY } from "./format";
import { sum, type InvoiceView, type World } from "./world";

export interface AnswerRow { label: string; sub: string; amount?: number; href: string }
export interface Answer { question: string; sentence: string; rows: AnswerRow[]; note?: string; action?: { label: string; href?: string; do?: "focus" | "manager" } }

export const QUESTIONS = [
  "How much will we collect this month?", "What should I focus on today?", "Payments due next week", "Open disputes",
  "Broken promises", "Trident's full position", "What changed since yesterday?",
];
const inv = (i: InvoiceView, amount: number, sub: string): AnswerRow => ({ label: `${i.id}, ${i.customer}`, sub, amount, href: `/customers/${i.customerId}` });

export function answer(q: string, w: World): Answer | null {
  const s = q.toLowerCase().replace(/[?’']/g, "").trim();
  const t = w.totals;
  const cust = w.customers.find((c) => s.includes(c.short.toLowerCase()) || s.includes(c.name.toLowerCase()) || s.split(/\s+/).some((x) => x.replace(/s$/, "") === c.name.split(" ")[0].toLowerCase()));
  if (/collect|this month|december|forecast/.test(s) && !cust) return {
    question: QUESTIONS[0], sentence: `I expect ${inr(t.expected)} in December.`,
    rows: [
      { label: "Matched", sub: "In the bank and matched to invoices", amount: t.matched, href: "/payments" },
      { label: "Waiting for you", sub: "In the bank, not matched yet", amount: t.waiting, href: "/payments" },
      { label: "Promised by 31 Dec", sub: t.promisedInvoices.map((i) => i.id).join(", ") || "No promises left", amount: t.promised, href: "/replies" }],
    note: t.unknownPayer ? `${inr(t.unknownPayer)} of this has no known customer yet.` : undefined, action: { label: "Copy update for manager", do: "manager" },
  };
  if (/focus|first|priorit/.test(s)) {
    const top = w.decisions.slice(0, 3);
    return { question: QUESTIONS[1], sentence: top.length ? `Start with ${top.length === 1 ? "this one" : `these ${top.length === 3 ? "three" : "two"}`}. ${w.decisions.length > 3 ? `Then ${plural(w.decisions.length - 3, "smaller decision")}.` : ""}`.trim() : "Nothing needs you right now.",
      rows: top.map((d) => ({ label: d.what ? `${d.who}: ${d.what}` : d.who, sub: d.reason, amount: d.amount, href: "/today" })), action: top.length ? { label: "Start focus mode", do: "focus" } : undefined };
  }
  if (/next week|due|coming up/.test(s) && !cust) {
    const from = addDays(TODAY, 6), to = addDays(TODAY, 12);
    const xs = w.invoices.filter((i) => i.promise?.date && !i.dispute && i.promise.amount > 0 && i.promise.date >= from && i.promise.date <= to).sort((a, b) => a.promise!.date!.localeCompare(b.promise!.date!));
    const total = sum(xs, (i) => i.promise!.amount);
    return { question: QUESTIONS[2], sentence: `${inr(total)} is promised for next week, ${day(from)} to ${day(to)}.`, rows: xs.map((i) => inv(i, i.promise!.amount, `Promised for ${day(i.promise!.date!)}`)),
      note: "Every invoice is already past its due date, so this counts the dates customers promised.", action: { label: "See all promises", href: "/replies?tab=promises" } };
  }
  if (/dispute/.test(s) && !cust) return { question: QUESTIONS[3], sentence: t.disputes.length ? `${plural(t.disputes.length, "dispute")} open, worth ${inr(t.disputed)}. Chasing is paused on ${t.disputes.length === 1 ? "it" : "all of them"}.` : "There are no open disputes.", rows: t.disputes.map((i) => inv(i, i.open, i.dispute!.reason)), action: { label: "See disputes", href: "/replies?tab=disputes" } };
  if (/broken|promise/.test(s) && !cust) {
    const next = w.invoices.filter((i) => i.promise?.date && i.promise.date >= TODAY && !i.dispute && i.promise.amount > 0).sort((a, b) => a.promise!.date!.localeCompare(b.promise!.date!))[0];
    return { question: QUESTIONS[4], sentence: t.broken.length ? `${plural(t.broken.length, "broken promise")}, worth ${inr(t.brokenTotal)}.` : "No promises are broken.", rows: t.broken.map((i) => inv(i, i.open, `Promised by ${day(i.promise!.date!)}, no payment by 21 Dec`)),
      note: next ? `${next.id} is due on ${day(next.promise!.date!)}, so it isn't broken.` : undefined, action: t.broken.length ? { label: "Open Annapurna Foods", href: "/customers/annapurna-foods" } : undefined };
  }
  if (/changed|yesterday|new since/.test(s)) {
    const ps = w.payments.filter((p) => p.date === "2026-12-21" && p.state === "matched");
    const rs = w.replies.filter((r) => r.received === "2026-12-21");
    return { question: QUESTIONS[6], sentence: `I matched ${plural(ps.length, "payment")}, ${inr(sum(ps, (p) => p.amount))}, and read ${plural(rs.length, "new reply", "new replies")}.`,
      rows: [...ps.map((p) => ({ label: `Payment from ${p.note.who}`, sub: p.lines.flatMap((l) => (l.kind === "advance" ? [] : [l.invoiceId])).join(", "), amount: p.amount, href: "/payments" })),
        ...rs.map((r) => ({ label: `Reply from ${r.customer}`, sub: `“${r.text.length > 60 ? `${r.text.slice(0, 58)}…` : r.text}”`, href: `/replies?reply=${r.id}` }))], action: { label: "Open Today", href: "/today" } };
  }
  if (cust) {
    const bits = [`${cust.name} was invoiced ${inr(cust.invoiced)}`];
    if (cust.waiting) bits.push(`${inr(cust.waiting)} is waiting to be matched`);
    if (cust.promised) {
      const p = cust.list.find((i) => i.promise && !i.promise.broken && !i.dispute)!.promise!;
      const when = p.approx ? (/^after/.test(p.approx) ? ` ${p.approx}` : ` by ${p.approx}`) : p.date ? ` for ${day(p.date)}` : "";
      bits.push(`${inr(cust.promised)} is promised${when}`);
    }
    if (cust.disputed) bits.push(`${inr(cust.disputed)} is disputed`);
    if (bits.length === 1) bits.push(cust.open ? `${inr(cust.open)} is open` : "everything is paid");
    return { question: `${cust.name}'s full position`, sentence: `${bits.join(", ")}.`, rows: cust.list.map((i) => inv(i, i.open, i.waiting && i.waiting === i.open ? "Payment waiting" : i.statusText)), note: "Amounts below are what's still open.", action: { label: `Open ${cust.short}`, href: `/customers/${cust.id}` } };
  }
  return null;
}
