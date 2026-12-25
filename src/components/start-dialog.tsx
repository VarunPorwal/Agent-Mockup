"use client";
import { useMemo, useState } from "react";
import { cn, inr, plural } from "@/lib/format";
import { useStore, useWorld } from "@/lib/store";
import { dryRun, type World } from "@/lib/world";
import { Button, inputClass } from "./ui/button";
import { Dialog } from "./ui/dialog";

const GROUPS: { id: string; name: string; pick: (w: World) => string[] }[] = [
  { id: "all", name: "All open invoices", pick: (w) => w.invoices.filter((i) => i.open > 0).map((i) => i.id) },
  { id: "30", name: "More than 30 days overdue", pick: (w) => w.invoices.filter((i) => i.open > 0 && i.days > 30).map((i) => i.id) },
  { id: "nodate", name: "No payment date yet", pick: (w) => w.invoices.filter((i) => i.open > 0 && !i.promise?.date).map((i) => i.id) },
  { id: "broken", name: "Broken promises", pick: (w) => w.totals.broken.map((i) => i.id) },
];
export function StartDialog() {
  const w = useWorld(); const { start, set, dispatch } = useStore();
  const preset = start!.ids.length > 0;
  const [by, setBy] = useState<"preset" | "group" | "customer" | "invoice">(preset ? "preset" : "group");
  const [group, setGroup] = useState("all"); const [cust, setCust] = useState(w.customers[0].id); const [inv, setInv] = useState("INV-140");
  const [planId, setPlan] = useState("default"); const [include, setInclude] = useState<Set<string>>(new Set());
  const plan = w.plans.find((p) => p.id === planId)!;
  const ids = by === "preset" ? start!.ids : by === "group" ? GROUPS.find((g) => g.id === group)!.pick(w) : by === "customer" ? w.customer[cust].list.map((i) => i.id) : [inv];
  const key = ids.join();
  const rows = useMemo(() => dryRun(w, key ? key.split(",") : [], include), [w, key, include]);
  const send = rows.filter((r) => r.send); const skip = rows.filter((r) => !r.send);
  const first = plan.steps[0]; const close = () => set({ start: null });
  const toggle = (id: string) => setInclude((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  return (
    <Dialog open onClose={close} title="Start follow-ups" description="Nothing is sent until you've seen who gets what." className="md:w-[720px]"
      footer={w.pausedAll ? <><p className="flex-1 text-needs">All follow-ups are paused.</p><Button variant="primary" onClick={() => dispatch({ type: "pause", paused: false }, "Follow-ups are running again.")}>Resume follow-ups</Button></>
        : send.length ? <><Button variant="primary" onClick={() => { dispatch({ type: "start", planId, invoiceIds: send.map((r) => r.invoice.id) }, `Follow-ups started for ${plural(send.length, "invoice")}.`, { detail: skip.length ? `${skip.length} skipped` : undefined }); close(); }}>Start follow-ups</Button><Button onClick={close}>Cancel</Button><p className="ml-auto text-muted">{plural(send.length, "email")} {first.freedom === "auto" && first.day === 0 ? "now" : "planned"}, {skip.length} skipped</p></>
        : <><p className="flex-1 text-muted">Nobody here should get an email right now.</p><Button onClick={close}>Close</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><span className="text-small text-muted">Who</span>
          <div className="mt-1 flex rounded-control border border-line p-0.5">{(["preset", "group", "customer", "invoice"] as const).filter((x) => x !== "preset" || preset).map((x) => (
            <button key={x} type="button" aria-pressed={by === x} onClick={() => setBy(x)} className={cn("tap h-8 flex-1 rounded-[4px] px-1 text-[0.8125rem]", by === x ? "bg-side font-medium text-white" : "text-muted hover:text-ink")}>{x === "preset" ? "Selected" : x === "group" ? "A group" : x === "customer" ? "Customer" : "Invoice"}</button>))}</div>
        </div>
        <label className="text-small text-muted">Plan<select className={cn(inputClass, "mt-1")} value={planId} onChange={(e) => setPlan(e.target.value)}>{w.plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      </div>
      <div className="mt-3">
        {by === "preset" && <p className="text-muted">{start!.from}: {plural(ids.length, "invoice")}</p>}
        {by === "group" && <select aria-label="Group" className={inputClass} value={group} onChange={(e) => setGroup(e.target.value)}>{GROUPS.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.pick(w).length})</option>)}</select>}
        {by === "customer" && <select aria-label="Customer" className={inputClass} value={cust} onChange={(e) => setCust(e.target.value)}>{w.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
        {by === "invoice" && <select aria-label="Invoice" className={inputClass} value={inv} onChange={(e) => setInv(e.target.value)}>{w.invoices.filter((i) => i.open > 0).map((i) => <option key={i.id} value={i.id}>{i.id}, {i.customer}, {inr(i.open)}</option>)}</select>}
      </div>

      <h3 className="mt-5 mb-1 font-semibold">Will get an email <span className="font-normal text-muted">{send.length}</span></h3>
      {send.length ? <ul className="divide-y divide-line rounded-table border border-line">{send.map((r) => (
        <li key={r.invoice.id} className="flex items-center gap-4 px-4 py-2.5"><span className="min-w-0 flex-1"><span className="block truncate"><span className="font-medium">{r.invoice.customer}</span> <span className="text-muted">{r.invoice.id}, {inr(r.invoice.open)}</span></span><span className="block text-[0.8125rem] text-pencil">{r.why}</span></span>
          <span className="text-right text-[0.8125rem]"><span className="block font-medium">{first.name}</span><span className="text-muted">{first.freedom === "auto" ? (first.day ? `In ${plural(first.day, "day")}` : "Now") : first.freedom === "ask" ? "Asks you first" : "Suggests only"}</span></span>
          {r.canInclude && <Button size="sm" variant="ghost" onClick={() => toggle(r.invoice.id)}>Skip</Button>}</li>))}</ul> : <p className="text-muted">No one.</p>}
      <h3 className="mt-5 mb-1 font-semibold">Skipped, and why <span className="font-normal text-muted">{skip.length}</span></h3>
      {skip.length ? <ul className="divide-y divide-line rounded-table border border-line">{skip.map((r) => (
        <li key={r.invoice.id} className="flex min-h-11 items-center gap-3 px-4 py-1.5"><span className="min-w-0 flex-1 sm:flex sm:gap-3"><span className="block truncate sm:w-60">{r.invoice.customer} <span className="text-muted">{r.invoice.id.slice(4)}</span></span><span className="block text-pencil">{r.why}</span></span>
          {r.canInclude && <Button size="sm" variant="ghost" aria-label={`Include ${r.invoice.id} anyway`} onClick={() => toggle(r.invoice.id)}>Include anyway</Button>}</li>))}</ul> : <p className="text-muted">No one.</p>}
    </Dialog>
  );
}
