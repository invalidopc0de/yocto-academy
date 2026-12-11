import { test, expect, boot, seed, toMenu, openModule } from "../helpers";
import { COURSE } from "../../src/data/course";

test("boot sequence leads to the system menu", async ({ page }) => {
  await seed(page);
  await page.goto("/");
  // bezel + boot screen
  await expect(page.locator("#bezel")).toBeVisible();
  await expect(page.locator("#boot-art")).toContainText("Y O C T O   A C A D E M Y");
  // skip button exists during boot (or boot already finished under reduced motion)
  await page.locator("#btn-boot").waitFor({ state: "visible", timeout: 15_000 });
  await page.locator("#btn-boot").click();
  await expect(page.locator(".screen-title", { hasText: "SYSTEM MENU" })).toBeVisible();
  await expect(page.locator(".screen-sub")).toContainText("SELECT A SOFTWARE DISK");
});

test("menu shows all ten module disks plus the exam disk", async ({ page }) => {
  await seed(page);
  await boot(page);
  const cards = page.locator(".disk-card");
  await expect(cards).toHaveCount(11);
  for (const m of COURSE) {
    await expect(page.locator(".disk-card", { hasText: m.title }).first()).toBeVisible();
  }
  await expect(page.locator(".disk-card", { hasText: "FINAL EXAMINATION" })).toBeVisible();
  await expect(page.locator(".disk-card", { hasText: "DISK 99" })).toContainText("GOLD SECTOR");
});

test("modules lock in sequence until the previous one is verified", async ({ page }) => {
  await seed(page); // fresh recruit
  await boot(page);
  // disk 1 open, disk 2 locked
  await expect(page.locator(".disk-card").nth(0)).not.toHaveClass(/locked/);
  await expect(page.locator(".disk-card").nth(1)).toHaveClass(/locked/);
  await expect(page.locator(".disk-card").nth(1)).toContainText("LOCKED");
  // clicking a locked disk complains instead of opening
  await page.locator(".disk-card").nth(1).click();
  await expect(page.locator("#status-hint")).toContainText("DISK LOCKED");
  // exam locked too
  await expect(page.locator(".disk-card", { hasText: "FINAL EXAMINATION" })).toContainText("LOCKED");
});

test("instructor mode unlocks everything", async ({ page }) => {
  await seed(page, { instructor: true });
  await boot(page);
  await expect(page.locator(".disk-card.locked")).toHaveCount(0);
  await expect(page.locator("#btn-instructor, .menu-foot .btn", { hasText: "INSTRUCTOR: ON" })).toBeVisible();
});

test("opening a module shows its pages and awards page XP", async ({ page }) => {
  await seed(page, { instructor: true });
  await boot(page);
  await openModule(page, "THE BIG PICTURE");
  await expect(page.locator("#ls-mod")).toContainText("MODULE 01/10");
  await expect(page.locator("#ls-page")).toContainText("PAGE 1 / 5");
  // page dots rendered
  await expect(page.locator(".pdot")).toHaveCount(5);
  // first visit awards +15 XP (topbar reflects it)
  await expect(page.locator("#tb-xp")).toHaveText("15 XP");
  // navigating keeps the header in sync
  await page.locator("#ls-next").click();
  await expect(page.locator("#ls-page")).toContainText("PAGE 2 / 5");
  await expect(page.locator("#tb-xp")).toHaveText("30 XP");
});

test("progress persists across reloads", async ({ page, context }) => {
  await seed(page, {
    instructor: true,
    xp: 400,
    pages: { m1: { "0": true, "1": true } },
  });
  await boot(page);
  await expect(page.locator("#tb-xp")).toHaveText("400 XP");
  await expect(page.locator(".disk-card", { hasText: "THE BIG PICTURE" })).toContainText("2/5 PAGES");
  await context.clearCookies();
  await page.reload();
  await page.locator("#btn-boot").waitFor({ state: "visible", timeout: 15_000 });
  await page.locator("#btn-boot").click();
  await expect(page.locator(".screen-title", { hasText: "SYSTEM MENU" })).toBeVisible();
  await expect(page.locator("#tb-xp")).toHaveText("400 XP");
  await expect(page.locator(".disk-card", { hasText: "THE BIG PICTURE" })).toContainText("2/5 PAGES");
});

test("topbar controls: sound toggle and phosphor cycle", async ({ page }) => {
  await seed(page, { sound: true });
  await boot(page);
  const sound = page.locator("#btn-sound");
  await expect(sound).toHaveText("SND:ON");
  await sound.click();
  await expect(sound).toHaveText("SND:OFF");
  const phos = page.locator("#btn-phos");
  await expect(phos).toHaveText("P1");
  await phos.click();
  await expect(phos).toHaveText("P3");
  await expect(page.locator("body")).toHaveAttribute("data-phos", "amber");
  await phos.click();
  await expect(page.locator("body")).toHaveAttribute("data-phos", "ice");
  await phos.click();
  await expect(phos).toHaveText("P1");
});

test("reset progress wipes the save", async ({ page }) => {
  await seed(page, { xp: 999, instructor: true });
  await boot(page);
  await expect(page.locator("#tb-xp")).toHaveText("999 XP");
  page.once("dialog", (d) => d.accept());
  await page.locator(".menu-foot .btn", { hasText: "RESET PROGRESS" }).click();
  await expect(page.locator("#tb-xp")).toHaveText("0 XP");
  await expect(page.locator(".disk-card").nth(1)).toHaveClass(/locked/);
});

test("menu navigation round-trip keeps state sane", async ({ page }) => {
  await seed(page, { instructor: true });
  await boot(page);
  await openModule(page, "RECIPES");
  await expect(page.locator("#ls-mod")).toContainText("MODULE 03/10");
  await toMenu(page);
  await expect(page.locator(".screen-title", { hasText: "SYSTEM MENU" })).toBeVisible();
  await openModule(page, "KEEPING TIME WITH CHRONY");
  await expect(page.locator("#ls-mod")).toContainText("MODULE 10/10");
});