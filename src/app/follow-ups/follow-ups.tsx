"use client";
import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Empty, InvoiceLink, PageTitle } from "@/components/bits";
import { COLORS, Donut, Dot } from "@/components/charts";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { cn, day, inr } from "@/lib/format";
import { useStore, useWorld } from "@/lib/store";
import type { Plan } from "@/lib/types";
import type { InvoiceView } from "@/lib/world";

export const FREEDOM = { suggest: "Suggest only", ask: "Ask me first", auto: "Send automatically" } as const;
type Tab = "running" | "paused" | "stopped";
export function FollowUps() {
  const w = useWorld(); const { set, dispatch } = useStore(); const router = useRouter();
  const [tab, setTab] = useState<Tab>("running");
  const by = { running: w.invoices.filter((i) => i.chase.state === "running").sort((a, b) => a.chase.next!.date.localeCompare(b.chase.next!.date)), paused: w.invoices.filter((i) => i.chase.state === "paused"), stopped: w.invoices.filter((i) => i.open > 0 && (i.chase.state === "stopped" || i.chase.state === "done")) };
  const rows = by[tab];
  const slices = [{ id: "running", name: "Running", v: by.running.length, color: COLORS.in }, { id: "paused", name: "Paused", v: by.paused.length, color: COLORS.wait }, { id: "stopped", name: "Stopped", v: by.stopped.length, color: "#8a938e" }];
  const add = () => { const id = `plan-${w.plans.length + 1}`; dispatch({ type: "plan", plan: { ...w.plans[0], id, name: `Plan ${w.plans.length + 1}` }, apply: false }, "New plan created from the default plan."); router.push(`/follow-ups/${id}`); };
  return (<>
    <PageTitle title="Follow-ups" sub="I chase, and stop as soon as a customer pays, promises, disputes or asks us to."><Button variant="primary" onClick={() => set({ start: { ids: [], from: "group" } })}>Start follow-ups</Button></PageTitle>
    {w.pausedAll && <div className="mb-4 flex flex-wrap items-center gap-3 rounded-table bg-needs-bg px-5 py-3 text-needs"><p className="flex-1">All follow-ups are paused. Nothing will be sent.</p><Button size="sm" onClick={() => dispatch({ type: "pause", paused: false }, "Follow-ups are running again.")}>Resume</Button></div>}
    <section aria-label="Plans" className="mb-4 grid gap-4">{w.plans.map((p) => <Journey key={p.id} plan={p} waiting={by.running.filter((i) => i.chase.planId === p.id)} />)}</section>
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <section className="sheet overflow-hidden" aria-label="Invoices being followed up">
        <div className="border-b border-line px-2 pt-1"><Tabs label="Follow-ups" value={tab} onChange={setTab} items={[{ id: "running", label: "Running", count: by.running.length }, { id: "paused", label: "Paused", count: by.paused.length }, { id: "stopped", label: "Stopped", count: by.stopped.length }]} /></div>
        {rows.length ? <ul className="divide-y divide-line">{rows.map((i) => <Row key={i.id} i={i} />)}</ul> : <Empty title={tab === "running" ? "Nothing is running" : "Nothing here"}>{tab === "running" ? "Start follow-ups for an invoice, a customer or a group." : undefined}</Empty>}
      </section>
      <section className="sheet p-5" aria-label="Status">
        <Donut label={`${by.running.length} running, ${by.paused.length} paused, ${by.stopped.length} stopped`} slices={slices} money={false}><span className="text-[1.625rem]/8 font-semibold">{by.running.length + by.paused.length + by.stopped.length}</span><span className="text-[0.8125rem] text-muted">open invoices</span></Donut>
        <ul className="mt-4 space-y-1.5">{slices.map((x) => <li key={x.id} className="flex items-center gap-2"><Dot color={x.color} /><span className="flex-1">{x.name}</span><span className="font-medium">{x.v}</span></li>)}</ul>
        <p className="mt-4 border-t border-line pt-4 text-[0.8125rem] text-muted">I stop when a payment arrives, a dispute is raised, or they ask me to. A promise pauses me until the day after it&apos;s due.</p>
        <Button className="mt-4 w-full" onClick={add}><Plus size={16} aria-hidden />New plan</Button>
      </section>
    </div>
  </>);
}
/** The plan as a line from day 0 to the last step. The link opens the editor. */
function Journey({ plan: p, waiting }: { plan: Plan; waiting: InvoiceView[] }) {
  return (
    <Link href={`/follow-ups/${p.id}`} className="sheet tap group block p-5 hover:shadow-glass">
      <span className="flex items-center justify-between"><span className="text-section font-semibold">{p.name}</span><span className="flex items-center gap-1 text-[0.8125rem] text-muted group-hover:text-ink">Edit plan<ChevronRight size={15} aria-hidden /></span></span>
      <ol className="mt-5 flex max-md:flex-col max-md:gap-4">{p.steps.map((s, i) => { const n = waiting.filter((x) => x.chase.next?.step.id === s.id).length; return (
        <li key={s.id} className="relative flex-1 max-md:pl-12 md:pr-4">
          {i < p.steps.length - 1 && <span aria-hidden className="absolute bg-line max-md:top-8 max-md:-bottom-4 max-md:left-4 max-md:w-px md:top-4 md:right-0 md:left-8 md:h-px" />}
          <span className={cn("relative grid size-8 place-items-center rounded-full text-[0.8125rem] font-medium max-md:absolute max-md:top-0 max-md:left-0", s.freedom === "auto" ? "bg-pine text-white" : "border border-dashed border-pencil-line bg-surface text-pencil")}><span className="sr-only">Day </span>{s.day}</span>
          <span className="mt-2 block font-medium max-md:mt-0">{s.name}</span><span className="block text-[0.8125rem] text-muted">{FREEDOM[s.freedom]}</span>{n > 0 && <span className="mt-1.5 inline-block rounded-full bg-[#e8f3ec] px-2 text-small leading-5 font-medium text-pine">{n} next</span>}
        </li>); })}</ol>
      <span className="mt-4 block text-[0.8125rem] text-muted">The number is the day it goes out. Solid steps send themselves. Dashed ones wait for you.</span>
    </Link>
  );
}
function Row({ i }: { i: InvoiceView }) {
  const c = i.chase; const w = useWorld(); const steps = (w.plans.find((p) => p.id === c.planId) ?? w.plans[0]).steps.length;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 px-5 py-3 sm:grid-cols-[minmax(0,5fr)_84px_minmax(0,5fr)_92px]">
      <span className="min-w-0"><Link href={`/customers/${i.customerId}`} className="block truncate font-semibold hover:underline">{i.customer}</Link><span className="text-muted"><InvoiceLink id={i.id} customerId={i.customerId} /></span></span>
      <span role="img" aria-label={`${c.stage.length} of ${steps} steps sent`} className="flex gap-1.5 max-sm:hidden">{Array.from({ length: steps }, (_, k) => <span key={k} className={cn("size-2.5 rounded-full", k < c.stage.length ? "bg-pine" : "border border-pencil-line")} />)}</span>
      <span className="min-w-0 max-sm:order-3 max-sm:col-span-2">{c.next ? <><span className="block">{c.next.step.name} on {day(c.next.date)}</span><span className="text-[0.8125rem] text-pencil">{c.why}</span></> : <span className="text-pencil">{c.why}</span>}</span>
      <span className="text-right font-medium">{inr(i.open)}</span>
    </li>
  );
}
