"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Chip, Empty, PageTitle, STATUS_TINT } from "@/components/bits";
import { BarRows, Columns as Chart, COLORS, lakh } from "@/components/charts";
import { columnsFor, DataTable, type Columns } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { day, inr, plural } from "@/lib/format";
import { useListKeys } from "@/lib/hooks";
import { useStore, useWorld } from "@/lib/store";
import { sum, type CustomerView, type InvoiceStatus } from "@/lib/world";

const RANK: InvoiceStatus[] = ["broken", "disputed", "waiting", "unsure", "request", "claims", "stopped", "promised", "chasing", "paid"];
const main = (c: CustomerView) => [...c.list].sort((a, b) => RANK.indexOf(a.status) - RANK.indexOf(b.status))[0];
export const nextStep = (c: CustomerView) => {
  const d = c.decisions[0]; if (d) return d.action === "Reply" ? "Reply to them" : d.action;
  if (!c.open) return "Nothing left to do";
  if (c.paused) return "Follow-ups paused";
  const r = c.list.filter((i) => i.chase.next).sort((a, b) => a.chase.next!.date.localeCompare(b.chase.next!.date))[0]; if (r) return `${r.chase.next!.step.name} on ${day(r.chase.next!.date)}`;
  const p = c.list.filter((i) => i.promise?.date && !i.promise.broken).sort((a, b) => a.promise!.date!.localeCompare(b.promise!.date!))[0]; if (p) return `Payment due ${day(p.promise!.date!)}`;
  return "Waiting for their answer";
};
const h = columnsFor<CustomerView>();
type F = "all" | "needs" | "promised" | "disputed" | "broken" | "quiet";
const tests: Record<F, (c: CustomerView) => boolean> = { all: () => true, needs: (c) => c.decisions.some((d) => d.urgent), promised: (c) => c.promised > 0, disputed: (c) => c.disputed > 0, broken: (c) => c.list.some((i) => i.status === "broken"), quiet: (c) => !c.latest };

export function Customers() {
  const w = useWorld(); const router = useRouter(); const set = useStore((s) => s.set);
  const [f, setF] = useState<F>("all"); const [sel, setSel] = useState<Set<string>>(new Set()); const [cur, setCur] = useState<string | null>(null);
  const rows = useMemo(() => w.customers.filter(tests[f]).sort((a, b) => b.open - a.open), [w, f]);
  const most = Math.max(1, ...w.customers.map((c) => c.open));
  const columns = useMemo(() => {
    const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
    return h.columns([
      h.display({ id: "pick", header: () => <span className="sr-only">Select</span>, cell: (c) => <label className="-m-3 grid place-items-center p-3"><input type="checkbox" aria-label={`Select ${c.row.original.name}`} className="size-4 accent-ink" checked={sel.has(c.row.original.id)} onChange={() => toggle(c.row.original.id)} /></label>, meta: { className: "w-12" } }),
      h.accessor("name", { header: "Customer", cell: (c) => <Link href={`/customers/${c.row.original.id}`} className="font-semibold hover:underline">{c.getValue()}</Link> }),
      h.accessor("open", { header: () => <span className="inline-block w-[84px] text-right">Open</span>, cell: (c) => <span className="grid grid-cols-[84px_1fr] items-center gap-3"><span className="text-right font-medium">{inr(c.getValue())}</span><span aria-hidden className="h-2 rounded-full bg-ink/6"><span className="block h-full rounded-full bg-pine/70" style={{ width: `${(c.getValue() / most) * 100}%` }} /></span></span>, meta: { className: "w-[30%]" } }),
      h.accessor((c) => RANK.indexOf(main(c).status), { id: "status", header: "Status", cell: (c) => { const m = main(c.row.original); return <Chip tint={STATUS_TINT[m.status]}>{m.statusText}</Chip>; }, meta: { className: "w-[176px]" } }),
      h.accessor((c) => nextStep(c), { id: "next", header: "Next step", cell: (c) => <span className="text-muted">{c.getValue()}</span>, meta: { className: "w-[210px] @max-3xl:hidden" } }),
    ]) as Columns<CustomerView>;
  }, [sel, most]);
  useListKeys({ ids: rows.map((c) => c.id), selected: cur, onSelect: setCur, onOpen: (id) => router.push(`/customers/${id}`) });
  const chosen = w.customers.filter((c) => sel.has(c.id)); const n = (x: F) => w.customers.filter(tests[x]).length;
  return (<>
    <PageTitle title="Customers" sub={`${inr(w.totals.open)} is open across ${plural(w.customers.filter((c) => c.open > 0).length, "customer")}.`}>{!sel.size && <Button onClick={() => set({ start: { ids: [], from: "group" } })}>Start follow-ups</Button>}</PageTitle>
    <Overview />
    <div className="sheet @container overflow-hidden">
      <div className="border-b border-line px-2"><Tabs label="Filter customers" value={f} onChange={setF} items={[{ id: "all", label: "All", count: n("all") }, { id: "needs", label: "Needs me", count: n("needs") }, { id: "promised", label: "Promised", count: n("promised") }, { id: "disputed", label: "Disputed", count: n("disputed") }, { id: "broken", label: "Broken promise", count: n("broken") }, { id: "quiet", label: "No reply", count: n("quiet") }]} /></div>
      {rows.length ? <DataTable label="Customers" data={rows} columns={columns} rowId={(c) => c.id} selected={cur} onOpen={(c) => router.push(`/customers/${c.id}`)}
        mobile={(c) => <Link href={`/customers/${c.id}`} className="block px-4 py-3 -outline-offset-2"><span className="flex justify-between gap-3"><span className="font-semibold">{c.name}</span><span className="font-medium">{inr(c.open)}</span></span><span className="mt-2 flex flex-wrap items-center gap-2"><Chip tint={STATUS_TINT[main(c).status]}>{main(c).statusText}</Chip><span className="text-[0.8125rem] text-pencil">{nextStep(c)}</span></span></Link>} />
        : <Empty title={f === "quiet" ? "Everyone has replied" : "No customers here"}>{f === "quiet" ? "Customers who haven't answered any email will show up here." : undefined}</Empty>}
    </div>
    {sel.size > 0 && <div role="region" aria-label="Selected customers" className="fixed bottom-6 left-1/2 z-30 flex animate-pop items-center gap-3 rounded-table bg-ink py-2.5 pr-2.5 pl-5 text-white shadow-[0_12px_32px_rgba(11,24,18,.3)] lg:left-[calc(50%+122px)] lg:-translate-x-1/2"><span>{plural(sel.size, "customer")}, {inr(sum(chosen, (c) => c.open))} open</span>
      <Button size="sm" className="border-0" onClick={() => set({ start: { ids: chosen.flatMap((c) => c.invoiceIds.filter((i) => w.invoice[i].open > 0)), from: plural(sel.size, "customer") } })}>Start follow-ups</Button><button type="button" className="tap h-8 rounded-control px-2.5 text-[0.8125rem] text-white hover:bg-surface/10" onClick={() => setSel(new Set())}>Clear</button></div>}
  </>);
}

/** Two charts: how late the money is, and what is holding it up. */
const AGES: [string, number, number][] = [["Up to 15 days", 0, 15], ["16 to 30", 16, 30], ["31 to 45", 31, 45], ["Over 45", 46, 999]];
function Overview() {
  const w = useWorld(); const open = w.invoices.filter((i) => i.open > 0);
  const by = (...s: InvoiceStatus[]) => sum(open.filter((i) => s.includes(i.status)), (i) => i.open);
  const why = [
    { id: "promised", name: "Promised", v: by("promised"), color: COLORS.promise }, { id: "disputed", name: "Disputed", v: by("disputed"), color: COLORS.problem },
    { id: "waiting", name: "Payment waiting to match", v: by("waiting"), color: COLORS.wait }, { id: "broken", name: "Broken promise", v: by("broken"), color: COLORS.problem },
    { id: "rest", name: "No date yet", v: by("unsure", "stopped", "claims", "request", "chasing"), color: "#8a938e" },
  ].sort((a, b) => b.v - a.v);
  return (
    <div className="mb-4 grid gap-4 lg:grid-cols-2">
      <section aria-labelledby="late" className="sheet arrive flex flex-col p-5"><h2 id="late" className="text-section font-semibold">How late is it?</h2><p className="text-muted">Open money by days past the due date</p>
        <div className="mt-auto pt-5"><Chart top height={156} fmt={lakh} label="Open money by days late" data={AGES.map(([label, a, b]) => { const xs = open.filter((i) => i.days >= a && i.days <= b); return { id: label, label, tip: plural(xs.length, "invoice"), parts: [{ id: "open", name: "open", v: sum(xs, (i) => i.open), color: "var(--color-pine)" }] }; })} /></div></section>
      <section aria-labelledby="why" className="sheet arrive [--i:1] p-5"><h2 id="why" className="text-section font-semibold">What&apos;s holding it up?</h2><p className="mb-3 text-muted">The same money, by where each invoice stands</p><BarRows label="Open money by status" rows={why} /></section>
    </div>
  );
}
