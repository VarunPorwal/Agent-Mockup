"use client";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { calm, Empty, PageTitle } from "@/components/bits";
import { Button, buttonClass, inputClass } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { fill, invoiceById, toneText } from "@/lib/data";
import { cn, inr, plural } from "@/lib/format";
import { useStore, useWorld } from "@/lib/store";
import type { Freedom, Plan, Step, Tone } from "@/lib/types";
import { FREEDOM } from "../follow-ups";

gsap.registerPlugin(Flip);
export function PlanEditor({ planId }: { planId: string }) {
  const w = useWorld(); const plan = w.plans.find((p) => p.id === planId);
  if (!plan) return <><PageTitle title="Plan not found" /><div className="sheet"><Empty title="This plan doesn't exist any more">It may have been undone or reset. <Link href="/follow-ups" className="text-promised underline">Back to follow-ups</Link></Empty></div></>;
  return <Editor key={JSON.stringify(plan)} plan={plan} />;
}
const TONES: Tone[] = ["Friendly", "Neutral", "Firm"];
function Editor({ plan }: { plan: Plan }) {
  const w = useWorld(); const dispatch = useStore((s) => s.dispatch);
  const [name, setName] = useState(plan.name); const [steps, setSteps] = useState<Step[]>(plan.steps); const [on, setOn] = useState(plan.steps[0]?.id);
  const [invId, setInv] = useState("INV-137"); const [ask, setAsk] = useState(false); const list = useRef<HTMLOListElement>(null);
  const cur = steps.find((s) => s.id === on) ?? steps[0]; const inv = invoiceById[invId];
  const dirty = JSON.stringify({ ...plan, name, steps }) !== JSON.stringify(plan);
  const running = w.invoices.filter((i) => i.chase.state === "running" && i.chase.planId === plan.id);
  const patch = (p: Partial<Step>) => setSteps(steps.map((s) => (s.id === cur.id ? { ...s, ...p } : s)));
  const moveTo = (next: Step[]) => { const st = calm() || !list.current ? null : Flip.getState(list.current.children); flushSync(() => setSteps(next)); if (st) Flip.from(st, { duration: 0.28, ease: "power2.out", targets: list.current!.children }); };
  const move = (i: number, d: number) => { const a = [...steps]; const days = a.map((s) => s.day); [a[i], a[i + d]] = [a[i + d], a[i]]; moveTo(a.map((s, k) => ({ ...s, day: days[k] }))); };
  const add = () => { const last = steps[steps.length - 1]; const id = `s${Math.max(0, ...steps.map((x) => Number(x.id.slice(1)))) + 1}`; moveTo([...steps, { id, name: "Follow-up", day: (last?.day ?? -3) + 3, tone: "Neutral", freedom: "ask", subject: "Following up: {invoice_no}", body: toneText["Follow-up"].Neutral }]); setOn(id); };
  const setTone = (t: Tone) => { const known = toneText[cur.name]; const own = !known || !Object.values(known).includes(cur.body); patch(own ? { tone: t } : { tone: t, body: known[t] }); };
  const custom = cur && (!toneText[cur.name] || !Object.values(toneText[cur.name]).includes(cur.body));
  const save = (apply: boolean) => { const clean = [...steps].sort((a, b) => a.day - b.day); setAsk(false); dispatch({ type: "plan", plan: { ...plan, name: name.trim() || plan.name, steps: clean }, apply }, `${name.trim() || plan.name} saved.`, { detail: apply ? `Applied to ${plural(running.length, "running follow-up")}` : "Used for new follow-ups only" }); };
  const clash = steps.find((s, i) => i > 0 && s.day <= steps[i - 1].day);
  return (<>
    <PageTitle title={plan.name} sub="Change when each email goes, how it sounds, and how much freedom I have."><Link href="/follow-ups" className={buttonClass()}><ArrowLeft size={16} aria-hidden />All follow-ups</Link>
      {dirty && <><Button onClick={() => { setSteps(plan.steps); setName(plan.name); }}>Discard changes</Button><Button variant="primary" onClick={() => (running.length ? setAsk(true) : save(false))}>Save plan</Button></>}</PageTitle>
    <div className="grid items-start gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
      <section aria-label="Steps" className="sheet p-4">
        <label className="mb-3 block px-1 text-[0.8125rem] text-muted">Plan name<input className={cn(inputClass, "mt-1")} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <ol ref={list} className="relative">{steps.map((s, i) => (
          <li key={s.id} className="group relative flex gap-3 pb-1">
            <span aria-hidden className="relative flex w-11 shrink-0 items-start justify-center pt-3">{i < steps.length - 1 && <span className="absolute top-8 -bottom-3 w-px bg-line" />}<span className={cn("relative z-1 min-w-6 rounded-full px-1.5 text-center text-small leading-5 font-medium", s.id === cur?.id ? "bg-side text-white" : "bg-pencil-fill text-pencil")}>{s.day}</span></span>
            <div className={cn("tap relative flex min-w-0 flex-1 items-start rounded-control px-3 py-2.5", s.id === cur?.id ? "bg-soft" : "hover:bg-soft")}>
              <button type="button" aria-pressed={s.id === cur?.id} onClick={() => setOn(s.id)} className="min-w-0 flex-1 text-left after:absolute after:inset-0"><span className="block truncate font-semibold">{s.name || "Untitled step"}</span><span className="block text-[0.8125rem] text-muted">Day {s.day}, {s.tone.toLowerCase()}</span><span className="block text-[0.8125rem] text-pencil">{FREEDOM[s.freedom]}</span></button>
              <span className="relative z-1 flex flex-col"><button type="button" aria-label={`Move ${s.name} up`} disabled={i === 0} onClick={() => move(i, -1)} className="tap grid size-7 place-items-center rounded text-muted hover:bg-ink/8 hover:text-ink disabled:invisible"><ArrowUp size={15} /></button><button type="button" aria-label={`Move ${s.name} down`} disabled={i === steps.length - 1} onClick={() => move(i, 1)} className="tap grid size-7 place-items-center rounded text-muted hover:bg-ink/8 hover:text-ink disabled:invisible"><ArrowDown size={15} /></button></span>
            </div></li>))}</ol>
        <Button variant="ghost" className="mt-2 w-full" onClick={add}><Plus size={16} aria-hidden />Add step</Button>
      </section>
      {cur ? <div className="grid items-start gap-5 wide:grid-cols-2">
        <section aria-label="Edit step" className="sheet space-y-4 p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-[1fr_110px]"><label className="text-[0.8125rem] text-muted">Step name<input className={cn(inputClass, "mt-1")} value={cur.name} onChange={(e) => patch({ name: e.target.value })} /></label>
            <label className="text-[0.8125rem] text-muted">Send on day<input type="number" min={0} max={90} className={cn(inputClass, "mt-1")} value={cur.day} onChange={(e) => patch({ day: Math.max(0, Math.min(90, Number(e.target.value) || 0)) })} /></label></div>
          {clash && <p className="text-needs">{clash.name} isn&apos;t later than the step before it. I&apos;ll sort the steps by day when you save.</p>}
          <fieldset><legend className="text-[0.8125rem] text-muted">Tone</legend><Segment value={cur.tone} options={TONES.map((t) => [t, t])} onChange={(t) => setTone(t as Tone)} />
            {custom && toneText[cur.name] && <p className="mt-1.5 text-muted">You&apos;ve changed the text, so I left it alone. <button type="button" className="text-promised underline" onClick={() => patch({ body: toneText[cur.name][cur.tone] })}>Rewrite it in this tone</button></p>}</fieldset>
          <fieldset><legend className="text-[0.8125rem] text-muted">How much freedom I have</legend><Segment value={cur.freedom} options={Object.entries(FREEDOM)} onChange={(f) => patch({ freedom: f as Freedom })} />
            {cur.freedom === "auto" && /final/i.test(cur.name) && <p className="mt-1.5 text-needs">A final notice can hurt a relationship. I&apos;d keep this on “Ask me first”.</p>}</fieldset>
          <label className="block text-[0.8125rem] text-muted">Subject<input className={cn(inputClass, "mt-1")} value={cur.subject} onChange={(e) => patch({ subject: e.target.value })} /></label>
          <label className="block text-[0.8125rem] text-muted">Email text<textarea className={cn(inputClass, "mt-1 h-56 resize-y py-2")} value={cur.body} onChange={(e) => patch({ body: e.target.value })} /></label>
          <Button variant="danger" className="-ml-3" disabled={steps.length === 1} onClick={() => { moveTo(steps.filter((s) => s.id !== cur.id)); setOn(steps.find((s) => s.id !== cur.id)!.id); }}><Trash2 size={15} aria-hidden />Remove step</Button>
        </section>
        <section aria-label="Preview" className="sheet overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3"><h2 className="flex-1 font-semibold">Preview</h2><select aria-label="Preview with invoice" className={cn(inputClass, "w-auto max-w-full")} value={invId} onChange={(e) => setInv(e.target.value)}>{w.invoices.filter((i) => i.open > 0).map((i) => <option key={i.id} value={i.id}>{i.id}, {i.customer}</option>)}</select></div>
          <div className="px-5 py-5 sm:px-6" data-testid="preview"><p className="text-muted">To <span className="text-ink">{inv.contact}, {inv.customer}</span></p><p className="mt-3 font-semibold">{fill(cur.subject, inv)}</p><p className="mt-3 max-w-[62ch] whitespace-pre-line">{fill(cur.body, inv, w.invoice[invId].open)}</p></div>
          <p className="border-t border-line px-5 py-3 text-muted sm:px-6">{inv.id} has {inr(w.invoice[invId].open)} open.</p>
        </section>
      </div> : null}
    </div>
    <Dialog open={ask} onClose={() => setAsk(false)} title="Use this plan for running follow-ups too?" description={`${plural(running.length, "invoice is", "invoices are")} on this plan right now: ${running.map((i) => i.id).join(", ")}.`}
      footer={<><Button variant="primary" onClick={() => save(true)}>Running and new ones</Button><Button onClick={() => save(false)}>Only new ones</Button></>}><p>Emails already sent don&apos;t change. Only the steps still to come do.</p></Dialog>
  </>);
}
const Segment = ({ value, options, onChange }: { value: string; options: [string, string][]; onChange: (v: string) => void }) => (
  <div className="mt-1 flex rounded-control border border-line p-0.5">{options.map(([v, l]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={cn("tap min-h-8 flex-auto rounded-[4px] px-1.5 text-[0.8125rem]/4", value === v ? "bg-side font-medium text-white" : "text-muted hover:text-ink")}>{l}</button>)}</div>
);
