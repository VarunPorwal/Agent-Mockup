"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CertaintyLabel, Chip, Empty, Money, PageTitle } from "@/components/bits";
import { Columns as Chart, COLORS, Dot, lakh } from "@/components/charts";
import { columnsFor, DataTable, type Columns } from "@/components/data-table";
import { openDecision } from "@/components/panel";
import { PAY_CHIP } from "@/components/payment-detail";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { runPrimary } from "@/lib/actions";
import { addDays, cn, day, inr, plural } from "@/lib/format";
import { useListKeys } from "@/lib/hooks";
import { useStore, useWorld } from "@/lib/store";
import { sum, type PaymentView } from "@/lib/world";

const h = columnsFor<PaymentView>();
const to = (p: PaymentView) => p.state === "ignored" ? "Bank interest" : p.lines.length ? [...new Set(p.lines.flatMap((l) => (l.kind === "advance" ? ["Advance"] : [l.invoiceId])))].join(", ") : "";
const State = ({ p }: { p: PaymentView }) => p.state === "waiting" ? <CertaintyLabel value={p.note.certainty} /> : <Chip tint={PAY_CHIP[p.state][0]}>{p.state === "asked" ? "Asked" : PAY_CHIP[p.state][1]}</Chip>;
const columns: Columns<PaymentView> = h.columns([
  h.accessor("date", { header: "Date", cell: (c) => day(c.getValue()), meta: { className: "w-20" } }),
  h.accessor("narration", { header: "Bank line", cell: (c) => <button type="button" onClick={() => openDecision(c.row.original.id)} className="block w-full truncate text-left font-medium" title={c.getValue()}>{c.getValue()}</button> }),
  h.accessor((p) => p.note.who, { id: "who", header: "Customer", cell: (c) => <><span className="block truncate">{c.getValue()}</span></>, meta: { className: "w-[190px] @max-3xl:hidden" } }),
  h.accessor(to, { id: "to", header: "Invoices", cell: (c) => <span className={c.row.original.state === "matched" ? "" : "text-pencil"}>{c.getValue() || "None yet"}</span>, meta: { className: "w-[156px] @max-4xl:hidden" } }),
  h.accessor((p) => p.state, { id: "state", header: "Status", cell: (c) => <State p={c.row.original} />, meta: { className: "w-[188px] overflow-visible" } }),
  h.accessor("amount", { header: "Amount", cell: (c) => <span className={c.row.original.state === "matched" ? "font-medium text-received" : "rounded-control border border-dashed border-pencil-line bg-pencil-fill/50 px-2 py-1 font-medium text-pencil"}>{inr(c.getValue())}</span>, meta: { right: true, className: "w-[130px] overflow-visible" } }),
]) as Columns<PaymentView>;

type Tab = "needs" | "matched" | "parked" | "ignored" | "all";
export function Payments() {
  const w = useWorld(); const panel = useStore((s) => s.panel);
  const [tab, setTab] = useState<Tab>(useSearchParams().get("tab") === "matched" ? "matched" : "needs"); const [picked, setPicked] = useState<string | null>(null);
  const by = useMemo(() => ({ needs: w.payments.filter((p) => p.state === "waiting"), matched: w.payments.filter((p) => p.state === "matched"), parked: w.payments.filter((p) => p.state === "asked" || p.state === "unassigned"), ignored: w.payments.filter((p) => p.state === "ignored"), all: w.payments }), [w]);
  const rows = by[tab]; const sel = panel?.ref ?? picked;
  useListKeys({ ids: rows.map((p) => p.id), selected: sel, onSelect: (id) => { setPicked(id); if (panel) openDecision(id); }, onOpen: openDecision, onConfirm: (id) => { const d = w.decisions.find((x) => x.ref === id); if (d) runPrimary(d); } });
  return (<>
    <PageTitle title="Payments" sub={by.needs.length ? `${plural(by.needs.length, "payment needs", "payments need")} a home. The rest are settled.` : "Every payment is settled."} />
    <DailyMoney />
    <div className={cn("@container", !(tab === "needs" && rows.length) && "sheet overflow-hidden")}>
      <div className="border-b border-line"><Tabs label="Payments" value={tab} onChange={setTab} items={[{ id: "needs", label: "Needs you", count: by.needs.length }, { id: "matched", label: "Matched", count: by.matched.length }, ...(by.parked.length ? [{ id: "parked" as const, label: "Asked or unassigned", count: by.parked.length }] : []), { id: "ignored", label: "Ignored", count: by.ignored.length }, { id: "all", label: "All", count: by.all.length }]} /></div>
      {tab === "needs" && rows.length > 0 ? <ul className="grid gap-3 pt-4 md:grid-cols-2 @6xl:grid-cols-3">{rows.map((p) => <Slip key={p.id} p={p} on={(sel ?? rows[0].id) === p.id} />)}</ul> : rows.length ? <DataTable label="Bank payments" data={rows} columns={columns} rowId={(p) => p.id} selected={sel} onOpen={(p) => openDecision(p.id)}
        mobile={(p) => <button type="button" onClick={() => openDecision(p.id)} className="block w-full px-4 py-3 text-left -outline-offset-2"><span className="flex justify-between gap-3"><span className="font-medium">{p.note.who}</span><span className={p.state === "matched" ? "font-medium" : "font-medium text-pencil"}>{inr(p.amount)}</span></span><span className="mt-0.5 block text-[0.8125rem] break-words text-muted">{day(p.date)}, {p.narration}</span><span className="mt-2 block"><State p={p} /></span></button>} />
        : <Empty title={tab === "needs" ? "Every payment has a home" : "Nothing here"}>{tab === "needs" ? "New payments I can't place will show up here." : undefined}</Empty>}
      {rows.length > 0 && <p className={cn("flex justify-between px-5 py-3 text-muted", tab === "needs" ? "px-1" : "border-t border-line")}><span>{rows.length} {rows.length === 1 ? "payment" : "payments"}</span><span className="font-medium text-ink">{inr(sum(rows, (p) => p.amount))}</span></p>}
    </div>
  </>);
}

function DailyMoney() {
  const w = useWorld(); const t = w.totals;
  const days = Array.from({ length: 21 }, (_, i) => addDays("2026-12-01", i));
  const parts = (d: string) => { const xs = w.payments.filter((p) => p.date === d && p.state !== "ignored"); return [
    { id: "in", name: "matched", v: sum(xs.filter((p) => p.state === "matched"), (p) => p.amount), color: COLORS.in }, { id: "wait", name: "waiting for you", v: sum(xs.filter((p) => p.state !== "matched"), (p) => p.amount), color: COLORS.wait }]; };
  return (
    <section aria-labelledby="daily" className="sheet arrive mb-4 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-5 p-5 lg:grid-cols-[220px_minmax(0,1fr)]">
      <div><h2 id="daily" className="text-section font-semibold">Money in the bank</h2><p className="text-muted">1 to 21 December</p>
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-4 lg:flex-col"><div><dt className="flex items-center gap-1.5 text-muted"><Dot color={COLORS.in} />Matched</dt><dd className="text-[1.25rem]/8 font-semibold"><Money value={t.matched} /></dd></div><div><dt className="flex items-center gap-1.5 text-muted"><Dot color={COLORS.wait} />Waiting for you</dt><dd className="text-[1.25rem]/8 font-semibold"><Money value={t.waiting} /></dd></div></dl></div>
      <div className="self-end [&_ul]:gap-1 sm:[&_ul]:gap-2"><Chart height={150} label="Bank payments by day" data={days.map((d) => ({ id: d, label: String(Number(d.slice(8))), tip: day(d), parts: parts(d) }))} /><p className="sr-only">Largest day {lakh(Math.max(...days.map((d) => sum(parts(d), (x) => x.v))))}</p></div>
    </section>
  );
}
/** One bank line that needs a decision, shown as a slip instead of a table row. */
function Slip({ p, on }: { p: PaymentView; on: boolean }) {
  const w = useWorld(); const d = w.decisions.find((x) => x.ref === p.id);
  return (
    <li data-row={p.id} data-selected={on} className={cn("relative flex flex-col rounded-table border border-dashed bg-surface p-4 shadow-raised lift hover:border-ink", on ? "border-ink" : "border-pencil-line")}>
      <button type="button" aria-label={`Open ${p.note.who}`} onClick={() => openDecision(p.id)} className="absolute inset-0 rounded-table" />
      <span className="flex items-center justify-between gap-2"><span className="text-[0.8125rem] text-muted">{day(p.date)}</span><State p={p} /></span>
      <span className="mt-3 text-[1.25rem]/7 font-semibold">{inr(p.amount)}</span><span className="mt-1 font-medium">{p.note.who}</span><span className="mt-0.5 mb-4 text-[0.8125rem] text-muted">{p.note.reason}</span>
      {d && <Button size="sm" variant={on ? "primary" : "secondary"} className="relative mt-auto w-full" onClick={() => runPrimary(d)}>{d.action}</Button>}
    </li>
  );
}
