"use client";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Chip, Empty, PageTitle } from "@/components/bits";
import { Button, inputClass } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { customerById } from "@/lib/data";
import { cn, day } from "@/lib/format";
import { useStore, useWorld } from "@/lib/store";
import type { Rule } from "@/lib/types";

export function Learned() {
  const w = useWorld();
  return (<>
    <PageTitle title="Learned" sub="What you've taught me, in plain words. I follow these until you change them." />
    <div>{w.rules.length ? <ul className="grid gap-4 md:grid-cols-2 wide:grid-cols-3">{w.rules.map((r) => <RuleRow key={r.id} rule={r} />)}</ul> : <div className="sheet"><Empty title="No rules left">I&apos;ll ask you about everything until you teach me something new.</Empty></div>}</div>
    <p className="mt-4 w-fit rounded-table bg-surface/80 px-4 py-2.5 text-muted">I only add a rule when you say so, after you correct me.</p>
  </>);
}
function RuleRow({ rule: r }: { rule: Rule }) {
  const w = useWorld(); const dispatch = useStore((s) => s.dispatch); const set = useStore((s) => s.set);
  const [open, setOpen] = useState(false); const [edit, setEdit] = useState(false); const [ask, setAsk] = useState<"off" | "delete" | null>(null);
  const [text, setText] = useState(r.text); const [scope, setScope] = useState(r.scope);
  const settled = w.replies.filter((x) => x.ruleId === r.id);
  const src = r.sourceReplyId ? w.reply[r.sourceReplyId] : undefined; const pay = r.sourcePaymentId ? w.payment[r.sourcePaymentId] : undefined;
  const effect = settled.length ? `${settled.map((x) => `${customerById[x.customerId].short}'s “${x.text}”`).join(", ")} comes back to you, because this rule settled it.` : "";
  return (
    <li data-rule={r.id} className={cn("sheet arrive flex flex-col p-5", r.isNew && "ring-2 ring-pine/50")}>
      <div className="flex min-h-6 items-center justify-between gap-2"><span className="text-[0.8125rem] text-muted">{r.scope === "all" ? "For everyone" : `For ${customerById[r.scope].name}`}</span>{r.isNew && <Chip tint="received">New today</Chip>}{!r.on && <Chip tint="plain">Off</Chip>}</div>
      <blockquote className="mt-3 line-clamp-2 font-serif text-[1.125rem]/7 break-words text-pine">“{r.quote}”</blockquote>
      <p className={cn("mt-3 font-medium", !r.on && "text-muted")}>{r.text}</p>
      <p className="mt-1 text-muted">Used {r.used === 1 ? "once" : `${r.used} times`}</p>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-3 inline-flex w-fit items-center gap-1 text-promised hover:underline"><ChevronRight size={14} aria-hidden className={cn("transition-transform duration-150", open && "rotate-90")} />Where this came from</button>
      {open && <div className="mt-3 animate-pop rounded-table bg-soft px-4 py-3"><p className="font-medium">“{r.quote}”</p><p className="mt-0.5 text-muted">{src ? `${src.customer}, ${day(src.received)}` : pay ? `Bank line, ${day(pay.date)}` : ""}</p><p className="mt-2">{r.correction}</p>
        {settled.length > 0 && <p className="mt-2 text-muted">It also settled {settled.map((x) => `${x.customer}'s “${x.text}”`).join(", ")}.</p>}
        <Button size="sm" className="mt-3" onClick={() => set({ panel: src ? { kind: "reply", ref: src.id } : { kind: "payment", ref: pay!.id } })}>Open the original</Button></div>}
      <div className="mt-auto pt-4"><div className="-mb-1 flex gap-1 border-t border-line pt-3"><Button size="sm" variant="ghost" className="-ml-2.5" onClick={() => { setText(r.text); setScope(r.scope); setEdit(true); }}>Edit</Button>
        <Button size="sm" variant="ghost" onClick={() => (r.on ? setAsk("off") : dispatch({ type: "rule", ruleId: r.id, patch: { on: true } }, "The rule is on again."))}>{r.on ? "Turn off" : "Turn on"}</Button><Button size="sm" variant="danger" onClick={() => setAsk("delete")}>Delete</Button></div></div>
      <Dialog open={edit} onClose={() => setEdit(false)} title="Edit this rule" footer={<><Button variant="primary" onClick={() => { dispatch({ type: "rule", ruleId: r.id, patch: { text: text.trim() || r.text, scope } }, "Rule updated."); setEdit(false); }}>Save changes</Button><Button onClick={() => setEdit(false)}>Cancel</Button></>}>
        <label className="block text-muted">In plain words<textarea className={cn(inputClass, "mt-1 h-20 py-2")} value={text} onChange={(e) => setText(e.target.value)} /></label>
        {r.kind === "ack" || r.kind === "reading" || r.kind === "phrase" ? <label className="mt-3 block text-muted">Use it for<select className={cn(inputClass, "mt-1")} value={scope} onChange={(e) => setScope(e.target.value)}><option value="all">Everyone</option>{w.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label> : null}
      </Dialog>
      <Dialog open={!!ask} onClose={() => setAsk(null)} title={ask === "delete" ? "Delete this rule?" : "Turn this rule off?"} footer={<><Button variant="primary" onClick={() => { dispatch({ type: "rule", ruleId: r.id, patch: ask === "delete" ? { deleted: true } : { on: false } }, ask === "delete" ? "Rule deleted." : "Rule turned off."); setAsk(null); }}>{ask === "delete" ? "Delete rule" : "Turn off"}</Button><Button onClick={() => setAsk(null)}>Keep it</Button></>}>
        <p className="font-medium">{r.text}</p><p className="mt-3">{r.offEffect}</p>{effect && <p className="mt-2 text-needs">{effect}</p>}{ask === "off" && <p className="mt-2 text-muted">You can turn it on again at any time.</p>}
      </Dialog>
    </li>
  );
}
