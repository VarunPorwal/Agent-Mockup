"use client";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ChevronRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { runPrimary } from "@/lib/actions";
import { cn, inr } from "@/lib/format";
import { useListKeys } from "@/lib/hooks";
import { useStore, useWorld } from "@/lib/store";
import type { Decision } from "@/lib/world";
import { calm, CertaintyLabel, Chip, Empty, InkBox } from "./bits";
import { openDecision } from "./panel";
import { Button } from "./ui/button";

gsap.registerPlugin(Flip);
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Settled rows turn to ink, wait a moment, then leave while the others close the gap. */
function useDeparting(items: Decision[], list: React.RefObject<HTMLUListElement | null>) {
  const [ghosts, setGhosts] = useState<{ d: Decision; at: number }[]>([]);
  const [prev, setPrev] = useState(items);
  const flip = useRef<Flip.FlipState | null>(null);
  if (prev !== items) {
    setPrev(items);
    const gone = prev.map((d, at) => ({ d, at })).filter(({ d }) => !items.some((x) => x.id === d.id));
    setGhosts([...ghosts.filter((g) => !items.some((x) => x.id === g.d.id)), ...gone]);
  }
  useEffect(() => {
    if (!ghosts.length) return;
    const t = setTimeout(() => {
      if (!calm() && list.current) flip.current = Flip.getState(list.current.children);
      setGhosts([]);
    }, 950);
    return () => clearTimeout(t);
  }, [ghosts, list]);
  useIso(() => {
    if (flip.current && !ghosts.length && list.current) { Flip.from(flip.current, { targets: list.current.children, duration: 0.3, ease: "power2.out" }); flip.current = null; }
  }, [ghosts]);
  const rows = items.map((d) => ({ d, leaving: false }));
  [...ghosts].sort((a, b) => a.at - b.at).forEach((g) => { if (!rows.some((r) => r.d.id === g.d.id)) rows.splice(Math.min(g.at, rows.length), 0, { d: g.d, leaving: true }); });
  return rows;
}

export function DecisionList() {
  const w = useWorld(); const panel = useStore((s) => s.panel); const ref = useRef<HTMLUListElement>(null);
  const rows = useDeparting(w.decisions, ref);
  const [picked, setPicked] = useState<string | null>(null);
  const live = w.decisions.map((d) => d.ref);
  const sel = panel && live.includes(panel.ref) ? panel.ref : picked && live.includes(picked) ? picked : live[0] ?? null;
  useListKeys({ ids: live, selected: sel, onSelect: (id) => { setPicked(id); if (panel) openDecision(id); }, onOpen: (id) => openDecision(id), onConfirm: (id) => runPrimary(w.decisions.find((d) => d.ref === id)!) });
  if (!rows.length) return <Empty title="All clear. Nothing needs you right now.">I&apos;ll add anything unclear here as new replies and payments come in.</Empty>;
  return (
    <ul ref={ref} className="@container divide-y divide-line">
      {rows.map(({ d, leaving }) => {
        const on = sel === d.ref && !leaving;
        return (
          <li key={d.id} data-row={d.ref} data-selected={on} className={cn("relative flex items-center gap-x-3 px-5 py-2.5 transition-colors duration-150 @max-xl:flex-wrap @max-xl:py-3", on ? "bg-[#f1f5f8]" : "bg-white hover:bg-page")}>
            <button type="button" aria-label={`Open ${d.who}${d.what ? `, ${d.what}` : ""}`} onClick={() => { setPicked(d.ref); openDecision(d.ref); }} className="absolute inset-0 -outline-offset-2" />
            <div className="pointer-events-none min-w-0 flex-1">
              <p className="flex min-w-0 items-center gap-2 @max-xl:flex-wrap"><span className="min-w-0 truncate"><span className="font-semibold">{d.who}</span>{d.what && <span className="ml-1.5 text-muted">{d.what}</span>}</span>{leaving ? <Chip tint="received">Done</Chip> : <CertaintyLabel value={d.certainty} reply={d.kind === "reply"} />}</p>
              <p className="mt-0.5 truncate text-pencil @max-xl:whitespace-normal">{d.reason}</p>
            </div>
            <div className="pointer-events-none w-[106px] text-right font-medium @max-xl:w-auto @max-xl:self-start">
              {d.kind === "payment" ? <InkBox inked={leaving} className="inline-block rounded-control px-2 py-1">{inr(d.amount)}</InkBox> : <span className="px-2">{inr(d.amount)}</span>}
            </div>
            <Button size="sm" variant={on ? "primary" : "secondary"} disabled={leaving} onClick={() => runPrimary(d)} className="relative w-[164px] disabled:opacity-0 @max-xl:mt-3 @max-xl:h-10 @max-xl:w-full">{d.action}</Button>
          </li>
        );
      })}
    </ul>
  );
}

export function LaterList() {
  const w = useWorld();
  const [open, setOpen] = useState(false);
  if (!w.later.length) return null;
  return (
    <section className="sheet mt-4 overflow-hidden">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="tap flex w-full items-center gap-2 px-5 py-3.5 text-left -outline-offset-2 hover:bg-page"><ChevronRight size={16} aria-hidden className={cn("transition-transform duration-150", open && "rotate-90")} /><span className="font-semibold">{w.later.length} more can wait</span><span className="truncate text-muted">Disputes and requests, with replies drafted</span></button>
      {open && <ul className="animate-fade divide-y divide-line border-t border-line">{w.later.map((d) => (
        <li key={d.id}><button type="button" onClick={() => openDecision(d.ref)} className="tap flex w-full items-center gap-4 px-5 py-3 text-left -outline-offset-2 hover:bg-page"><span className="min-w-0 flex-1"><span className="block truncate"><span className="font-medium">{d.who}</span><span className="text-muted">  {d.what}</span></span><span className="block truncate text-pencil">{d.reason}</span></span><span className="font-medium">{inr(d.amount)}</span></button></li>
      ))}</ul>}
    </section>
  );
}
