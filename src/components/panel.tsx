"use client";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { getWorld, useStore } from "@/lib/store";
import { PaymentDetail } from "./payment-detail";
import { ReplyDetail } from "./reply-detail";

export const openDecision = (ref: string, draft?: boolean) => {
  const d = [...getWorld().decisions, ...getWorld().later].find((x) => x.ref === ref);
  useStore.getState().set({ panel: { kind: d?.kind ?? (getWorld().payment[ref] ? "payment" : "reply"), ref, draft } });
};
export const nextDecision = () => { const n = getWorld().decisions[0]; useStore.getState().set({ learning: null, panel: n ? { kind: n.kind, ref: n.ref } : null }); };

export function EvidencePanel() {
  const panel = useStore((s) => s.panel); const set = useStore((s) => s.set);
  const body = useRef<HTMLDivElement>(null);
  const key = panel ? `${panel.kind}:${panel.ref}` : "";
  useEffect(() => { body.current?.scrollTo(0, 0); }, [key]);
  if (!panel) return null;
  return (
    <aside aria-label="Evidence" className="fixed inset-y-0 right-0 z-40 flex w-full animate-panel flex-col bg-surface shadow-panel max-md:animate-sheet md:w-[420px]">
      <div className="flex h-14 shrink-0 items-center justify-between pr-4 pl-6"><p className="text-muted">{panel.kind === "payment" ? "Payment" : "Reply"}</p>
        <button type="button" aria-label="Close" onClick={() => set({ panel: null })} className="tap grid size-9 place-items-center rounded-control text-muted hover:bg-soft hover:text-ink"><X size={18} /></button></div>
      <div ref={body} data-lenis-prevent className="@container flex-1 overflow-y-auto overscroll-contain">
        <div key={key} className="flex min-h-full animate-fade flex-col [&>footer]:mt-auto">
          {panel.kind === "payment" ? <PaymentDetail id={panel.ref} startDraft={panel.draft} onNext={nextDecision} footerClass="pb-[max(16px,env(safe-area-inset-bottom))]" /> : <ReplyDetail id={panel.ref} onNext={nextDecision} />}
        </div>
      </div>
    </aside>
  );
}
