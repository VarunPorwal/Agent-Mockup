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
import { Curves } from "./curves";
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

/** The sidebar groups: what Meera works through, then what the agent runs. */
const GROUPS = [["Work", NAV.slice(0, 4)], ["Agent", NAV.slice(4)]] as const;

function Backdrop({ clear, left }: { clear: boolean; left: number }) {
  const fog = Math.min(1, left / startingDecisions);
  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden bg-page">
      <Curves className="absolute top-0 right-0 h-[420px] w-full [mask-image:linear-gradient(#000_35%,transparent)] lg:w-[74%]" />
      <div data-fog={(fog * 0.6).toFixed(2)} className="absolute inset-0 bg-page transition-opacity duration-900 ease-out" style={{ opacity: clear ? fog * 0.6 : 0.6 }} />
    </div>
  );
}

function AgentControls({ dark }: { dark?: boolean }) {
  const cls = cn("w-full justify-start gap-2.5 px-3", dark && "text-white/95 hover:bg-white/12 hover:text-white focus-visible:outline-white");
  const w = useWorld(); const { dispatch, reset } = useStore();
  return (
    <div className="space-y-1">
      <p className="flex h-9 items-center gap-2.5 px-3"><span aria-hidden className="grid size-[16px] place-items-center"><span className={cn("size-2 rounded-full", w.pausedAll ? "bg-[#e2b35f]" : "bg-[#6cc495]")} /></span>Agent {w.pausedAll ? "paused" : "active"}</p>
      <Button variant="ghost" className={cls} onClick={() => dispatch({ type: "pause", paused: !w.pausedAll }, w.pausedAll ? "Follow-ups are running again." : "All follow-ups are paused. I'll still read replies and match payments.")}>
        {w.pausedAll ? <Play size={16} /> : <Pause size={16} />}{w.pausedAll ? "Resume" : "Pause all"}<span className="sr-only"> follow-ups</span></Button>
      <Button variant="ghost" className={cls} onClick={reset}><RotateCcw size={16} />Reset demo</Button>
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
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-70 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2">Skip to content</a>
      <Backdrop clear={today || s.focus} left={n} />

      <nav aria-label="Main" className="fixed inset-y-0 left-0 z-30 hidden w-[13rem] flex-col overflow-hidden border-r border-line bg-surface px-3 pt-6 pb-4 lg:flex">
        <Link href="/today" className="group flex items-center gap-2.5 px-3 font-serif text-[1.25rem]/8"><span className="transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5"><Mark dark /></span>ProcWing</Link>
        <div className="mt-7 space-y-7">{GROUPS.map(([group, items]) => (
          <div key={group}>
            <p id={`nav-${group}`} className="px-3 pb-2.5 text-small font-medium text-muted">{group}</p>
            <ul aria-labelledby={`nav-${group}`} className="space-y-1.5">{items.map(({ href, label, Icon }) => (
              <li key={href}><Link href={href} aria-current={active(href) ? "page" : undefined} className={cn("tap group flex h-10 items-center gap-3 rounded-control px-3", active(href) ? "night font-medium text-white shadow-raised" : "edge text-muted hover:bg-soft hover:text-ink")}>
              <Icon size={18} strokeWidth={1.75} aria-hidden className="transition-transform duration-200 ease-out group-hover:scale-110" /><span className="flex-1 transition-transform duration-200 ease-out group-hover:translate-x-0.5">{label}</span>
              {href === "/today" && <span data-testid="today-count" aria-label={plural(n, "decision")} className={cn("min-w-6 rounded-full px-1.5 text-center text-small leading-5 font-medium", n ? (active(href) ? "bg-white text-ink" : "bg-ink text-white") : "bg-received-bg text-received")}>{n}</span>}
            </Link></li>))}</ul>
          </div>))}
        </div>
        <div className="relative mt-auto rounded-table night p-1.5 text-white shadow-raised [@media(max-height:560px)]:hidden"><AgentControls dark /></div>
      </nav>

      <header className="sticky top-0 z-20 border-b border-line bg-surface px-4 lg:static lg:mr-7 lg:ml-[14.75rem] lg:h-auto lg:border-0 lg:bg-transparent lg:px-0 lg:pt-5">
        <div className="mx-auto flex h-14 max-w-[1360px] items-center gap-3 lg:h-auto">
        <Link href="/today" className="flex items-center gap-2 font-serif text-section lg:hidden"><Mark dark /><span className="max-sm:sr-only">ProcWing</span></Link>
        <button type="button" onClick={() => set({ ask: true })} className="tap flex h-10 min-w-0 flex-1 items-center gap-2 rounded-control bg-soft px-3 text-left text-muted hover:text-ink md:max-w-xs lg:border lg:border-[#d9deda] lg:hover:border-ink lg:bg-surface lg:shadow-raised">
          <Search size={16} className="shrink-0" aria-hidden /><span className="flex-1 truncate">Search or ask</span><span className="hidden gap-1 md:flex"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span></button>
        <span className="ml-auto hidden md:block">Tue, 22 Dec 2026</span>
        <span role="img" aria-label="Signed in as Meera" className="grid size-9 shrink-0 place-items-center rounded-full bg-ink font-medium text-white max-lg:hidden">M</span>
        <button type="button" aria-label="More" onClick={() => set({ more: true })} className="tap grid size-10 shrink-0 place-items-center rounded-control hover:bg-ink/6 lg:hidden"><Menu size={20} /></button>
        </div>
      </header>

      <main id="main" key={path} tabIndex={-1} className={cn("mx-auto animate-page px-4 pb-28 outline-none lg:mr-7 lg:ml-[14.75rem] lg:px-0 lg:pb-12", s.panel && !today && "xl:mr-[444px]")}>
        <div className="mx-auto max-w-[1360px]">{children}</div>
      </main>

      <nav aria-label="Main" className="glass fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={cn("relative flex h-15 flex-col items-center justify-center gap-0.5 text-[0.6875rem] leading-4 -outline-offset-2 min-[380px]:text-[0.75rem]", active(href) ? "font-medium text-ink" : "text-muted")}>
            <Icon size={20} strokeWidth={active(href) ? 2.1 : 1.7} aria-hidden />{label}
            {href === "/today" && n > 0 && <span className="absolute top-1 left-1/2 ml-1.5 min-w-4.5 rounded-full bg-ink px-1 text-center text-[0.6875rem] leading-4 font-medium text-white">{n}</span>}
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
      <Toaster position="bottom-left" offset={{ bottom: 20, left: 228 }} mobileOffset={{ bottom: 76, left: 16, right: 16 }} visibleToasts={2} duration={7000}
        toastOptions={{ classNames: { toast: "!rounded-table !border-0 !bg-ink !text-white !shadow-[0_12px_32px_rgba(11,24,18,.3)] !gap-4", description: "!text-white/95", actionButton: "!h-8 !rounded-control !bg-surface !px-3 !text-[0.8125rem] !font-medium !text-ink" } }} />
    </>
  );
}
/* Three feathers of a wing. */
const Mark = ({ dark }: { dark?: boolean }) => (
  <svg width="26" height="22" viewBox="0 0 26 22" fill={dark ? "#14161c" : "#f3e6c8"} aria-hidden><path d="M1 12C8 11 17 8 25 1 22 9 13 13 5 14Z" /><path d="M5 16C11 15 17 13 22 8 19 14 13 17 8 17.500Z" opacity=".8" /><path d="M9 19C13 18.500 16 17 19 14 17 18.500 13 21 11 21Z" opacity=".6" /></svg>
);
