import { inr, list } from "./format";
import type { Line } from "./types";
import type { World } from "./world";

export interface Adjustment { id: string; kind: "tds" | "credit"; invoiceId: string; amount: number }
export interface Split { customerId?: string; alloc: Record<string, number>; adj: Adjustment[]; advance: number }

export const fromLines = (lines: Line[], customerId?: string): Split => {
  const s: Split = { customerId, alloc: {}, adj: [], advance: 0 };
  lines.forEach((l, i) => {
    if (l.kind === "invoice") s.alloc[l.invoiceId] = l.amount;
    else if (l.kind === "advance") s.advance = l.amount;
    else s.adj.push({ id: `a${i}`, kind: l.kind, invoiceId: l.invoiceId, amount: l.amount });
  });
  return s;
};
export const toLines = (s: Split): Line[] => [
  ...Object.entries(s.alloc).filter(([, a]) => a > 0).map(([invoiceId, amount]) => ({ kind: "invoice" as const, invoiceId, amount })),
  ...s.adj.filter((a) => a.amount > 0).map(({ kind, invoiceId, amount }) => ({ kind, invoiceId, amount })),
  ...(s.advance > 0 ? [{ kind: "advance" as const, amount: s.advance }] : []),
];
export const leftToMatch = (s: Split, paid: number) => paid - Object.values(s.alloc).reduce((a, b) => a + b, 0) - s.advance;
export const covered = (s: Split, id: string) => (s.alloc[id] ?? 0) + s.adj.filter((a) => a.invoiceId === id).reduce((a, x) => a + x.amount, 0);

export function checkSplit(s: Split, paid: number, w: World) {
  const errors: Record<string, string> = {};
  const invs = s.customerId ? w.customer[s.customerId].list : [];
  for (const i of invs) {
    const c = covered(s, i.id);
    if (c > i.open) errors[i.id] = `${i.id} has only ${inr(i.open)} open.`;
  }
  const left = leftToMatch(s, paid);
  const closes = invs.filter((i) => i.open > 0 && covered(s, i.id) === i.open).map((i) => i.id);
  const parts = invs.filter((i) => covered(s, i.id) > 0 && covered(s, i.id) < i.open);
  const rest = invs.filter((i) => i.open > 0 && covered(s, i.id) === 0);
  const bits: string[] = [];
  if (closes.length) bits.push(`This closes ${list(closes)}.`);
  parts.forEach((i) => bits.push(`${i.id} stays open with ${inr(i.open - covered(s, i.id))}.`));
  if ((closes.length || parts.length) && rest.length) bits.push(rest.length === 1 ? `${rest[0].id} stays open with ${inr(rest[0].open)}.` : `${list(rest.map((i) => i.id))} stay open.`);
  if (s.advance > 0 && s.customerId) bits.push(`${inr(s.advance)} is kept as an advance from ${w.customer[s.customerId].name}.`);
  return { left, errors, sentence: bits.join(" "), ok: left === 0 && !Object.keys(errors).length };
}
