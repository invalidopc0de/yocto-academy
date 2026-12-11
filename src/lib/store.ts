/* Persistent progress state: XP, ranks, per-page/widget/quiz records,
   the exam result and the diploma name. Stored in localStorage and
   exposed to React through useSyncExternalStore. */

import { useSyncExternalStore } from "react";
import type { ExamRecord, Phosphor, QuizRecord, SaveState } from "../types";

const SAVE_KEY = "yocto-academy-v1";

export const RANKS: [number, string][] = [
  [0, "RECRUIT"], [150, "CADET"], [400, "OPERATOR"], [700, "TECHNICIAN"],
  [1000, "SYSTEMS ENGINEER"], [1350, "LAYER SPECIALIST"], [1700, "BITBAKE BARON"],
  [2050, "YOCTO GRANDMASTER ✦"],
];

export function rankFor(xp: number): string {
  let r = RANKS[0][1];
  for (const [n, name] of RANKS) if (xp >= n) r = name;
  return r;
}

export function defaultState(): SaveState {
  return {
    xp: 0, pages: {}, widgets: {}, quizzes: {}, bonus: {}, exam: null, name: "",
    sound: true, phos: "green", instructor: false,
  };
}

function loadState(): SaveState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return Object.assign(defaultState(), JSON.parse(raw));
  } catch {
    /* corrupted save: start fresh */
  }
  return defaultState();
}

let state: SaveState = loadState();
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    /* private mode etc. — keep going in memory */
  }
}

export function getState(): SaveState {
  return state;
}

export function setState(mutate: (s: SaveState) => void) {
  const next = Object.assign({}, state);
  mutate(next);
  state = next;
  persist();
  emit();
}

export function useSave(): SaveState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getState,
    getState,
  );
}

/* ---------- XP ---------- */

let popLayer: HTMLElement | null = null;

function xpPop(n: number, anchorEl?: HTMLElement | null) {
  if (!anchorEl || !anchorEl.getBoundingClientRect) return;
  if (!popLayer) {
    popLayer = document.createElement("div");
    popLayer.className = "xp-pop-layer";
    document.body.appendChild(popLayer);
  }
  const pop = document.createElement("div");
  pop.className = "xp-pop";
  pop.textContent = "+" + n + " XP";
  const r = anchorEl.getBoundingClientRect();
  pop.style.left = Math.max(8, r.left + r.width / 2 - 24) + "px";
  pop.style.top = Math.max(8, r.top - 4) + "px";
  popLayer.appendChild(pop);
  setTimeout(() => pop.remove(), 1250);
}

export function addXp(n: number, anchorEl?: HTMLElement | null) {
  if (!n) return;
  setState((s) => {
    s.xp += n;
  });
  xpPop(n, anchorEl);
}

/* ---------- progress actions ---------- */

export function markPageSeen(modId: string, page: number): boolean {
  const seen = !!((state.pages[modId] || {})[String(page)]);
  if (!seen) {
    setState((s) => {
      if (!s.pages[modId]) s.pages[modId] = {};
      s.pages[modId][String(page)] = true;
    });
    addXp(15);
  }
  return !seen;
}

export function completeWidget(key: string, anchorEl?: HTMLElement | null) {
  if (state.widgets[key]) return false;
  setState((s) => {
    s.widgets[key] = true;
  });
  addXp(25, anchorEl);
  return true;
}

export function quizRecord(modId: string): QuizRecord {
  return state.quizzes[modId] || { attempts: 0, best: 0, pass: false, awarded: 0 };
}

export function recordQuizAttempt(modId: string) {
  setState((s) => {
    if (!s.quizzes[modId]) s.quizzes[modId] = { attempts: 0, best: 0, pass: false, awarded: 0 };
    s.quizzes[modId].attempts++;
  });
}

export function recordQuizResult(modId: string, correct: number, n: number, pass: boolean): number {
  let gain = 0;
  setState((s) => {
    const rec = s.quizzes[modId] || { attempts: 0, best: 0, pass: false, awarded: 0 };
    const pct = Math.round((correct / n) * 100);
    if (pct > rec.best) rec.best = pct;
    if (pass) rec.pass = true;
    gain = Math.max(0, correct * 25 - (rec.awarded || 0));
    rec.awarded = Math.max(rec.awarded || 0, correct * 25);
    s.quizzes[modId] = rec;
  });
  if (gain) addXp(gain);
  return gain;
}

export function awardModuleBonus(modId: string) {
  if (state.bonus[modId]) return false;
  setState((s) => {
    s.bonus[modId] = true;
  });
  addXp(100);
  return true;
}

export function setExamResult(correct: number, n: number) {
  setState((s) => {
    const prev: ExamRecord | null = s.exam && s.exam.score ? s.exam : null;
    s.exam = { pass: true, score: Math.max(correct, prev ? prev.score : 0), total: n };
  });
  addXp(200);
}

export function setName(name: string) {
  setState((s) => {
    s.name = name;
    s.exam = Object.assign({}, s.exam, { name, pass: true });
  });
}

export function toggleSound(): boolean {
  let now = false;
  setState((s) => {
    s.sound = !s.sound;
    now = s.sound;
  });
  return now;
}

export function cyclePhosphor(): Phosphor {
  const order: Phosphor[] = ["green", "amber", "ice"];
  let now: Phosphor = "green";
  setState((s) => {
    const i = (order.indexOf(s.phos) + 1) % order.length;
    s.phos = order[i];
    now = s.phos;
  });
  return now;
}

export function currentPhos(): Phosphor {
  return state.phos;
}

export function toggleInstructor(): boolean {
  let now = false;
  setState((s) => {
    s.instructor = !s.instructor;
    now = s.instructor;
  });
  return now;
}

export function resetProgress() {
  setState((s) => {
    const keep = { sound: s.sound, phos: s.phos };
    Object.assign(s, defaultState(), keep);
  });
}