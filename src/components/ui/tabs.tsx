"use client";
import { cn } from "@/lib/format";

export function Tabs<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; count?: number }[]; label: string }) {
  const move = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    const n = items[(i + d + items.length) % items.length];
    onChange(n.id);
    (e.currentTarget.parentElement?.children[(i + d + items.length) % items.length] as HTMLElement)?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
      {items.map((t, i) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} tabIndex={value === t.id ? 0 : -1} onClick={() => onChange(t.id)} onKeyDown={(e) => move(e, i)}
          className={cn("tap relative flex h-11 shrink-0 items-center gap-1.5 px-3 text-body whitespace-nowrap -outline-offset-2 after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:transition-transform after:duration-200", value === t.id ? "font-medium text-ink after:bg-ink" : "text-muted after:scale-x-0 after:bg-ink hover:text-ink hover:after:scale-x-50")}>
          {t.label}{t.count !== undefined && <span className={value === t.id ? "text-ink" : "text-muted"}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
