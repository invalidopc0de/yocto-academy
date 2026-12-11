/* The three reference overlays: glossary, reference card, sources. */

import { test, expect, boot, seed } from "../helpers";
import { GLOSSARY } from "../../src/data/glossary";
import { REF_INDEX } from "../../src/data/references";
import { SOURCES } from "../../src/data/sources";

test("glossary: all terms, live search, no-match state", async ({ page }) => {
  await seed(page);
  await boot(page);
  await page.locator("#btn-gloss").click();
  const overlay = page.locator("#overlay-gloss");
  await expect(overlay).toBeVisible();
  await expect(overlay.locator(".gterm")).toHaveCount(GLOSSARY.length);

  // search filters by term and definition
  await overlay.locator("input[type=search]").fill("suricatta");
  await expect(overlay.locator(".gterm")).toHaveCount(1);
  await expect(overlay.locator(".gterm")).toContainText("meerkat");

  await overlay.locator("input[type=search]").fill("zzz-nothing");
  await expect(overlay.locator(".gterm")).toHaveCount(1);
  await expect(overlay.locator(".gterm")).toContainText("NO MATCHES");

  // Escape closes
  await page.keyboard.press("Escape");
  await expect(overlay).toBeHidden();
});

test("glossary: new-tool terms are present", async ({ page }) => {
  await seed(page);
  await boot(page);
  await page.locator("#btn-gloss").click();
  const overlay = page.locator("#overlay-gloss");
  for (const term of ["kas", "SWUpdate", ".swu", "sw-description", "suricatta", "chrony", "chronyd / chronyc", "driftfile (chrony)", "makestep (chrony)"]) {
    await expect(overlay.locator(".gterm", { hasText: term }).first(), "glossary has " + term).toBeVisible();
  }
});

test("reference card: every indexed command is listed with its source", async ({ page }) => {
  await seed(page);
  await boot(page);
  await page.locator(".menu-foot .btn", { hasText: "REFERENCE CARD" }).click();
  const overlay = page.locator("#overlay-refs");
  await expect(overlay).toBeVisible();
  const rows = overlay.locator("#ref-table tbody tr");
  await expect(rows).toHaveCount(REF_INDEX.length);
  // spot-check entries from each generation of the course
  for (const probe of ["bitbake core-image-minimal", "devtool finish", "pipx install kas", "swupdate -c -i <file.swu>", "chronyc waitsync"]) {
    await expect(rows.filter({ hasText: probe }).first(), "reference lists " + probe).toBeVisible();
  }
  // every row links out
  const links = overlay.locator("#ref-table tbody a[target=_blank]");
  await expect(links).toHaveCount(REF_INDEX.length);
});

test("sources: the verification list is complete", async ({ page }) => {
  await seed(page);
  await boot(page);
  await page.locator(".menu-foot .btn", { hasText: "SOURCES" }).click();
  const overlay = page.locator("#overlay-src");
  await expect(overlay).toBeVisible();
  await expect(overlay.locator(".src-list > div")).toHaveCount(SOURCES.length);
  await expect(overlay.locator(".src-list")).toContainText("meta-swupdate");
  await expect(overlay.locator(".src-list")).toContainText("chrony");
  await expect(overlay.locator(".src-list")).toContainText("kas");
  // backdrop click closes
  await overlay.click({ position: { x: 5, y: 5 } });
  await expect(overlay).toBeHidden();
});

test("overlays are reachable from the menu and from the topbar", async ({ page }) => {
  await seed(page);
  await boot(page);
  // topbar DICT
  await page.locator("#btn-gloss").click();
  await expect(page.locator("#overlay-gloss")).toBeVisible();
  await page.locator("#overlay-gloss .ovl-close").click();
  await expect(page.locator("#overlay-gloss")).toBeHidden();
  // menu footer buttons
  await page.locator(".menu-foot .btn", { hasText: "GLOSSARY" }).click();
  await expect(page.locator("#overlay-gloss")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#overlay-gloss")).toBeHidden();
});