import { test as base, expect, type Page } from "@playwright/test";
import type { SaveState } from "../src/types";

/* Shared helpers for the e2e specs.
   - every test watches for uncaught page errors and console errors
     (favicon/font noise is filtered: external resources are blocked anyway)
   - external font CDNs are aborted so tests never depend on the network
   - seeds can preset localStorage before the app loads */

export const SAVE_KEY = "yocto-academy-v1";

export const test = base.extend<{ errors: string[] }>({
  errors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push("pageerror: " + err.message));
    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      const t = msg.text();
      if (/favicon|404|fonts\.(googleapis|gstatic)/i.test(t)) return;
      errors.push("console: " + t);
    });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
    await use(errors);
    expect(errors, "no unexpected console/page errors").toEqual([]);
  },
});

export function seedSave(overrides: Partial<SaveState> = {}) {
  const state: SaveState = {
    xp: 0, pages: {}, widgets: {}, quizzes: {}, bonus: {}, exam: null, name: "",
    sound: false, phos: "green", instructor: false,
    ...overrides,
  };
  return JSON.stringify(state);
}

/* Boot is instant under reduced motion; just dismiss it. */
export async function boot(page: Page) {
  await page.goto("/");
  const skip = page.locator("#boot-skip");
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.locator("#btn-boot").waitFor({ state: "visible", timeout: 15_000 });
  await page.locator("#btn-boot").click();
  await expect(page.locator(".screen-title", { hasText: "SYSTEM MENU" })).toBeVisible();
}

/* Land on the menu from anywhere (topbar MENU button). */
export async function toMenu(page: Page) {
  await page.locator("#btn-menu").click();
  await expect(page.locator(".screen-title", { hasText: "SYSTEM MENU" })).toBeVisible();
}

/* Preset the save (instructor mode, progress…) before the app loads. */
export async function seed(page: Page, overrides: Partial<SaveState> = {}) {
  await page.addInitScript(
    ([k, v]) => localStorage.setItem(k as string, v as string),
    [SAVE_KEY, seedSave(overrides)] as const,
  );
}

/* From the currently open module's first page, walk to page `index`. */
export async function gotoPage(page: Page, index: number) {
  for (let i = 0; i < index; i++) {
    await page.locator("#ls-next").click();
    await page.waitForTimeout(50);
  }
}

/* Open a module disk by its title. */
export async function openModule(page: Page, title: string) {
  await page.locator(".disk-card", { hasText: title }).first().click();
  await expect(page.locator("#ls-title", { hasText: title })).toBeVisible();
}

/* Advance N lesson pages via the NEXT button. */
export async function nextPage(page: Page, n = 1) {
  for (let i = 0; i < n; i++) {
    await page.locator("#ls-next").click();
    await page.waitForTimeout(60);
  }
}

/* Click a terminal suggestion chip by its label. */
export async function chip(page: Page, label: string) {
  await page.locator("button.chip", { hasText: label }).first().click();
}

/* Wait until the terminal printed a line containing text. */
export async function termSays(page: Page, text: string, timeout = 15_000) {
  await expect(page.locator(".term-out", { hasText: text }).first()).toBeVisible({ timeout });
}

/* Answer a quiz (module or exam) correctly, driven by the data itself. */
export async function answerQuizCorrectly(page: Page, answers: number[]) {
  for (const a of answers) {
    await page.locator(".q-opts .q-opt").nth(a).click();
    await page.locator(".q-next").click();
  }
}

export { expect };