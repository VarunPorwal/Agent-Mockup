"use client";
import { X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Chip, Empty, PageTitle } from "@/components/bits";
import { BarRows, COLORS } from "@/components/charts";
import { ReplyDetail, TYPE_TINT } from "@/components/reply-detail";
import { TYPE_NAME } from "@/lib/actions";
import { addDays, cn, day, inr, plural, TODAY, weekday } from "@/lib/format";
import { useListKeys } from "@/lib/hooks";
import { useWorld } from "@/lib/store";
import { sum, type ReplyView } from "@/lib/world";

type Tab = "needs" | "promises" | "disputes" | "paid" | "unsure" | "requests" | "all";
const TABS: Tab[] = ["needs", "promises", "disputes", "paid", "unsure", "requests", "all"];
const TILES: [Tab, string, string][] = [["needs", "Needs you", COLORS.wait], ["promises", "Promises", COLORS.promise], ["disputes", "Disputes", COLORS.problem], ["paid", "Already paid", COLORS.in], ["unsure", "Not sure", COLORS.wait], ["requests", "Requests", "#8a938e"], ["all", "All replies", "#8a938e"]];

function PromiseStrip({ onPick }: { onPick: (id: string) => void }) {
  const w = useWorld();
  const dated = w.invoices.filter((i) => i.promise?.date && !i.promise.broken && !i.dispute && i.promise.amount > 0);
  const days = Array.from({ length: 14 }, (_, i) => addDays(TODAY, i)); const end = days[13];
  const on = (d: string) => dated.filter((i) => i.promise!.date === d);
  const later = [...new Set(dated.filter((i) => i.promise!.date! > end).map((i) => i.promise!.date!))].sort();
  const vague = w.invoices.filter((i) => i.promise && !i.promise.date && i.promise.amount > 0 && !i.dispute);
  const max = Math.max(1, ...days.map((d) => sum(on(d), (i) => i.promise!.amount)));
  return (
    <section aria-label="Promised in the next two weeks" className="border-b border-line px-5 py-5">
      <h2 className="font-semibold">Next two weeks</h2>
      <div className="-mx-5 mt-3 overflow-x-auto px-5" data-lenis-prevent-touch><ol className="grid min-w-[820px] grid-cols-14 gap-1">
        {days.map((d) => { const xs = on(d); const t = sum(xs, (i) => i.promise!.amount); return (
          <li key={d}><button type="button" disabled={!t} onClick={() => onPick(xs[0].promise!.replyId)} aria-label={t ? `${day(d)}: ${inr(t)} from ${xs.map((i) => i.customer).join(", ")}` : `${day(d)}: nothing promised`} className={cn("tap flex w-full flex-col rounded-control p-1 text-left disabled:cursor-default", t && "hover:bg-soft")}>
            <span className="flex h-16 items-end">{t > 0 ? <span className="block w-full rounded-t-[4px] grow-y bg-c-promise" style={{ height: `${Math.max(10, (t / max) * 100)}%` }} /> : <span className="block h-px w-full bg-line" />}</span>
            <span className={cn("mt-1 text-small", d === TODAY ? "font-semibold" : "text-muted")}>{d === TODAY ? "Today" : weekday(d)}</span><span className={cn("text-small", t ? "text-ink" : "text-muted")}>{day(d)}</span>
            <span className="mt-0.5 text-small font-medium whitespace-nowrap text-promised">{t ? inr(t) : "\u00a0"}</span></button></li>); })}
      </ol></div>
      <h3 className="mt-4 font-semibold">Later in January</h3>
      <ul className="mt-1.5 grid gap-x-8 sm:grid-cols-2">{later.map((d) => { const xs = on(d); return <li key={d}><button type="button" onClick={() => onPick(xs[0].promise!.replyId)} className="tap -mx-2 flex w-[calc(100%+16px)] gap-3 rounded-control px-2 py-1.5 text-left hover:bg-soft"><span className="w-14 shrink-0 text-muted">{day(d)}</span><span className="min-w-0 flex-1 truncate">{[...new Set(xs.map((i) => i.customer))].join(", ")}</span><span className="font-medium">{inr(sum(xs, (i) => i.promise!.amount))}</span></button></li>; })}
        {vague.map((i) => <li key={i.id}><button type="button" onClick={() => onPick(i.promise!.replyId)} className="tap -mx-2 flex w-[calc(100%+16px)] gap-3 rounded-control px-2 py-1.5 text-left hover:bg-soft"><span className="w-14 shrink-0 text-muted">No date</span><span className="min-w-0 flex-1 truncate">{i.customer}</span><span className="font-medium">{inr(i.promise!.amount)}</span></button></li>)}</ul>
    </section>
  );
}

export function Replies() {
  const w = useWorld(); const q = useSearchParams(); const router = useRouter();
  const urlTab = q.get("tab") as Tab | null; const urlReply = q.get("reply");
  const [tab, setTab] = useState<Tab>(urlTab && TABS.includes(urlTab) ? urlTab : urlReply ? "all" : "needs");
  const [seen, setSeen] = useState(q.toString());
  const [picked, setPicked] = useState<string | null>(urlReply); const [phone, setPhone] = useState(!!urlReply);
  if (seen !== q.toString()) { setSeen(q.toString()); if (urlTab && TABS.includes(urlTab)) setTab(urlTab); else if (urlReply) { setTab("all"); setPicked(urlReply); setPhone(true); } }
  const by = useMemo(() => {
    const newest = [...w.replies].sort((a, b) => b.received.localeCompare(a.received));
    const is = (...t: string[]) => newest.filter((r) => t.includes(r.now.type));
    return { needs: w.decisions.filter((d) => d.kind === "reply").map((d) => w.reply[d.ref]), promises: is("promise"), disputes: is("dispute"), paid: is("paid"), unsure: is("unsure"), requests: is("request", "wrong", "stop"), all: newest };
  }, [w]);
  const later = tab === "needs" ? w.later.map((d) => w.reply[d.ref]) : [];
  const rows = [...by[tab], ...later];
  // Keep a just-settled reply open so its result, and the learning card, stay visible.
  const sel = picked && w.reply[picked] ? picked : rows[0]?.id ?? null;
  const pick = (id: string) => { setPicked(id); setPhone(true); };
  useListKeys({ ids: rows.map((r) => r.id), selected: sel, onSelect: setPicked, onOpen: pick });
  const next = () => { const n = w.decisions.find((d) => d.kind === "reply"); if (n) { setTab("needs"); setPicked(n.ref); } else router.push("/today"); };
  const item = (r: ReplyView) => (
    <li key={r.id} data-row={r.id} data-selected={sel === r.id}><button type="button" onClick={() => pick(r.id)} aria-current={sel === r.id ? "true" : undefined} className={cn("tap edge block w-full px-5 py-3 text-left -outline-offset-2", sel === r.id ? "bg-soft" : "hover:bg-soft")}>
      <span className="flex items-baseline justify-between gap-3"><span className="truncate font-semibold">{r.customer}</span><span className="shrink-0 text-[0.8125rem] text-muted">{day(r.received)}</span></span>
      <span className="mt-0.5 block truncate">“{r.text}”</span>
      <span className="mt-1.5 flex items-center gap-2"><Chip tint={TYPE_TINT[r.now.type]}>{TYPE_NAME[r.now.type]}</Chip><span className="truncate text-[0.8125rem] text-pencil">{r.invoiceIds.join(", ")}: {r.status}</span></span></button></li>
  );
  return (<>
    <PageTitle title="Replies" sub={`I read all ${plural(w.replies.length, "reply", "replies")}. ${by.needs.length ? `${by.needs.length} need you, and ${w.later.length} more can wait.` : "None of them need you right now."}`} />
    <div role="group" aria-label="Filter replies" className="sheet mb-4 flex divide-x divide-line overflow-x-auto [scrollbar-width:none]">{TILES.map(([id, label, color]) => (
      <button key={id} type="button" aria-pressed={tab === id} onClick={() => { setTab(id); setPicked(null); }} className={cn("tap group min-w-[116px] flex-1 px-4 py-3 text-left -outline-offset-2", tab === id ? "bg-ink text-white" : "hover:bg-soft")}>
        <span className="block origin-left text-[1.25rem]/8 font-semibold transition-transform duration-200 ease-out group-hover:scale-110">{by[id].length}</span><span className={cn("block text-[0.8125rem] whitespace-nowrap", tab === id ? "text-white" : "text-muted")}>{label}</span>
        <span aria-hidden className={cn("mt-2.5 block h-1.5 rounded-full", tab === id ? "bg-white/20" : "bg-ink/7")}><span className="grow-x block h-full rounded-full" style={{ width: `${(by[id].length / by.all.length) * 100}%`, background: color }} /></span></button>))}</div>
    <div className="sheet overflow-hidden">
      {tab === "promises" && <PromiseStrip onPick={pick} />}
      {tab === "disputes" && w.totals.disputes.length > 0 && <section aria-label="Disputes by amount" className="grid gap-x-10 gap-y-3 border-b border-line p-5 lg:grid-cols-[240px_minmax(0,1fr)]"><p><strong className="block text-[1.375rem]/9 font-semibold">{inr(w.totals.disputed)}</strong> is disputed across {plural(w.totals.disputes.length, "invoice")}. Chasing is paused on {w.totals.disputes.length === 1 ? "it" : "all of them"}.</p>
        <BarRows label="Disputed amounts" onPick={(id) => pick(w.invoice[id].dispute!.replyId)} rows={[...w.totals.disputes].sort((a, b) => b.open - a.open).map((i) => ({ id: i.id, name: i.dispute!.reason, v: i.open, color: COLORS.problem }))} /></section>}
      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(300px,2fr)_3fr]">
        <div className="lg:max-h-[720px] lg:min-h-[480px] lg:overflow-y-auto lg:overscroll-contain lg:border-r lg:border-line" data-lenis-prevent-wheel>
          {by[tab].length ? <ul className="divide-y divide-line">{by[tab].map(item)}</ul> : <Empty title={tab === "unsure" ? "Nothing I'm unsure about" : "Nothing here"}>{tab === "needs" ? "Every reply is settled." : undefined}</Empty>}
          {later.length > 0 && <><h2 className="border-y border-line bg-soft px-5 py-2.5 font-semibold">Can wait <span className="font-normal text-muted">{later.length}</span></h2><ul className="divide-y divide-line">{later.map(item)}</ul></>}
        </div>
        <div data-lenis-prevent-wheel className={cn("@container pt-6 lg:max-h-[720px] lg:overflow-y-auto lg:overscroll-contain", phone ? "max-lg:fixed max-lg:inset-0 max-lg:z-40 max-lg:animate-sheet max-lg:overflow-y-auto max-lg:bg-surface max-lg:pt-0" : "max-lg:hidden")}>
          <div className="sticky top-0 z-10 flex h-14 items-center justify-between bg-surface pr-4 pl-6 lg:hidden"><span className="text-muted">Reply</span><button type="button" aria-label="Close" onClick={() => setPhone(false)} className="grid size-9 place-items-center rounded-control hover:bg-soft"><X size={18} /></button></div>
          {sel ? <div key={sel} className="animate-fade"><ReplyDetail id={sel} onNext={next} /></div> : <Empty title="Choose a reply to read it" />}
        </div>
      </div>
    </div>
  </>);
}
