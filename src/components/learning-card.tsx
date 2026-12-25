"use client";
import { customerById } from "@/lib/data";
import { ruleEffect, saveRule } from "@/lib/actions";
import { cn } from "@/lib/format";
import { useStore } from "@/lib/store";

export function LearningCard({ floating }: { floating?: boolean }) {
  const l = useStore((s) => s.learning);
  const set = useStore((s) => s.set);
  useStore((s) => s.events);
  if (!l) return null;
  const options = [
    { id: "once", label: "Just this once", effect: "I won't change how I work." },
    { id: l.customerId, label: `Always for ${customerById[l.customerId].short}`, effect: ruleEffect(l, l.customerId) },
    ...(l.allowAll ? [{ id: "all", label: "Always for everyone", effect: ruleEffect(l, "all") }] : []),
  ];
  return (
    <section aria-label="Should I remember this?" className={cn("animate-pop rounded-table bg-surface p-4 text-left", floating ? "w-[min(400px,calc(100vw-32px))] shadow-[0_12px_40px_rgba(11,24,18,.22),0_0_0_1px_rgba(11,24,18,.08)]" : "border border-ink/25")}>
      <h3 className="font-semibold">Should I remember this?</h3>
      <p className="mt-0.5 text-pencil">{l.title}</p>
      <div className="mt-3 divide-y divide-line overflow-hidden rounded-control border border-line">
        {options.map((o) => (
          <button key={o.id} type="button" onClick={() => (o.id === "once" ? set({ learning: null }) : saveRule(o.id))}
            className="tap block w-full px-3 py-2.5 text-left -outline-offset-2 hover:bg-soft">
            <span className="block font-medium">{o.label}</span><span className="block text-[0.8125rem] text-muted">{o.effect}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
