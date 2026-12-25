# ProcWing agent: clickable mockup

**The agent pencils it in. Meera inks it.**

A Next.js mockup of an accounts receivable agent working beside Meera. There is no backend, login, real AI or real email. The demo always believes it is Tuesday 22 December 2026, 9:10 AM IST.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. `Reset demo` in the sidebar puts everything back to the start.

## Put it on Vercel

Import this repository at vercel.com/new and press Deploy. No settings or environment variables are needed. In the project's Settings, under Deployment Protection, turn off Vercel Authentication so the link opens without a login.

## The 3-minute walkthrough

1. **Today:** 12 decisions, the fog, and ₹42,93,140 expected in December.
2. **Trident:** open it, hover the reasons, choose "Split it myself", confirm. Pencil turns to ink and the expected total doesn't move.
3. **"Noted."** from Vardhman: mark it "Just an acknowledgement", then "Always for everyone". Konkan's "Ok" is settled too.
4. **Learned:** the new rule is at the top, with the reply it came from.
5. **Ask** (Ctrl or Cmd + K): "How much will we collect this month?" gives the same total.
6. **Undo** the Trident match under "Your decisions". Every figure returns, and the later decisions stay.

Shortcuts: `J` `K` move, `Enter` opens, `C` confirms, `U` undoes, `Esc` closes, `?` lists them all.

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

## How it is built

- `examples.xlsx` is the only source of customers, invoices, replies and payments. `npm run data` turns it into `src/data/workbook.json`.
- `src/lib/data.ts` holds the agent's reading of each reply and payment. Amounts in it are computed from the workbook where they can be.
- Every action is an event. `src/lib/world.ts` derives all screens from the list of events, so screens can't disagree, and any single action can be undone.
- The email wording in the default plan comes from the supplied `playbook.json`.

```bash
npm test
```

```bash
npm run build && npm run e2e
```

Background photo: [Unsplash](https://images.unsplash.com/photo-1500534314209-a25ddb2bd429), cropped and recoloured.
