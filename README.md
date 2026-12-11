# YOCTO ACADEMY

A retro-1980s interactive training site that teaches the Yocto Project from zero
to production confidence: recipes, layers, images, BitBake, devtool, kas,
swupdate, chrony, all delivered in a fake CRT terminal with floppy-disk modules,
XP, quizzes and a diploma.

Built for software engineers with a CS degree and **no** prior Yocto experience.

## Verification policy

Every command, variable and syntax claim in the course is verified against the official
Yocto Project documentation (or the project's own docs for third-party tools like kas),
and every code block carries a 📖 citation link. The in-app *Reference Card* lists all
commands with their sources; the *Sources* overlay lists every documentation page used.
Last verified: December 2026, against Yocto Project 6.1 ("blacksail") / 6.0 LTS
("wrynose") documentation.

## Quick start

```bash
make install     # deps + Playwright chromium (one-time)
make dev         # vite dev server with HMR  → http://localhost:5173
make build       # type-check + static build into dist/
make preview     # serve the production build locally
make test        # the full test suite (see below)
make help        # all targets
```

(Plain npm works too: `npm install && npm run dev / build / preview / test`.)

## Testing

Two layers, one command (`make test` or `npm test`).

The data-integrity spec (`tests/data.integrity.spec.ts`, Node-only) turns the
course's promises into executable assertions: every code block cited, every
citation URL on an approved domain, every quiz well-formed with distributed
answers, every terminal scenario internally consistent (suggestion chips map to
real commands, checklists start unchecked), and no HTML markup leaking into
text-rendered fields.

The e2e suite (`tests/e2e/`, Playwright + chromium) boots the real production
build: boot sequence, menu locking, all five simulated-terminal missions, every
widget type, quiz pass/fail/retry, the 12-question exam and diploma, overlays,
XP accounting, and persistence across reloads. Specs are driven by the course
data itself, so reordering quiz answers or editing content doesn't break them.
`prefers-reduced-motion` makes simulations instant and deterministic; every
test fails on unexpected console/page errors.

```bash
make test-data   # data specs only (fast, no browser)
make test-e2e    # browser specs only
make test-ui     # Playwright UI mode (interactive)
make report      # open the last HTML report
```

CI (`.github/workflows/ci.yml`) runs the same suite on every push/PR and
uploads the report as an artifact on failure.

## Deploying

Push to `master` and the workflow in `.github/workflows/pages.yml` builds and
deploys; set *Pages → Source → GitHub Actions* in the repo settings.
`base: "./"` in `vite.config.ts` means it works from a project subpath without
config. Any static host works too: `npm run build` and serve `dist/`. There is
no server-side code and no routing.

## Adding a module

Course content is data. Each module is one file:

```
src/data/modules/m08.ts   →  export const m08: CourseModule = { ... }
```

1. Create `src/data/modules/mNN.ts` exporting a `CourseModule` (see `src/types.ts`):
   pages are `{ doc: "<html>" }`, `{ widget: {...} }` or `{ quiz: {...} }`.
2. Import it in `src/data/course.ts` and add it to the exported array.
3. Optionally extend `src/data/exam.ts`, `glossary.ts`, `references.ts`, `sources.ts`.

The menu, progress tracking, XP, locking and the exam pick the module up
automatically. Widget types (match / order / spotbug / classify / picker / builder /
terminal) are implemented in `src/components/widgets/`; terminal scenarios live in
`src/data/terminals/`.

### Content rules (they keep the course honest)

- Every command shown must exist in the cited documentation. No invented commands.
- Code samples live in `` pre.code[data-lang][data-ref] `` blocks; `data-lang` is one of
  `bb`, `sh`, `conf`, `wks`, `json`, `yaml`, `cfg`, `tree`;
  `data-ref`/`data-reftext` render the citation.
- Inside `doc` template literals, escape BitBake variable references: `\${PN}`, `\${PV}`.
- Placeholders in prose/code use `&lt;like-this&gt;`, never raw angle brackets.
- Fields rendered as plain text (quiz options, glossary definitions, widget
  intros) must not contain HTML tags; quiz questions and explanations render
  as HTML and may use `<span class="term-inline">`.
- Run `npm run build` (type-checks all data) and `make test` before committing.

## Layout

```
src/
  App.tsx                 view state machine (boot → menu → lesson → exam → diploma)
  lib/store.ts            progress state + localStorage + XP/ranks
  lib/audio.ts            WebAudio 8-bit sounds
  lib/highlight.ts        small BitBake/shell/wks/JSON highlighter
  lib/term-engine.ts      the simulated terminal engine
  components/             Boot, Menu, Lesson, Quiz, widgets, overlays, Certificate
  data/                   course.ts + modules/m01..m10 + exam/glossary/references/sources/terminals
  styles/retro.css        the whole 1984 look (phosphor themes, CRT effects)
tests/
  data.integrity.spec.ts  data invariants (citations, domains, quiz shape)
  e2e/                    Playwright specs, driven by the course data
```

## Credits & licenses

Course content cites the Yocto Project documentation (CC-BY-SA-2.0-UK), kas (MIT),
SWUpdate (GPL-2.0-only with OpenSSL exception) and chrony (GPL-2.0) docs.
The retro hardware references (EDUTRONICS, YOCTO-TRON 3000) are fictional.