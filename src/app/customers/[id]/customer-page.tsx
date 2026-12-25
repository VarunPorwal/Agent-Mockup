"use client";
import { Landmark, Mail, MessageSquareText, PenLine } from "lucide-react";
import { useState } from "react";
import { Chip, InkBox, Money, PageTitle, STATUS_TINT } from "@/components/bits";
import { COLORS, SplitBar } from "@/components/charts";
import { openDecision } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { TYPE_NAME } from "@/lib/actions";
import { fill, invoiceById } from "@/lib/data";
import { day, inr } from "@/lib/format";
import { eventTime } from "@/lib/hooks";
import { useStore, useWorld } from "@/lib/store";
import { sum, type InvoiceView } from "@/lib/world";

export function CustomerPage({ id }: { id: string }) {
  const w = useWorld(); const c = w.customer[id]; const { set, dispatch, events } = useStore();
  const part = (f: (i: InvoiceView) => boolean) => sum(c.list.filter((i) => i.open > 0 && f(i)), (i) => i.open - i.waiting);
  const promised = (i: InvoiceView) => !i.dispute && !!i.promise && !i.promise.broken;
  const slices = [
    { id: "paid", name: "Settled", v: c.invoiced - c.open, color: COLORS.in }, { id: "wait", name: "Waiting to match", v: sum(c.list, (i) => i.waiting), color: COLORS.wait },
    { id: "promise", name: "Promised", v: part(promised), color: COLORS.promise }, { id: "dispute", name: "Disputed", v: part((i) => !!i.dispute), color: COLORS.problem }, { id: "rest", name: "No date yet", v: part((i) => !i.dispute && !promised(i)), color: COLORS.rest },
  ];
  const line: { key: string; at: string; sort: string; Icon: typeof Mail; title: string; body?: string; full?: string; ref?: string; chip?: React.ReactNode }[] = [
    ...w.emails.filter((e) => e.customerId === id).map((e) => { const inv = e.invoiceIds[0] ? invoiceById[e.invoiceIds[0]] : undefined; const f = (t: string) => (inv && e.by === "agent" ? fill(t, inv) : t); return { key: e.id, at: e.time && e.eventId ? `22 Dec, ${eventTime(e.eventId)}` : day(e.date), sort: `${e.date}${e.eventId ? "3" : "0"}`, Icon: Mail, title: `${e.by === "agent" ? "I sent" : "You sent"}: ${f(e.subject)}`, full: f(e.body) }; }),
    ...w.replies.filter((r) => r.customerId === id).map((r) => ({ key: r.id, at: day(r.received), sort: `${r.received}1`, Icon: MessageSquareText, title: `“${r.text}”`, body: `${r.invoiceIds.join(", ")}. ${r.now.text}`, ref: r.id, chip: <Chip tint={r.now.type === "dispute" ? "problem" : r.now.type === "promise" ? "promised" : r.now.type === "unsure" ? "needs" : "plain"}>{TYPE_NAME[r.now.type]}</Chip> })),
    ...w.payments.filter((p) => p.customerId === id && p.state !== "ignored").map((p) => ({ key: p.id, at: day(p.date), sort: `${p.date}2`, Icon: Landmark, title: `${inr(p.amount)} received`, body: p.narration, ref: p.id, chip: <Chip tint={p.state === "matched" ? "received" : "pencil"}>{p.state === "matched" ? "Matched" : "Waiting"}</Chip> })),
    ...events.filter((e) => !e.undone && e.action.type !== "email" && (("customerId" in e.action && e.action.customerId === id) || ("replyId" in e.action && e.action.replyId && w.reply[e.action.replyId].customerId === id) || (e.action.type === "park" && w.payment[e.action.paymentId].customerId === id) || (e.action.type === "decide" && e.action.contact?.customerId === id) || (e.action.type === "start" && e.action.invoiceIds.some((i) => c.invoiceIds.includes(i)))))
      .map((e) => ({ key: e.id, at: `22 Dec, ${eventTime(e.id)}`, sort: `2026-12-224${e.id.slice(1).padStart(4, "0")}`, Icon: PenLine, title: e.label, body: e.detail })),
  ].sort((a, b) => b.sort.localeCompare(a.sort));
  return (<>
    <PageTitle title={c.name} sub={<>{c.contact}{c.email && <>, <span className="font-medium">{c.email}</span></>}</>}>
      <Button onClick={() => dispatch({ type: "pause", customerId: id, paused: !c.paused }, c.paused ? `Follow-ups for ${c.name} are on again.` : `Follow-ups for ${c.name} are paused.`)}>{c.paused ? "Resume follow-ups" : "Pause follow-ups"}</Button>
      {c.open > 0 && <Button variant="primary" onClick={() => set({ start: { ids: c.list.filter((i) => i.open > 0).map((i) => i.id), from: c.name } })}>Start follow-ups</Button>}
    </PageTitle>
    <section aria-label="Position" className="sheet mb-4 grid items-center gap-x-12 gap-y-6 p-5 sm:p-6 lg:grid-cols-[200px_minmax(0,1fr)]">
      <div><p className="text-muted">Open</p><p className="text-[1.625rem]/8 font-semibold" data-fact="Open"><Money value={c.open} /></p><p className="text-[0.8125rem] text-muted">of {inr(c.invoiced)} invoiced</p>
        {c.advance > 0 && <p className="mt-2 text-muted">Advance held <span className="font-medium text-ink" data-fact="Advance held"><Money value={c.advance} /></span></p>}</div>
      <SplitBar label="Where the invoiced money stands" slices={slices} />
    </section>
    {c.decisions.length > 0 && <section aria-label="Needs you" className="sheet mb-4 overflow-hidden"><ul className="divide-y divide-line">{c.decisions.map((d) => (
      <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 sm:px-6"><span className="min-w-0 flex-1 basis-64"><span className="block font-semibold">{d.what || `Payment of ${inr(d.amount)}`}</span><span className="block text-pencil">{d.reason}</span></span><Button size="sm" onClick={() => openDecision(d.ref)}>Review</Button></li>))}</ul></section>}
    <div className="grid items-start gap-4 wide:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
    <section aria-label="Invoices" className="sheet @container overflow-hidden">
      <h2 className="border-b border-line px-5 py-3.5 text-section font-semibold sm:px-6">Invoices</h2>
      <ul className="divide-y divide-line">{c.list.map((i) => (
        <li key={i.id} id={i.id} className="scroll-mt-24 px-5 py-3 target:bg-needs-bg sm:px-6"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1.5 @3xl:grid-cols-[90px_minmax(0,1fr)_170px_120px_112px]">
          <span className="font-semibold">{i.id}</span>
          <span className="min-w-0 text-muted @max-3xl:order-3 @max-3xl:col-span-2">Due {day(i.dueDate)}{i.open > 0 && `, ${i.days} days late`}<span className="block truncate text-[0.8125rem] text-pencil">{i.chase.why === i.statusText ? "Follow-ups paused" : i.chase.why}{i.tds > 0 && `, with ${inr(i.tds)} TDS`}{i.credit > 0 && `, with a ${inr(i.credit)} credit note`}</span></span>
          <span className="@max-3xl:order-4"><Chip tint={STATUS_TINT[i.status]}>{i.statusText}</Chip></span>
          <span className="text-right">{i.waiting > 0 ? <InkBox inked={false} className="inline-block rounded-control px-2 py-0.5 font-medium">{inr(i.open)}</InkBox> : <span className="font-medium">{inr(i.open)}</span>}<span className="block text-[0.8125rem] text-muted">of {inr(i.amount)}</span></span>
          <span className="text-right @max-3xl:order-5">{i.open > 0 && <Button size="sm" variant="ghost" aria-label={`Follow up on ${i.id}`} onClick={() => set({ start: { ids: [i.id], from: i.id } })}>Follow up</Button>}</span></div></li>))}</ul>
    </section>
    <section aria-label="Timeline" className="sheet px-5 py-4 sm:px-6"><h2 className="mb-3 text-section font-semibold">Timeline</h2>
      <ol>{line.map(({ key, ...x }, n) => <Item key={key} {...x} last={n === line.length - 1} />)}</ol></section></div>
  </>);
}
function Item({ at, Icon, title, body, full, ref: target, chip, last }: { at: string; Icon: typeof Mail; title: string; body?: string; full?: string; ref?: string; chip?: React.ReactNode; last: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="relative flex gap-4 pb-5">{!last && <span aria-hidden className="absolute top-8 bottom-0 left-[15px] w-px bg-line" />}
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-soft text-muted"><Icon size={16} aria-hidden /></span>
      <div className="min-w-0 flex-1 pt-1.5"><div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className="text-[0.8125rem] text-muted">{at}</span>{chip}</div>
        <p className="mt-0.5 max-w-[76ch] break-words">{title}</p>{body && <p className="max-w-[76ch] text-pencil">{body}</p>}
        {full && <><button type="button" aria-expanded={open} className="text-promised hover:underline" onClick={() => setOpen(!open)}>{open ? "Hide email" : "Show email"}</button>{open && <p className="mt-2 max-w-[70ch] animate-pop rounded-table bg-soft px-4 py-3 whitespace-pre-line">{full}</p>}</>}
        {target && <button type="button" className="text-promised hover:underline" onClick={() => openDecision(target)}>Open</button>}</div></li>);
}
