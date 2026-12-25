"use client";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { Check } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { runPrimary } from "@/lib/actions";
import { cn, inr } from "@/lib/format";
import { useListKeys } from "@/lib/hooks";
import { useStore, useWorld } from "@/lib/store";
import type { Decision } from "@/lib/world";
import { calm, CertaintyLabel, Chip, Empty } from "./bits";
import { openDecision } from "./panel";
import { Button } from "./ui/button";

gsap.registerPlugin(Flip);
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Settled rows turn to ink, wait a moment, then leave while the others close the gap. */
function useDeparting(items: Decision[], open: Decision[], list: React.RefObject<HTMLUListElement | null>) {
  const [ghosts, setGhosts] = useState<{ d: Decision; at: number }[]>([]);
  const [prev, setPrev] = useState(items);
  const flip = useRef<Flip.FlipState | null>(null);
  if (prev !== items) {
    setPrev(items);
    const gone = prev.map((d, at) => ({ d, at })).filter(({ d }) => !open.some((x) => x.id === d.id));
    setGhosts([...ghosts.filter((g) => !items.some((x) => x.id === g.d.id)), ...gone]);
  }
  useEffect(() => {
    if (!ghosts.length) return;
    const t = setTimeout(() => {
      if (!calm() && list.current) flip.current = Flip.getState(list.current.children);
      setGhosts([]);
    }, 750);
    return () => clearTimeout(t);
  }, [ghosts, list]);
  useIso(() => {
    if (flip.current && !ghosts.length && list.current) { Flip.from(flip.current, { targets: list.current.children, duration: 0.3, ease: "power2.out" }); flip.current = null; }
  }, [ghosts]);
  const rows = items.map((d) => ({ d, leaving: false }));
  [...ghosts].sort((a, b) => a.at - b.at).forEach((g) => { if (!rows.some((r) => r.d.id === g.d.id)) rows.splice(Math.min(g.at, rows.length), 0, { d: g.d, leaving: true }); });
  return rows;
}

export function DecisionList({ limit }: { limit?: number }) {
  const w = useWorld(); const panel = useStore((s) => s.panel); const ref = useRef<HTMLUListElement>(null);
  const shown = useMemo(() => w.decisions.slice(0, limit), [w, limit]);
  const rows = useDeparting(shown, w.decisions, ref);
  const [picked, setPicked] = useState<string | null>(null);
  const live = shown.map((d) => d.ref);
  const sel = panel && live.includes(panel.ref) ? panel.ref : picked && live.includes(picked) ? picked : live[0] ?? null;
  useListKeys({ ids: live, selected: sel, onSelect: (id) => { setPicked(id); if (panel) openDecision(id); }, onOpen: (id) => openDecision(id), onConfirm: (id) => runPrimary(w.decisions.find((d) => d.ref === id)!) });
  if (!rows.length) return <Empty title="All clear. Nothing needs you right now.">I&apos;ll add anything unclear here as new replies and payments come in.</Empty>;
  return (
    <ul ref={ref} className="@container flex flex-1 flex-col divide-y divide-line">
      {rows.map(({ d, leaving }, i) => {
        const on = sel === d.ref && !leaving;
        return (
          <li key={d.id} data-row={d.ref} data-selected={on} className={cn("edge group flex items-center gap-x-3 flex-1 px-5 py-3 transition-colors duration-150 @max-lg:flex-wrap @max-lg:gap-y-2.5", on ? "bg-soft" : "hover:bg-soft/60")}>
            <button type="button" aria-label={`Open ${d.who}${d.what ? `, ${d.what}` : ""}`} onClick={() => { setPicked(d.ref); openDecision(d.ref); }} className="absolute inset-0 -outline-offset-2" />
            {/* Pencil to ink: a dashed number turns into a solid tick. */}
            <span aria-hidden className={cn("pointer-events-none grid size-8 shrink-0 place-items-center rounded-full text-[0.8125rem] font-medium transition-colors duration-200", leaving ? "bg-pine text-white" : "border border-dashed border-pencil-line text-pencil group-hover:border-solid group-hover:border-ink group-hover:bg-ink group-hover:text-white")}>{leaving ? <Check size={16} strokeWidth={2.5} className="animate-pop" /> : i + 1}</span>
            <div className="pointer-events-none min-w-0 flex-1 @max-lg:basis-[calc(100%-44px)]">
              <p className="font-semibold">{d.who}</p>
              <p className="truncate text-[0.8125rem] text-muted">{d.what || `Payment of ${inr(d.amount)}`}</p>
              {on && <p className="mt-0.5 animate-fade text-[0.8125rem] text-pencil">{d.reason}</p>}
            </div>
            <div className="pointer-events-none @max-lg:order-4 @max-lg:mr-auto @max-lg:ml-11">{leaving ? <Chip tint="received">Done</Chip> : <CertaintyLabel value={d.certainty} reply={d.kind === "reply"} />}</div>
            <Button size="sm" variant={on ? "primary" : "secondary"} disabled={leaving} onClick={() => runPrimary(d)} className="relative w-[10.75rem] disabled:opacity-0 @max-lg:order-5 @max-lg:ml-11 @max-lg:h-10 @max-lg:w-[calc(100%-44px)]">{d.action}</Button>
          </li>
        );
      })}
    </ul>
  );
}
