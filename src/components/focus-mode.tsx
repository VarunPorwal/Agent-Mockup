"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { X } from "lucide-react";
import { Dialog as D } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { runPrimary } from "@/lib/actions";
import { typing } from "@/lib/hooks";
import { useStore, useWorld } from "@/lib/store";
import { calm } from "./bits";
import { PaymentDetail } from "./payment-detail";
import { ReplyDetail } from "./reply-detail";
import { Curves } from "./curves";
import { Button, Kbd } from "./ui/button";

export function FocusMode() {
  const w = useWorld(); const { set, learning } = useStore();
  const [total] = useState(w.decisions.length);
  const [cur, setCur] = useState(w.decisions[0]);
  const card = useRef<HTMLDivElement>(null);
  const settled = !!cur && !w.decisions.some((d) => d.id === cur.id);
  const done = total - w.decisions.length;
  const at = cur ? w.decisions.findIndex((d) => d.id === cur.id) : -1;
  const close = () => set({ focus: false });
  const go = (step: number) => { const n = w.decisions.length; if (n) setCur(w.decisions[(at + step + n) % n]); };

  /* Once settled, let the ink dry, then bring in the next one. */
  useEffect(() => {
    if (!settled || learning) return;
    const t = setTimeout(() => {
      const next = () => setCur(w.decisions[0]);
      if (calm() || !card.current) next(); else gsap.to(card.current, { x: -60, opacity: 0, duration: 0.2, ease: "power2.in", onComplete: next });
    }, 1000);
    return () => clearTimeout(t);
  }, [settled, learning, w.decisions]);

  useGSAP(() => { if (card.current && !calm()) gsap.fromTo(card.current, { x: 70, opacity: 0 }, { x: 0, opacity: 1, duration: 0.32, ease: "power3.out", clearProps: "transform" }); }, { dependencies: [cur?.id] });

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (typing(e) || !cur) return; const k = e.key.toLowerCase();
      if (k === "c" && !settled) runPrimary(cur);
      if (k === "s" || k === "j") go(1);
      if (k === "k") go(-1);
    };
    window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on);
  });

  return (
    <D.Root open onOpenChange={(o) => !o && close()}>
      <D.Portal>
        <D.Content aria-describedby={undefined} onOpenAutoFocus={(e) => { e.preventDefault(); card.current?.focus(); }} onInteractOutside={(e) => e.preventDefault()} className="fixed inset-0 z-50 flex animate-fade flex-col outline-none">
          {/* Same backdrop as Today, so clearing decisions clears this view too. */}
          <div aria-hidden className="absolute inset-0 -z-10 bg-page"><Curves className="absolute inset-0 size-full" /><div className="absolute inset-0 bg-page transition-opacity duration-900" style={{ opacity: Math.min(1, w.decisions.length / 12) * 0.6 }} /></div>
          <div className="glass m-3 flex h-14 items-center gap-4 rounded-glass px-4 sm:px-5">
            <D.Title className="font-semibold">Focus mode</D.Title>
            <div className="h-1.5 max-w-xs flex-1 overflow-hidden rounded-full bg-ink/12" role="progressbar" aria-label="Decisions settled" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}><div className="h-full origin-left bg-side transition-transform duration-450 ease-out" style={{ transform: `scaleX(${total ? Math.max(0, done) / total : 1})` }} /></div>
            <span className="whitespace-nowrap text-muted">{Math.max(0, done)} of {total}<span className="max-sm:hidden"> settled</span></span>
            <button type="button" onClick={close} aria-label="Close focus mode" className="tap ml-auto grid size-9 place-items-center rounded-control text-muted hover:bg-ink/6 hover:text-ink"><X size={18} /></button>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center px-3 pb-3 sm:pb-6">
            {cur ? (
              <div ref={card} tabIndex={-1} className="flex max-h-full w-full max-w-[640px] flex-col overflow-hidden rounded-glass bg-surface shadow-[0_24px_64px_rgba(11,24,18,.22)] outline-none">
                <div key={cur.id} data-lenis-prevent className="@container flex-1 overflow-y-auto overscroll-contain pt-5">
                  {cur.kind === "payment" ? <PaymentDetail id={cur.ref} startDraft={cur.ref === "cheque"} /> : <ReplyDetail id={cur.ref} />}
                </div>
                <div className="flex items-center gap-3 border-t border-line bg-soft px-6 py-3 text-muted max-sm:justify-between">
                  <span className="hidden items-center gap-1.5 sm:flex"><Kbd>C</Kbd> confirm</span><span className="hidden items-center gap-1.5 sm:flex"><Kbd>U</Kbd> undo</span>
                  <Button size="sm" className="sm:ml-auto" onClick={() => go(-1)} disabled={w.decisions.length < 2}>Back</Button><Button size="sm" onClick={() => go(1)} disabled={w.decisions.length < 2}>Skip for now</Button>
                </div>
              </div>
            ) : (
              <div ref={card} tabIndex={-1} className="glass rounded-glass px-10 py-12 text-center outline-none"><h2 className="font-serif text-title font-medium">All clear</h2><p className="mt-2 text-[0.9375rem]/6">Nothing needs you right now.</p><Button variant="primary" className="mt-6" onClick={close}>Back to Today</Button></div>
            )}
          </div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
