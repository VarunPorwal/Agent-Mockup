"use client";
import { toast } from "sonner";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Action, Event, Rule } from "./types";
import { derive, type World } from "./world";

export interface PanelRef { kind: "payment" | "reply"; ref: string; draft?: boolean }
export interface Learning { parent: string; ref: string; title: string; customerId: string; allowAll: boolean; make: (scope: string) => Rule; fallbackEffect: string }

interface State {
  events: Event[]; seq: number;
  panel: PanelRef | null; learning: Learning | null;
  focus: boolean; ask: boolean; shortcuts: boolean; manager: boolean; more: boolean;
  start: { ids: string[]; from: string } | null; splitCustomer: string | null; tour: number | null;
  dispatch: (action: Action, label: string, opts?: { detail?: string; quiet?: boolean; parent?: string }) => string;
  undo: (id?: string) => void; reset: () => void;
  set: (patch: Partial<Pick<State, "panel" | "learning" | "focus" | "ask" | "shortcuts" | "manager" | "more" | "start" | "splitCustomer" | "tour">>) => void;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      events: [], seq: 0, panel: null, learning: null, focus: false, ask: false, shortcuts: false, manager: false, more: false, start: null, splitCustomer: null, tour: null,
      set: (patch) => set(patch),
      dispatch: (action, label, opts = {}) => {
        const id = `e${get().seq + 1}`;
        set((s) => ({ events: [...s.events, { id, action, label, detail: opts.detail, parent: opts.parent }], seq: s.seq + 1 }));
        if (!opts.quiet) toast(label, { id, description: opts.detail, action: { label: "Undo", onClick: () => get().undo(id) } });
        return id;
      },
      undo: (id) => {
        const { events } = get();
        const target = id ? events.find((e) => e.id === id) : [...events].reverse().find((e) => !e.undone);
        if (!target || target.undone) { if (!id) toast("There's nothing to undo."); return; }
        set((s) => ({ events: s.events.map((e) => (e.id === target.id || e.parent === target.id ? { ...e, undone: true } : e)), learning: s.learning?.parent === target.id ? null : s.learning }));
        toast.dismiss(target.id);
        toast(`Undone: ${target.label.replace(/\.$/, "")}.`, { id: "undone" });
      },
      reset: () => {
        toast.dismiss();
        set({ events: [], seq: 0, panel: null, learning: null, focus: false, start: null, splitCustomer: null, tour: null, more: false });
        toast("The demo is back at the start.", { id: "undone" });
      },
    }),
    { name: "procwing-demo", version: 1, skipHydration: true, storage: createJSONStorage(() => sessionStorage), partialize: (s) => ({ events: s.events, seq: s.seq }) },
  ),
);

let cache: { events: Event[]; world: World } | null = null;
export const worldOf = (events: Event[]): World => {
  if (cache?.events !== events) cache = { events, world: derive(events) };
  return cache.world;
};
/** Every screen reads the same derived world, so they can't disagree. */
export const useWorld = () => worldOf(useStore((s) => s.events));
export const getWorld = () => worldOf(useStore.getState().events);
