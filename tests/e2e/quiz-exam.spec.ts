/* Quiz engine, module completion, the 12-question final exam and the
   diploma. Answers come from the course data, never hardcoded. */

import { test, expect, boot, seed, openModule, toMenu } from "../helpers";
import { COURSE } from "../../src/data/course";
import { EXAM_QUESTIONS } from "../../src/data/exam";

function quizOf(moduleId: string) {
  const m = COURSE.find((x) => x.id === moduleId)!;
  const i = m.pages.findIndex((p) => p.quiz);
  expect(i, moduleId + " has a quiz page").toBeGreaterThanOrEqual(0);
  return { m, i, quiz: m.pages[i].quiz! };
}

async function openQuiz(page: import("@playwright/test").Page, moduleId: string) {
  const { m, i, quiz } = quizOf(moduleId);
  await seed(page, { instructor: true });
  await boot(page);
  await openModule(page, m.title);
  // walk to the quiz page
  for (let k = 0; k < i; k++) {
    await page.locator("#ls-next").click();
    await page.waitForTimeout(40);
  }
  await expect(page.locator(".quiz")).toBeVisible();
  return quiz;
}

async function answerAll(page: import("@playwright/test").Page, answers: number[]) {
  for (const a of answers) {
    await page.locator(".q-opts .q-opt").nth(a).click();
    await expect(page.locator(".q-feedback")).toBeVisible();
    await page.locator(".q-next").click();
  }
}

test("module quiz: correct answers verify the disk and award the bonus", async ({ page }) => {
  const quiz = await openQuiz(page, "m1");
  await expect(page.locator(".q-progress")).toContainText("QUESTION 1/" + quiz.qs.length);
  // answer Q1, then verify Q2's markup renders as markup, not as literal text
  await page.locator(".q-opts .q-opt").nth(quiz.qs[0].a).click();
  await page.locator(".q-next").click();
  await expect(page.locator(".q-text .term-inline")).toContainText("apt");
  await answerAll(page, quiz.qs.slice(1).map((q) => q.a));
  await expect(page.locator(".q-result")).toBeVisible();
  await expect(page.locator(".score.pass")).toContainText(quiz.qs.length + "/" + quiz.qs.length);
  await expect(page.locator(".stamp")).toContainText("DISK VERIFIED");
  await expect(page.locator(".md-sub")).toContainText("MODULE COMPLETE! +100 XP BONUS AWARDED.");
  // m1 is not the last module -> NEXT MODULE offered
  await expect(page.locator("button", { hasText: "NEXT MODULE ▶" })).toBeVisible();
});

test("module quiz: feedback explains every answer and cites sources", async ({ page }) => {
  const quiz = await openQuiz(page, "m1");
  // answer the first question wrongly on purpose
  const wrong = (quiz.qs[0].a + 1) % quiz.qs[0].opts.length;
  await page.locator(".q-opts .q-opt").nth(wrong).click();
  const fb = page.locator(".q-feedback.bad");
  await expect(fb).toContainText("NOT QUITE");
  await expect(fb).toContainText(quiz.qs[0].why.slice(0, 30));
  if (quiz.qs[0].ref) {
    const link = fb.locator("a");
    await expect(link).toBeVisible();
    expect(await link.getAttribute("href")).toBe(quiz.qs[0].ref.url);
  }
  // the correct option is highlighted
  await expect(page.locator(".q-opt.ok")).toHaveCount(1);
  await expect(page.locator(".q-opt.bad")).toHaveCount(1);
});

test("module quiz: failing below the threshold offers a retry", async ({ page }) => {
  const quiz = await openQuiz(page, "m1");
  const n = quiz.qs.length;
  const need = Math.ceil(n * 0.7);
  // answer everything wrong -> 0 correct, always below the threshold
  const answers = quiz.qs.map((q) => (q.a + 1) % q.opts.length);
  await answerAll(page, answers);
  await expect(page.locator(".score.fail")).toContainText("0/" + n);
  await expect(page.locator(".md-sub")).toContainText("NEED " + need + "/" + n + " TO PASS");
  await expect(page.locator("button", { hasText: "RETRY QUIZ" })).toBeVisible();
  // retry restarts at question 1 with a clean slate
  await page.locator("button", { hasText: "RETRY QUIZ" }).click();
  await expect(page.locator(".q-progress")).toContainText("QUESTION 1/" + n);
  await expect(page.locator(".q-result")).toHaveCount(0);
});

test("final exam: twelve questions, then the diploma", async ({ page }) => {
  await seed(page, { instructor: true });
  await boot(page);
  await page.locator(".disk-card", { hasText: "FINAL EXAMINATION" }).click();
  await expect(page.locator("#ls-mod")).toContainText("DISK 99");
  await expect(page.locator("#ls-page")).toContainText("12 QUESTIONS");
  await answerAll(page, EXAM_QUESTIONS.map((q) => q.a));
  // pass goes straight to the certificate
  await expect(page.locator(".screen-title", { hasText: "CERTIFICATION COMPLETE" })).toBeVisible();
  await page.locator("input[aria-label='name for the diploma']").fill("Cadet Mark");
  await page.locator("button", { hasText: "MINT DIPLOMA" }).click();
  const pre = page.locator(".cert-pre");
  await expect(pre).toContainText("THIS CERTIFIES THAT");
  await expect(pre).toContainText("CADET MARK");
  await expect(pre).toContainText("PASSED THE FINAL EXAMINATION");
  await expect(page.locator("button", { hasText: "DOWNLOAD AS .TXT" })).toBeVisible();
});

test("exam refusing downgrades of effort: a failed exam keeps you in the quiz", async ({ page }) => {
  await seed(page, { instructor: true });
  await boot(page);
  await page.locator(".disk-card", { hasText: "FINAL EXAMINATION" }).click();
  // answer everything wrong
  const answers = EXAM_QUESTIONS.map((q) => (q.a + 1) % q.opts.length);
  await answerAll(page, answers);
  const need = Math.ceil(EXAM_QUESTIONS.length * 0.7);
  await expect(page.locator(".score.fail")).toContainText("0/" + EXAM_QUESTIONS.length);
  await expect(page.locator(".md-sub")).toContainText("NEED " + need + "/" + EXAM_QUESTIONS.length);
  await expect(page.locator("button", { hasText: "RETRY QUIZ" })).toBeVisible();
});

test("a certified recruit goes straight to the diploma", async ({ page }) => {
  await seed(page, {
    instructor: true,
    exam: { pass: true, score: 12, total: 12, name: "Graduate" },
  });
  await boot(page);
  await expect(page.locator(".disk-card", { hasText: "FINAL EXAMINATION" })).toContainText("CERTIFIED");
  await page.locator(".disk-card", { hasText: "FINAL EXAMINATION" }).click();
  await expect(page.locator(".screen-title", { hasText: "CERTIFICATION COMPLETE" })).toBeVisible();
  await expect(page.locator(".cert-pre")).toContainText("GRADUATE");
});

test("finishing the last module offers the exam, not another module", async ({ page }) => {
  const { m, i } = quizOf("m10");
  await seed(page, { instructor: true });
  await boot(page);
  await openModule(page, m.title);
  for (let k = 0; k < i; k++) {
    await page.locator("#ls-next").click();
    await page.waitForTimeout(40);
  }
  const quiz = m.pages[i].quiz!;
  await answerAll(page, quiz.qs.map((q) => q.a));
  await expect(page.locator("button", { hasText: "TAKE THE FINAL EXAM" })).toBeVisible();
  await expect(page.locator("button", { hasText: "NEXT MODULE" })).toHaveCount(0);
});

test("quiz progress is recorded per module", async ({ page }) => {
  const quiz = await openQuiz(page, "m2");
  await answerAll(page, quiz.qs.map((q) => q.a));
  await expect(page.locator(".stamp")).toContainText("DISK VERIFIED");
  await toMenu(page);
  await expect(page.locator(".disk-card", { hasText: "SETTING UP THE LAB" })).toContainText("VERIFIED");
  // and the next disk unlocked itself
  await expect(page.locator(".disk-card").nth(2)).not.toHaveClass(/locked/);
});