import { describe, expect, it } from "vitest";
import { answer, QUESTIONS } from "./ask";
import { derive } from "./world";
const w = derive([]);
describe("ask", () => {
  it("answers all suggested questions from the data", () => {
    const a = QUESTIONS.map((q) => answer(q, w)!.sentence);
    expect(a[0]).toContain("₹42,93,140"); expect(a[2]).toContain("₹9,42,690"); expect(a[3]).toContain("₹15,36,170"); expect(a[4]).toContain("₹2,93,330");
    expect(a[5]).toBe("Trident Hardware Mart was invoiced ₹7,52,200, ₹1,67,610 is waiting to be matched, ₹5,84,590 is promised by end of January.");
    expect(a[6]).toContain("3 payments, ₹12,31,540"); expect(answer(QUESTIONS[2], w)!.rows).toHaveLength(3); expect(answer(QUESTIONS[1], w)!.rows).toHaveLength(3);
  });
  it("never fakes an answer", () => expect(answer("What's the weather?", w)).toBeNull());
});
