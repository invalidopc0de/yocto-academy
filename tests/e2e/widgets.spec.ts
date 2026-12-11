/* Interactive widgets, driven by the course data itself: the specs read
   the same pairs/bugs/items the UI renders, so they survive content edits. */

import { test, expect, boot, seed, openModule, gotoPage } from "../helpers";
import { COURSE } from "../../src/data/course";
import type { CourseModule, WidgetConfig } from "../../src/types";

function widgetOf(moduleId: string, type: WidgetConfig["type"]) {
  const m = COURSE.find((x) => x.id === moduleId) as CourseModule;
  const i = m.pages.findIndex((p) => p.widget?.type === type);
  expect(i, moduleId + " has a " + type + " widget").toBeGreaterThanOrEqual(0);
  return { m, i, w: m.pages[i].widget as WidgetConfig };
}

async function openWidget(page: import("@playwright/test").Page, moduleId: string, type: WidgetConfig["type"]) {
  const { m, i } = widgetOf(moduleId, type);
  await seed(page, { instructor: true });
  await boot(page);
  await openModule(page, m.title);
  await gotoPage(page, i);
  return widgetOf(moduleId, type).w;
}

test("M1 · match widget: pair every term with its definition", async ({ page }) => {
  const w = await openWidget(page, "m1", "match");
  await expect(page.locator(".match-wrap")).toBeVisible();
  const xpBefore = parseInt((await page.locator("#tb-xp").textContent()) || "0", 10);

  for (const pair of w.pairs!) {
    await page.locator(".match-col").first().locator("button", { hasText: pair.t }).first().click();
    await page.locator(".match-col").nth(1).locator("button", { hasText: pair.d }).first().click();
  }
  await expect(page.locator(".match-status")).toContainText("ALL PAIRS MATCHED ★");
  const xpAfter = parseInt((await page.locator("#tb-xp").textContent()) || "0", 10);
  expect(xpAfter).toBe(xpBefore + 25);
});

test("M3 · order widget: the BitBake task pipeline in the right order", async ({ page }) => {
  const w = await openWidget(page, "m3", "order");
  await expect(page.locator(".order-wrap")).toBeVisible();
  // items are stored in correct order; click the pool chips accordingly
  for (const item of w.items as string[]) {
    await page.locator(".order-pool button.ochip", { hasText: item }).first().click();
  }
  await expect(page.locator(".order-msg")).toHaveClass(/ok/);
  await expect(page.locator(".order-msg")).toContainText(/PERFECT PIPELINE|exactly the order/i);
  await expect(page.locator(".slot.ok")).toHaveCount((w.items as string[]).length);
});

test("M3 · order widget: wrong order is rejected, slots can be taken back", async ({ page }) => {
  const w = await openWidget(page, "m3", "order");
  const items = w.items as string[];
  // place two chips swapped (if there are at least 3 items)
  await page.locator(".order-pool button.ochip", { hasText: items[1] }).first().click();
  await page.locator(".order-pool button.ochip", { hasText: items[0] }).first().click();
  for (const item of items.slice(2)) {
    await page.locator(".order-pool button.ochip", { hasText: item }).first().click();
  }
  await expect(page.locator(".order-msg")).toHaveClass(/bad/);
  await expect(page.locator(".order-msg")).toContainText("NOT QUITE");
  // take the first two slots back and re-place correctly
  await page.locator(".slot").nth(0).click();
  await page.locator(".slot").nth(1).click();
  await page.locator(".order-pool button.ochip", { hasText: items[0] }).first().click();
  await page.locator(".order-pool button.ochip", { hasText: items[1] }).first().click();
  await expect(page.locator(".order-msg")).toHaveClass(/ok/);
});

test("M3 · spotbug widget: find every legacy-syntax bug", async ({ page }) => {
  const w = await openWidget(page, "m3", "spotbug");
  await expect(page.locator(".bug-wrap")).toBeVisible();
  for (const bug of w.bugs!) {
    await page.locator(".bugline").nth(bug.line - 1).click();
  }
  await expect(page.locator(".bp-item", { hasText: "ALL BUGS FOUND" })).toBeVisible();
  await expect(page.locator(".bug-found")).toHaveCount(w.bugs!.length);
  // clicking a clean line complains but finds nothing new
  const cleanLine = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find((n) => !w.bugs!.some((b) => b.line === n + 1));
  if (cleanLine != null) {
    await page.locator(".bugline").nth(cleanLine).click();
    await expect(page.locator(".bp-item", { hasText: "no bug here" })).toBeVisible();
  }
});

test("M4 · picker widget: assemble the correct layer stack", async ({ page }) => {
  const w = await openWidget(page, "m4", "picker");
  await expect(page.locator(".pk-scenario")).toContainText("PRODUCT:");
  for (const layer of w.layers!.filter((l) => l.ok)) {
    await page.locator("button.pk-chip", { hasText: layer.name }).first().click();
  }
  await page.locator("button", { hasText: "ASSEMBLE bblayers.conf" }).click();
  await expect(page.locator(".pk-verdict")).toContainText("STACK ASSEMBLED CORRECTLY");
  await expect(page.locator(".pk-out")).toContainText("BBLAYERS");
});

test("M4 · picker widget: traps are called out", async ({ page }) => {
  const w = await openWidget(page, "m4", "picker");
  // pick one correct and one trap
  const good = w.layers!.find((l) => l.ok)!;
  const trap = w.layers!.find((l) => !l.ok)!;
  await page.locator("button.pk-chip", { hasText: good.name }).first().click();
  await page.locator("button.pk-chip", { hasText: trap.name }).first().click();
  await page.locator("button", { hasText: "ASSEMBLE bblayers.conf" }).click();
  await expect(page.locator(".pk-chip.wrong")).toHaveCount(1);
  await expect(page.locator(".pk-verdict")).not.toContainText("STACK ASSEMBLED CORRECTLY");
  await expect(page.locator(".pk-verdict")).toContainText("✘");
  // reset brings it back
  await page.locator("button", { hasText: "RESET SELECTION" }).click();
  await expect(page.locator(".pk-chip.on")).toHaveCount(0);
});

test("M5 · builder widget: compose, build, boot a custom image", async ({ page }) => {
  const w = await openWidget(page, "m5", "builder");
  await expect(page.locator(".bd-opts")).toContainText("BASE: core-image-minimal");
  await expect(page.locator(".bd-out")).toContainText("Choose your ingredients");

  // tick the first package option and the first feature option
  const boxes = page.locator(".bd-opt input[type=checkbox]");
  await expect(boxes).toHaveCount(w.options!.length);
  await boxes.nth(0).check();
  const featureIdx = w.options!.findIndex((o) => o.type === "feature");
  if (featureIdx >= 0) await boxes.nth(featureIdx).check();

  // recipe preview follows the choices
  const preview = page.locator("pre.code[data-lang=bb]");
  await expect(preview).toContainText("Blinken OS");
  await expect(preview).toContainText(/IMAGE_INSTALL|IMAGE_FEATURES/);

  await page.locator("button", { hasText: "BUILD IMAGE" }).click();
  await expect(page.locator(".bd-out")).toContainText("blinken-os-qemux86-64.ext4", { timeout: 20_000 });
  await page.locator("button", { hasText: "BOOT IN QEMU" }).click();
  await expect(page.locator(".bd-out")).toContainText("pattern: heartbeat", { timeout: 20_000 });
});

test("M7 · classify widget: judge production practices", async ({ page }) => {
  const w = await openWidget(page, "m7", "classify");
  await expect(page.locator(".cl-wrap")).toBeVisible();
  const items = w.items as { s: string; good: boolean }[];
  for (const it of items) {
    await page.locator(".cl-btns button", { hasText: it.good ? "GOOD" : "BAD" }).first().click();
    await expect(page.locator(".cl-feedback")).toBeVisible();
    await page.locator("button.q-next").click();
  }
  await expect(page.locator(".cl-count")).toContainText("ROUND COMPLETE");
  await expect(page.locator(".cl-score")).toContainText("SCORE: " + items.length + " / " + items.length);
  await expect(page.locator(".cl-wrap")).toContainText("FLAWLESS");
});

test("doc pages render with syntax highlighting and citation captions", async ({ page }) => {
  await seed(page, { instructor: true });
  await boot(page);
  // m03 page 1 shows a real .bb recipe: variables, inherit, do_* tasks
  await openModule(page, "RECIPES");
  const body = page.locator("#ls-body");
  const bb = body.locator("pre.code[data-lang=bb]");
  await expect(bb.first()).toBeVisible();
  // highlighter fired: token spans present inside the block
  await expect(bb.first().locator("span.v").first()).toBeVisible();   // ${VARS} / UPPER_CASE
  await expect(bb.first().locator("span.k, span.t, span.o").first()).toBeVisible(); // inherit / do_* / := etc.
  // every cited code block grew its auto 📖 caption (prose citations use
  // inline span.code-cap, so count only captions directly after a pre)
  const cited = await body.locator("pre.code[data-ref]").count();
  const caps = await body.locator("pre.code[data-ref] + .code-cap").count();
  expect(cited).toBeGreaterThan(0);
  expect(caps).toBe(cited);
  // captions link out
  const href = await body.locator(".code-cap a").first().getAttribute("href");
  expect(href).toMatch(/^https:\/\//);
});