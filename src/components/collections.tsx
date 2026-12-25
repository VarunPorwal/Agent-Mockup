"use client";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn, day, inr } from "@/lib/format";
import { useStore, useWorld } from "@/lib/store";
import { waitingInvoices } from "@/lib/world";
import { Money } from "./bits";

type Part = "matched" | "waiting" | "promised";
export function Collections() {
  const w = useWorld(); const t = w.totals; const set = useStore((s) => s.set);
  const [open, setOpen] = useState<Part | null>(null);
  const [without, setWithout] = useState<Set<string>>(new Set());
  const off = t.promisedInvoices.filter((i) => without.has(i.id)).reduce((a, i) => a + i.promise!.amount, 0);
  const promised = t.promised - off; const expected = t.expected - off;
  const parts = [
    { id: "matched" as const, name: "Matched", v: t.matched, bar: "bg-ink", dot: "bg-ink" },
    { id: "waiting" as const, name: "Waiting for you", v: t.waiting, bar: "hatch outline-[1.5px] -outline-offset-[1.5px] outline-dashed outline-pencil-line", dot: "hatch border border-dashed border-pencil-line" },
    { id: "promised" as const, name: "Promised by 31 Dec", v: promised, bar: "bg-[#a9cbec]", dot: "bg-[#a9cbec]" },
  ];
  const rows = open === "matched" ? w.payments.filter((p) => p.state === "matched").map((p) => ({ id: p.id, a: w.customer[p.customerId!].name, b: p.lines.flatMap((l) => (l.kind === "invoice" ? [l.invoiceId] : l.kind === "advance" ? ["Advance"] : [])).join(", "), v: p.amount }))
    : open === "waiting" ? waitingInvoices(w).map((p) => ({ id: p.id, a: p.note.who, b: p.customerId ? [...new Set(p.lines.flatMap((l) => (l.kind === "advance" ? [] : [l.invoiceId])))].join(", ") : "No known customer yet", v: p.amount }))
    : t.promisedInvoices.map((i) => ({ id: i.id, a: i.customer, b: `${i.id}, ${day(i.promise!.date!)}`, v: i.promise!.amount }));
  return (
    <section aria-label="December collections">
      <h2 className="text-muted">Expected in December{off > 0 && ", without the promises you unticked"}</h2>
      <p className="text-key font-semibold" data-testid="expected"><Money value={expected} /></p>
      <div className="mt-3 flex h-7 gap-[3px]">
        {parts.map((p) => p.v > 0 && <button key={p.id} type="button" tabIndex={-1} aria-hidden onClick={() => setOpen(open === p.id ? null : p.id)} style={{ flexGrow: p.v, flexBasis: 0 }}
          className={cn("min-w-1.5 rounded-[5px] transition-[flex-grow,opacity] duration-450 ease-out", p.bar, open && open !== p.id && "opacity-45")} />)}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2 max-sm:grid-cols-1 max-sm:gap-0">
        {parts.map((p) => (
          <button key={p.id} type="button" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)} className="tap -mx-2 rounded-control px-2 py-1.5 text-left hover:bg-ink/5 max-sm:flex max-sm:items-center max-sm:justify-between">
            <span className="flex items-center gap-1.5 text-muted"><span aria-hidden className={cn("size-2.5 rounded-[3px]", p.dot)} />{p.name}<ChevronDown size={14} aria-hidden className={cn("transition-transform duration-150", open === p.id && "rotate-180")} /></span>
            <Money value={p.v} className={cn("font-medium", p.id === "waiting" && "text-pencil")} />
          </button>
        ))}
      </div>
      {open && (
        <div className="mt-2 animate-pop rounded-table border border-line bg-white">
          <ul className="max-h-60 divide-y divide-line overflow-y-auto overscroll-contain" data-lenis-prevent>
            {rows.map((r) => (
              <li key={r.id}>{open === "promised" ? (
                <label className="tap flex items-center gap-3 px-4 py-2.5 hover:bg-page"><input type="checkbox" className="size-4 accent-ink" checked={!without.has(r.id)} onChange={() => setWithout((x) => { const n = new Set(x); if (!n.delete(r.id)) n.add(r.id); return n; })} /><Row {...r} dim={without.has(r.id)} /></label>
              ) : <button type="button" onClick={() => set({ panel: { kind: "payment", ref: r.id } })} className="tap flex w-full items-center gap-3 px-4 py-2.5 text-left -outline-offset-2 hover:bg-page"><Row {...r} /></button>}</li>
            ))}
            {!rows.length && <li className="px-4 py-6 text-center text-muted">{open === "waiting" ? "Everything in the bank is matched." : "Nothing here yet."}</li>}
          </ul>
          {open === "waiting" && t.unknownPayer > 0 && <p className="border-t border-line px-4 py-2.5 text-needs">{inr(t.unknownPayer)} has no known customer yet.</p>}
          {open === "promised" && <p className="border-t border-line px-4 py-2.5 text-muted">Untick a promise to see December without it.</p>}
        </div>
      )}
    </section>
  );
}
const Row = ({ a, b, v, dim }: { a: string; b: string; v: number; dim?: boolean }) => <span className={cn("flex min-w-0 flex-1 items-baseline gap-3", dim && "opacity-50")}><span className="truncate font-medium">{a}</span><span className="min-w-0 flex-1 truncate text-muted">{b}</span><span className="font-medium">{inr(v)}</span></span>;
