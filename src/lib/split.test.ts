import { describe, expect, it } from "vitest";
import { checkSplit, fromLines, toLines } from "./split";
import { derive } from "./world";

const w = derive([]);
const run = (id: string) => { const p = w.payment[id]; return checkSplit(fromLines(p.lines, p.customerId), p.amount, w); };
describe("split editor cases", () => {
  it("Trident", () => expect(run("trident")).toMatchObject({ left: 0, ok: true, sentence: "This closes INV-133 and INV-134. INV-132 stays open with ₹5,84,590." }));
  it("Bharat Glass", () => expect(run("bharat-glass")).toMatchObject({ left: 0, ok: true, sentence: "This closes INV-135. INV-136 stays open with ₹63,890." }));
  it("Ganga", () => expect(run("ganga")).toMatchObject({ left: 0, ok: true, sentence: "This closes INV-119. INV-120 stays open with ₹3,79,700." }));
  it("Mehta part payment and advance", () => {
    expect(run("mehta")).toMatchObject({ ok: true, sentence: "INV-108 stays open with ₹47,630." });
    expect(checkSplit({ customerId: "mehta-logistics", alloc: {}, adj: [], advance: 50000 }, 50000, w).ok).toBe(true);
  });
  it("blocks over-allocation in plain words", () => {
    const s = fromLines(w.payment.trident.lines, "trident-hardware-mart"); s.alloc["INV-133"] = 40000;
    const r = checkSplit(s, 167610, w);
    expect(r.errors["INV-133"]).toBe("INV-133 has only ₹35,950 open."); expect(r.ok).toBe(false); expect(r.left).toBe(-4050);
  });
  it("round trips", () => expect(toLines(fromLines(w.payment.ganga.lines))).toEqual(w.payment.ganga.lines));
});
