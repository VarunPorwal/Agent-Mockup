"use client";
import { ArrowLeft, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CertaintyLabel, Chip, InkBox, Money, PageTitle } from "@/components/bits";
import { CustomerPicker } from "@/components/customer-picker";
import { HistoryList, LineList, PAY_CHIP } from "@/components/payment-detail";
import { Button, buttonClass, inputClass } from "@/components/ui/button";
import { confirmPayment, unmatch } from "@/lib/actions";
import { cn, day, inr, num, parseAmount } from "@/lib/format";
import { useStore, useWorld } from "@/lib/store";
import { checkSplit, covered, fromLines, toLines, type Split } from "@/lib/split";

function Amount({ value, onChange, label, bad, id }: { value: number; onChange: (n: number) => void; label: string; bad?: boolean; id?: string }) {
  return <span className="relative block"><span aria-hidden className="absolute top-2 left-3 text-muted">₹</span><input id={id} inputMode="numeric" aria-label={label} aria-invalid={bad} placeholder="0" value={value ? num(value) : ""} onChange={(e) => onChange(Math.min(99999999, parseAmount(e.target.value)))} onFocus={(e) => e.target.select()} className={cn(inputClass, "pl-7 text-right font-medium", bad && "border-problem focus:border-problem focus:outline-problem")} /></span>;
}

export function SplitEditor({ id }: { id: string }) {
  const w = useWorld(); const p = w.payment[id]; const router = useRouter(); const pickedCustomer = useStore((s) => s.splitCustomer);
  const [s, setS] = useState<Split>(() => pickedCustomer && (pickedCustomer !== p.note.customerId) ? { customerId: pickedCustomer, alloc: {}, adj: [], advance: 0 } : fromLines(p.note.lines, p.note.customerId));
  const [explain, setExplain] = useState(false);
  const [picking, setPicking] = useState(false);
  const c = s.customerId ? w.customer[s.customerId] : undefined;
  const r = checkSplit(s, p.amount, w);
  const edit = (patch: Partial<Split>) => { setS({ ...s, ...patch }); setExplain(false); };
  const setAlloc = (inv: string, n: number) => edit({ alloc: { ...s.alloc, [inv]: n } });
  const pick = (cid: string) => { edit({ customerId: cid, alloc: {}, adj: [], advance: 0 }); setPicking(false); };
  const addAdj = (kind: "tds" | "credit", invoiceId: string) => {
    const i = w.invoice[invoiceId]; const amount = kind === "tds" ? Math.round(i.amount * 0.02) : Math.max(0, i.open - covered(s, invoiceId));
    // TDS never reaches the bank, so the cash part shrinks to fit.
    const cash = s.alloc[invoiceId] ?? 0;
    edit({ adj: [...s.adj, { id: `n${Date.now()}`, kind, invoiceId, amount }], alloc: { ...s.alloc, [invoiceId]: Math.min(cash, Math.max(0, i.open - amount)) } });
  };
  const save = () => { if (!r.ok || !s.customerId) { setExplain(true); return; } confirmPayment(p, s.customerId, toLines(s)); };

  if (p.state === "matched" || p.state === "ignored") return (<>
    <PageTitle title={p.state === "matched" ? "This payment is matched" : "This isn't a customer payment"} />
    <div className="sheet mx-auto max-w-[560px] p-6">
      <div className="mb-4 flex items-start justify-between gap-4"><div><h2 className="text-section font-semibold">{p.customerId ? w.customer[p.customerId].name : p.note.who}</h2><p className="text-muted">{p.narration}</p></div><Chip tint={PAY_CHIP[p.state][0]}>{PAY_CHIP[p.state][1]}</Chip></div>
      {p.lines.length > 0 && <InkBox inked><LineList lines={p.lines} customerId={p.customerId} total={p.amount} /></InkBox>}
      <div className="mt-5"><HistoryList refId={p.id} /></div>
      <div className="mt-6 flex flex-wrap gap-2"><Link href="/today" className={buttonClass("primary")}>Back to Today</Link><Link href="/payments" className={buttonClass()}>All payments</Link>{p.state === "matched" && <Button variant="ghost" onClick={() => unmatch(p)}>Undo match</Button>}</div>
    </div></>);

  const open = c?.list.filter((i) => i.open > 0) ?? [];
  const paidOff = c?.list.filter((i) => i.open === 0) ?? [];
  return (<>
    <PageTitle title="Split this payment" sub={c ? `Match every rupee to an invoice, or keep it as an advance from ${c.name}.` : "Choose who paid, then match every rupee."}>
      <button type="button" onClick={() => router.back()} className={buttonClass()}><ArrowLeft size={16} aria-hidden />Back</button></PageTitle>
    <div className="grid items-start gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
      <section aria-label="The payment" className="sheet p-6 xl:sticky xl:top-20">
        <div className="mb-3"><CertaintyLabel value={p.note.certainty} /></div>
        <p className="text-muted">Received {day(p.date)}</p><p className="text-key font-semibold">{inr(p.amount)}</p>
        <p className="mt-3 rounded-table bg-soft px-4 py-3 font-medium break-words">{p.narration}</p>{p.ref && <p className="mt-1 text-small text-muted">Reference {p.ref}</p>}
        <p className="mt-4 text-pencil">{p.note.view}</p>
        {p.note.replyIds.map((x) => <blockquote key={x} className="mt-4 border-t border-line pt-4">“{w.reply[x].text}”<footer className="mt-1 text-small text-muted">{w.reply[x].customer}, {day(w.reply[x].received)}</footer></blockquote>)}
      </section>

      <section aria-label="The split" className="sheet overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line px-5 py-5 sm:px-6">
          <div aria-live="polite"><p className="text-muted">Left to match</p><p data-testid="left" className={cn("text-[2rem]/12 font-semibold transition-colors duration-150", r.left === 0 && !Object.keys(r.errors).length ? "text-received" : r.left < 0 ? "text-problem" : "text-ink")}><Money value={r.left} /></p></div>
          <div className="text-right"><p className="text-muted">Paid by</p><p className="font-medium">{c?.name ?? "Not chosen yet"}</p><button type="button" onClick={() => setPicking(!picking)} className="text-promised hover:underline">{c ? "Change" : "Choose customer"}</button></div>
        </div>
        {(picking || !c) && <div className="border-b border-line p-5 sm:px-6"><CustomerPicker onPick={pick} autoFocus={picking} /></div>}

        {c && <>
          <ul className="divide-y divide-line">
            {open.map((i) => {
              const err = r.errors[i.id]; const cov = covered(s, i.id); const adj = s.adj.filter((a) => a.invoiceId === i.id); const full = cov === i.open;
              return (
                <li key={i.id} className="px-5 py-4 sm:px-6">
                  <div className="grid grid-cols-[minmax(0,1fr)_150px] items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto_170px]">
                    <label htmlFor={`a-${i.id}`} className="min-w-0 cursor-text"><span className="font-semibold">{i.id}</span><span className="block text-muted">{inr(i.open)} open, due {day(i.dueDate)}</span></label>
                    <Button size="sm" variant="ghost" className="max-sm:hidden" onClick={() => setAlloc(i.id, full ? 0 : Math.max(0, Math.min(i.open - (cov - (s.alloc[i.id] ?? 0)), (s.alloc[i.id] ?? 0) + Math.max(0, r.left))))}>{full ? "Clear" : "Fill"}</Button>
                    <Amount id={`a-${i.id}`} label={`Amount for ${i.id}`} value={s.alloc[i.id] ?? 0} bad={!!err} onChange={(n) => setAlloc(i.id, n)} />
                  </div>
                  {adj.map((a) => (
                    <div key={a.id} className="mt-2 grid animate-pop grid-cols-[minmax(0,1fr)_150px] items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto_170px]">
                      <span className="text-pencil">{a.kind === "tds" ? "TDS 2%, deducted by the customer" : "Credit note"}</span>
                      <Button size="sm" variant="ghost" className="max-sm:hidden" aria-label={`Remove ${a.kind === "tds" ? "TDS" : "credit note"}`} onClick={() => edit({ adj: s.adj.filter((x) => x.id !== a.id) })}><X size={15} />Remove</Button>
                      <Amount label={`${a.kind === "tds" ? "TDS" : "Credit note"} for ${i.id}`} value={a.amount} bad={!!err} onChange={(n) => edit({ adj: s.adj.map((x) => (x.id === a.id ? { ...x, amount: n } : x)) })} />
                    </div>))}
                  {cov > 0 && !err && <p className={cn("mt-2 text-[0.8125rem]", full ? "text-received" : "text-muted")}>{adj.length > 0 && `${inr(s.alloc[i.id] ?? 0)}${adj.map((a) => ` + ${inr(a.amount)} ${a.kind === "tds" ? "TDS" : "credit note"}`).join("")} = ${inr(cov)}. `}{full ? "Closes this invoice" : `${inr(i.open - cov)} would stay open`}</p>}
                  {err && <p role="alert" className="mt-2 text-problem">{err}</p>}
                  {(cov > 0) && <div className="mt-2 flex gap-1">
                    {!adj.some((a) => a.kind === "tds") && <Button size="sm" variant="ghost" className="-ml-2.5" onClick={() => addAdj("tds", i.id)}><Plus size={14} aria-hidden />TDS 2%</Button>}
                    {!adj.some((a) => a.kind === "credit") && <Button size="sm" variant="ghost" className={adj.some((a) => a.kind === "tds") ? "-ml-2.5" : ""} onClick={() => addAdj("credit", i.id)}><Plus size={14} aria-hidden />Credit note</Button>}
                    {adj.map((a) => <Button key={a.id} size="sm" variant="ghost" className="sm:hidden" onClick={() => edit({ adj: s.adj.filter((x) => x.id !== a.id) })}>Remove {a.kind === "tds" ? "TDS" : "credit"}</Button>)}
                  </div>}
                </li>);
            })}
            {!open.length && <li className="px-6 py-6 text-muted">{c.name} has no open invoices. You can keep the money as an advance.</li>}
            <li className="grid grid-cols-[minmax(0,1fr)_150px] items-center gap-4 bg-soft/60 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto_170px] sm:px-6">
              <label htmlFor="advance" className="cursor-text"><span className="font-semibold">Advance</span><span className="block text-muted">Kept for a future invoice</span></label>
              <Button size="sm" variant="ghost" className="max-sm:hidden" onClick={() => edit({ advance: s.advance ? 0 : Math.max(0, r.left) })}>{s.advance ? "Clear" : "Keep the rest"}</Button>
              <Amount id="advance" label="Advance amount" value={s.advance} onChange={(n) => edit({ advance: n })} />
            </li>
          </ul>
          {paidOff.length > 0 && <p className="border-t border-line px-6 py-3 text-[0.8125rem] text-muted">Already paid: {paidOff.map((i) => i.id).join(", ")}</p>}
        </>}

        <footer className="space-y-3 border-t border-line px-5 py-5 sm:px-6">
          {r.sentence && !Object.keys(r.errors).length && <p data-testid="result" className="text-[0.9375rem]/6">{r.sentence}</p>}
          {explain && !r.ok && (
            <div role="alert" className="flex animate-pop flex-wrap items-center gap-3 rounded-table bg-needs-bg px-4 py-3 text-needs"><p className="min-w-56 flex-1">
              {!c ? "Choose the customer who paid first." : Object.keys(r.errors).length ? `${Object.values(r.errors)[0]} Lower that amount, and I can save this.` : r.left > 0 ? `${inr(r.left)} isn't matched to anything yet.` : `You've matched ${inr(-r.left)} more than the payment. Lower one of the amounts.`}</p>
              {c && r.left > 0 && !Object.keys(r.errors).length && <Button size="sm" onClick={() => edit({ advance: s.advance + r.left })}>Keep {inr(r.left)} as an advance</Button>}</div>)}
          <div className="flex flex-wrap gap-2"><Button variant="primary" className="max-sm:h-11 max-sm:w-full" onClick={save}>Confirm split</Button>{p.note.lines.length > 0 && <Button variant="ghost" onClick={() => { setS(fromLines(p.note.lines, p.note.customerId)); setExplain(false); setPicking(false); }}>Back to my suggestion</Button>}</div>
        </footer>
      </section>
    </div>
  </>);
}
