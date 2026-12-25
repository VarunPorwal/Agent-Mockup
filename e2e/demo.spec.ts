import { expect, test, type Page } from "@playwright/test";

const panel = (p: Page) => p.getByRole("complementary", { name: "Evidence" });
const count = (p: Page) => p.getByTestId("today-count");
const part = (p: Page, name: RegExp) => p.getByRole("button", { name });

test.beforeEach(async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
  (page as Page & { problems?: string[] }).problems = problems;
});
test.afterEach(async ({ page }) => { expect((page as Page & { problems?: string[] }).problems).toEqual([]); });

for (const run of [1, 2, 3]) test(`the demo story, run ${run}`, async ({ page }) => {
  await page.goto("/today");
  await expect(count(page)).toHaveText("12");
  await expect(page.getByTestId("expected")).toHaveText("₹42,93,140");

  // Trident: evidence, split, confirm.
  await page.getByRole("button", { name: /^Open Trident/ }).click();
  await panel(page).getByRole("button", { name: "The name matches" }).hover();
  await expect(panel(page).locator("mark[data-on]")).toHaveText("TRIDENT HW MART");
  await panel(page).getByRole("button", { name: "Split it myself" }).click();
  await expect(page.getByTestId("left")).toHaveText("₹0");
  await expect(page.getByTestId("result")).toHaveText("This closes INV-133 and INV-134. INV-132 stays open with ₹5,84,590.");
  await page.getByRole("button", { name: "Confirm split" }).click();
  await expect(page.locator('[data-ink="true"]')).toBeVisible();
  await expect(count(page)).toHaveText("11");
  await page.getByRole("link", { name: "Back to Today" }).click();
  await expect(part(page, /^Matched/)).toContainText("₹25,19,410");
  await expect(part(page, /^Waiting for you/)).toContainText("₹10,04,510");
  await expect(page.getByTestId("expected")).toHaveText("₹42,93,140");

  // Noted: correct once, learn for everyone.
  await page.getByRole("button", { name: /^Open Vardhman/ }).click();
  await panel(page).getByRole("button", { name: "Just an acknowledgement" }).click();
  await expect(count(page)).toHaveText("10");
  await expect(panel(page).getByText("This also settles 1 waiting reply: Konkan's “Ok”.")).toBeVisible();
  await panel(page).getByRole("button", { name: /Always for everyone/ }).click();
  await expect(count(page)).toHaveText("9");

  await page.getByRole("link", { name: "Learned" }).first().click();
  const top = page.locator("[data-rule]").first();
  await expect(top).toContainText("Short replies like “Noted” are just an acknowledgement.");
  await top.getByRole("button", { name: "Where this came from" }).click();
  await expect(top).toContainText("Vardhman Auto Components, 21 Dec");

  await page.keyboard.press("Control+k");
  await page.getByPlaceholder(/Ask about/).fill("How much will we collect this month?");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("answer")).toHaveText("I expect ₹42,93,140 in December.");
  await page.keyboard.press("Escape"); await page.keyboard.press("Escape");

  // Undo Trident alone, after other decisions were made.
  await page.getByRole("link", { name: /^Today/ }).first().click();
  await page.getByRole("tab", { name: /Your decisions/ }).click();
  await page.getByRole("button", { name: /^Undo: Matched ₹1,67,610/ }).click();
  await expect(part(page, /^Matched/)).toContainText("₹23,51,800");
  await expect(part(page, /^Waiting for you/)).toContainText("₹11,72,120");
  await expect(page.getByTestId("expected")).toHaveText("₹42,93,140");
  await expect(count(page)).toHaveText("10");
  await page.reload();
  await expect(count(page)).toHaveText("10");
  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(count(page)).toHaveText("12");
});

test("split editor: Bharat Glass, Ganga, Mehta, and its guard rails", async ({ page }) => {
  for (const [id, text] of [["bharat-glass", "₹3,85,180 + ₹35,000 credit note = ₹4,20,180"], ["ganga", "₹40,670 + ₹830 TDS = ₹41,500"]]) {
    await page.goto(`/payments/${id}/split`);
    await expect(page.getByText(text)).toBeVisible(); await expect(page.getByTestId("left")).toHaveText("₹0");
  }
  // TDS 2% comes from the invoice amount.
  await page.getByRole("button", { name: "Remove TDS" }).click();
  await page.getByRole("button", { name: "TDS 2%" }).click();
  await expect(page.getByLabel("TDS for INV-119")).toHaveValue("830");

  await page.goto("/payments/trident/split");
  await page.getByLabel("Amount for INV-133").fill("40000");
  await expect(page.getByText("INV-133 has only ₹35,950 open.")).toBeVisible();

  await page.goto("/payments/mehta/split");
  await page.getByLabel("Amount for INV-108").fill("30000");
  await expect(page.getByTestId("left")).toHaveText("₹20,000");
  await page.getByRole("button", { name: "Confirm split" }).click();
  await expect(page.getByText("₹20,000 isn't matched to anything yet.")).toBeVisible();
  await page.getByRole("button", { name: "Keep ₹20,000 as an advance" }).click();
  await page.getByRole("button", { name: "Confirm split" }).click();
  await expect(page.getByRole("heading", { name: "This payment is matched" })).toBeVisible();
  await page.goto("/customers/mehta-logistics");
  await expect(page.locator('[data-fact="Advance held"]')).toHaveText("₹20,000");
});

test("focus mode clears all 12 with the keyboard and mouse", async ({ page }) => {
  await page.goto("/today");
  await page.getByRole("button", { name: "Start focus mode" }).click();
  const box = page.getByRole("dialog");
  const once = async () => { const b = box.getByRole("button", { name: /Just this once/ }); if (await b.isVisible().catch(() => false)) await b.click(); };
  const settled = async (n: number) => { await expect(box.getByText(`${n} of 12`)).toBeVisible(); await once(); };
  await expect(box.getByRole("heading", { name: "Trident Hardware Mart" })).toBeVisible();
  await page.keyboard.press("c"); await settled(1);
  await expect(box.getByRole("heading", { name: "Bharat Glass Industries" })).toBeVisible(); await page.keyboard.press("c"); await settled(2);
  await expect(box.getByRole("heading", { name: "Cheque with no name" })).toBeVisible(); await box.getByRole("button", { name: "Send", exact: true }).click(); await settled(3);
  await expect(box.getByRole("heading", { name: "Annapurna Foods" })).toBeVisible(); await box.getByRole("button", { name: "Send follow-up" }).click(); await settled(4);
  await expect(box.getByRole("heading", { name: "CCC Logistics" })).toBeVisible(); await page.keyboard.press("c"); await box.getByRole("button", { name: /Just this once/ }).click(); await settled(5);
  await expect(box.getByRole("heading", { name: "Vardhman Auto Components" })).toBeVisible(); await box.getByRole("button", { name: "Just an acknowledgement" }).click(); await box.getByRole("button", { name: /Always for everyone/ }).click(); await settled(7);
  await expect(box.getByRole("heading", { name: "Kaveri Steel Works" })).toBeVisible(); await expect(box.getByText("These don't agree")).toBeVisible(); await box.getByRole("button", { name: "Send", exact: true }).click(); await settled(8);
  await expect(box.getByRole("heading", { name: "Ganga Fertilisers" })).toBeVisible(); await page.keyboard.press("c"); await box.getByRole("button", { name: /Just this once/ }).click(); await settled(9);
  await expect(box.getByRole("heading", { name: "Sri Venkateswara Ent" })).toBeVisible(); await box.getByRole("button", { name: "Keep as unassigned" }).click(); await settled(10);
  await expect(box.getByRole("heading", { name: "Mehta Logistics" })).toBeVisible(); await page.keyboard.press("c"); await box.getByRole("button", { name: /Just this once/ }).click(); await settled(11);
  await expect(box.getByRole("heading", { name: "Sai Krishna Textiles" })).toBeVisible(); await page.keyboard.press("c");
  await expect(box.getByRole("heading", { name: "All clear" })).toBeVisible();
  await box.getByRole("button", { name: "Back to Today" }).click();
  await expect(page.getByTestId("expected")).toHaveText("₹42,93,140");
  await expect(page.locator("[data-fog]")).toHaveAttribute("data-fog", "0.00");
});

test("follow-ups: dry run, start, and changing the plan", async ({ page }) => {
  await page.goto("/follow-ups");
  await page.getByRole("button", { name: "Start follow-ups" }).click();
  const d = page.getByRole("dialog");
  await expect(d.getByText("3 emails now, 32 skipped")).toBeVisible();
  await expect(d.getByText("Promised 5 Jan").first()).toBeVisible();
  await d.getByRole("button", { name: "Start follow-ups" }).click();
  await expect(page.getByRole("tab", { name: "Running 6" })).toBeVisible();

  await page.getByRole("link", { name: /Default plan/ }).click();
  await page.getByRole("button", { name: /^Final notice/ }).click();
  await page.getByRole("button", { name: "Friendly", exact: true }).click();
  await expect(page.getByTestId("preview")).toContainText("our last reminder before we pass it to a colleague");
  await page.getByLabel("Send on day").fill("10");
  await page.getByRole("button", { name: "Save plan" }).click();
  await page.getByRole("button", { name: "Running and new ones" }).click();
  await page.getByRole("link", { name: "All follow-ups" }).click();
  await expect(page.getByText("Final notice on 27 Dec")).toBeVisible();
});

test("replies: a new promise changes the forecast, and the dispute count holds", async ({ page }) => {
  await page.goto("/replies?reply=r18");
  await page.getByRole("button", { name: "Promise", exact: true }).click();
  await page.getByRole("button", { name: "Save as promise" }).click();
  await page.getByRole("button", { name: /Just this once/ }).click();
  await page.goto("/today");
  await expect(page.getByTestId("expected")).toHaveText("₹45,02,210");
  await page.goto("/replies?tab=disputes");
  await expect(page.getByText("is disputed across 6 invoices")).toBeVisible();
});

test("keyboard on Today: move, open, confirm, undo", async ({ page }) => {
  await page.goto("/today"); await expect(count(page)).toHaveText("12");
  await page.keyboard.press("j"); await page.keyboard.press("Enter");
  await expect(panel(page)).toContainText("Bharat Glass Industries");
  await page.keyboard.press("c"); await expect(count(page)).toHaveText("11");
  await page.keyboard.press("u"); await expect(count(page)).toHaveText("12");
  await page.keyboard.press("Escape"); await expect(panel(page)).toBeHidden();
});

for (const path of ["/today", "/customers", "/customers/trident-hardware-mart", "/replies", "/payments", "/payments/ganga/split", "/follow-ups", "/follow-ups/default", "/learned"])
  test(`fits phone and 1280 without sideways scrolling: ${path}`, async ({ page }) => {
    for (const w of [390, 768, 1280]) { await page.setViewportSize({ width: w, height: 844 }); await page.goto(path); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); }
  });
