"use client";
import Link from "next/link";
import { useState } from "react";
import { approveEmail, sendDraft, setReading, settle, TYPE_NAME } from "@/lib/actions";
import { cn, day, inr, parseAmount } from "@/lib/format";
import { replyDrafts } from "@/lib/data";
import { useHistory } from "@/lib/hooks";
import { useStore, useWorld } from "@/lib/store";
import type { ReplyType } from "@/lib/types";
import { CertaintyLabel, Chip, EvidenceScope, InkBox, InvoiceLink, Marked } from "./bits";
import { DraftEditor } from "./draft";
import { LearningCard } from "./learning-card";
import { HistoryList } from "./payment-detail";
import { Button, inputClass } from "./ui/button";

export const TYPE_TINT: Record<ReplyType, React.ComponentProps<typeof Chip>["tint"]> = {
  promise: "promised", dispute: "problem", paid: "received", unsure: "needs", request: "needs", ack: "plain", none: "plain", away: "plain", auto: "plain", wrong: "plain", stop: "plain", other: "plain",
};
const CHOICES: [ReplyType, string][] = [["ack", "Just an acknowledgement"], ["promise", "Promise"], ["dispute", "Dispute"], ["paid", "Already paid"], ["other", "Something else"]];

function Change({ id, lead }: { id: string; lead: boolean }) {
  const w = useWorld(); const r = w.reply[id];
  const [form, setForm] = useState<ReplyType | null>(null);
  const open = r.invoiceIds.reduce((a, i) => a + w.invoice[i].open, 0);
  const [date, setDate] = useState("2026-12-31"); const [amount, setAmount] = useState(inr(open)); const [text, setText] = useState("");
  return (
    <section>
      <h3 className="mb-2 font-semibold">{lead ? "What does it mean?" : "Not right? Change it"}</h3>
      <div className="flex flex-wrap gap-2">
        {CHOICES.filter(([t]) => t !== r.now.type).map(([t, name]) => (
          <Button key={t} size="sm" variant={(lead && t === "ack" && !form) || form === t ? "primary" : "secondary"} aria-expanded={["promise", "dispute", "other"].includes(t) ? form === t : undefined}
            onClick={() => (t === "ack" || t === "paid" ? (setForm(null), setReading(id, t)) : setForm(form === t ? null : t))}>{name}</Button>
        ))}
      </div>
      {form && (
        <form className="mt-3 animate-pop rounded-table border border-line p-4" onSubmit={(e) => {
          e.preventDefault();
          if (form === "promise") setReading(id, "promise", { promise: { date, amount: Math.min(open, parseAmount(amount)) || open } });
          else setReading(id, form, { reason: text.trim().replace(/\.$/, "") || (form === "dispute" ? "Reason not given" : "Meera will handle it") });
          setForm(null);
        }}>
          {form === "promise" ? (
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-small text-muted">Pays on<input type="date" required min="2026-12-22" className={cn(inputClass, "mt-1")} value={date} onChange={(e) => setDate(e.target.value)} /></label>
              <label className="block text-small text-muted">Amount<input inputMode="numeric" className={cn(inputClass, "mt-1 text-right")} value={amount} onChange={(e) => setAmount(parseAmount(e.target.value) ? inr(parseAmount(e.target.value)) : "")} /></label>
            </div>
          ) : <label className="block text-small text-muted">{form === "dispute" ? "What do they dispute?" : "What does it mean?"}<input autoFocus className={cn(inputClass, "mt-1")} value={text} onChange={(e) => setText(e.target.value)} placeholder={form === "dispute" ? "For example, damaged goods" : "In your own words"} /></label>}
          <div className="mt-3 flex gap-2"><button type="submit" className="tap h-8 rounded-control bg-side px-3 text-[0.8125rem] font-medium text-white hover:bg-[#23426a]">Save as {TYPE_NAME[form].toLowerCase()}</button><Button size="sm" variant="ghost" onClick={() => setForm(null)}>Cancel</Button></div>
        </form>
      )}
    </section>
  );
}

export function ReplyDetail({ id, onNext }: { id: string; onNext?: () => void }) {
  const w = useWorld(); const r = w.reply[id];
  const { learning, set, undo } = useStore();
  const history = useHistory(id);
  const last = [...history].reverse().find((e) => !e.undone && e.action.type !== "learn");
  const pending = [...w.decisions, ...w.later].find((d) => d.ref === id);
  const paid = r.invoiceIds.every((i) => w.invoice[i].open === 0);
  const seed = replyDrafts[id];
  const kaveri = id === "r3" || id === "r4";
  const showDraft = seed && !paid && !last && (!r.correctedBy);
  return (
    <EvidenceScope>
      <div className="space-y-5 px-6 pt-1 pb-6">
        <div>
          <div className="mb-2 flex flex-wrap gap-2"><Chip tint={TYPE_TINT[r.now.type]}>{TYPE_NAME[r.now.type]}</Chip>{!r.correctedBy && r.now.certainty !== "clear" && <CertaintyLabel value={r.now.certainty} reply />}<span className="self-center text-muted">{r.status}</span></div>
          <h2 className="text-section font-semibold"><Link href={`/customers/${r.customerId}`} className="hover:underline">{r.customer}</Link></h2>
          <ul className="mt-1">{r.invoiceIds.map((i) => { const v = w.invoice[i]; return <li key={i} className="flex gap-2 text-muted"><InvoiceLink id={i} customerId={v.customerId} /><span>{inr(v.amount)}{v.open < v.amount && v.open > 0 && `, ${inr(v.open)} open`}, due {day(v.dueDate)}</span></li>; })}</ul>
        </div>

        {kaveri ? (
          <section>
            <p className="mb-2 font-semibold text-needs">These don&apos;t agree</p>
            <div className="grid gap-3 @lg:grid-cols-2">{["r3", "r4"].map((x) => <blockquote key={x} className="rounded-table bg-soft px-4 py-3"><p>“<Marked text={w.reply[x].text} words={w.reply[x].words} />”</p><footer className="mt-1.5 text-small text-muted">{day(w.reply[x].received)}, read as {TYPE_NAME[w.reply[x].now.type].toLowerCase()}</footer></blockquote>)}</div>
          </section>
        ) : (
          <blockquote className="rounded-table bg-soft px-4 py-3"><p className="text-[0.9375rem]/6">“<Marked text={r.text} words={r.words} />”</p><footer className="mt-2 text-small text-muted">{w.customer[r.customerId].contact}, {day(r.received)}</footer></blockquote>
        )}

        {learning?.ref === id && <LearningCard />}

        <section><h3 className="mb-1.5 font-semibold">{r.correctedBy === "meera" ? "What you decided" : r.correctedBy === "rule" ? "Settled by your rule" : "How I read it"}</h3>
          <InkBox inked={!!r.correctedBy || !!last} className="px-4 py-3"><p>{kaveri ? w.reply.r4.now.text : r.now.text}</p></InkBox>
          {r.correctedBy === "rule" && <p className="mt-2 text-muted">You taught me this today. <Link href="/learned" className="text-promised hover:underline">See the rule</Link></p>}
        </section>

        {r.now.type === "dispute" && (
          <dl className="grid grid-cols-[88px_1fr] gap-x-3 gap-y-1.5"><dt className="text-muted">Reason</dt><dd>{r.now.reason}</dd>{r.now.wants && <><dt className="text-muted">They want</dt><dd>{r.now.wants}</dd></>}<dt className="text-muted">Chasing</dt><dd>Paused until this is settled</dd></dl>
        )}

        {id === "r15" && !last && (
          <section className="rounded-table border border-line p-4">
            <h3 className="font-semibold">Send Sai Krishna&apos;s emails here from now on?</h3>
            <p className="mt-1 font-medium break-all">payables@saikrishnatex.example.com</p>
            <p className="mt-1 text-muted">I never change where emails go on my own. A new address can be a scam, so call Lakshmi Reddy if you&apos;re not expecting it.</p>
            <div className="mt-3 flex flex-wrap gap-2"><Button variant="primary" onClick={approveEmail}>Approve new email</Button><Button onClick={() => settle("r15", "Kept the old email address for Sai Krishna Textiles.")}>Keep the old one</Button></div>
          </section>
        )}

        {showDraft && <DraftEditor key={id} seed={seed} customerId={r.customerId} onSend={(d) => sendDraft(d, { customerId: r.customerId, replyId: id })}
          extra={id === "r38" ? <Button variant="ghost" onClick={() => set({ start: { ids: ["INV-140"], from: "INV-140" } })}>Restart follow-ups</Button>
            : pending && !pending.urgent && r.now.type !== "dispute" ? <Button variant="ghost" onClick={() => settle(id, `${r.customer}: nothing more to do.`)}>{id === "r22" || id === "r40" ? "Just keep it stopped" : id === "r25" ? "Don't extend" : "No reply needed"}</Button> : undefined} />}

        {last && learning?.ref !== id && (
          <div className="flex flex-wrap items-center gap-2 rounded-table bg-received-bg px-4 py-3"><p className="min-w-40 flex-1 text-received">{last.label}</p>
            {onNext && w.decisions.length > 0 && <Button size="sm" variant="primary" onClick={onNext}>Next decision</Button>}<Button size="sm" onClick={() => undo(last.id)}>Undo</Button></div>
        )}
        {!paid && <Change key={`${id}-${r.now.type}`} id={id} lead={r.now.type === "unsure"} />}
        <HistoryList refId={id} />
      </div>
    </EvidenceScope>
  );
}
