"use client";
import { BookOpenCheck, CalendarClock, Inbox, Landmark, Menu, Pause, Play, RotateCcw, Search, Sun, Users } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Toaster } from "sonner";
import { cn, plural } from "@/lib/format";
import { modalOpen, typing } from "@/lib/hooks";
import { useStore, useWorld } from "@/lib/store";
import { startingDecisions } from "@/lib/world";
import { LearningCard } from "./learning-card";
import { EvidencePanel } from "./panel";
import { Button, Kbd } from "./ui/button";
import { Dialog } from "./ui/dialog";

const AskMenu = dynamic(() => import("./ask-menu").then((m) => m.AskMenu), { ssr: false });
const FocusMode = dynamic(() => import("./focus-mode").then((m) => m.FocusMode), { ssr: false });
const StartDialog = dynamic(() => import("./start-dialog").then((m) => m.StartDialog), { ssr: false });
const ManagerDialog = dynamic(() => import("./manager-dialog").then((m) => m.ManagerDialog), { ssr: false });
const Tour = dynamic(() => import("./tour").then((m) => m.Tour), { ssr: false });

const NAV = [
  { href: "/today", label: "Today", Icon: Sun }, { href: "/customers", label: "Customers", Icon: Users }, { href: "/replies", label: "Replies", Icon: Inbox },
  { href: "/payments", label: "Payments", Icon: Landmark }, { href: "/follow-ups", label: "Follow-ups", Icon: CalendarClock }, { href: "/learned", label: "Learned", Icon: BookOpenCheck },
];

function Landscape({ clear, left }: { clear: boolean; left: number }) {
  const fog = Math.min(1, left / startingDecisions);
  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden bg-[#dce8ec]">
      <picture>
        <source media="(max-width: 767px)" srcSet="/bg/morning-hills-phone.webp" />
        <img src="/bg/morning-hills.webp" alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover object-[50%_30%]" />
      </picture>
      <div className="absolute inset-0 bg-cover bg-center transition-opacity duration-500" style={{ backgroundImage: "url(/bg/morning-hills-blur.webp)", opacity: clear ? 0 : 1 }} />
      <div className="absolute inset-0 bg-page transition-opacity duration-500" style={{ opacity: clear ? 0 : 0.62 }} />
      <div data-fog={(fog * 0.6).toFixed(2)} className="absolute inset-0 transition-opacity duration-900 ease-out" style={{ opacity: clear ? fog : 0 }}>
        <div className="absolute inset-0 bg-white opacity-60" />
        <div className="mist" /><div className="mist" />
      </div>
    </div>
  );
}

function AgentControls() {
  const w = useWorld(); const { dispatch, reset } = useStore();
  return (
    <div className="space-y-1">
      <p className="flex items-center gap-2 px-3 py-1.5"><span aria-hidden className={cn("size-2 rounded-full", w.pausedAll ? "bg-needs" : "bg-received")} />Agent: {w.pausedAll ? "follow-ups paused" : "Working"}</p>
      <Button variant="ghost" className="w-full justify-start px-3" onClick={() => dispatch({ type: "pause", paused: !w.pausedAll }, w.pausedAll ? "Follow-ups are running again." : "All follow-ups are paused. I'll still read replies and match payments.")}>
        {w.pausedAll ? <Play size={16} /> : <Pause size={16} />}{w.pausedAll ? "Resume follow-ups" : "Pause all follow-ups"}</Button>
      <Button variant="ghost" className="w-full justify-start px-3" onClick={reset}><RotateCcw size={16} />Reset demo</Button>
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(); const router = useRouter(); const w = useWorld();
  const s = useStore();
  const { set } = s;
  const today = path === "/today" || path === "/";
  const n = w.decisions.length;

  useEffect(() => { void useStore.persist.rehydrate(); }, []);
  useEffect(() => { set({ panel: null, more: false }); }, [path, set]);

  /* Eased wheel scrolling on desktop. Touch and reduced motion keep native scrolling. */
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(pointer: fine)").matches) return;
    let off = () => {}; let dead = false;
    void import("lenis").then(({ default: Lenis }) => {
      if (dead) return;
      const l = new Lenis({ autoRaf: true, lerp: 0.14, prevent: () => document.body.hasAttribute("data-scroll-locked") });
      off = () => l.destroy();
    });
    return () => { dead = true; off(); };
  }, []);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); set({ ask: !useStore.getState().ask }); return; }
      if (e.key === "Escape" && !modalOpen()) {
        const t = e.target as HTMLElement;
        if (t.matches?.("input, textarea")) { t.blur(); return; }
        const st = useStore.getState();
        if (st.learning) set({ learning: null }); else if (st.panel) set({ panel: null }); else if (st.tour !== null) set({ tour: null });
        return;
      }
      if (typing(e) || (modalOpen() && !useStore.getState().focus)) return;
      if (e.key.toLowerCase() === "u") { e.preventDefault(); useStore.getState().undo(); }
      if (e.key === "?") set({ shortcuts: true });
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [set, router]);

  const active = (h: string) => path === h || path.startsWith(`${h}/`) || (h === "/today" && path === "/");
  // The panel, focus mode and the Replies page show the card in place.
  const floating = s.learning && s.panel?.ref !== s.learning.ref && !s.focus && !(path === "/replies" && /^r\d/.test(s.learning.ref));

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-70 focus:rounded-control focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      <Landscape clear={today || s.focus} left={n} />

      <nav aria-label="Main" className="glass fixed inset-y-3 left-3 z-30 hidden w-[232px] flex-col rounded-glass p-3 lg:flex">
        <Link href="/today" className="flex h-11 items-center gap-2 px-3 text-section font-semibold"><Mark />ProcWing</Link>
        <ul className="mt-3 space-y-0.5">
          {NAV.map(({ href, label, Icon }) => (
            <li key={href}><Link href={href} aria-current={active(href) ? "page" : undefined} className={cn("tap flex h-10 items-center gap-2.5 rounded-control px-3", active(href) ? "bg-ink/8 font-medium text-ink" : "text-muted hover:bg-ink/5 hover:text-ink")}>
              <Icon size={18} strokeWidth={1.75} aria-hidden /><span className="flex-1">{label}</span>
              {href === "/today" && <span data-testid="today-count" aria-label={plural(n, "decision")} className={cn("min-w-6 rounded-full px-1.5 text-center text-small leading-5 font-medium", n ? "bg-ink text-white" : "bg-received-bg text-received")}>{n}</span>}
            </Link></li>
          ))}
        </ul>
        <div className="mt-auto border-t border-ink/10 pt-3"><AgentControls /></div>
      </nav>

      <header className="glass sticky top-0 z-20 flex h-14 items-center gap-3 px-4 lg:top-3 lg:mr-6 lg:ml-[268px] lg:rounded-glass">
        <Link href="/today" className="flex items-center gap-2 font-semibold lg:hidden"><Mark /><span className="max-sm:sr-only">ProcWing</span></Link>
        <button type="button" onClick={() => set({ ask: true })} className="tap flex h-9 min-w-0 flex-1 items-center gap-2 rounded-control border border-ink/12 bg-white/70 px-3 text-left text-muted hover:border-pencil-line hover:bg-white md:max-w-md">
          <Search size={16} className="shrink-0" aria-hidden /><span className="flex-1 truncate">Search or ask a question</span><span className="hidden gap-1 md:flex"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span></button>
        <span className="ml-auto hidden text-muted md:block">Bank data up to 21 Dec</span>
        <span aria-label="Signed in as Meera" className="grid size-8 shrink-0 place-items-center rounded-full bg-hill text-[13px] font-medium text-white max-lg:hidden">M</span>
        <button type="button" aria-label="More" onClick={() => set({ more: true })} className="tap grid size-9 shrink-0 place-items-center rounded-control hover:bg-ink/6 lg:hidden"><Menu size={20} /></button>
      </header>

      <main id="main" key={path} tabIndex={-1} className={cn("mx-auto animate-page px-4 pb-28 outline-none lg:mr-6 lg:ml-[268px] lg:px-0 lg:pb-12", s.panel && (today ? "xl:mr-[444px] wide:mr-6" : "xl:mr-[444px]"))}>
        <div className="mx-auto max-w-[1280px]">{children}</div>
      </main>

      <nav aria-label="Main" className="glass fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={cn("relative flex h-15 flex-col items-center justify-center gap-0.5 text-[11px] leading-4 -outline-offset-2 min-[380px]:text-small", active(href) ? "font-medium text-ink" : "text-muted")}>
            <Icon size={20} strokeWidth={active(href) ? 2.1 : 1.7} aria-hidden />{label}
            {href === "/today" && n > 0 && <span className="absolute top-1 left-1/2 ml-1.5 min-w-4.5 rounded-full bg-ink px-1 text-center text-[11px] leading-4 font-medium text-white">{n}</span>}
          </Link>
        ))}
      </nav>

      <EvidencePanel />
      {floating && <div className={cn("fixed right-4 bottom-20 z-45 lg:bottom-5", s.panel && "md:right-[436px]")}><LearningCard floating /></div>}
      {s.focus && <FocusMode />}
      {s.ask && <AskMenu />}
      {s.start && <StartDialog key={s.start.from} />}
      {s.manager && <ManagerDialog />}
      {s.tour !== null && <Tour />}
      <Dialog open={s.shortcuts} onClose={() => set({ shortcuts: false })} title="Keyboard shortcuts">
        <dl className="grid grid-cols-[96px_1fr] items-center gap-y-3">{[[["J", "K"], "Move down and up a list"], [["Enter"], "Open the selected item"], [["C"], "Confirm the main action"], [["U"], "Undo the last action"], [["S"], "Skip, in focus mode"], [["Esc"], "Close"], [["Ctrl", "K"], "Search or ask"], [["?"], "Show this list"]].map(([k, t]) => (
          <div key={t as string} className="contents"><dt className="flex gap-1">{(k as string[]).map((x) => <Kbd key={x}>{x}</Kbd>)}</dt><dd>{t as string}</dd></div>))}</dl>
      </Dialog>
      <Dialog open={s.more} onClose={() => set({ more: false })} title="Agent" description="Bank data up to 21 Dec"><AgentControls /></Dialog>
      <Toaster position="bottom-left" offset={{ bottom: 20, left: 268 }} mobileOffset={{ bottom: 76, left: 16, right: 16 }} visibleToasts={2} duration={7000}
        toastOptions={{ classNames: { toast: "!rounded-table !border-0 !bg-ink !text-white !shadow-[0_12px_32px_rgba(20,35,59,.3)] !gap-4", description: "!text-white/80", actionButton: "!h-8 !rounded-control !bg-white !px-3 !text-[13px] !font-medium !text-ink" } }} />
    </>
  );
}
const Mark = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden><path d="M2.5 16.5c5.5 0 9-3.4 10.6-11.5" stroke="#14233b" strokeWidth="2.2" strokeLinecap="round" /><path d="M8 18c5.4-.4 9.200-3.400 11.500-9.500" stroke="#7f8996" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="2.6 3.6" /></svg>
);
