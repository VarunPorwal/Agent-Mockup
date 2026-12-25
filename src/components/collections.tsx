"use client";
import { ChartPie, ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn, day, inr } from "@/lib/format";
import { useStore, useWorld } from "@/lib/store";
import { waitingInvoices } from "@/lib/world";
import { Money } from "./bits";
import { COLORS, Donut, Dot, MoneyLine } from "./charts";

type Part = "matched" | "waiting" | "promised";
export function Collections() {
  const w = useWorld(); const t = w.totals; const set = useStore((s) => s.set);
  const [open, setOpen] = useState<Part | null>(null);
  const [without, setWithout] = useState<Set<string>>(new Set());
  const off = t.promisedInvoices.filter((i) => without.has(i.id)).reduce((a, i) => a + i.promise!.amount, 0);
  const promised = t.promised - off; const expected = t.expected - off;
  const parts = [
    { id: "matched", name: "Matched", v: t.matched, color: COLORS.in },
    { id: "waiting", name: "Waiting for you", v: t.waiting, color: COLORS.wait },
    { id: "promised", name: "Promised", v: promised, color: COLORS.promise },
  ];
  const pick = (id: string) => setOpen(open === id ? null : (id as Part));
  const rows = open === "matched" ? w.payments.filter((p) => p.state === "matched").map((p) => ({ id: p.id, a: w.customer[p.customerId!].name, b: p.lines.flatMap((l) => (l.kind === "invoice" ? [l.invoiceId] : l.kind === "advance" ? ["Advance"] : [])).join(", "), v: p.amount }))
    : open === "waiting" ? waitingInvoices(w).map((p) => ({ id: p.id, a: p.note.who, b: p.customerId ? [...new Set(p.lines.flatMap((l) => (l.kind === "advance" ? [] : [l.invoiceId])))].join(", ") : "No known customer yet", v: p.amount }))
    : t.promisedInvoices.map((i) => ({ id: i.id, a: i.customer, b: `${i.id}, ${day(i.promise!.date!)}`, v: i.promise!.amount }));
  return (
    <section aria-labelledby="progress" className="sheet arrive p-5 [--i:4]">
      <div className="flex items-center gap-2"><ChartPie size={18} aria-hidden className="text-pine" /><h2 id="progress" className="flex-1 text-section font-semibold">December progress</h2></div>
      <div className="mt-4"><Donut slices={parts} active={open} onPick={pick} label={`Of ${inr(expected)}: ${parts.map((p) => `${p.name} ${inr(p.v)}`).join(", ")}`}><span className="text-[1.625rem]/8 font-semibold">{expected ? Math.round((t.matched / expected) * 100) : 0}%</span><span className="text-[0.8125rem] text-muted">matched</span></Donut></div>
      <div className="mt-4">{parts.map((p) => (
        <button key={p.id} type="button" aria-expanded={open === p.id} onClick={() => pick(p.id)} className="tap -mx-2 flex w-[calc(100%+16px)] items-center gap-1.5 rounded-control px-2 py-1.5 hover:bg-soft"><Dot color={p.color} /><span className="whitespace-nowrap">{p.name}</span><ChevronDown size={14} aria-hidden className={cn("text-muted transition-transform duration-150", open === p.id && "rotate-180")} /><Money value={p.v} className="ml-auto font-medium" /></button>))}</div>
      {off > 0 && <p className="mt-1 text-[0.8125rem] text-muted">{inr(expected)} without the promises you unticked.</p>}
      {open && (
        <div className="mt-2 animate-pop rounded-table border border-line bg-surface">
          <ul className="max-h-60 divide-y divide-line overflow-y-auto overscroll-contain" data-lenis-prevent>
            {rows.map((r) => (
              <li key={r.id}>{open === "promised" ? (
                <label className="tap flex items-center gap-3 px-4 py-2.5 hover:bg-soft"><input type="checkbox" className="size-4 accent-ink" checked={!without.has(r.id)} onChange={() => setWithout((x) => { const n = new Set(x); if (!n.delete(r.id)) n.add(r.id); return n; })} /><Row {...r} dim={without.has(r.id)} /></label>
              ) : <button type="button" onClick={() => set({ panel: { kind: "payment", ref: r.id } })} className="tap flex w-full items-center gap-3 px-4 py-2.5 text-left -outline-offset-2 hover:bg-soft"><Row {...r} /></button>}</li>
            ))}
            {!rows.length && <li className="px-4 py-6 text-center text-muted">{open === "waiting" ? "Everything in the bank is matched." : "Nothing here yet."}</li>}
          </ul>
          {open === "waiting" && t.unknownPayer > 0 && <p className="border-t border-line px-4 py-2.5 text-needs">{inr(t.unknownPayer)} has no known customer yet.</p>}
          {open === "promised" && <p className="border-t border-line px-4 py-2.5 text-muted">Untick a promise to see December without it.</p>}
        </div>
      )}
      {!open && <MoneyLine w={w} className="mt-6" />}
    </section>
  );
}
const Row = ({ a, b, v, dim }: { a: string; b: string; v: number; dim?: boolean }) => <span className={cn("flex min-w-0 flex-1 items-baseline gap-3", dim && "opacity-50")}><span className="truncate font-medium">{a}</span><span className="min-w-0 flex-1 truncate text-muted">{b}</span><span className="font-medium">{inr(v)}</span></span>;
