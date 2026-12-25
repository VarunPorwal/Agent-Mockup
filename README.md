# ProcWing agent: clickable mockup

**The agent pencils it in. Meera inks it.**

An accounts receivable agent that works beside Meera. It reads replies, matches bank payments and sends follow-ups. When it isn't sure, it asks her, shows its reasons, and lets her undo anything.

**Live demo: https://agent-mockup.vercel.app** (no login, works on phone and desktop)

![The Today screen](docs/today.jpg)

## See it in 3 minutes

New here? Press **Take the tour** on the Today screen. Or follow this path:

1. **Today:** the top five of 12 decisions, December progress, and ₹42,93,140 expected in December.
2. **Trident Hardware Mart:** open it, read the reasons, choose "Split it myself" and confirm. The dashed outline turns solid and the expected total doesn't move.
3. **"Noted."** from Vardhman: mark it "Just an acknowledgement", then "Always for everyone". Konkan's "Ok" is settled by the same rule.
4. **Learned:** the new rule is at the top, with the reply it came from.
5. **Ask** (Ctrl or Cmd + K): "How much will we collect this month?" gives the same total as Today.
6. **Undo** the Trident match under "Your decisions". Every figure goes back, and the later decisions stay.

`Reset demo` in the sidebar starts again. Shortcuts: `J` `K` move, `Enter` opens, `C` confirms, `U` undoes, `Esc` closes, `?` lists them all.

## How we designed it

### The problem we designed for

Meera doesn't need another dashboard to study. Each morning she needs three answers: what needs me, how sure is the agent, and will the month's money come in? Every screen starts from one of those.

### The one idea: pencil and ink

Anything the agent *thinks* is drawn in pencil: dashed outlines and grey text. Anything *settled* is drawn in ink: solid and dark. You can tell a suggestion from a fact before reading a word, and confirming something visibly turns one into the other.

### Five rules we held to

| Rule | What it looks like |
|---|---|
| Say how sure, in words | "Clear match", "Likely, please check" or "Can't tell". No confidence percentages |
| Always show why | Every suggestion lists what fits, what doesn't, and the customer's own words |
| Nothing is final | Every decision can be undone, on its own, in any order |
| Learn only with permission | A correction becomes a rule only when Meera says so |
| One number, everywhere | Today, Ask and the manager update all give the same total |

![A payment opened beside the list, with its reasons](docs/evidence.jpg)

### Each screen gets the layout its job needs

| Screen | Its question | So we used |
|---|---|---|
| Today | What needs me first? | Four figures, five priorities, one progress ring |
| Focus mode | Can I clear this quickly? | One decision at a time, nothing else on screen |
| Customers | Where is the money stuck? | Bars by lateness and by reason, above a ranked table |
| Replies | What did they say? | An inbox, with the message beside how the agent read it |
| Payments | Whose money is this? | A day-by-day bank chart, then one slip per unmatched payment |
| Follow-ups | What goes out next? | A timeline of the plan, where each step can suggest, ask first or send by itself |
| Learned | What does it believe now? | One card per rule, led by the quote that taught it |

| Payments | Focus mode |
|---|---|
| ![Payments](docs/payments.jpg) | ![Focus mode](docs/focus.jpg) |
| **Customers** | **Replies** |
| ![Customers](docs/customers.jpg) | ![Replies](docs/replies.jpg) |

### What we learned from other products

We studied these for principles and copied no code, logos, text or layouts.

| Product | What we took |
|---|---|
| Mercury | A quiet, light sidebar, thin row lines and aligned amounts |
| Granola | AI text that looks different from human text, and a serif headline |
| Linear | Compact rows, a command menu and keyboard shortcuts |
| Ramp | Plain categories, reasons with sources, and control over how much the agent does alone |
| Attio | A reason above each email draft, soft shadows and dark buttons |
| Stripe | One strong visual, with details opening beside the work |

### Look and feel

- **Colour means something.** Green is matched, ochre is waiting for Meera, blue is promised, brick is a problem. Everything else is white, grey or black. The three main chart colours were checked for colour blindness, and labels carry the meaning too.
- **Type.** IBM Plex Serif for the greeting and page titles, IBM Plex Sans for work. Figures line up in columns.
- **Motion explains.** Cards arrive in order, numbers count to their new value, and most transitions take under a third of a second. It respects the reduced motion setting.
- **Phone.** Tables become lists, the sidebar becomes a bottom bar, and buttons stay large enough to tap.

![Today, Payments and Replies on a phone](docs/phone.jpg)

### How it changed along the way

The first version put too much on each screen. We cut Today down to five priorities, gave each page its own layout, and replaced text with charts where a picture was quicker. We then reviewed every screen as an outside designer would, and fixed what scored low: faint text, five equally loud buttons, cards inside cards, and a chart that spilled over on phones.

## Where each requirement lives

| Requirement | Screen |
|---|---|
| Starting the day | `/today`, focus mode |
| Starting follow-ups | `/follow-ups`, a customer page, or selected rows in `/customers` |
| Changing how follow-ups go | `/follow-ups/default` |
| What customers replied | `/replies` |
| Whose payment came in | `/payments` |
| Splitting a payment | `/payments/[id]/split` |
| What the agent has learned | `/learned` |
| Asking questions | Ctrl or Cmd + K, on every screen |

## What is real and what isn't

**Real:** the totals, the matching sums, undo, learned rules, the split editor's checks and the answers in Ask are all worked out as you click.

**Not real:** there is no backend, login, live AI or email sending. The agent's readings of replies and payments were prepared in advance, and Ask covers a fixed set of questions. The demo always believes it is Tuesday 22 December 2026, 9:10 AM IST.

All customers, invoices, replies and payments come from the supplied `examples.xlsx`. Nothing was invented to fill a chart, which is why there are no "compared with last month" figures.

## How it is built

Next.js, React, TypeScript and Tailwind CSS, with GSAP for motion, Radix for accessible dialogs, and TanStack Table.

- `npm run data` turns `examples.xlsx` into `src/data/workbook.json`.
- `src/lib/data.ts` holds the agent's reading of each reply and payment. Amounts are computed from the workbook where they can be.
- Every action is an event. `src/lib/world.ts` works out every screen from the list of events, so screens can't disagree and any single action can be undone.
- The email wording in the default plan comes from the supplied `playbook.json`.

### Run it

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000.

### Test it

22 unit tests cover the sums, undo, splitting and Ask. 27 browser tests run the demo story three times, check accessibility on ten pages, and check that nothing scrolls sideways on phones.

```bash
npm test
```

```bash
npm run build && npm run e2e
```
