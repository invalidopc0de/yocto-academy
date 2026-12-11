import type { Term } from "../../types";

/* ---------- shared simulation flavor ---------- */
export function simNote(term: Term) {
  term.out("[ simulation compressed for training — the real thing takes as long as it takes ]", "dim");
}
export const PROGRESS_LINES = [
  "Loading cache: 100% |██████████████████████████████████████| Time: 0:00:02",
  "Parsing recipes: 100% |████████████████████████████████████| Time: 0:00:39",
  "Parsing of 3196 .bb files complete (0 cached, 3196 parsed). 4222 targets, 12 skipped, 0 masked, 0 errors.",
  "NOTE: Resolving any missing task queue dependencies",
];
