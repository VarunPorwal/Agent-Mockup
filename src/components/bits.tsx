"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { Check, CircleHelp, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { createContext, Fragment, useContext, useEffect, useRef, useState } from "react";
import { cn, inr } from "@/lib/format";
import type { Certainty } from "@/lib/types";
import type { InvoiceStatus } from "@/lib/world";

gsap.registerPlugin(useGSAP, DrawSVGPlugin);
export const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts from the old value to the new one. Never animates on first load. */
export function Money({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  useEffect(() => {
    const el = ref.current;
    if (!el || shown.current === value) return;
    if (calm()) { shown.current = value; el.textContent = inr(value); return; }
    const o = { n: shown.current };
    const t = gsap.to(o, { n: value, duration: 0.6, ease: "power2.out", onUpdate: () => { shown.current = o.n; el.textContent = inr(o.n); }, onComplete: () => { shown.current = value; el.textContent = inr(value); } });
    return () => { t.kill(); };
  }, [value]);
  // React must not overwrite the text while GSAP is counting, so it renders the first value only.
  const [first] = useState(value);
  return <span ref={ref} className={className} suppressHydrationWarning>{inr(first)}</span>;
}

/** Word by word blur reveal, in CSS so it starts with the first paint. Plays once per visit. */
let greeted = false;
export function Reveal({ text, className }: { text: string; className?: string }) {
  const [play] = useState(!greeted);
  useEffect(() => { greeted = true; }, []);
  return <h1 className={className}>{text.split(" ").map((w, i) => <Fragment key={i}>{i > 0 && " "}<span className={play ? "word" : undefined} style={play ? { animationDelay: `${i * 70}ms` } : undefined}>{w}</span></Fragment>)}</h1>;
}

const LABEL: Record<Certainty, { text: string; cls: string; Icon: typeof Check }> = {
  clear: { text: "Clear match", cls: "border border-dashed border-pencil-line bg-surface text-pencil", Icon: Check },
  likely: { text: "Likely, please check", cls: "bg-needs-bg text-needs border border-transparent", Icon: TriangleAlert },
  cant: { text: "Can't tell", cls: "border border-dashed border-needs/60 bg-surface text-needs", Icon: CircleHelp },
};
export function CertaintyLabel({ value, reply }: { value: Certainty; reply?: boolean }) {
  const { text, cls, Icon } = LABEL[value];
  return <span className={cn("inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-small font-medium whitespace-nowrap", cls)}><Icon size={13} strokeWidth={2.25} aria-hidden />{reply && value === "clear" ? "Clear" : text}</span>;
}

type Tint = "received" | "promised" | "needs" | "problem" | "pencil" | "plain";
const TINT: Record<Tint, string> = {
  received: "bg-received-bg text-received", promised: "bg-promised-bg text-promised", needs: "bg-needs-bg text-needs",
  problem: "bg-problem-bg text-problem", pencil: "border border-dashed border-pencil-line text-pencil", plain: "bg-ink/6 text-muted",
};
export const Chip = ({ tint, children }: { tint: Tint; children: React.ReactNode }) => (
  <span className={cn("inline-flex h-6 shrink-0 items-center rounded-full px-2 text-small font-medium whitespace-nowrap", TINT[tint])}>{children}</span>
);
export const STATUS_TINT: Record<InvoiceStatus, Tint> = {
  paid: "received", waiting: "pencil", disputed: "problem", broken: "problem", promised: "promised", unsure: "needs", stopped: "plain", claims: "needs", request: "needs", chasing: "plain",
};

/* ---------- Linked evidence: hover a reason, see its source ---------- */
const Evidence = createContext<{ words: string | null; set: (w: string | null) => void }>({ words: null, set: () => {} });
export function EvidenceScope({ children }: { children: React.ReactNode }) {
  const [words, set] = useState<string | null>(null);
  return <Evidence value={{ words, set }}>{children}</Evidence>;
}
export const useEvidence = () => useContext(Evidence);
export function Marked({ text, words = [] }: { text: string; words?: string[] }) {
  const { words: on } = useEvidence();
  const all = [...new Set([...words, ...(on && text.includes(on) ? [on] : [])])].filter((w) => text.includes(w)).sort((a, b) => b.length - a.length);
  if (!all.length) return <>{text}</>;
  const re = new RegExp(`(${all.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g");
  return <>{text.split(re).map((p, i) => all.includes(p)
    ? <mark key={i} data-on={on === p || undefined} className={cn("rounded-[3px] px-0.5 text-inherit transition-colors duration-150", on === p ? "bg-[#f3c9a9] shadow-[0_0_0_2px_#f3c9a9]" : "bg-needs-bg")}>{p}</mark> : p)}</>;
}

/** Pencil to ink: the dashed outline is redrawn as a solid line. */
export function InkBox({ inked, children, className }: { inked: boolean; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const was = useRef(inked);
  useGSAP(() => {
    const line = ref.current?.querySelector("rect");
    if (!line) return;
    if (inked && !was.current && !calm()) {
      gsap.fromTo(line, { drawSVG: "0% 0%", opacity: 1 }, { drawSVG: "0% 100%", duration: 0.45, ease: "power2.inOut" });
      gsap.fromTo(".ink-body", { opacity: 0.55 }, { opacity: 1, duration: 0.45 });
    }
    was.current = inked;
  }, { dependencies: [inked], scope: ref });
  return (
    <div ref={ref} data-ink={inked} className={cn("relative rounded-table", inked ? "bg-surface text-ink" : "pencil-box", inked && "border-[1.5px] border-transparent", className)}>
      <svg aria-hidden className={cn("pointer-events-none absolute -inset-[1.5px] size-[calc(100%+3px)]", !inked && "opacity-0")}>
        <rect x="1" y="1" rx="9" fill="none" stroke="#1a2536" strokeWidth="1.75" style={{ width: "calc(100% - 2px)", height: "calc(100% - 2px)" }} />
      </svg>
      <div className="ink-body">{children}</div>
    </div>
  );
}

export const InvoiceLink = ({ id, customerId, className }: { id: string; customerId: string; className?: string }) => (
  <Link href={`/customers/${customerId}#${id}`} className={cn("font-medium text-ink underline decoration-line decoration-1 underline-offset-3 hover:decoration-ink", className)}>{id}</Link>
);
export const Empty = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="px-6 py-14 text-center"><p className="font-medium">{title}</p>{children && <p className="mx-auto mt-1 max-w-sm text-muted">{children}</p>}</div>
);
export const PageTitle = ({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) => (
  <header className="mb-5 flex flex-wrap items-end gap-x-6 gap-y-3 pt-6 md:pt-7">
    <div className="min-w-0 flex-1 basis-72"><h1 className="font-serif text-title font-medium">{title}</h1>{sub && <p className="mt-1 max-w-[68ch] text-ink/80">{sub}</p>}</div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </header>
);
