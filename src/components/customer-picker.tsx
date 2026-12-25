"use client";
import { Search } from "lucide-react";
import { useState } from "react";
import { inr, plural } from "@/lib/format";
import { useWorld } from "@/lib/store";
import { inputClass } from "./ui/button";

export function CustomerPicker({ onPick, first = [], autoFocus = true }: { onPick: (id: string) => void; first?: string[]; autoFocus?: boolean }) {
  const w = useWorld();
  const [q, setQ] = useState("");
  const hits = w.customers.filter((c) => c.name.toLowerCase().includes(q.toLowerCase().trim()) || c.contact.toLowerCase().includes(q.toLowerCase().trim()))
    .sort((a, b) => Number(first.includes(b.id)) - Number(first.includes(a.id)) || a.name.localeCompare(b.name));
  return (
    <div className="overflow-hidden rounded-table border border-line bg-surface">
      <div className="relative border-b border-line"><Search size={16} className="absolute top-2.5 left-3 text-muted" aria-hidden />
        <input autoFocus={autoFocus} aria-label="Search customers" placeholder="Search customers or contacts" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputClass} rounded-none border-0 pl-9`} /></div>
      <ul className="max-h-56 overflow-y-auto overscroll-contain py-1" data-lenis-prevent>
        {hits.map((c) => (
          <li key={c.id}><button type="button" onClick={() => onPick(c.id)} className="tap flex w-full items-center gap-3 px-3 py-2 text-left -outline-offset-2 hover:bg-soft">
            <span className="min-w-0 flex-1"><span className="block truncate font-medium">{c.name}</span><span className="block text-small text-muted">{plural(c.list.filter((i) => i.open > 0).length, "open invoice")}</span></span>
            <span>{inr(c.open)}</span></button></li>
        ))}
        {!hits.length && <li className="px-3 py-6 text-center text-muted">No customer matches “{q}”.</li>}
      </ul>
    </div>
  );
}
