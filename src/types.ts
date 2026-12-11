/* Shared data contracts for the course.
   Module data files (src/data/modules/*.ts) and the reference datasets
   (glossary, references, sources, exam) are typed against these interfaces. */

export interface QuizQuestion {
  q: string;
  opts: string[];
  a: number;
  why: string;
  ref?: { url: string; text: string };
}

export interface Quiz {
  title: string;
  qs: QuizQuestion[];
}

export interface ClassifyItem {
  s: string;
  good: boolean;
  why: string;
  ref?: string;
}

export interface LayerChip {
  name: string;
  ok: boolean;
  why: string;
}

export interface BuilderOption {
  id: string;
  label: string;
  type: "pkg" | "feature";
  size: number;
  note: string;
  pkg?: string;
}

/* ---------- simulated terminal ---------- */

export interface TermState {
  cwd?: string;
  used?: Record<string, boolean>;
  inTarget?: boolean;
  hist?: string[];
  histIdx?: number;
  [k: string]: unknown;
}

export interface Term {
  skip: boolean;
  busy: boolean;
  out(text: string | string[], cls?: string): HTMLElement;
  say(lines: string[], cls?: string | null, delay?: number): Promise<void>;
  print(text: string, cls?: string): void;
  progress(label: string, steps?: number, delay?: number): Promise<void>;
  setPrompt(): void;
  clear(): void;
}

export interface TermCmd {
  help?: string;
  alias?: string[];
  run: (term: Term, args: string[], st: TermState) => Promise<void> | void;
}

export interface TermCheck {
  label: string;
  test: (st: TermState) => unknown;
}

export type Suggestion = string | { cmd: string; label?: string };

export interface TerminalScenario {
  id: string;
  title: string;
  st0?: TermState;
  intro?: string[];
  cmds: Record<string, TermCmd>;
  sugs: Suggestion[];
  checks?: TermCheck[];
  onDone?: (st: TermState) => void;
  prompt?: (st: TermState) => string;
}

/* ---------- widgets & pages ---------- */

export type WidgetType =
  | "match"
  | "order"
  | "spotbug"
  | "classify"
  | "picker"
  | "builder"
  | "terminal";

export interface WidgetConfig {
  type: WidgetType;
  id: string;
  title?: string;
  intro?: string;
  hint?: string;
  /* terminal */
  scenario?: "setup" | "devtool" | "kas" | "swupdate" | "chrony";
  /* match */
  pairs?: { t: string; d: string }[];
  /* order (string steps) or classify (statements) */
  items?: string[] | ClassifyItem[];
  successMsg?: string;
  /* spotbug */
  code?: string[];
  bugs?: { line: number; why: string; fix: string }[];
  /* picker */
  scenarioText?: string;
  layers?: LayerChip[];
  /* builder */
  options?: BuilderOption[];
  baseSize?: number;
}

export interface CoursePage {
  doc?: string;
  widget?: WidgetConfig;
  quiz?: Quiz;
}

export interface CourseModule {
  id: string;
  num: number;
  title: string;
  blurb: string;
  special?: boolean;
  pages: CoursePage[];
}

export interface GlossaryTerm {
  t: string;
  d: string;
  ref?: string;
}

export interface RefEntry {
  cmd: string;
  what: string;
  mod: string;
  url: string;
  src: string;
}

export interface SourceEntry {
  t: string;
  url: string;
  note: string;
}

/* ---------- persistent state ---------- */

export interface QuizRecord {
  attempts: number;
  best: number;
  pass: boolean;
  awarded: number;
}

export interface ExamRecord {
  pass: boolean;
  score: number;
  total: number;
  name?: string;
}

export type Phosphor = "green" | "amber" | "ice";

export interface SaveState {
  xp: number;
  pages: Record<string, Record<string, boolean>>;
  widgets: Record<string, boolean>;
  quizzes: Record<string, QuizRecord>;
  bonus: Record<string, boolean>;
  exam: ExamRecord | null;
  name: string;
  sound: boolean;
  phos: Phosphor;
  instructor: boolean;
}