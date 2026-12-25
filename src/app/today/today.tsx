"use client";
import { Focus, Play } from "lucide-react";
import { useState } from "react";
import { Money, Reveal } from "@/components/bits";
import { Collections } from "@/components/collections";
import { DecisionList, LaterList } from "@/components/decisions";
import { openDecision } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { cn, inr, plural } from "@/lib/format";
import { eventTime } from "@/lib/hooks";
import { useStore, useWorld } from "@/lib/store";
import { sum } from "@/lib/world";

export function Today() {
  const w = useWorld(); const set = useStore((s) => s.set);
  const n = w.decisions.length;
  const fresh = w.payments.filter((p) => p.date === "2026-12-21" && p.state === "matched" && p.by === "agent");
  return (
    <div className="pt-4 lg:pt-7">
      <div className="glass @container rounded-glass p-5 md:p-7"><div className="grid gap-x-12 gap-y-6 @4xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex flex-col">
          <Reveal text="Good morning, Meera" className="font-serif text-greeting font-medium max-sm:text-[30px]/9" />
          <p className="mt-2 max-w-md text-[16px]/6">
            {n ? <><strong className="font-semibold" data-testid="need-count">{plural(n, "thing needs", "things need")} you.</strong> </> : <strong className="font-semibold">All clear. Nothing needs you right now. </strong>}
            {fresh.length > 0 && <>While you were away I matched <Money value={sum(fresh, (p) => p.amount)} />.</>}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {n > 0 && <Button onClick={() => set({ focus: true, panel: null })}><Focus size={16} aria-hidden />Start focus mode</Button>}
            <Button variant="ghost" onClick={() => set({ tour: 0 })}><Play size={15} aria-hidden />Take the 5-step tour</Button>
          </div>
        </div>
        <Collections />
      </div></div>

      <div className="mt-5 grid items-start gap-5 wide:grid-cols-[minmax(0,1fr)_376px]">
        <div className="min-w-0">
          <section aria-labelledby="needs" className="sheet overflow-hidden">
            <h2 id="needs" className="border-b border-line px-5 py-3.5 text-section font-semibold">Needs you now{n > 0 && <span className="ml-2 font-normal text-muted">{n}</span>}</h2>
            <DecisionList />
          </section>
          <LaterList />
        </div>
        <Activity />
      </div>
    </div>
  );
}

function Activity() {
  const w = useWorld(); const events = useStore((s) => s.events); const { set, undo } = useStore();
  const [tab, setTab] = useState<"agent" | "you">("agent");
  const last = w.payments.filter((p) => p.date === "2026-12-21");
  const times = ["7:02 AM", "7:02 AM", "7:03 AM"];
  const log = [
    ...last.map((p, i) => ({ t: times[i], text: `Matched ${inr(p.amount)} from ${p.note.who}`, sub: p.note.reason, ref: p.id })),
    { t: "7:10 AM", text: `Read ${plural(w.replies.filter((r) => r.received === "2026-12-21").length, "new reply", "new replies")}`, sub: "Two I wasn't sure about are in your list", ref: "r18" },
    { t: "7:14 AM", text: "Sent Patel Packaging a copy of INV-105", sub: "They couldn't find it in their system", ref: "r6" },
    { t: "7:20 AM", text: "Marked INV-140 as a broken promise", sub: "Nothing from Annapurna Foods by 21 Dec", ref: "r38" },
  ];
  const mine = [...events].reverse();
  return (
    <section aria-label="Activity" className="sheet overflow-hidden">
      <div className="border-b border-line px-2"><Tabs label="Activity" value={tab} onChange={setTab} items={[{ id: "agent", label: "What I did" }, { id: "you", label: "Your decisions", count: mine.filter((e) => !e.undone).length || undefined }]} /></div>
      {tab === "agent" ? (
        <ul className="py-2">{log.map((l) => (
          <li key={l.text}><button type="button" onClick={() => openDecision(l.ref)} className="tap flex w-full gap-3 px-5 py-2 text-left -outline-offset-2 hover:bg-page"><span className="w-14 shrink-0 text-[13px] text-muted">{l.t}</span><span className="min-w-0"><span className="block">{l.text}</span><span className="block text-[13px] text-pencil">{l.sub}</span></span></button></li>
        ))}</ul>
      ) : mine.length ? (
        <ul className="max-h-[420px] overflow-y-auto py-2" data-lenis-prevent>{mine.map((e) => (
          <li key={e.id} className="flex items-start gap-3 px-5 py-2"><span className="w-14 shrink-0 text-[13px] text-muted">{eventTime(e.id)}</span><span className="min-w-0 flex-1"><span className={cn("block", e.undone && "text-muted line-through")}>{e.label}</span><span className="block text-[13px] text-pencil">{e.undone ? "Undone" : e.detail}</span></span>
            {!e.undone && <Button size="sm" variant="ghost" className="-mt-1" aria-label={`Undo: ${e.label}`} onClick={() => undo(e.id)}>Undo</Button>}</li>
        ))}</ul>
      ) : <p className="px-5 py-10 text-center text-muted">Your decisions will show up here, each with its own Undo.</p>}
      <div className="border-t border-line px-5 py-4"><p className="mb-2.5 text-muted">Your manager wants to know how much we&apos;ll collect?</p><Button className="w-full" onClick={() => set({ manager: true })}>Copy update for manager</Button></div>
    </section>
  );
}
