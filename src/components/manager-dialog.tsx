"use client";
import { useState } from "react";
import { toast } from "sonner";
import { inr, plural } from "@/lib/format";
import { getWorld, useStore } from "@/lib/store";
import type { World } from "@/lib/world";
import { Button, inputClass } from "./ui/button";
import { Dialog } from "./ui/dialog";

function summary(w: World) {
  const t = w.totals; const out = [`Collections update, 22 December`, "", `We expect to collect ${inr(t.expected)} in December.`,
    `- ${inr(t.matched)} is received and matched to invoices.`];
  if (t.waiting) out.push(`- ${inr(t.waiting)} is in the bank and being matched.${t.unknownPayer ? ` ${inr(t.unknownPayer)} of it is from a payer we haven't identified.` : ""}`);
  if (t.promised) out.push(`- ${inr(t.promised)} is promised by 31 December.`);
  out.push("", `At risk: ${plural(t.disputes.length, "dispute")} worth ${inr(t.disputed)}${t.broken.length ? `, and ${plural(t.broken.length, "broken promise")} worth ${inr(t.brokenTotal)} (${t.broken.map((i) => `${i.customer}, ${i.id}`).join("; ")})` : ""}.`, "", "Bank data is up to 21 December.");
  return out.join("\n");
}
export function ManagerDialog() {
  const set = useStore((s) => s.set); const [text, setText] = useState(() => summary(getWorld())); const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { toast("Your browser blocked copying. Select the text and copy it yourself."); }
  };
  return (
    <Dialog open onClose={() => set({ manager: false })} title="Update for your manager" description="Built from the numbers on your screen right now. Change anything before you copy it."
      footer={<><Button variant="primary" onClick={copy}>{copied ? "Copied" : "Copy update"}</Button><Button onClick={() => set({ manager: false })}>Close</Button></>}>
      <textarea aria-label="Update text" className={`${inputClass} h-72 resize-y py-3`} value={text} onChange={(e) => setText(e.target.value)} />
    </Dialog>
  );
}
