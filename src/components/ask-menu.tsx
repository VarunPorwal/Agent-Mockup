"use client";
import { Command } from "cmdk";
import { ArrowLeft, ArrowRight, CornerDownLeft, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog as D } from "radix-ui";
import { useState } from "react";
import { answer, QUESTIONS } from "@/lib/ask";
import { inr } from "@/lib/format";
import { useStore, useWorld } from "@/lib/store";
import { buttonClass, Button } from "./ui/button";

const item = "flex cursor-pointer items-center gap-3 rounded-control px-3 py-2.5 data-[selected=true]:bg-ink/7";
export function AskMenu() {
  const w = useWorld(); const { set } = useStore(); const router = useRouter();
  const [q, setQ] = useState(""); const [asked, setAsked] = useState<string | null>(null);
  const close = () => set({ ask: false });
  const go = (h: string) => { close(); router.push(h); };
  const a = asked ? answer(asked, w) : null;
  const s = q.toLowerCase().trim();
  const questions = QUESTIONS.filter((x) => !s || x.toLowerCase().includes(s));
  const custs = s ? w.customers.filter((c) => `${c.name} ${c.contact}`.toLowerCase().includes(s)).slice(0, 4) : [];
  const invs = s ? w.invoices.filter((i) => i.id.toLowerCase().includes(s) || (/^\d{3}$/.test(s) && i.id.endsWith(s))).slice(0, 4) : [];
  return (
    <D.Root open onOpenChange={(o) => !o && close()}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-60 bg-ink/25" />
        <D.Content aria-describedby={undefined} data-lenis-prevent onEscapeKeyDown={(e) => { if (asked) { e.preventDefault(); setAsked(null); } }}
          className="glass fixed inset-x-3 top-3 z-60 mx-auto flex max-h-[min(640px,calc(100dvh-24px))] max-w-[640px] flex-col overflow-hidden rounded-glass outline-none md:top-[12vh] md:max-h-[74vh]">
          <D.Title className="sr-only">Search or ask</D.Title>
          <Command shouldFilter={false} loop className="flex min-h-0 flex-col">
            <div className="flex h-14 shrink-0 items-center gap-2 border-b border-ink/10 px-4">
              {asked ? <button type="button" aria-label="Back to questions" onClick={() => setAsked(null)} className="tap -ml-1.5 grid size-8 place-items-center rounded-control hover:bg-ink/6"><ArrowLeft size={18} /></button> : <Search size={18} className="text-muted" aria-hidden />}
              <Command.Input autoFocus value={q} onValueChange={(v) => { setQ(v); setAsked(null); }} placeholder="Ask about money, promises, disputes or a customer" className="h-full min-w-0 flex-1 bg-transparent text-[0.9375rem] outline-none placeholder:text-muted" />
            </div>
            {!asked ? (
              <Command.List className="min-h-0 overflow-y-auto overscroll-contain p-2">
                {s && <Command.Item value="ask" className={item} onSelect={() => setAsked(q)}><CornerDownLeft size={16} className="text-muted" aria-hidden /><span className="min-w-0 truncate">Ask “{q}”</span></Command.Item>}
                {custs.length > 0 && <Command.Group heading="Customers" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[0.8125rem] [&_[cmdk-group-heading]]:text-muted">{custs.map((c) => <Command.Item key={c.id} value={c.id} className={item} onSelect={() => go(`/customers/${c.id}`)}><span className="flex-1">{c.name}</span><span className="text-muted">{inr(c.open)} open</span></Command.Item>)}</Command.Group>}
                {invs.length > 0 && <Command.Group heading="Invoices" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[0.8125rem] [&_[cmdk-group-heading]]:text-muted">{invs.map((i) => <Command.Item key={i.id} value={i.id} className={item} onSelect={() => go(`/customers/${i.customerId}#${i.id}`)}><span className="flex-1">{i.id}, {i.customer}</span><span className="text-muted">{i.statusText}</span></Command.Item>)}</Command.Group>}
                {questions.length > 0 && <Command.Group heading="Questions I can answer" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[0.8125rem] [&_[cmdk-group-heading]]:text-muted">{questions.map((x) => <Command.Item key={x} value={x} className={item} onSelect={() => setAsked(x)}><span className="flex-1">{x}</span><ArrowRight size={15} className="text-muted" aria-hidden /></Command.Item>)}</Command.Group>}
              </Command.List>
            ) : a ? (
              <div className="min-h-0 animate-fade overflow-y-auto overscroll-contain p-5" aria-live="polite">
                <p className="text-muted">{a.question}</p>
                <p className="mt-1 text-section font-semibold" data-testid="answer">{a.sentence}</p>
                {a.rows.length > 0 && <ul className="mt-4 divide-y divide-line overflow-hidden rounded-table border border-line bg-surface">{a.rows.map((r, i) => (
                  <li key={i}><Link href={r.href} onClick={close} className="tap flex items-center gap-4 px-4 py-2.5 -outline-offset-2 hover:bg-soft"><span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.label}</span><span className="block truncate text-[0.8125rem] text-muted">{r.sub}</span></span>{r.amount !== undefined && <span className="font-medium">{inr(r.amount)}</span>}</Link></li>))}</ul>}
                {a.note && <p className="mt-3 text-muted">{a.note}</p>}
                {a.action && <div className="mt-4">{a.action.href ? <Link href={a.action.href} onClick={close} className={buttonClass("primary")}>{a.action.label}</Link>
                  : <Button variant="primary" onClick={() => set(a.action!.do === "focus" ? { ask: false, focus: true, panel: null } : { ask: false, manager: true })}>{a.action.label}</Button>}</div>}
              </div>
            ) : (
              <div className="animate-fade overflow-y-auto p-5"><p className="font-semibold">I can&apos;t answer that in this demo. Try one of these.</p>
                <div className="mt-3 flex flex-wrap gap-2">{QUESTIONS.map((x) => <Button key={x} size="sm" onClick={() => { setQ(x); setAsked(x); }}>{x}</Button>)}</div></div>
            )}
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
