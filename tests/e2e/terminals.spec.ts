/* The simulated build-host terminals: one spec per scenario module.
   Missions follow the documented command flows; each ends with the
   mission checklist fully checked and the +25 XP widget award. */

import { test, expect, boot, seed, openModule, gotoPage, chip, termSays, toMenu } from "../helpers";
import { COURSE } from "../../src/data/course";

async function openTerminalModule(page: import("@playwright/test").Page, moduleId: string) {
  const m = COURSE.find((x) => x.id === moduleId)!;
  const wi = m.pages.findIndex((p) => p.widget?.type === "terminal");
  expect(wi, moduleId + " has a terminal page").toBeGreaterThanOrEqual(0);
  await seed(page, { instructor: true });
  await boot(page);
  await openModule(page, m.title);
  await gotoPage(page, wi);
  await expect(page.locator(".term-box")).toBeVisible();
}

async function missionDone(page: import("@playwright/test").Page, checks: number) {
  await expect(page.locator(".chk-done")).toHaveCount(checks);
  await expect(page.locator(".widget-done")).toContainText("INTERACTION COMPLETE");
}

test("M2 · first build mission: env → config → fragment → build → QEMU", async ({ page }) => {
  await openTerminalModule(page, "m2");
  await termSays(page, "Type 'help'", 15_000);

  await chip(page, "source ./layers/openembedded-core/oe-init-build-env");
  await termSays(page, "build environment initialized");

  await chip(page, "cat conf/local.conf");
  await termSays(page, "defaults per the docs");

  await chip(page, "bitbake-config-build enable-fragment core/yocto/root-login-with-empty-password");
  await termSays(page, "root-login-with-empty-password enabled.");

  await chip(page, "bitbake core-image-minimal");
  await termSays(page, "Recipes of target core-image-minimal is complete.");

  await chip(page, "runqemu qemux86-64 snapshot nographic");
  await termSays(page, "Welcome! You are inside the image");

  await chip(page, "uname -a");
  await termSays(page, "Linux qemux86-64 6.18.0 #1");

  await chip(page, "exit");
  await termSays(page, "Connection to QEMU closed.");

  await missionDone(page, 4);
});

test("M2 · terminal guards: no build before env, login denied without fragment", async ({ page }) => {
  await openTerminalModule(page, "m2");
  await termSays(page, "Type 'help'", 15_000);

  await chip(page, "bitbake core-image-minimal");
  await termSays(page, "OE build environment not initialized.");

  await chip(page, "source ./layers/openembedded-core/oe-init-build-env");
  await termSays(page, "build environment initialized");
  await chip(page, "bitbake core-image-minimal");
  await termSays(page, "Recipes of target core-image-minimal is complete.");
  await chip(page, "runqemu qemux86-64 snapshot nographic");
  await termSays(page, "Login failed. The modern default denies root login");
});

test("M6 · devtool inner loop: add → edit → build → deploy → finish", async ({ page }) => {
  await openTerminalModule(page, "m6");
  await termSays(page, "Type 'help'", 15_000);

  await chip(page, "devtool add https://github.com/acme/blinkenlights");
  await termSays(page, "Creating recipe in workspace");

  await chip(page, "devtool edit-recipe blinkenlights");
  await termSays(page, "inherit cmake systemd");

  await chip(page, "devtool build blinkenlights");
  await termSays(page, "Recipes of target blinkenlights is complete.");

  await chip(page, "devtool deploy-target blinkenlights root@192.168.7.2");
  await termSays(page, "Deploy complete");

  await chip(page, "bitbake-getvar -r blinkenlights WORKDIR");
  await termSays(page, "Variable WORKDIR:");

  await chip(page, "devtool finish blinkenlights ../../meta-blinken");
  await termSays(page, "The recipe now builds from your layer");

  await missionDone(page, 4);
});

test("M8 · kas mission: install → checkout → dump → build → lock", async ({ page }) => {
  await openTerminalModule(page, "m8");
  await termSays(page, "Type 'help'", 15_000);

  await chip(page, "pipx install kas");
  await termSays(page, "kas installed — pipx is the documented install path");

  await chip(page, "kas checkout kas.yml");
  await termSays(page, "3 layers enabled");

  await chip(page, "kas dump");
  await termSays(page, "flat, merged configuration");

  await chip(page, "kas build kas.yml");
  await termSays(page, "Recipes of target core-image-minimal is complete.");

  await chip(page, "kas lock kas.yml");
  await termSays(page, "lockfile written");

  await missionDone(page, 5);
});

test("M8 · kas guards: no kas before install, dump needs checkout", async ({ page }) => {
  await openTerminalModule(page, "m8");
  await termSays(page, "Type 'help'", 15_000);

  await chip(page, "kas build kas.yml");
  await termSays(page, "kas: command not found");

  await chip(page, "pipx install kas");
  await termSays(page, "kas installed");
  await chip(page, "kas dump");
  await termSays(page, "kas dump needs the repositories first");
});

test("M9 · swupdate mission: check → dry-run → install → versions → daemon", async ({ page }) => {
  await openTerminalModule(page, "m9");
  await termSays(page, "Type 'help'", 15_000);

  await chip(page, "cat sw-description");
  await termSays(page, "the manifest inside every .swu");

  await chip(page, "swupdate -c -i product-1.1.0.swu");
  await termSays(page, "SWU file check: OK");

  await chip(page, "swupdate -n -i product-1.1.0.swu");
  await termSays(page, "Dry run complete. The device is untouched.");

  await chip(page, "swupdate -i product-1.1.0.swu -v");
  await termSays(page, "Update installation completed successfully.");

  await chip(page, "cat /etc/sw-versions");
  await termSays(page, "install-if-different / install-if-higher");

  await chip(page, "systemctl start swupdate.service");
  await termSays(page, "the device now checks in with the update server on its own");

  await missionDone(page, 5);
});

test("M10 · chrony mission: tracking → sources → makestep → waitsync → config", async ({ page }) => {
  await openTerminalModule(page, "m10");
  await termSays(page, "Type 'help'", 15_000);

  await chip(page, "chronyc tracking");
  await termSays(page, "Leap status     : Normal");

  await chip(page, "chronyc sources");
  await termSays(page, "not selectable");

  await chip(page, "chronyc makestep");
  await termSays(page, "stepping the system clock");

  await chip(page, "chronyc waitsync 30 0.01");
  await termSays(page, "synchronised, exiting 0");

  await chip(page, "cat /etc/chrony.conf");
  await termSays(page, "all chrony.conf(5) directives");

  await missionDone(page, 4);
});

test("terminals refuse nonsense and keep the jokes", async ({ page }) => {
  await openTerminalModule(page, "m8");
  await termSays(page, "Type 'help'", 15_000);

  const input = page.locator(".term-in input");
  await input.fill("rm -rf /");
  await input.press("Enter");
  await termSays(page, "REFUSED. This is a floppy disk");

  await input.fill("coffee");
  await input.press("Enter");
  await termSays(page, "Caffeine level: optimal");

  await input.fill("notacommand");
  await input.press("Enter");
  await termSays(page, "notacommand: command not found.");

  // history + tab completion still work
  await input.press("ArrowUp");
  await expect(input).toHaveValue("notacommand");
  await input.fill("kas-cont");
  await input.press("Tab"); // unique prefix completes
  await expect(input).toHaveValue("kas-container ");
  await input.fill("ka");
  await input.press("Tab"); // ambiguous: lists candidates
  await termSays(page, "kas-container");
});

test("terminal completion awards the widget XP exactly once", async ({ page }) => {
  await openTerminalModule(page, "m10");
  await termSays(page, "Type 'help'", 15_000);
  const before = await page.locator("#tb-xp").textContent();

  await chip(page, "chronyc tracking");
  await termSays(page, "Leap status     : Normal");
  await chip(page, "chronyc sources");
  await termSays(page, "not selectable");
  await chip(page, "chronyc makestep");
  await termSays(page, "stepping the system clock");
  await chip(page, "cat /etc/chrony.conf");
  await termSays(page, "all chrony.conf(5) directives");
  await expect(page.locator(".widget-done")).toBeVisible();

  const after = await page.locator("#tb-xp").textContent();
  expect(parseInt(after || "0", 10)).toBe(parseInt(before || "0", 10) + 25);

  // re-running the mission (fresh mount, same save) must not award again
  await toMenu(page);
  const m = COURSE.find((x) => x.id === "m10")!;
  const wi = m.pages.findIndex((p) => p.widget?.type === "terminal");
  await openModule(page, m.title);
  await gotoPage(page, wi);
  await termSays(page, "Type 'help'", 15_000);
  await chip(page, "chronyc tracking");
  await termSays(page, "Leap status     : Normal");
  await chip(page, "chronyc sources");
  await termSays(page, "not selectable");
  await chip(page, "chronyc makestep");
  await termSays(page, "stepping the system clock");
  await chip(page, "cat /etc/chrony.conf");
  await termSays(page, "all chrony.conf(5) directives");
  await expect(page.locator(".widget-done")).toBeVisible();
  await expect(page.locator("#tb-xp")).toHaveText(after || "");
});