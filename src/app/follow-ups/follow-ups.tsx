"use client";
import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Empty, InvoiceLink, PageTitle } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { day, inr } from "@/lib/format";
import { useStore, useWorld } from "@/lib/store";
import type { InvoiceView } from "@/lib/world";

export const FREEDOM = { suggest: "Suggest only", ask: "Ask me first", auto: "Send automatically" } as const;
type Tab = "running" | "paused" | "stopped";
export function FollowUps() {
  const w = useWorld(); const { set, dispatch } = useStore(); const router = useRouter();
  const [tab, setTab] = useState<Tab>("running");
  const by = { running: w.invoices.filter((i) => i.chase.state === "running").sort((a, b) => a.chase.next!.date.localeCompare(b.chase.next!.date)), paused: w.invoices.filter((i) => i.chase.state === "paused"), stopped: w.invoices.filter((i) => i.open > 0 && (i.chase.state === "stopped" || i.chase.state === "done")) };
  const rows = by[tab];
  const add = () => { const id = `plan-${w.plans.length + 1}`; dispatch({ type: "plan", plan: { ...w.plans[0], id, name: `Plan ${w.plans.length + 1}` }, apply: false }, "New plan created from the default plan."); router.push(`/follow-ups/${id}`); };
  return (<>
    <PageTitle title="Follow-ups" sub="I chase, and stop as soon as a customer pays, promises, disputes or asks us to."><Button variant="primary" onClick={() => set({ start: { ids: [], from: "group" } })}>Start follow-ups</Button></PageTitle>
    {w.pausedAll && <div className="mb-4 flex flex-wrap items-center gap-3 rounded-table bg-needs-bg px-5 py-3 text-needs"><p className="flex-1">All follow-ups are paused. Nothing will be sent.</p><Button size="sm" onClick={() => dispatch({ type: "pause", paused: false }, "Follow-ups are running again.")}>Resume</Button></div>}
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="sheet overflow-hidden" aria-label="Invoices being followed up">
        <div className="border-b border-line px-2"><Tabs label="Follow-ups" value={tab} onChange={setTab} items={[{ id: "running", label: "Running", count: by.running.length }, { id: "paused", label: "Paused", count: by.paused.length }, { id: "stopped", label: "Stopped", count: by.stopped.length }]} /></div>
        {rows.length ? <ul className="divide-y divide-line">{rows.map((i) => <Row key={i.id} i={i} />)}</ul> : <Empty title={tab === "running" ? "Nothing is running" : "Nothing here"}>{tab === "running" ? "Start follow-ups for an invoice, a customer or a group." : undefined}</Empty>}
      </section>
      <section className="sheet overflow-hidden" aria-label="Plans">
        <h2 className="border-b border-line px-5 py-3.5 text-section font-semibold">Plans</h2>
        <ul className="divide-y divide-line">{w.plans.map((p) => (
          <li key={p.id}><Link href={`/follow-ups/${p.id}`} className="tap block px-5 py-4 -outline-offset-2 hover:bg-page"><span className="flex items-center justify-between font-semibold">{p.name}<ChevronRight size={16} className="text-muted" aria-hidden /></span>
            <ol className="mt-3 space-y-2">{p.steps.map((s) => <li key={s.id} className="grid grid-cols-[48px_1fr] gap-x-2"><span className="text-muted">Day {s.day}</span><span>{s.name}<span className="block text-[13px] text-muted">{s.tone}, {FREEDOM[s.freedom].toLowerCase()}</span></span></li>)}</ol></Link></li>))}</ul>
        <div className="border-t border-line p-3"><Button variant="ghost" className="w-full" onClick={add}><Plus size={16} aria-hidden />New plan</Button></div>
        <div className="border-t border-line px-5 py-4 text-muted"><h3 className="font-medium text-ink">I always stop when</h3><ul className="mt-1 list-disc space-y-0.5 pl-4"><li>a payment arrives</li><li>a dispute is raised</li><li>they say they&apos;ve paid</li><li>they ask us to stop</li></ul><p className="mt-2">A promise pauses chasing until the day after the promised date.</p></div>
      </section>
    </div>
  </>);
}
function Row({ i }: { i: InvoiceView }) {
  const c = i.chase;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 px-5 py-3 sm:grid-cols-[minmax(0,5fr)_minmax(0,5fr)_100px]">
      <span className="min-w-0"><Link href={`/customers/${i.customerId}`} className="block truncate font-semibold hover:underline">{i.customer}</Link><span className="text-muted"><InvoiceLink id={i.id} customerId={i.customerId} />{c.stage.length > 0 && `, ${c.stage.join(" and ").toLowerCase()} sent`}</span></span>
      <span className="min-w-0 max-sm:order-3 max-sm:col-span-2">{c.next ? <><span className="block">{c.next.step.name} on {day(c.next.date)}</span><span className="text-[13px] text-pencil">{c.why}</span></> : <span className="text-pencil">{c.why}</span>}</span>
      <span className="text-right font-medium">{inr(i.open)}</span>
    </li>
  );
}
