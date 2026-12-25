"use client";
import { Check, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { askDraft, confirmPayment, park, sendDraft, unmatch } from "@/lib/actions";
import { cn, day, inr } from "@/lib/format";
import { eventTime, useHistory } from "@/lib/hooks";
import { useStore, useWorld } from "@/lib/store";
import type { Fact, Line } from "@/lib/types";
import type { PaymentView } from "@/lib/world";
import { CertaintyLabel, Chip, EvidenceScope, InkBox, InvoiceLink, Marked, Money, useEvidence } from "./bits";
import { CustomerPicker } from "./customer-picker";
import { DraftEditor } from "./draft";
import { LearningCard } from "./learning-card";
import { Button } from "./ui/button";

export const PAY_CHIP = { matched: ["received", "Matched"], asked: ["promised", "Asked, waiting for reply"], unassigned: ["pencil", "Unassigned"], ignored: ["plain", "Ignored"], waiting: ["pencil", "Waiting"] } as const;

export function Facts({ facts }: { facts: Fact[] }) {
  const { words, set } = useEvidence();
  return (
    <ul className="space-y-0.5">
      {facts.map((f) => {
        const src = f.reply?.words ?? f.bank; const linked = !!src;
        const body = <>{f.ok ? <Check size={16} className="mt-0.5 shrink-0 text-received" aria-label="Agrees" /> : <TriangleAlert size={16} className="mt-0.5 shrink-0 text-needs" aria-label="Doesn't agree" />}
          <span className={cn(linked && "underline decoration-pencil-line/50 decoration-dotted underline-offset-4")}>{f.text}</span></>;
        const cls = "-mx-2 flex w-[calc(100%+16px)] items-start gap-2 rounded-control px-2 py-1 text-left";
        return <li key={f.text}>{linked
          ? <button type="button" className={cn(cls, "tap", words === src && "bg-needs-bg")} onMouseEnter={() => set(src)} onMouseLeave={() => set(null)} onFocus={() => set(src)} onBlur={() => set(null)} onClick={() => set(src)}>{body}</button>
          : <span className={cls}>{body}</span>}</li>;
      })}
    </ul>
  );
}

export function LineList({ lines, customerId, total }: { lines: Line[]; customerId?: string; total: number }) {
  const w = useWorld();
  return (
    <div className="px-4 py-3">
      {lines.map((l, i) => (
        <div key={i} className="flex items-baseline justify-between gap-4 py-0.5">
          <span>{l.kind === "invoice" ? <><InvoiceLink id={l.invoiceId} customerId={w.invoice[l.invoiceId].customerId} className="text-inherit" />{l.amount < w.invoice[l.invoiceId].amount && !lines.some((x) => x !== l && x.kind !== "advance" && x.invoiceId === l.invoiceId) && ", part payment"}</>
            : l.kind === "tds" ? `TDS deducted on ${l.invoiceId}` : l.kind === "credit" ? `Credit note on ${l.invoiceId}` : "Kept as an advance"}</span>
          <span className="font-medium">{l.kind === "tds" || l.kind === "credit" ? "+ " : ""}{inr(l.amount)}</span>
        </div>
      ))}
      <div className="mt-2 flex justify-between border-t border-current/20 pt-2 text-[0.8125rem]"><span>{customerId ? w.customer[customerId].name : "In the bank"}</span><span>{inr(total)} received</span></div>
    </div>
  );
}

const H = ({ children }: { children: React.ReactNode }) => <h3 className="mb-1.5 font-semibold">{children}</h3>;

export function HistoryList({ refId }: { refId: string }) {
  const events = useHistory(refId);
  if (!events.length) return null;
  return (
    <section><H>History</H>
      <ul className="space-y-1.5 text-muted">{events.map((e) => (
        <li key={e.id} className="flex gap-3"><span className="w-15 shrink-0">{eventTime(e.id)}</span><span className={cn(e.undone && "line-through")}>{e.detail && /Agent|Meera/.test(e.detail) ? e.detail : e.label}</span>{e.undone && <span>Undone</span>}</li>
      ))}</ul>
    </section>
  );
}

export function PaymentDetail({ id, startDraft, footerClass, onNext }: { id: string; startDraft?: boolean; footerClass?: string; onNext?: () => void }) {
  const w = useWorld(); const p = w.payment[id]; const router = useRouter();
  const { learning, set } = useStore();
  const [mode, setMode] = useState<"view" | "ask" | "choose">(startDraft ? "ask" : "view");
  const n = p.note; const done = p.state !== "waiting";
  const split = (customerId?: string) => { set({ splitCustomer: customerId ?? null, panel: null, focus: false }); router.push(`/payments/${p.id}/split`); };
  const draft = askDraft(p);
  const chip = PAY_CHIP[p.state];

  return (
    <EvidenceScope>
      <div className="space-y-5 px-6 pt-1 pb-6">
        <div>
          <div className="mb-2">{p.state === "waiting" ? <CertaintyLabel value={n.certainty} /> : <Chip tint={chip[0]}>{chip[1]}</Chip>}</div>
          <h2 className="text-section font-semibold">{p.state === "matched" && p.customerId ? w.customer[p.customerId].name : n.who}</h2>
          <Money value={p.amount} className="text-key font-semibold" />
        </div>
        <section><H>Bank line, {day(p.date)}</H>
          <p className="rounded-table bg-soft px-4 py-3 font-medium break-words"><Marked text={p.narration} /></p>
          {p.ref && <p className="mt-1 text-small text-muted">Reference {p.ref}</p>}
        </section>

        {learning?.ref === p.id && <LearningCard />}

        {(p.state === "waiting" || p.state === "matched") && p.lines.length > 0 && (
          <section><H>{p.state === "matched" ? "Matched to" : "I think it pays"}</H>
            <InkBox inked={p.state === "matched"}><LineList lines={p.lines} customerId={p.customerId} total={p.amount} /></InkBox>
          </section>
        )}
        {p.state === "waiting" && <p className="text-pencil">{n.view}</p>}
        {p.state === "asked" && <p className="text-pencil">You&apos;ve asked the customer. This stays in the bank total, unmatched, until they reply.</p>}
        {p.state === "unassigned" && <p className="text-pencil">This stays in the bank total until you know who paid.</p>}

        <section><H>{n.facts.every((f) => f.ok) ? "Why this fits" : n.facts.some((f) => f.ok) ? "What fits, and what doesn't" : "What I checked"}</H><Facts facts={n.facts} /></section>

        {n.replyIds.length > 0 && <section><H>What they said</H>
          {n.replyIds.map((r) => { const v = w.reply[r]; return <blockquote key={r} className="mb-2 rounded-table bg-soft px-4 py-3"><p>“<Marked text={v.text} />”</p><footer className="mt-1.5 text-small text-muted">{v.customer}, {day(v.received)}</footer></blockquote>; })}
        </section>}

        {p.state === "waiting" && n.others.length > 0 && mode === "view" && <section><H>It could also be</H>
          <ul className="-mx-2">{n.others.map((o) => <li key={o.text}><button type="button" onClick={() => (o.customerId ? split(o.customerId) : setMode("choose"))} className="tap w-full rounded-control px-2 py-1.5 text-left text-promised hover:bg-soft">{o.text}</button></li>)}</ul></section>}

        {p.state === "waiting" && (mode === "choose" || (n.action.kind === "find" && mode === "view")) && <section><H>Who paid this?</H>
          <CustomerPicker autoFocus={mode === "choose"} onPick={split} first={n.others.flatMap((o) => (o.customerId ? [o.customerId] : []))} /></section>}
        {p.state === "waiting" && mode === "ask" && draft.customerId && <DraftEditor seed={draft} customerId={draft.customerId} onSend={(d) => { sendDraft(d, { customerId: draft.customerId!, paymentId: p.id }); setMode("view"); }} />}
        <HistoryList refId={p.id} />
      </div>

      <footer className={cn("sticky bottom-0 flex flex-wrap gap-2 border-t border-line bg-surface px-6 py-4", footerClass)}>
        {p.state === "waiting" ? <>
          {n.action.kind === "confirm" && p.customerId && <Button variant="primary" onClick={() => confirmPayment(p, p.customerId!, p.lines)}>{n.action.label}</Button>}
          {n.action.kind === "ask" && mode !== "ask" && <Button variant="primary" onClick={() => setMode("ask")}>{n.action.label}</Button>}
          {n.action.kind === "find" ? <><Button onClick={() => park(p, "unassigned")}>Keep as unassigned</Button><Button onClick={() => park(p, "ignored")}>Not a customer payment</Button></> : <>
            <Button onClick={() => split()}>Split it myself</Button>
            {mode === "view" ? <Button variant="ghost" onClick={() => setMode("choose")}>Choose something else</Button> : <Button variant="ghost" onClick={() => setMode("view")}>Back</Button>}
            {n.action.kind === "confirm" && mode === "view" && <Button variant="ghost" onClick={() => setMode("ask")}>Ask customer</Button>}
          </>}
        </> : <DoneActions p={p} onNext={onNext} split={split} />}
        {done && p.state !== "matched" && p.state !== "ignored" && <Button onClick={() => split(p.customerId ?? draft.customerId)}>Match it now</Button>}
      </footer>
    </EvidenceScope>
  );
}
function DoneActions({ p, onNext, split }: { p: PaymentView; onNext?: () => void; split: () => void }) {
  const w = useWorld(); const undo = useStore((s) => s.undo);
  return <>
    {p.by === "meera" && onNext && w.decisions.length > 0 && <Button variant="primary" onClick={onNext}>Next decision</Button>}
    {p.state === "matched" && p.by === "agent" && <Button onClick={() => { unmatch(p); split(); }}>This isn&apos;t right</Button>}
    {p.by === "meera" && p.eventId && <Button onClick={() => undo(p.eventId)}>Undo</Button>}
    {p.state === "ignored" && p.by === "agent" && <span className="text-muted">Ignored by the rule “Bank interest is not a customer payment”.</span>}
  </>;
}
