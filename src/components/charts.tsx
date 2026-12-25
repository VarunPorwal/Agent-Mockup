"use client";
import { useState } from "react";
import { addDays, cn, day, inr } from "@/lib/format";
import type { World } from "@/lib/world";

/* Small hand-made charts. Every number comes from derive(), and every chart sits next to the same figures as text. */

export interface Slice { id: string; name: string; v: number; color: string }
export const COLORS = { in: "var(--color-c-in)", wait: "var(--color-c-wait)", promise: "var(--color-c-promise)", rest: "#d3d8d4", problem: "#b34a3a" };

export function Donut({ slices, label, children, active, onPick, money = true }: { money?: boolean; slices: Slice[]; label: string; children: React.ReactNode; active?: string | null; onPick?: (id: string) => void }) {
  const total = slices.reduce((a, s) => a + s.v, 0) || 1;
  const live = slices.filter((s) => s.v > 0); const gap = live.length > 1 ? 1.1 : 0;
  const starts = live.map((_, i) => live.slice(0, i).reduce((a, s) => a + (s.v / total) * 100, 0));
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[10.75rem]">
      <svg viewBox="0 0 120 120" role="img" aria-label={label} className="size-full -rotate-90">
        {live.map((s, i) => (
          <circle key={s.id} cx="60" cy="60" r="50" fill="none" pathLength={100} stroke={s.color} strokeWidth={active === s.id ? 14 : 11}
            strokeDasharray={`${Math.max(0.6, (s.v / total) * 100 - gap)} 100`} strokeDashoffset={-starts[i] - gap / 2} onClick={() => onPick?.(s.id)}
            className={cn("sweep transition-[stroke-dasharray,stroke-dashoffset,stroke-width,opacity] duration-450 ease-out", onPick && "cursor-pointer", active && active !== s.id && "opacity-40")}><title>{`${s.name}: ${money ? inr(s.v) : s.v}`}</title></circle>
        ))}
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  );
}

/** December so far, then what is promised up to the 31st. */
export function decemberLine(w: World) {
  const bank = w.payments.filter((p) => p.state !== "ignored");
  let t = 0;
  return Array.from({ length: 31 }, (_, i) => {
    const d = addDays("2026-12-01", i);
    t += bank.filter((p) => p.date === d).reduce((a, p) => a + p.amount, 0) + w.totals.promisedInvoices.filter((x) => x.promise!.date === d).reduce((a, x) => a + x.promise!.amount, 0);
    return { d, v: t, real: d <= "2026-12-21" };
  });
}
export function MoneyLine({ w, className, axis = true }: { w: World; className?: string; axis?: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  const pts = decemberLine(w); const max = Math.max(...pts.map((p) => p.v)) * 1.08;
  const x = (i: number) => (i / 30) * 100; const y = (v: number) => 100 - (v / max) * 100;
  const path = (ps: typeof pts, from: number) => ps.map((p, i) => `${i ? "L" : "M"}${x(from + i)} ${y(p.v)}`).join("");
  const real = pts.filter((p) => p.real); const n = real.length - 1; const p = at === null ? null : pts[at];
  return (
    <div className={className}>
      <div className={cn("relative", axis ? "h-32" : "h-full")} onPointerLeave={() => setAt(null)} onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(30, Math.round(((e.clientX - b.left) / b.width) * 30)))); }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={`Money in the bank reached ${inr(real[n].v)} on 21 Dec, and ${inr(pts[30].v)} is expected by 31 Dec`} className="wipe absolute inset-0 size-full overflow-visible">
          <defs><linearGradient id="money" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b7a55" stopOpacity=".26" /><stop offset="1" stopColor="#0b7a55" stopOpacity="0" /></linearGradient></defs>
          {axis && <line x1="0" x2="100" y1="100" y2="100" stroke="var(--color-line)" vectorEffect="non-scaling-stroke" />}
          <path d={`${path(real, 0)}L${x(n)} 100L0 100Z`} fill="url(#money)" />
          <path d={path(real, 0)} fill="none" stroke="var(--color-c-in)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <path d={path(pts.slice(n), n)} fill="none" stroke="var(--color-c-promise)" strokeWidth="2" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        </svg>
        {[n, 30].map((i) => <span key={i} aria-hidden className="absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-surface" style={{ left: `${x(i)}%`, top: `${y(pts[i].v)}%`, background: i === n ? COLORS.in : COLORS.promise }} />)}
        {p && at !== null && <><span aria-hidden className="absolute inset-y-0 w-px bg-ink/30" style={{ left: `${x(at)}%` }} />
          <span className="pointer-events-none absolute -top-2 z-1 -translate-y-full rounded-control bg-side px-2.5 py-1.5 text-small whitespace-nowrap text-white" style={at > 15 ? { right: `${100 - x(at)}%` } : { left: `${x(at)}%` }}><strong className="font-semibold">{inr(p.v)}</strong> by {day(p.d)}{p.real ? "" : ", promised"}</span></>}
      </div>
      {axis && <div className="relative mt-1.5 h-4 text-small text-muted"><span className="absolute left-0">1 Dec</span><span className="absolute -translate-x-1/2" style={{ left: `${x(n)}%` }}>21 Dec</span><span className="absolute right-0">31 Dec</span></div>}
    </div>
  );
}

/** Upright bars, optionally stacked. Each column is labelled, and hovering shows the exact amounts. */
export interface Column { id: string; label: string; parts: Slice[]; tip?: string }
export function Columns({ data, label, height = 120, top, fmt = inr }: { data: Column[]; label: string; height?: number; top?: boolean; fmt?: (n: number) => string }) {
  const [on, setOn] = useState<string | null>(null);
  const sum = (c: Column) => c.parts.reduce((a, p) => a + p.v, 0); const max = Math.max(1, ...data.map(sum));
  return (
    <ul aria-label={label} className={cn("flex min-w-0 items-end sm:gap-2", data.length > 12 ? "gap-1" : "gap-1.5")}>
      {data.map((c, i) => { const t = sum(c); const live = c.parts.filter((p) => p.v > 0); return (
        <li key={c.id} className="relative min-w-0 flex-1" onPointerEnter={() => setOn(c.id)} onPointerLeave={() => setOn(null)}>
          <span className="sr-only">{c.label}: {live.length ? live.map((p) => `${p.name} ${fmt(p.v)}`).join(", ") : "nothing"}</span>
          {top && <span aria-hidden className="block truncate text-center text-small font-medium">{t ? fmt(t) : ""}</span>}
          <span aria-hidden className="mt-1 flex flex-col justify-end border-b border-line" style={{ height }}>
            {t > 0 && <span className="grow-y mx-auto flex w-full max-w-11 flex-col-reverse gap-0.5" style={{ height: `${Math.max(4, (t / max) * 100)}%`, animationDelay: `${i * 10}ms` }}>{live.map((p, k) => <span key={p.id} className={cn("w-full transition-opacity", k === live.length - 1 && "rounded-t-[4px]", on && on !== c.id && "opacity-50")} style={{ flex: `${p.v} 0 0`, background: p.color }} />)}</span>}
          </span>
          <span aria-hidden className={cn("mt-1.5 flex w-full min-w-0 justify-center text-small whitespace-nowrap text-muted", data.length > 12 && i % 5 && "max-sm:invisible")}>{c.label}</span>
          {on === c.id && t > 0 && <span className={cn("pointer-events-none absolute bottom-full z-2 mb-1 rounded-control bg-side px-2.5 py-1.5 text-small whitespace-nowrap text-white", i < data.length / 2 ? "left-0" : "right-0")}>{c.tip && <span className="block text-white/90">{c.tip}</span>}{live.map((p) => <span key={p.id} className="flex items-center gap-1.5"><span className="size-2 rounded-[2px]" style={{ background: p.color }} /><strong className="font-semibold">{fmt(p.v)}</strong> {p.name}</span>)}</span>}
        </li>); })}
    </ul>
  );
}

/** Named rows with a bar. The whole row can be a button. */
export function BarRows({ rows, label, onPick }: { rows: (Slice & { sub?: string })[]; label: string; onPick?: (id: string) => void }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <ul aria-label={label} className="space-y-1">{rows.map((r, i) => {
      const body = <><span className="flex items-baseline justify-between gap-3"><span className="min-w-0 truncate">{r.name}{r.sub && <span className="text-muted">, {r.sub}</span>}</span><span className="font-medium">{inr(r.v)}</span></span>
        <span aria-hidden className="mt-1.5 block h-2 rounded-full bg-ink/6"><span className="grow-x block h-full rounded-full transition-[width] duration-450" style={{ width: `${Math.max(1.5, (r.v / max) * 100)}%`, background: r.color, animationDelay: `${i * 20}ms` }} /></span></>;
      return <li key={r.id}>{onPick ? <button type="button" onClick={() => onPick(r.id)} className="tap -mx-2 block w-[calc(100%+16px)] rounded-control px-2 py-1.5 text-left hover:bg-soft">{body}</button> : <div className="py-1.5">{body}</div>}</li>;
    })}</ul>
  );
}

/** One bar cut into parts, with its own legend. */
export function SplitBar({ slices, label, legend = true }: { slices: Slice[]; label: string; legend?: boolean }) {
  const live = slices.filter((s) => s.v > 0);
  return (
    <div role="group" aria-label={label}>
      <div aria-hidden className="grow-x flex h-4 gap-0.5 overflow-hidden rounded-full">{live.map((s) => <span key={s.id} title={`${s.name}: ${inr(s.v)}`} className="min-w-1 transition-[flex-grow] duration-450" style={{ flex: `${s.v} 0 0`, background: s.color }} />)}</div>
      {legend && <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5">{live.map((s) => <li key={s.id} className="flex items-center gap-1.5"><Dot color={s.color} /><span className="text-muted">{s.name}</span><span className="font-medium">{inr(s.v)}</span></li>)}</ul>}
    </div>
  );
}
export const Dot = ({ color }: { color: string }) => <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: color }} />;
/** Short money for chart labels only, such as ₹5.9L. */
export const lakh = (n: number) => (n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : `₹${Math.round(n / 1000)}k`);
