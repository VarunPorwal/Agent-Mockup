"use client";
import { useMemo, useState } from "react";
import { CertaintyLabel, Chip, Empty, PageTitle } from "@/components/bits";
import { columnsFor, DataTable, type Columns } from "@/components/data-table";
import { openDecision } from "@/components/panel";
import { PAY_CHIP } from "@/components/payment-detail";
import { Tabs } from "@/components/ui/tabs";
import { runPrimary } from "@/lib/actions";
import { day, inr } from "@/lib/format";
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
  h.accessor("amount", { header: "Amount", cell: (c) => <span className={c.row.original.state === "matched" ? "font-medium" : "rounded-control border border-dashed border-pencil-line bg-pencil-fill/50 px-2 py-1 font-medium text-pencil"}>{inr(c.getValue())}</span>, meta: { right: true, className: "w-[130px] overflow-visible" } }),
]) as Columns<PaymentView>;

type Tab = "needs" | "matched" | "parked" | "ignored" | "all";
export function Payments() {
  const w = useWorld(); const panel = useStore((s) => s.panel);
  const [tab, setTab] = useState<Tab>("needs"); const [picked, setPicked] = useState<string | null>(null);
  const by = useMemo(() => ({ needs: w.payments.filter((p) => p.state === "waiting"), matched: w.payments.filter((p) => p.state === "matched"), parked: w.payments.filter((p) => p.state === "asked" || p.state === "unassigned"), ignored: w.payments.filter((p) => p.state === "ignored"), all: w.payments }), [w]);
  const rows = by[tab]; const sel = panel?.ref ?? picked;
  useListKeys({ ids: rows.map((p) => p.id), selected: sel, onSelect: (id) => { setPicked(id); if (panel) openDecision(id); }, onOpen: openDecision, onConfirm: (id) => { const d = w.decisions.find((x) => x.ref === id); if (d) runPrimary(d); } });
  return (<>
    <PageTitle title="Payments" sub={`${inr(w.totals.matched)} matched in December, and ${inr(w.totals.waiting)} in the bank waiting for you. Bank data up to 21 Dec.`} />
    <div className="sheet @container overflow-hidden">
      <div className="border-b border-line px-2"><Tabs label="Payments" value={tab} onChange={setTab} items={[{ id: "needs", label: "Needs you", count: by.needs.length }, { id: "matched", label: "Matched", count: by.matched.length }, ...(by.parked.length ? [{ id: "parked" as const, label: "Asked or unassigned", count: by.parked.length }] : []), { id: "ignored", label: "Ignored", count: by.ignored.length }, { id: "all", label: "All", count: by.all.length }]} /></div>
      {rows.length ? <DataTable label="Bank payments" data={rows} columns={columns} rowId={(p) => p.id} selected={sel} onOpen={(p) => openDecision(p.id)}
        mobile={(p) => <button type="button" onClick={() => openDecision(p.id)} className="block w-full px-4 py-3 text-left -outline-offset-2"><span className="flex justify-between gap-3"><span className="font-medium">{p.note.who}</span><span className={p.state === "matched" ? "font-medium" : "font-medium text-pencil"}>{inr(p.amount)}</span></span><span className="mt-0.5 block text-[13px] break-words text-muted">{day(p.date)}, {p.narration}</span><span className="mt-2 block"><State p={p} /></span></button>} />
        : <Empty title={tab === "needs" ? "Every payment has a home" : "Nothing here"}>{tab === "needs" ? "New payments I can't place will show up here." : undefined}</Empty>}
      {rows.length > 0 && <p className="flex justify-between border-t border-line px-5 py-3 text-muted"><span>{rows.length} {rows.length === 1 ? "payment" : "payments"}</span><span className="font-medium text-ink">{inr(sum(rows, (p) => p.amount))}</span></p>}
    </div>
  </>);
}
