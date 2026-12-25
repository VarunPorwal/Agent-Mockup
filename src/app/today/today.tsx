"use client";
import { ArrowRight, ArrowUp, ArrowUpRight, CheckCheck, CircleAlert, Focus, ListChecks, MessageCircle, Play, TrendingUp, Wallet } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Chip, Money, Reveal } from "@/components/bits";
import { MoneyLine } from "@/components/charts";
import { Collections } from "@/components/collections";
import { Curves } from "@/components/curves";
import { DecisionList } from "@/components/decisions";
import { openDecision } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { answer } from "@/lib/ask";
import { cn, inr, plural } from "@/lib/format";
import { eventTime } from "@/lib/hooks";
import { useStore, useWorld } from "@/lib/store";

export function Today() {
  const w = useWorld(); const set = useStore((s) => s.set);
  const n = w.decisions.length; const t = w.totals;
  const bank = w.payments.filter((p) => p.state !== "ignored");
  const alone = bank.filter((p) => p.state === "matched" && p.by === "agent");
  const asks = w.decisions.map((d) => d.amount); const most = Math.max(1, ...asks);
  const share = t.expected ? Math.round((t.matched / t.expected) * 100) : 0;
  return (
    <div className="pt-6 lg:pt-7">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <Reveal text="Good morning, Meera." className="font-serif text-greeting font-normal tracking-[-0.01em] max-sm:text-[1.75rem]/9" />
          <p className="mt-2 flex items-center gap-3 text-[0.9375rem]/6"><span aria-hidden className="h-0.5 w-8 shrink-0 bg-pine max-sm:hidden" />
            <span>{n ? <><strong className="font-semibold" data-testid="need-count">{plural(n, "thing needs", "things need")} you.</strong> I&apos;ve handled the rest.</> : <strong className="font-semibold">All clear. Nothing needs you right now.</strong>}</span></p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => set({ tour: 0 })}><Play size={15} aria-hidden />Take the tour</Button>
          {n > 0 && <Button variant="primary" onClick={() => set({ focus: true, panel: null })}><Focus size={16} aria-hidden />Start focus mode</Button>}
        </div>
      </div>

      <section aria-label="At a glance" className="mt-6 grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Tile i={0} tint="#3d74b3" Icon={TrendingUp} href="/replies?tab=promises" name="Expected in December" foot="Bank plus promises"><div className="flex items-end gap-4"><Figure><span data-testid="expected"><Money value={t.expected} /></span></Figure><MoneyLine w={w} axis={false} className="mb-1 h-10 min-w-0 flex-1 max-sm:hidden" /></div></Tile>
        <Tile i={1} tint="#2a7d55" Icon={Wallet} href="/payments?tab=matched" name="Matched so far" foot={<Meter share={share / 100}>{share}% of expected</Meter>}><Figure><Money value={t.matched} /></Figure></Tile>
        <Tile i={2} tint="#c9832b" Icon={CircleAlert} onOpen={n > 0 ? () => set({ focus: true, panel: null }) : undefined} name="Needs you" foot={`${inr(t.waiting)} waiting to match`}><div className="flex items-end justify-between gap-4"><Figure>{n}</Figure><Bars values={asks.map((a) => a / most)} color="#dfb06f" title="The amount behind each decision" /></div></Tile>
        <Tile i={3} tint="#5b6472" Icon={CheckCheck} href="/payments?tab=matched" name="Matched without you" foot={<Meter share={bank.length ? alone.length / bank.length : 0}>of {plural(bank.length, "bank payment")}</Meter>}><Figure>{alone.length}</Figure></Tile>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] wide:grid-cols-[minmax(0,2.25fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Priorities />
        <Collections />
        <div className="grid gap-4 lg:col-span-2 lg:grid-cols-2 wide:col-span-1 wide:flex wide:flex-col wide:[&>:last-child]:flex-1"><AskCard /><Promised /></div>
        <Activity />
      </div>
    </div>
  );
}

function Tile({ Icon, name, foot, tint, i, className, children, href, onOpen }: { Icon: typeof Wallet; name: string; tint: string; i: number; href?: string; onOpen?: () => void; foot: React.ReactNode; className?: string; children: React.ReactNode }) {
  const cover = "after:absolute after:inset-0 after:rounded-table"; const opens = href || onOpen;
  return (
    <div style={{ "--tint": tint, "--i": i } as React.CSSProperties} className={cn("sheet wash arrive group relative flex min-w-0 flex-col p-4 md:p-5", opens && "lift", className)}>
      <h2 className="flex items-center gap-2.5 leading-5">
        <span aria-hidden className={cn("tap grid size-8 shrink-0 place-items-center rounded-control bg-[color-mix(in_srgb,var(--tint)_14%,white)] text-[color-mix(in_srgb,var(--tint)_80%,black)] max-sm:hidden", opens && "group-hover:bg-ink group-hover:text-white")}><Icon size={17} /></span>
        {href ? <Link href={href} className={cover}>{name}</Link> : onOpen ? <button type="button" onClick={onOpen} className={cn("text-left", cover)}>{name}</button> : name}
        {opens && <ArrowUpRight size={16} aria-hidden className="ml-auto shrink-0 -translate-x-1 translate-y-1 text-ink opacity-0 transition duration-200 ease-out group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100 max-sm:hidden" />}
      </h2>
      <div className="mt-auto flex min-h-13 flex-col justify-end pb-1">{children}</div><div className="text-[0.8125rem] text-muted">{foot}</div>
    </div>
  );
}
const Meter = ({ share, children }: { share: number; children: React.ReactNode }) => <span className="flex items-center gap-3"><span className="whitespace-nowrap">{children}</span><span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-pine/15 max-sm:hidden"><span className="block h-full origin-left rounded-full bg-pine transition-transform duration-300 ease-out" style={{ transform: `scaleX(${share})` }} /></span></span>;
const Figure = ({ children }: { children: React.ReactNode }) => <p className="text-[clamp(1.25rem,5.4vw,1.625rem)]/8 font-semibold tracking-[-0.015em]">{children}</p>;
const Bars = ({ values, color, title }: { values: number[]; color: string; title: string }) => <span role="img" aria-label={title} title={title} className="mb-1 flex h-10 items-end gap-1 max-sm:hidden">{values.map((v, i) => <span key={i} className="grow-y w-2 rounded-t-[3px] transition-[height] duration-450" style={{ height: `${Math.max(8, v * 100)}%`, background: color, animationDelay: `${i * 15}ms` }} />)}</span>;

function Priorities() {
  const w = useWorld(); const [all, setAll] = useState(false); const n = w.decisions.length;
  return (
    <section aria-labelledby="needs" className="sheet arrive [--i:3] flex flex-col overflow-hidden">
      <div className="flex items-center gap-2 px-5 pt-4 pb-2"><ListChecks size={18} aria-hidden className="text-[#a8660f]" /><h2 id="needs" className="flex-1 text-section font-semibold">Today&apos;s priorities</h2>
        {n > 5 && <Button size="sm" variant="ghost" className="-mr-2" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show top 5" : `View all ${n}`}</Button>}</div>
      <DecisionList limit={all ? undefined : 5} />
      {w.later.length > 0 && <Link href="/replies" className="tap flex items-center gap-1.5 border-t border-line px-5 py-3 text-[0.8125rem] text-muted -outline-offset-2 hover:bg-soft hover:text-ink">{w.later.length} more can wait<ArrowRight size={14} aria-hidden /></Link>}
    </section>
  );
}

const FIRST = "Payments due next week";
function AskCard() {
  const w = useWorld(); const set = useStore((s) => s.set);
  const [text, setText] = useState(""); const [asked, setAsked] = useState(FIRST);
  const a = answer(asked, w);
  return (
    <section aria-labelledby="ask" className="sheet arrive [--i:5] flex flex-col p-5">
      <div className="flex items-center gap-2"><MessageCircle size={17} aria-hidden className="text-pine" /><h2 id="ask" className="flex-1 text-section font-semibold">Ask ProcWing</h2></div>
      <p className="mt-3 ml-auto w-fit max-w-[85%] rounded-table rounded-br-[4px] bg-[#e8f3ec] px-3 py-2">{asked}</p>
      <div key={asked} aria-live="polite" className="mt-3 animate-fade"><p>{a ? a.sentence : "I can't answer that in this demo. Try asking about disputes, promises or a customer."}</p>
        {a && <ul className="mt-2 divide-y divide-line">{a.rows.slice(0, 3).map((r, i) => <li key={i}><Link href={r.href} className="flex items-baseline justify-between gap-3 py-2 hover:underline"><span className="min-w-0">{r.label.replace(/^INV-\d+, /, "")}</span>{r.amount !== undefined && <span className="font-medium">{inr(r.amount)}</span>}</Link></li>)}</ul>}
        {a && a.rows.length > 3 && <button type="button" className="mt-1 text-[0.8125rem] text-muted hover:text-ink hover:underline" onClick={() => set({ ask: true })}>{a.rows.length - 3} more in Ask</button>}</div>
      <form className="mt-4 flex items-center gap-2 rounded-full border border-line bg-surface py-1 pr-1 pl-4 focus-within:border-promised" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { setAsked(text.trim()); setText(""); } }}>
        <input aria-label="Ask a question" placeholder="Ask anything" value={text} onChange={(e) => setText(e.target.value)} className="h-8 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted" />
        <button type="submit" aria-label="Ask" className="tap grid size-8 place-items-center rounded-full bg-ink text-white hover:bg-[#2f333d]"><ArrowUp size={16} /></button></form>
    </section>
  );
}

function Promised() {
  const w = useWorld(); const set = useStore((s) => s.set);
  return (
    <section aria-label="Update for your manager" className="arrive [--i:6] shadow-raised relative flex min-h-40 flex-col justify-between gap-5 overflow-hidden rounded-table night p-5 text-white">
      <Curves className="absolute inset-0 size-full opacity-25" />
      <p className="relative max-w-[17rem] font-serif text-[1.125rem]/7">{inr(w.totals.promised)} more is promised before the month ends.</p>
      <Button className="relative w-fit border-0" onClick={() => set({ manager: true })}>Copy update for manager<ArrowRight size={15} aria-hidden /></Button>
    </section>
  );
}

function Activity() {
  const w = useWorld(); const events = useStore((s) => s.events); const undo = useStore((s) => s.undo);
  const [tab, setTab] = useState<"agent" | "you">("agent");
  const times = ["7:02 AM", "7:02 AM", "7:03 AM"];
  const log = [
    { t: "7:20 AM", text: "Marked a promise as broken", sub: "Annapurna Foods, INV-140", ref: "r38", chip: <Chip tint="problem">Broken</Chip> },
    { t: "7:14 AM", text: "Sent an invoice copy", sub: "Patel Packaging, INV-105", ref: "r6", chip: <Chip tint="promised">Sent</Chip> },
    { t: "7:10 AM", text: `Read ${plural(w.replies.filter((r) => r.received === "2026-12-21").length, "new reply", "new replies")}`, sub: "Two went to your list", ref: "r18", chip: <Chip tint="plain">Read</Chip> },
    ...w.payments.filter((p) => p.date === "2026-12-21").map((p, i) => ({ t: times[i], text: `Matched ${inr(p.amount)}`, sub: p.note.who, ref: p.id, chip: <Chip tint="received">Matched</Chip> })).reverse(),
  ].slice(0, 4);
  const mine = [...events].reverse();
  return (
    <section aria-label="Activity" className="sheet arrive [--i:6] overflow-hidden lg:col-span-2 wide:col-span-3">
      <div className="border-b border-line px-2 pt-1"><Tabs label="Activity" value={tab} onChange={setTab} items={[{ id: "agent", label: "What I did" }, { id: "you", label: "Your decisions", count: mine.filter((e) => !e.undone).length || undefined }]} /></div>
      {tab === "agent" ? (
        <ul className="divide-y divide-line">{log.map((l) => (
          <li key={l.ref}><button type="button" onClick={() => openDecision(l.ref)} className="tap grid w-full grid-cols-[62px_minmax(0,1fr)_auto] items-center gap-x-4 px-5 py-2.5 text-left edge -outline-offset-2 hover:bg-soft sm:grid-cols-[72px_minmax(0,1fr)_minmax(0,1fr)_84px]"><span className="text-muted">{l.t}</span><span className="truncate font-medium">{l.text}</span><span className="truncate text-muted max-sm:order-4 max-sm:col-start-2">{l.sub}</span><span className="justify-self-end">{l.chip}</span></button></li>
        ))}</ul>
      ) : mine.length ? (
        <ul className="max-h-[320px] divide-y divide-line overflow-y-auto" data-lenis-prevent>{mine.map((e) => (
          <li key={e.id} className="flex items-center gap-4 px-5 py-2.5"><span className="w-16 shrink-0 text-muted">{eventTime(e.id)}</span><span className={cn("min-w-0 flex-1", e.undone && "text-muted line-through")}>{e.label}</span>
            {e.undone ? <span className="text-[0.8125rem] text-muted">Undone</span> : <Button size="sm" variant="ghost" aria-label={`Undo: ${e.label}`} onClick={() => undo(e.id)}>Undo</Button>}</li>
        ))}</ul>
      ) : <p className="px-5 py-10 text-center text-muted">Your decisions will show up here, each with its own Undo.</p>}
    </section>
  );
}
