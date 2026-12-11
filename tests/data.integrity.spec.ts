/* Data-integrity suite — runs in Node, no browser needed.
   These are the invariants the course promises: every command cited,
   every URL on an approved domain, every quiz well-formed, every
   terminal simulation internally consistent. */

import { test, expect } from "@playwright/test";
import { COURSE } from "../src/data/course";
import { EXAM_QUESTIONS } from "../src/data/exam";
import { GLOSSARY } from "../src/data/glossary";
import { REF_INDEX } from "../src/data/references";
import { SOURCES } from "../src/data/sources";
import { termScenarioSetup } from "../src/data/terminals/setup";
import { termScenarioDevtool } from "../src/data/terminals/devtool";
import { termScenarioKas } from "../src/data/terminals/kas";
import { termScenarioSwupdate } from "../src/data/terminals/swupdate";
import { termScenarioChrony } from "../src/data/terminals/chrony";

const ALLOWED_DOMAINS = [
  "docs.yoctoproject.org",
  "www.yoctoproject.org",
  "wiki.yoctoproject.org",
  "bootlin.com",
  "layers.openembedded.org",
  "kas.readthedocs.io",
  "github.com",
  "sbabic.github.io",
  "chrony-project.org",
  "swupdate.org",
];

function checkDomain(url: string, where: string) {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    throw new Error(where + ": malformed URL " + url);
  }
  expect(ALLOWED_DOMAINS, where + ": domain of " + url).toContain(host);
}

test("course has 10 well-formed modules", () => {
  expect(COURSE).toHaveLength(10);
  const ids = new Set<string>();
  COURSE.forEach((m, i) => {
    expect(m.id, "module " + i + " id").toMatch(/^m\d+$/);
    expect(ids.has(m.id), "duplicate module id " + m.id).toBe(false);
    ids.add(m.id);
    expect(m.num, m.id + " num").toBe(i + 1);
    expect(m.title.length, m.id + " title").toBeGreaterThan(3);
    expect(m.blurb.length, m.id + " blurb").toBeGreaterThan(10);
    expect(m.pages.length, m.id + " pages").toBeGreaterThanOrEqual(4);
    // every module ends with a quiz page
    const last = m.pages[m.pages.length - 1];
    expect(last.quiz, m.id + " must end with a quiz").toBeTruthy();
    expect(last.doc || last.widget, m.id + " quiz page must not mix content").toBeFalsy();
  });
});

test("every module quiz is well-formed and answers are distributed", () => {
  for (const m of COURSE) {
    for (const p of m.pages) {
      if (!p.quiz) continue;
      const qs = p.quiz.qs;
      expect(qs.length, m.id + " quiz size").toBeGreaterThanOrEqual(3);
      const allSame = qs.every((q) => q.a === qs[0].a);
      expect(allSame, m.id + " quiz: all answers at the same index").toBe(false);
      for (const q of qs) {
        expect(q.opts.length, m.id + ": options").toBeGreaterThanOrEqual(3);
        expect(q.a, m.id + ": answer index in range").toBeLessThan(q.opts.length);
        expect(q.a).toBeGreaterThanOrEqual(0);
        expect(q.why.length, m.id + ": explanation").toBeGreaterThan(20);
        if (q.ref) checkDomain(q.ref.url, m.id + " quiz ref");
      }
    }
  }
});

test("every code block in every doc page carries a documentation citation", () => {
  for (const m of COURSE) {
    for (const [pi, p] of m.pages.entries()) {
      if (!p.doc) continue;
      const where = m.id + " page " + (pi + 1);
      const blocks = p.doc.match(/<pre class="code"/g) || [];
      const refs = p.doc.match(/data-ref="/g) || [];
      expect(blocks.length, where + ": pre.code count == data-ref count").toBe(refs.length);
      for (const ref of p.doc.matchAll(/data-ref="([^"]+)"/g)) checkDomain(ref[1], where + " data-ref");
      for (const href of p.doc.matchAll(/href="(https?:\/\/[^"]+)"/g)) checkDomain(href[1], where + " href");
      for (const lang of p.doc.matchAll(/data-lang="([^"]+)"/g)) {
        expect(["bb", "sh", "conf", "wks", "json", "tree", "yaml", "cfg", "none"], where + " data-lang").toContain(lang[1]);
      }
      // no raw placeholders that would render as HTML tags
      expect(p.doc.match(/<(?!\/?(?:p|h[1-6]|div|span|pre|code|table|thead|tbody|tr|td|th|ul|ol|li|em|b|i|a|br|strong|kbd|samp|sub|sup|small|mark|blockquote|hr|dl|dt|dd|cite|var|q)\b)[a-z]+>/i),
        where + ": unexpected raw tag").toBeNull();
    }
  }
});

test("final exam: 12 questions, distributed answers, all cited", () => {
  expect(EXAM_QUESTIONS).toHaveLength(12);
  const allSame = EXAM_QUESTIONS.every((q) => q.a === EXAM_QUESTIONS[0].a);
  expect(allSame, "exam: all answers at the same index").toBe(false);
  for (const q of EXAM_QUESTIONS) {
    expect(q.opts.length).toBeGreaterThanOrEqual(3);
    expect(q.a).toBeLessThan(q.opts.length);
    expect(q.why.length).toBeGreaterThan(20);
    expect(q.ref, "exam questions carry a citation").toBeTruthy();
    checkDomain(q.ref!.url, "exam ref");
  }
});

test("glossary: substantial, unique, cited", () => {
  expect(GLOSSARY.length).toBeGreaterThanOrEqual(50);
  const seen = new Set<string>();
  for (const g of GLOSSARY) {
    expect(seen.has(g.t), "duplicate term " + g.t).toBe(false);
    seen.add(g.t);
    expect(g.d.length, g.t + " definition").toBeGreaterThan(20);
    if (g.ref) checkDomain(g.ref, "glossary " + g.t);
  }
});

test("reference card: every command cited on an approved domain", () => {
  expect(REF_INDEX.length).toBeGreaterThanOrEqual(60);
  for (const r of REF_INDEX) {
    expect(r.cmd.length, "reference cmd").toBeGreaterThan(2);
    expect(r.what.length, r.cmd + " what").toBeGreaterThan(10);
    expect(r.mod, r.cmd + " module").toMatch(/^M\d+/);
    expect(r.src.length, r.cmd + " src").toBeGreaterThan(2);
    checkDomain(r.url, "reference " + r.cmd);
  }
});

test("sources list is complete and cited", () => {
  expect(SOURCES.length).toBeGreaterThanOrEqual(25);
  for (const s of SOURCES) {
    expect(s.t.length).toBeGreaterThan(5);
    expect(s.note.length, s.t + " note").toBeGreaterThan(20);
    checkDomain(s.url, "source " + s.t);
  }
  // the three new tools must be represented
  const all = SOURCES.map((s) => s.t + " " + s.url).join(" ");
  expect(all).toMatch(/kas/i);
  expect(all).toMatch(/swupdate|SWUpdate/i);
  expect(all).toMatch(/chrony/i);
});

/* Fields rendered as plain text (React escapes them, or the app esc()s them)
   must never contain real HTML tags — that renders as leaked markup.
   Placeholder tokens like <file>, <target>, <full SHA> are fine: they are
   not HTML tag names. */
const HTML_TAG_RE = /<\/?(?:span|div|b|i|em|strong|code|a|br|p|ul|ol|li|table|tbody|thead|tr|td|th|h[1-6]|pre|img|input|button|form|label|section|header|footer|nav|main|article|aside|figure|figcaption|hr|small|sub|sup|mark|kbd|samp|var|cite|q|blockquote|dl|dt|dd)\b/i;

test("text-rendered data fields contain no HTML markup", () => {
  const violations: string[] = [];
  const check = (where: string, value: unknown) => {
    if (typeof value !== "string") return;
    const m = value.match(HTML_TAG_RE);
    if (m) violations.push(where + ": " + m[0] + " in \"" + value.slice(0, 60) + "...\"");
  };

  for (const m of COURSE) {
    check(m.id + " title", m.title);
    check(m.id + " blurb", m.blurb);
    for (const [pi, p] of m.pages.entries()) {
      const at = m.id + " page " + (pi + 1);
      if (p.quiz) {
        p.quiz.qs.forEach((q, qi) => {
          q.opts.forEach((o, oi) => check(at + " quiz q" + (qi + 1) + " opt" + (oi + 1), o));
        });
      }
      const w = p.widget;
      if (!w) continue;
      check(at + " widget title", w.title);
      check(at + " widget intro", w.intro);
      check(at + " widget hint", w.hint);
      check(at + " widget successMsg", w.successMsg);
      check(at + " widget scenarioText", w.scenarioText);
      (w.pairs || []).forEach((pair, i) => { check(at + " pair" + i + " t", pair.t); check(at + " pair" + i + " d", pair.d); });
      if (w.type === "order") (w.items as string[] || []).forEach((it, i) => check(at + " order item" + i, it));
      if (w.type === "classify") (w.items as { s: string; why: string }[] || []).forEach((it, i) => { check(at + " classify s" + i, it.s); check(at + " classify why" + i, it.why); });
      (w.bugs || []).forEach((b, i) => { check(at + " bug" + i + " why", b.why); check(at + " bug" + i + " fix", b.fix); });
      (w.options || []).forEach((o, i) => { check(at + " option" + i + " label", o.label); check(at + " option" + i + " note", o.note); });
      (w.layers || []).forEach((l, i) => { check(at + " layer" + i + " name", l.name); check(at + " layer" + i + " why", l.why); });
    }
  }

  EXAM_QUESTIONS.forEach((q, i) => q.opts.forEach((o, oi) => check("exam q" + (i + 1) + " opt" + (oi + 1), o)));
  GLOSSARY.forEach((g) => { check("glossary " + g.t + " t", g.t); check("glossary " + g.t + " d", g.d); });
  // reference `cmd` fields are exempt: angle brackets there are command
  // placeholders (<VAR>, <img>) that happen to collide with tag names —
  // they render as literal text inside <code>, which is exactly right.
  REF_INDEX.forEach((r) => { check("ref " + r.cmd + " what", r.what); check("ref " + r.cmd + " src", r.src); });
  SOURCES.forEach((s) => { check("source " + s.t + " t", s.t); check("source " + s.t + " note", s.note); });

  expect(violations, "leaked markup in text-rendered fields").toEqual([]);
});

test("terminal scenarios are internally consistent", () => {
  const scenarios = [
    ["setup", termScenarioSetup()],
    ["devtool", termScenarioDevtool()],
    ["kas", termScenarioKas()],
    ["swupdate", termScenarioSwupdate()],
    ["chrony", termScenarioChrony()],
  ] as const;
  const ids = new Set<string>();
  for (const [name, sc] of scenarios) {
    expect(ids.has(sc.id), name + ": duplicate scenario id").toBe(false);
    ids.add(sc.id);
    expect(sc.title.length, name + " title").toBeGreaterThan(5);
    expect(Object.keys(sc.cmds).length, name + " commands").toBeGreaterThanOrEqual(2);
    for (const [cmdName, cmd] of Object.entries(sc.cmds)) {
      expect(typeof cmd.run, name + "." + cmdName + " run").toBe("function");
      expect((cmd.help || "").length, name + "." + cmdName + " help").toBeGreaterThan(3);
    }
    // every suggestion chip maps to a real command (or help/clear)
    const known = new Set([...Object.keys(sc.cmds), "help", "clear", "?"]);
    for (const sg of sc.sugs) {
      const first = (typeof sg === "string" ? sg : sg.cmd).trim().split(/\s+/)[0].toLowerCase();
      expect(known.has(first), name + ": suggestion '" + sg + "' has no handler").toBe(true);
    }
    // mission checklist exists and its tests survive an empty state
    expect((sc.checks || []).length, name + " checks").toBeGreaterThanOrEqual(3);
    for (const c of sc.checks || []) {
      expect(c.label.length).toBeGreaterThan(5);
      expect(() => c.test({})).not.toThrow();
      expect(c.test({}), name + " check '" + c.label + "' must start unchecked").toBeFalsy();
    }
  }
});

test("module widget configs reference real scenarios and data", () => {
  for (const m of COURSE) {
    for (const [pi, p] of m.pages.entries()) {
      const w = p.widget;
      if (!w) continue;
      const where = m.id + " page " + (pi + 1) + " widget " + w.type;
      expect(w.id, where + " id").toBeTruthy();
      switch (w.type) {
        case "match":
          expect((w.pairs || []).length, where).toBeGreaterThanOrEqual(4);
          break;
        case "order":
          expect(((w.items as string[]) || []).length, where).toBeGreaterThanOrEqual(3);
          break;
        case "spotbug":
          expect((w.code || []).length, where).toBeGreaterThan(3);
          expect((w.bugs || []).length, where).toBeGreaterThanOrEqual(2);
          for (const b of w.bugs || []) {
            expect(b.line, where + " bug line in range (1-based)").toBeGreaterThanOrEqual(1);
            expect(b.line, where + " bug line in range").toBeLessThanOrEqual((w.code || []).length);
            expect(b.why.length, where).toBeGreaterThan(10);
            expect(b.fix.length, where).toBeGreaterThan(5);
          }
          break;
        case "classify":
          expect(((w.items as { s: string }[]) || []).length, where).toBeGreaterThanOrEqual(4);
          break;
        case "picker":
          expect((w.layers || []).length, where).toBeGreaterThanOrEqual(4);
          expect((w.layers || []).some((l) => l.ok), where + " needs correct chips").toBe(true);
          expect((w.layers || []).some((l) => !l.ok), where + " needs trap chips").toBe(true);
          expect(w.scenarioText, where).toBeTruthy();
          break;
        case "builder":
          expect((w.options || []).length, where).toBeGreaterThanOrEqual(3);
          break;
        case "terminal":
          expect(["setup", "devtool", "kas", "swupdate", "chrony"], where + " scenario").toContain(w.scenario);
          break;
      }
    }
  }
});