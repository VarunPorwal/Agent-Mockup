import { describe, expect, it } from "vitest";
import { inr } from "./format";
import { derive, dryRun } from "./world";
import { ackReading } from "./world";
import type { Event, Rule } from "./types";

const w = derive([]);
const ev = (id: string, action: Event["action"]): Event => ({ id, action, label: "" });
const trident = ev("e1", { type: "match", paymentId: "trident", customerId: "trident-hardware-mart", lines: w.payment.trident.lines });

describe("starting totals (PRD 4.2)", () => {
  it("invoices", () => {
    expect(w.invoices).toHaveLength(43); expect(w.customers).toHaveLength(20);
    expect(inr(w.totals.invoiced)).toBe("₹98,88,360"); expect(w.invoices.every((i) => i.days > 0)).toBe(true);
    expect(inr(w.totals.open)).toBe("₹75,36,560");
  });
  it("bank lines", () => {
    const n = (s: string) => w.payments.filter((p) => p.state === s).length;
    expect([w.payments.length, n("matched"), n("waiting"), n("ignored")]).toEqual([18, 10, 7, 1]);
  });
  it("December collections", () => {
    expect(inr(w.totals.matched)).toBe("₹23,51,800"); expect(inr(w.totals.waiting)).toBe("₹11,72,120");
    expect(inr(w.totals.promised)).toBe("₹7,69,220"); expect(inr(w.totals.expected)).toBe("₹42,93,140");
    expect(w.totals.promisedInvoices.map((i) => i.id).sort()).toEqual(["INV-117", "INV-121", "INV-138"]);
    expect(w.totals.unknownPayer).toBe(58000);
  });
  it("disputes and broken promises", () => {
    expect(w.totals.disputes).toHaveLength(6); expect(inr(w.totals.disputed)).toBe("₹15,36,170");
    expect(w.totals.broken.map((i) => i.id)).toEqual(["INV-140"]); expect(inr(w.totals.brokenTotal)).toBe("₹2,93,330");
  });
  it("12 decisions in order, 10 can wait", () => {
    expect(w.decisions.map((d) => d.ref)).toEqual(["trident", "bharat-glass", "cheque", "r38", "ccc", "r18", "r27", "r4", "ganga", "sri-venkateswara", "mehta", "r15"]);
    expect(w.decisions.map((d) => d.amount)).toEqual([167610, 385180, 379700, 293330, 90960, 209070, 474070, 78110, 40670, 58000, 50000, 197600]);
    expect(w.later).toHaveLength(10);
  });
  it("every suggested split adds up to the payment", () => {
    for (const p of w.payments.filter((x) => x.lines.length)) {
      expect(p.lines.reduce((a, l) => a + (l.kind === "invoice" || l.kind === "advance" ? l.amount : 0), 0)).toBe(p.amount);
    }
  });
  it("every linked word exists in its source", () => {
    for (const p of w.payments) for (const f of p.note.facts) {
      if (f.bank) expect(p.narration).toContain(f.bank);
      if (f.reply) expect(w.reply[f.reply.id].text).toContain(f.reply.words);
    }
    for (const r of w.replies) for (const x of r.words) expect(r.text).toContain(x);
  });
  it("Trident's position", () => {
    const c = w.customer["trident-hardware-mart"];
    expect([c.invoiced, c.waiting, c.promised]).toEqual([752200, 167610, 584590]);
  });
});

describe("the demo story (PRD 10)", () => {
  const rule: Rule = { id: "x", kind: "ack", scope: "all", text: "", quote: "", correction: "", used: 1, on: true, offEffect: "", isNew: true };
  const noted = ev("e2", { type: "reading", replyId: "r18", reading: ackReading });
  const learn = ev("e3", { type: "learn", rule });
  it("pencil turns to ink and the total holds", () => {
    const a = derive([trident]);
    expect([inr(a.totals.matched), inr(a.totals.waiting), inr(a.totals.expected)]).toEqual(["₹25,19,410", "₹10,04,510", "₹42,93,140"]);
    expect(a.decisions).toHaveLength(11); expect(a.invoice["INV-132"].open).toBe(584590);
  });
  it("one rule settles Konkan too", () => {
    expect(derive([trident, noted]).decisions).toHaveLength(10);
    const b = derive([trident, noted, learn]);
    expect(b.decisions).toHaveLength(9); expect(b.reply.r27.now.type).toBe("ack"); expect(b.rules[0].id).toBe("x"); expect(b.rules[0].used).toBe(2);
  });
  it("undoing Trident alone restores every money figure", () => {
    const c = derive([{ ...trident, undone: true }, noted, learn]);
    expect(c.totals).toMatchObject({ matched: 2351800, waiting: 1172120, expected: 4293140, open: 7536560 });
    expect(c.decisions).toHaveLength(10);
  });
  it("matching everything never changes the expected total", () => {
    const all = w.payments.filter((p) => p.state === "waiting" && p.lines.length).map((p, i) => ev(`m${i}`, { type: "match", paymentId: p.id, customerId: p.customerId!, lines: p.lines }));
    const d = derive(all);
    expect(d.totals.expected).toBe(4293140);
    expect(d.invoice["INV-135"].open).toBe(0); expect(d.invoice["INV-119"].open).toBe(0); expect(d.invoice["INV-108"].open).toBe(47630);
  });
});

describe("follow-ups", () => {
  it("skips the right customers", () => {
    const rows = dryRun(w, w.invoices.map((i) => i.id), new Set());
    expect(rows.filter((r) => r.send).map((r) => r.invoice.id)).toEqual(["INV-118", "INV-127", "INV-140"]);
    expect(rows.find((r) => r.invoice.id === "INV-109")!.why).toBe("Promised 5 Jan");
  });
  it("runs only where nothing is holding it", () => {
    expect(w.invoices.filter((i) => i.chase.state === "running").map((i) => [i.id, i.chase.next!.step.name, i.chase.next!.date])).toEqual([
      ["INV-105", "Follow-up", "2026-12-23"], ["INV-136", "Final notice", "2026-12-24"], ["INV-137", "Final notice", "2026-12-23"]]);
  });
});
