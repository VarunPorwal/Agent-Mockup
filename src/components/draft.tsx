"use client";
import { useState } from "react";
import { customerById, type DraftSeed } from "@/lib/data";
import { Button, inputClass } from "./ui/button";

/** Drafts always say why they were written. Sending is only simulated. */
export function DraftEditor({ seed, customerId, onSend, extra }: { seed: DraftSeed; customerId: string; onSend: (d: { subject: string; body: string }) => void; extra?: React.ReactNode }) {
  const [subject, setSubject] = useState(seed.subject);
  const [body, setBody] = useState(seed.body);
  const [mode, setMode] = useState<"read" | "edit" | "gone">("read");
  const c = customerById[customerId];
  if (mode === "gone") return (
    <div className="flex flex-wrap items-center gap-3 rounded-table border border-dashed border-pencil-line px-4 py-3 text-muted">
      <span className="flex-1">Draft discarded.</span>
      <Button size="sm" onClick={() => { setSubject(seed.subject); setBody(seed.body); setMode("read"); }}>Write it again</Button>{extra}
    </div>
  );
  return (
    <section aria-label="Drafted email" className="overflow-hidden rounded-table border border-line bg-surface">
      <p className="border-b border-line bg-pencil-fill/60 px-4 py-3 text-pencil"><span className="font-medium text-ink">Why I wrote this.</span> {seed.why}</p>
      <div className="space-y-2 px-4 py-3">
        <p className="text-muted">To <span className="text-ink">{c.contact}, {c.name}</span></p>
        {mode === "edit" ? (<>
          <input aria-label="Subject" className={inputClass} value={subject} onChange={(e) => setSubject(e.target.value)} />
          <textarea aria-label="Email text" className={`${inputClass} h-52 resize-y py-2`} value={body} onChange={(e) => setBody(e.target.value)} />
        </>) : (<><p className="font-medium">{subject}</p><p className="whitespace-pre-line text-ink/90">{body}</p></>)}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3">
        <Button variant="primary" onClick={() => onSend({ subject, body })}>{seed.label === "Send follow-up" ? "Send follow-up" : "Send"}</Button>
        <Button onClick={() => setMode(mode === "edit" ? "read" : "edit")}>{mode === "edit" ? "Done editing" : "Edit"}</Button>
        <Button variant="ghost" onClick={() => setMode("gone")}>Discard</Button>{extra}
      </div>
    </section>
  );
}
