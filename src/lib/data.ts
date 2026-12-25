import workbook from "@/data/workbook.json";
import playbook from "@/data/playbook.json";
import { addDays, inr } from "./format";
import type { Customer, Invoice, Line, Payment, PaymentNote, Plan, Reading, Reply, Rule, Step, Tone } from "./types";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const invoices: Invoice[] = workbook.invoices.map((r) => ({ ...r, customerId: slug(r.customer) }));
export const invoiceById = Object.fromEntries(invoices.map((i) => [i.id, i])) as Record<string, Invoice>;
const amt = (id: string) => invoiceById[id].amount;
const A = (id: string) => inr(amt(id));

export const customers: Customer[] = [...new Set(invoices.map((i) => i.customerId))].map((id) => {
  const own = invoices.filter((i) => i.customerId === id);
  const words = own[0].customer.split(" ");
  return {
    id, name: own[0].customer, contact: own[0].contact, invoiceIds: own.map((i) => i.id),
    short: ["Shree", "Sai", "Bharat", "Eastern", "Highway", "Indus"].includes(words[0]) ? words.slice(0, 2).join(" ") : words[0],
  };
});
export const customerById = Object.fromEntries(customers.map((c) => [c.id, c])) as Record<string, Customer>;

/* ---------- Replies: received dates are mock, text is from the workbook ---------- */

type R = [date: string, reading: Reading, words: string[], next?: string];
const c = (type: Reading["type"], text: string, extra: Partial<Reading> = {}): Reading => ({ type, text, certainty: "clear", ...extra });
const D = (d: number) => `2026-12-${String(d).padStart(2, "0")}`;

const readings: R[] = [
  [D(1), c("promise", "Pays INV-101 by 30 Dec.", { promise: { date: D(30) } }), ["by 30th December"]],
  [D(1), c("promise", "I read “the other one” as INV-101, so INV-102 is promised for the same day.", { promise: { date: D(30) } }), ["along with the other one"]],
  [D(10), c("dispute", "2 of 10 coils arrived damaged. They'll pay the balance after a credit note.", { reason: "Damaged goods, 2 of 10 coils", wants: "A credit note for the damaged quantity" }), ["2 of the 10 coils delivered were damaged", "raise a credit note"]],
  [D(19), c("paid", "They now say it's paid, which contradicts their first reply. I found no payment from Kaveri in the bank.", { certainty: "cant" }), ["Already paid"]],
  [D(21), c("paid", "Paid by NEFT, and they gave the bank reference."), ["UTR: HDFCN52026122104471"]],
  [D(21), c("request", "They want a copy of the invoice.", { wants: "A copy of INV-105" }), ["resend the invoice copy"], "I sent the copy"],
  [D(8), c("dispute", "We billed ₹52 per kg. Their purchase order says ₹48.", { reason: "Rate does not match their PO", wants: "A revised invoice at ₹48 per kg" }), ["PO says Rs 48/kg", "invoice is at Rs 52/kg"]],
  [D(7), c("promise", "₹20,000 on Friday, and the rest by mid-January.", { promise: { date: "2027-01-15", approx: "mid-January" } }), ["Rs 20,000 this Friday", "the rest by mid-January"]],
  [D(9), c("none", "Passed to their finance team. No date given."), ["Forwarding to our finance team"]],
  [D(10), c("away", "An out of office reply. Back on 2 Jan."), ["out of office until 2nd January"]],
  [D(15), c("promise", "All three invoices will be paid on 5 Jan.", { promise: { date: "2027-01-05" } }), ["all three invoices are approved", "next payment run on 5th Jan"]],
  [D(9), c("paid", "They say they paid on 18 Nov. The bank shows the same amount on 8 Dec, from a different name.", { certainty: "likely" }), ["paid on 18 Nov"]],
  [D(11), c("dispute", "The reefer was warmer than -18°C for 6 hours. Payment is on hold until that's settled.", { reason: "Temperature breach in transit", wants: "The transit issue resolved" }), ["above -18°C for 6 hours", "holding payment"]],
  [D(21), c("promise", "“Kal tak” means by tomorrow, so 22 Dec.", { promise: { date: D(22) } }), ["kal tak"]],
  [D(21), c("request", "They have a new accounts payable email and no longer read the old one.", { certainty: "likely", wants: "Emails sent to a new address" }), ["new AP email: payables@saikrishnatex.example.com", "The old one is not monitored"]],
  [D(12), c("dispute", "The invoice isn't on their books because they never received the GRN.", { reason: "No goods receipt note (GRN)", wants: "The signed delivery challan" }), ["never received the GRN", "share the signed delivery challan"]],
  [D(16), c("promise", "Pays on 31 Dec.", { promise: { date: D(31) } }), ["on 31st"]],
  [D(21), c("unsure", "I think this only means they saw the email. It isn't a promise to pay.", { certainty: "cant" }), ["Noted."]],
  [D(16), c("paid", "Paid after deducting 2% TDS.", { certainty: "likely" }), ["deducted TDS of 2%", "Rs 40,670 on 15 Dec"]],
  [D(17), c("promise", "A cheque after their MD returns next week. There's no exact date.", { certainty: "likely", promise: { approx: "after their MD returns" } }), ["Cheque will be signed", "next week"]],
  [D(14), c("promise", "₹2,00,000 paid, and the balance by month end.", { promise: { date: D(31), approx: "month end" } }), ["Paid Rs 2,00,000", "Balance will follow by month end"]],
  [D(15), c("wrong", "This is the wrong person, and they asked us to stop.", { wants: "No more emails to this address" }), ["stop emailing this address"], "I stopped emailing"],
  [D(13), c("dispute", "They ordered 500 units and received 460.", { reason: "Short shipment, 40 units", wants: "The invoice corrected to 460 units" }), ["ordered 500 units and received 460"]],
  [D(14), c("paid", "Payment is on its way and should arrive in 2 to 3 working days."), ["Payment processed", "2-3 working days"]],
  [D(17), c("request", "They want 15 more days because cash is tight.", { wants: "15 more days to pay" }), ["15 more days"]],
  [D(10), c("promise", "They'll pay when their Dubai buyer pays them. There's no exact date.", { certainty: "likely", promise: { approx: "January" } }), ["once our buyer in Dubai pays us"]],
  [D(21), c("unsure", "I think this only means they saw the email. It isn't a promise to pay.", { certainty: "cant" }), ["Ok"]],
  [D(9), c("paid", "Paid, and they gave the bank reference."), ["UTR ICICR52026120998812"]],
  [D(16), c("request", "Mr. Verma now handles payments. We should speak to him.", { wants: "A call to Mr. Verma" }), ["talk to Mr. Verma"]],
  [D(18), c("paid", "They say an October advance already settled this. My bank data starts in December, so I can't check.", { certainty: "cant" }), ["settled against the advance we paid in October"]],
  [D(18), c("promise", "Pays on 2 Jan.", { promise: { date: "2027-01-02" } }), ["on 2nd Jan"]],
  [D(17), c("paid", "₹1,67,610 released, and the rest by the end of January.", { promise: { date: "2027-01-31", approx: "end of January" } }), ["released Rs 1,67,610 today", "Remaining by end of January"]],
  [D(14), c("paid", "They'll pay the invoice less a ₹35,000 credit note. I don't have that credit note on file.", { certainty: "likely" }), ["pending credit note of Rs 35,000", "pay the balance"]],
  [D(18), c("none", "They'll check and come back to us. No date given."), ["We will check and revert"]],
  [D(17), c("auto", "An automatic reply. They logged ticket EJM-44817."), ["ticket number EJM-44817"]],
  [D(18), c("promise", "Pays on 24 Dec.", { promise: { date: D(24) } }), ["scheduled for 24th December"]],
  [D(19), c("dispute", "They say freight was ours to pay under the agreement.", { reason: "Freight charges", wants: "Freight taken off the invoice" }), ["disputing the freight charges"]],
  [D(14), c("promise", "“This week” meant by 19 Dec. Nothing had arrived by 21 Dec.", { promise: { date: D(19) } }), ["Paying this week"]],
  [D(18), c("paid", "They say it's paid."), ["Paid."]],
  [D(15), c("stop", "They asked us to stop emailing.", { wants: "No more emails" }), ["Unsubscribe"], "I stopped emailing"],
  [D(14), c("promise", "₹50,000 on 28 Dec, and the rest on 10 Jan.", { promise: { date: "2027-01-10" } }), ["Rs 50,000 on 28th December", "balance on 10th January"]],
];

export const replies: Reply[] = workbook.replies.map((r, i) => {
  const [received, reading, words, next] = readings[i];
  return { id: `r${i + 1}`, customerId: slug(r.customer), customer: r.customer, invoiceIds: r.invoices, text: r.text, received, reading, words, next };
});
export const replyById = Object.fromEntries(replies.map((r) => [r.id, r])) as Record<string, Reply>;

/* ---------- Payments ---------- */

const pay = (id: string) => ({ kind: "invoice" as const, invoiceId: id, amount: amt(id) });
const part = (id: string, amount: number): Line => ({ kind: "invoice", invoiceId: id, amount });
const matched = (who: string, customerId: string, lines: Line[], reason: string, facts: PaymentNote["facts"], replyIds: string[]): PaymentNote => ({
  who, certainty: "clear", customerId, lines, reason, view: reason, facts, replyIds, others: [], action: { kind: "confirm", label: "Confirm match" }, start: "matched",
});

const bankAmount = (narr: string) => workbook.payments.find((p) => p.narration.includes(narr))!.amount;
const P = { trident: bankAmount("TRIDENT"), bharat: bankAmount("BHARAT"), ganga: bankAmount("GANGA"), mehta: bankAmount("MEHTA"), ccc: bankAmount("CCC"), chq: bankAmount("CHQ"), sri: bankAmount("SRI V") };
const credit35 = amt("INV-135") - P.bharat;
const tds119 = amt("INV-119") - P.ganga;

const notes: [id: string, note: PaymentNote][] = [
  ["sharma", matched("Sharma Traders", "sharma-traders", [pay("INV-101"), pay("INV-102")], "Both invoices are named, and the total is exact.", [
    { ok: true, text: "The bank line names both invoices", bank: "INV101 102" },
    { ok: true, text: `${A("INV-101")} + ${A("INV-102")} is the exact amount` },
    { ok: true, text: "They said both would be paid together", reply: { id: "r2", words: "along with the other one" } }], ["r1", "r2"])],
  ["sri-venkateswara", {
    who: "Sri Venkateswara Ent", certainty: "cant", lines: [], start: "waiting",
    reason: "No customer with this name, and no invoice for this amount",
    view: "I don't know who this is. No customer has this name, and no open invoice is for this amount.",
    facts: [
      { ok: false, text: "No customer is called Sri Venkateswara", bank: "SRI VENKATESWARA ENT" },
      { ok: false, text: `No open invoice is for ${inr(P.sri)}` },
      { ok: false, text: "No customer mentioned this payment in a reply" }],
    replyIds: [], others: [], action: { kind: "find", label: "Find customer" },
    learn: { text: "“Sri Venkateswara Ent” pays for {customer}.", effect: "Nothing else is waiting under this name. Next time I'll suggest the customer straight away." },
  }],
  ["interest", {
    who: "Bank interest", certainty: "clear", lines: [], start: "ignored", reason: "Bank interest, not a customer payment",
    view: "This is quarterly interest from the bank, so I left it out of collections.",
    facts: [{ ok: true, text: "The bank line says it's an interest credit", bank: "INT CREDIT" }], replyIds: [], others: [], action: { kind: "find", label: "Find customer" },
  }],
  ["cheque", {
    who: "Cheque with no name", certainty: "cant", lines: [], start: "waiting",
    reason: "Same amount as Ganga INV-120, but they say it isn't signed yet",
    view: `The amount matches Ganga's INV-120 exactly. But on 17 Dec they told us that cheque isn't signed yet, and this one was deposited on 5 Dec. I'd ask Ganga before matching it.`,
    facts: [
      { ok: true, text: `Same amount as Ganga Fertilisers INV-120, ${A("INV-120")}` },
      { ok: false, text: "The bank line has a cheque number but no name", bank: "CHQ DEP 004512" },
      { ok: false, text: "On 17 Dec they said the cheque wasn't signed yet", reply: { id: "r20", words: "Cheque will be signed" } }],
    replyIds: ["r20"], others: [{ text: "Ganga Fertilisers, INV-120", customerId: "ganga-fertilisers" }], action: { kind: "ask", label: "Ask Ganga" },
  }],
  ["ccc", {
    who: "CCC Logistics", certainty: "likely", customerId: "coastal-cold-chain", lines: [pay("INV-112")], start: "waiting",
    reason: "Same amount as Coastal's INV-112, but a different name",
    view: "I think this is Coastal Cold Chain paying INV-112 under another company name. Please check the name.",
    facts: [
      { ok: true, text: `Exact amount of INV-112, ${A("INV-112")}` },
      { ok: true, text: "They told us INV-112 is paid", reply: { id: "r12", words: "paid on 18 Nov" } },
      { ok: false, text: "The bank line says CCC Logistics, not Coastal Cold Chain", bank: "CCC LOGISTICS PVT LTD" },
      { ok: false, text: "They said 18 Nov, but the bank shows 8 Dec", reply: { id: "r12", words: "paid on 18 Nov" } }],
    replyIds: ["r12"], others: [{ text: "Mehta Logistics, but the amount doesn't fit", customerId: "mehta-logistics" }, { text: "A customer you don't have yet" }],
    action: { kind: "confirm", label: "Match to Coastal" },
    learn: { text: "“CCC Logistics Pvt Ltd” pays for {customer}.", effect: "Nothing else is waiting under this name. Next time I'll match it without asking." },
  }],
  ["rajdhani", matched("Rajdhani Electricals", "rajdhani-electricals", [pay("INV-128")], "The UTR matches the one in their reply.", [
    { ok: true, text: "The reference is the UTR they sent", reply: { id: "r28", words: "UTR ICICR52026120998812" } },
    { ok: true, text: `Exact amount of INV-128, ${A("INV-128")}` }, { ok: true, text: "The name matches", bank: "RAJDHANI ELECTRICALS" }], ["r28"])],
  ["ganga", {
    who: "Ganga Fertilisers", certainty: "likely", customerId: "ganga-fertilisers", start: "waiting",
    lines: [part("INV-119", P.ganga), { kind: "tds", invoiceId: "INV-119", amount: tds119 }],
    reason: `INV-119 less 2% TDS of ${inr(tds119)}. It's Ganga's first TDS deduction`,
    view: `I think this pays INV-119 in full: ${A("INV-119")} less 2% TDS, which is ${inr(tds119)}. Please check, because it's the first time Ganga has deducted TDS.`,
    facts: [
      { ok: true, text: `${A("INV-119")} less 2% is exactly ${inr(P.ganga)}`, reply: { id: "r19", words: "deducted TDS of 2%" } },
      { ok: true, text: "The name matches", bank: "GANGA FERT LTD" },
      { ok: false, text: "They said 15 Dec, but the bank shows 11 Dec", reply: { id: "r19", words: "Rs 40,670 on 15 Dec" } },
      { ok: false, text: "This is the first TDS deduction from Ganga" }],
    replyIds: ["r19"], others: [], action: { kind: "confirm", label: "Confirm with TDS" },
    learn: { text: "{customer} deducts 2% TDS when it pays.", effect: "Nothing else from Ganga changes now. Next time I'll expect 2% less and match it without asking." },
  }],
  ["deccan", matched("Deccan Agro Exports", "deccan-agro-exports", [part("INV-107", 20000)], `They promised ₹20,000. ${inr(amt("INV-107") - 20000)} is left.`, [
    { ok: true, text: "They promised exactly this amount", reply: { id: "r8", words: "Rs 20,000 this Friday" } }, { ok: true, text: "The name matches", bank: "DECCAN AGRO EXP" }], ["r8"])],
  ["nilgiri", matched("Nilgiri Tea Estates", "nilgiri-tea-estates", [part("INV-121", 200000)], `Matches their reply. ${inr(amt("INV-121") - 200000)} is left.`, [
    { ok: true, text: "They told us about this payment", reply: { id: "r21", words: "Paid Rs 2,00,000" } }, { ok: true, text: "The bank line says it's a part payment", bank: "PART PMT" }], ["r21"])],
  ["bharat-glass", {
    who: "Bharat Glass Industries", certainty: "likely", customerId: "bharat-glass-industries", start: "waiting",
    lines: [part("INV-135", P.bharat), { kind: "credit", invoiceId: "INV-135", amount: credit35 }],
    reason: `INV-135 less a ${inr(credit35)} credit note I don't have on file`,
    view: `I think this is INV-135, ${A("INV-135")}, less a ${inr(credit35)} credit note for broken sheets. They mentioned the credit note, but it isn't on file.`,
    facts: [
      { ok: true, text: `${A("INV-135")} less ${inr(credit35)} is exactly ${inr(P.bharat)}`, reply: { id: "r33", words: "pending credit note of Rs 35,000" } },
      { ok: true, text: "The bank line says “net of CN”", bank: "NET OF CN" },
      { ok: true, text: "The name matches", bank: "BHARAT GLASS IND" },
      { ok: false, text: "The credit note isn't on file. Only the customer has mentioned it" }],
    replyIds: ["r33"], others: [{ text: `Part payment on INV-135, leaving ${inr(credit35)} open`, customerId: "bharat-glass-industries" }],
    action: { kind: "confirm", label: "Confirm with credit note" },
  }],
  ["indus", matched("Indus Pharma Distributors", "indus-pharma-distributors", [pay("INV-124")], "Exact amount, and they said it was processed.", [
    { ok: true, text: `Exact amount of INV-124, ${A("INV-124")}` }, { ok: true, text: "They said it would arrive in 2 to 3 working days", reply: { id: "r24", words: "2-3 working days" } }, { ok: true, text: "The name matches", bank: "INDUS PHARMA DIST" }], ["r24"])],
  ["trident", {
    who: "Trident Hardware Mart", certainty: "clear", customerId: "trident-hardware-mart", start: "waiting",
    lines: [pay("INV-133"), pay("INV-134")],
    reason: "INV-133 and INV-134 add up exactly, but no invoice is named",
    view: `INV-133 and INV-134 add up to exactly this amount. INV-132, ${A("INV-132")}, stays open. I'm asking because the bank line names no invoice.`,
    facts: [
      { ok: true, text: `${A("INV-133")} + ${A("INV-134")} is exactly ${inr(P.trident)}` },
      { ok: true, text: "They told us they released this amount", reply: { id: "r32", words: "released Rs 1,67,610 today" } },
      { ok: true, text: "The name matches", bank: "TRIDENT HW MART" },
      { ok: false, text: "The bank line names no invoice", bank: "NEFT CR" }],
    replyIds: ["r32"], others: [{ text: "Part payment on INV-132", customerId: "trident-hardware-mart" }],
    action: { kind: "confirm", label: "Confirm match" },
  }],
  ["annapurna", matched("Annapurna Foods", "annapurna-foods", [pay("INV-141")], "Exact amount, and a name you taught me.", [
    { ok: true, text: `Exact amount of INV-141, ${A("INV-141")}` }, { ok: true, text: "You taught me that this name pays for Annapurna Foods", bank: "ANNAPURNA F&B PVT LTD" }, { ok: true, text: "They said it's paid", reply: { id: "r39", words: "Paid." } }], ["r39"])],
  ["mehta", {
    who: "Mehta Logistics", certainty: "likely", customerId: "mehta-logistics", start: "waiting",
    lines: [part("INV-108", P.mehta)],
    reason: `Looks like part of INV-108. ${inr(amt("INV-108") - P.mehta)} would be left`,
    view: `I think this is a part payment on INV-108, ${A("INV-108")}. That would leave ${inr(amt("INV-108") - P.mehta)} open. They never told us it was coming.`,
    facts: [
      { ok: true, text: "Mehta Logistics is the only customer with this name", bank: "MEHTA" },
      { ok: true, text: "INV-108 is their only open invoice" },
      { ok: false, text: "The amount is less than the invoice" },
      { ok: false, text: "Their replies don't mention a payment", reply: { id: "r9", words: "Forwarding to our finance team" } }],
    replyIds: ["r9"], others: [{ text: "Keep it as an advance from Mehta", customerId: "mehta-logistics" }],
    action: { kind: "confirm", label: "Record part payment" },
    learn: { text: "“IMPS MEHTA” is {customer}.", effect: "Nothing else is waiting under this name. Next time I'll suggest the customer straight away." },
  }],
  ["highway", matched("Highway Freight Carriers", "highway-freight-carriers", [part("INV-143", 50000)], `Promised for 28 Dec and came early. ${inr(amt("INV-143") - 50000)} is left.`, [
    { ok: true, text: "They promised exactly this amount", reply: { id: "r41", words: "Rs 50,000 on 28th December" } }, { ok: true, text: "The name matches", bank: "HIGHWAY FRT CARRIERS" }], ["r41"])],
  ["patel", matched("Patel Packaging", "patel-packaging", [pay("INV-104")], "The UTR matches the one in their reply.", [
    { ok: true, text: "The bank line has the UTR they sent", bank: "HDFCN52026122104471", reply: { id: "r5", words: "UTR: HDFCN52026122104471" } }, { ok: true, text: `Exact amount of INV-104, ${A("INV-104")}` }], ["r5"])],
  ["konkan", matched("Konkan Seafoods", "konkan-seafoods", [pay("INV-126")], "Exact amount. They had expected to pay in January.", [
    { ok: true, text: `Exact amount of INV-126, ${A("INV-126")}` }, { ok: true, text: "The name matches", bank: "KONKAN SEAFOODS PVT" }, { ok: false, text: "It came earlier than they expected", reply: { id: "r26", words: "once our buyer in Dubai pays us" } }], ["r26"])],
  ["sai-krishna", matched("Sai Krishna Textiles", "sai-krishna-textiles", [pay("INV-114")], "Exact amount, and they said “kal tak”.", [
    { ok: true, text: `Exact amount of INV-114, ${A("INV-114")}` }, { ok: true, text: "They said it would be paid by tomorrow", reply: { id: "r14", words: "kal tak" } }, { ok: true, text: "The name matches", bank: "SAI KRISHNA TEX" }], ["r14"])],
];

export const payments: Payment[] = workbook.payments.map((p, i) => ({ ...p, id: notes[i][0], note: notes[i][1] }));
export const paymentById = Object.fromEntries(payments.map((p) => [p.id, p])) as Record<string, Payment>;

/* ---------- Follow-up plan: neutral wording is playbook.json ---------- */

const sign = "Regards,\nAccounts Receivable";
export const toneText: Record<string, Record<Tone, string>> = {
  Reminder: {
    Friendly: playbook.steps[0].body,
    Neutral: `Dear {contact_name},\n\nInvoice {invoice_no} for Rs {amount_inr} was due on {due_date} and is still outstanding.\n\nPlease share the expected payment date.\n\n${sign}`,
    Firm: `Dear {contact_name},\n\nInvoice {invoice_no} for Rs {amount_inr} was due on {due_date} and has not been paid.\n\nPlease confirm the payment date by return email.\n\n${sign}`,
  },
  "Follow-up": {
    Friendly: `Dear {contact_name},\n\nJust checking in on invoice {invoice_no} for Rs {amount_inr}, which was due on {due_date}.\n\nIf anything about the invoice is holding you up, tell us and we'll sort it out.\n\n${sign}`,
    Neutral: playbook.steps[1].body,
    Firm: `Dear {contact_name},\n\nWe wrote to you about invoice {invoice_no} for Rs {amount_inr}, due on {due_date}, and have had no payment or response.\n\nPlease arrange payment, or tell us today what is holding it up.\n\n${sign}`,
  },
  "Final notice": {
    Friendly: `Dear {contact_name},\n\nInvoice {invoice_no} for Rs {amount_inr} has been open since {due_date}. This is our last reminder before we pass it to a colleague.\n\nIf you can share a payment date, we can stop there.\n\n${sign}`,
    Neutral: `Dear {contact_name},\n\nInvoice {invoice_no} for Rs {amount_inr} has been unpaid since {due_date}. This is our final reminder before it is escalated internally.\n\nPlease reply with the payment status.\n\n${sign}`,
    Firm: playbook.steps[2].body,
  },
};
const tones: Tone[] = ["Friendly", "Neutral", "Firm"];
export const defaultPlan: Plan = {
  id: "default", name: "Default plan",
  steps: playbook.steps.map((s, i): Step => ({ id: `s${s.step}`, name: s.name, day: s.day, tone: tones[i], freedom: i < 2 ? "auto" : "ask", subject: s.subject, body: s.body })),
};
export const fill = (t: string, i: Invoice, open = i.amount) =>
  t.replaceAll("{contact_name}", i.contact).replaceAll("{invoice_no}", i.id)
    .replaceAll("{amount_inr}", inr(open).slice(1)).replaceAll("{due_date}", dueText(i.dueDate));
const dueText = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Follow-ups for each invoice began the day before the customer's first reply. */
export const firstEmail = (invoiceId: string) => {
  const first = replies.filter((r) => r.invoiceIds.includes(invoiceId)).map((r) => r.received).sort()[0];
  return addDays(first, -1);
};

/* ---------- Rules that already exist ---------- */

export const baseRules: Rule[] = [
  { id: "rule-annapurna", kind: "payer", scope: "annapurna-foods", text: "“Annapurna F&B Pvt Ltd” pays for Annapurna Foods.", quote: "NEFT CR-ANNAPURNA F&B PVT LTD", correction: "You matched this name to Annapurna Foods.", sourcePaymentId: "annapurna", used: 1, on: true, offEffect: "I'll ask you about payments from this name instead of matching them. Matches already made stay as they are." },
  { id: "rule-kal-tak", kind: "phrase", scope: "all", text: "“Kal tak” means payment by the next day.", quote: "Payment kal tak ho jayega.", correction: "You told me this is a promise for the next day.", sourceReplyId: "r14", used: 1, on: true, offEffect: "I'll ask you what “kal tak” means each time. Promises already recorded stay as they are." },
  { id: "rule-interest", kind: "ignore", scope: "all", text: "Bank interest is not a customer payment.", quote: "INT CREDIT SB QTR", correction: "You marked this as not a customer payment.", sourcePaymentId: "interest", used: 1, on: true, offEffect: "I'll ask you about interest credits when they next appear. The one from 4 Dec stays ignored." },
];

/* ---------- Drafts ---------- */

export interface DraftSeed { subject: string; body: string; why: string; label: string }
const hi = (cid: string) => `Dear ${customerById[cid].contact},`;
const mk = (cid: string, label: string, subject: string, body: string, why: string): DraftSeed => ({ label, subject, body: `${hi(cid)}\n\n${body}\n\n${sign}`, why });

export const replyDrafts: Record<string, DraftSeed> = {
  r4: mk("kaveri-steel-works", "Ask for the UTR", "INV-103: could you share the payment reference?", `Thank you for your reply. We can't find a payment for INV-103, ${A("INV-103")}, in our bank account up to 21 December.\n\nCould you please send the UTR and the payment date? If the payment was reduced for the 2 damaged coils, please tell us the amount too.`, "Their two replies don't agree. A UTR settles it: either the payment exists, or the dispute about the damaged coils is still open."),
  r7: mk("deccan-agro-exports", "Reply about the rate", "INV-106: rate difference", "Thank you for pointing this out. We billed INV-106 at Rs 52 per kg, and you mention a purchase order at Rs 48 per kg.\n\nPlease send us a copy of the purchase order. We'll check it and come back to you about a revised invoice.", "They want a revised invoice. I don't have their purchase order, so I ask for it and promise nothing yet."),
  r13: mk("coastal-cold-chain", "Reply about the temperature", "INV-113: temperature during transit", "Thank you for raising this. We are looking into the 6 hours above -18°C that you describe.\n\nPlease send us the full temperature log and tell us whether any goods were rejected, so we can settle this quickly.", "Payment is on hold until this is settled. The log and the rejected quantity are the two things you need to decide."),
  r16: mk("vardhman-auto-components", "Reply about the challan", "INV-116: signed delivery challan", "Thank you for your reply. We are looking for the signed delivery challan for INV-116 and will send it to you.\n\nMeanwhile, please tell us which location should have issued the GRN, so we can check the delivery from our side.", "They can't book the invoice without the challan. I don't have it on file, so this buys time without promising a date."),
  r22: mk("nilgiri-tea-estates", "Ask for the right contact", "INV-122: who should we write to?", `We have stopped emailing the address you flagged about INV-122.\n\nCould you please tell us who handles payments for this invoice, ${A("INV-122")}?`, "Someone at Nilgiri asked us to stop. I wrote this to your main contact for INV-121 instead, and it only asks for a name."),
  r23: mk("indus-pharma-distributors", "Reply about the short shipment", "INV-123: short shipment", "Thank you for letting us know. You ordered 500 units and received 460.\n\nPlease send us your goods receipt note for this delivery. We'll check the quantity and come back to you about a corrected invoice.", "They want the invoice cut to 460 units. The receipt note is the proof you need before you change it."),
  r25: mk("indus-pharma-distributors", "Agree to 15 more days", "INV-125: new payment date", `Thank you for telling us early. We can agree to 15 more days on INV-125, ${A("INV-125")}, which makes the new date 1 January 2027.\n\nPlease confirm that this works for you.`, "They asked on 17 Dec, so 15 more days is 1 Jan. If you send this, I'll record it as a promise and pause chasing until then."),
  r29: mk("rajdhani-electricals", "Ask to introduce Mr. Verma", "INV-129: contact for payments", `Thank you. We'll speak to Mr. Verma about INV-129, ${A("INV-129")}.\n\nCould you please share his full phone number and email address?`, "The number in their reply is partly hidden, so I can't save it as a contact."),
  r30: mk("mysore-spices-co", "Ask about the advance", "INV-130: October advance", `Thank you for your reply. You mention that INV-130, ${A("INV-130")}, was settled against an advance paid in October.\n\nPlease send us the UTR and the date of that advance, so we can check our ledger.`, "My bank data starts in December, so I can't see October. The UTR lets you find the advance in the ledger."),
  r37: mk("annapurna-foods", "Reply about the freight", "INV-139: freight charges", "Thank you for raising this. We are checking the freight charges on INV-139 against our agreement.\n\nPlease point us to the clause on freight that you are referring to, and we'll reply with our position.", "They say freight was ours to pay. The clause will show who is right."),
  r38: mk("annapurna-foods", "Send follow-up", "INV-140: payment not received", `On 14 December you told us INV-140, ${A("INV-140")}, would be paid that week. We have not received it as of 21 December.\n\nPlease tell us the date it will be paid. If it has already been sent, please share the UTR.`, `They promised payment by 19 Dec and it didn't arrive. They did pay INV-141, ${A("INV-141")}, on 18 Dec, so this may just have been missed. The tone is firm but not final.`),
  r40: mk("highway-freight-carriers", "Ask for the right contact", "INV-142: who should we write to?", `We have stopped sending reminders about INV-142.\n\nThe invoice, ${A("INV-142")}, is still open. Could you please tell us who should receive questions about it?`, "They asked us to stop, so reminders are off. This is a single note to your contact for INV-143, not a reminder."),
};
export const paymentDrafts: Record<string, DraftSeed & { customerId: string }> = {
  cheque: { customerId: "ganga-fertilisers", ...mk("ganga-fertilisers", "Ask Ganga", "Is this your cheque?", `A cheque for ${inr(P.chq)}, number 004512, was deposited in our account on 5 December. It has no name on it, and the amount is the same as INV-120.\n\nIs this cheque from you? You told us on 17 December that the cheque for INV-120 was not signed yet.`, "The amount points to Ganga, but their own reply says the opposite. Only they can clear this up.") },
};
