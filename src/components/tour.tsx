"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { Button } from "./ui/button";

const STEPS: { path: string; title: string; text: string; panel?: { kind: "payment" | "reply"; ref: string }; ask?: boolean }[] = [
  { path: "/today", title: "Start with what needs you", text: "The five most important decisions come first. The ring answers your manager: green is matched, orange is waiting for you, blue is promised." },
  { path: "/today", title: "Turn pencil into ink", text: "This is Trident's payment. Hover a reason to see the words it came from, then confirm. The expected total doesn't move.", panel: { kind: "payment", ref: "trident" } },
  { path: "/today", title: "Correct me once", text: "Mark “Noted.” as just an acknowledgement, then choose “Always for everyone”. Konkan's “Ok” is settled too.", panel: { kind: "reply", ref: "r18" } },
  { path: "/learned", title: "See what I learned", text: "Your new rule is at the top, with the reply it came from. You can edit it, turn it off or delete it." },
  { path: "/learned", title: "Ask me anything", text: "Press Ctrl or Cmd and K, then ask how much we'll collect this month. It's the same total as Today. Press U to undo anything.", ask: true },
];
export function Tour() {
  const { tour, set } = useStore(); const router = useRouter(); const path = usePathname();
  const i = tour ?? 0; const s = STEPS[i];
  useEffect(() => {
    if (path !== s.path) { router.push(s.path); return; }
    const t = setTimeout(() => set({ panel: s.panel ?? null }), 60);
    return () => clearTimeout(t);
  }, [i, path, router, s, set]);
  const last = i === STEPS.length - 1;
  return (
    <section aria-label="Tour" aria-live="polite" className="fixed bottom-20 left-4 z-55 w-[min(380px,calc(100vw-32px))] animate-pop rounded-glass bg-surface p-5 shadow-[0_16px_48px_rgba(20,35,59,.24),0_0_0_1px_rgba(20,35,59,.08)] lg:bottom-5 lg:left-[228px]">
      <p className="text-small text-muted">Step {i + 1} of {STEPS.length}</p><h2 className="mt-1 text-section font-semibold">{s.title}</h2><p className="mt-1 text-ink/85">{s.text}</p>
      <div className="mt-4 flex gap-2"><Button variant="primary" onClick={() => (last ? set({ tour: null, ask: true }) : set({ tour: i + 1 }))}>{last ? "Open Ask" : "Next"}</Button>{i > 0 && <Button onClick={() => set({ tour: i - 1 })}>Back</Button>}<Button variant="ghost" className="ml-auto" onClick={() => set({ tour: null })}>End tour</Button></div>
    </section>
  );
}
