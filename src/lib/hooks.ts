"use client";
import { useEffect, useRef } from "react";
import { useStore } from "./store";
import type { Event } from "./types";

export const typing = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t?.closest("input, textarea, select, [contenteditable=true]") || e.metaKey || e.ctrlKey || e.altKey;
};
export const modalOpen = () => !!document.querySelector('[role="dialog"]');

/** J/K move, Enter opens, C confirms. */
export function useListKeys(o: { ids: string[]; selected: string | null; onSelect: (id: string) => void; onOpen: (id: string) => void; onConfirm?: (id: string) => void }) {
  const ref = useRef(o);
  useEffect(() => { ref.current = o; });
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (typing(e) || modalOpen()) return;
      const { ids, selected, onSelect, onOpen, onConfirm } = ref.current;
      const k = e.key.toLowerCase(); const i = selected ? ids.indexOf(selected) : -1;
      if (k === "j" || k === "k") {
        const n = ids[Math.max(0, Math.min(ids.length - 1, i < 0 ? 0 : i + (k === "j" ? 1 : -1)))];
        if (n) { e.preventDefault(); onSelect(n); document.querySelector(`[data-row="${CSS.escape(n)}"]`)?.scrollIntoView({ block: "nearest" }); }
      } else if (k === "enter" && selected && !(e.target as HTMLElement).closest("button, a")) { e.preventDefault(); onOpen(selected); }
      else if (k === "c" && selected && onConfirm) { e.preventDefault(); onConfirm(selected); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
}
export const touches = (e: Event, ref: string) => {
  const a = e.action;
  return ("paymentId" in a && a.paymentId === ref) || ("replyId" in a && a.replyId === ref) || (a.type === "decide" && a.decisionId.endsWith(`:${ref}`)) || (a.type === "learn" && (a.rule.sourceReplyId === ref || a.rule.sourcePaymentId === ref));
};
export const useHistory = (ref: string) => useStore((s) => s.events).filter((e) => touches(e, ref));
/** Meera's clock moves one minute for each decision. */
export const eventTime = (id: string) => { const m = 10 + Number(id.slice(1)); return `${9 + Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")} AM`; };
