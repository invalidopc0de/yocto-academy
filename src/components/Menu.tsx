import type { CourseModule } from "../types";
import { esc } from "../lib/dom";
import { Sound } from "../lib/audio";
import { RANKS, rankFor, toggleInstructor, useSave } from "../lib/store";

export interface ModuleStatus {
  allPages: boolean;
  quizPassed: boolean;
  done: boolean;
  started: boolean;
  seenCount: number;
}

export function moduleStatus(m: CourseModule, save: ReturnType<typeof useSave>): ModuleStatus {
  const st = save.pages[m.id] || {};
  const allPages = m.pages.every((_, pi) => st[String(pi)]);
  const rec = save.quizzes[m.id];
  const quizPassed = rec ? !!rec.pass : true;
  const done = allPages && quizPassed;
  const started = Object.keys(st).length > 0 || !!(rec && rec.attempts);
  const seenCount = m.pages.filter((_, pi) => st[String(pi)]).length;
  return { allPages, quizPassed, done, started, seenCount };
}

interface MenuProps {
  modules: CourseModule[];
  onOpen: (index: number) => void;
  onExam: () => void;
  onCert: () => void;
  onGlossary: () => void;
  onRefs: () => void;
  onSources: () => void;
  onReset: () => void;
  status: (msg: string) => void;
}

export default function Menu(props: MenuProps) {
  const save = useSave();
  const { modules } = props;

  const isUnlocked = (i: number) => {
    if (save.instructor || i === 0) return true;
    return moduleStatus(modules[i - 1], save).done;
  };

  const examUnlocked = save.instructor || moduleStatus(modules[modules.length - 1], save).done;
  const examDone = !!(save.exam && save.exam.pass);
  const rank = rankFor(save.xp);
  let cur = 0;
  let nr: number | null = null;
  for (const [n] of RANKS) {
    if (save.xp >= n) cur = n;
    else { nr = n; break; }
  }
  const pct = nr ? Math.round(((save.xp - cur) / (nr - cur)) * 100) : 100;

  return (
    <section className="view" aria-label="menu">
      <h1 className="screen-title">SYSTEM MENU</h1>
      <p className="screen-sub">SELECT A SOFTWARE DISK TO LOAD. COMPLETE ALL PAGES + QUIZ TO VERIFY A DISK.</p>
      <div className="xp-panel">
        <span className="xp-label">{rank}</span>
        <div className="xpbar"><div className="xpfill" style={{ width: Math.max(2, Math.min(100, pct)) + "%" }} /></div>
        <span className="xp-label">{save.xp} XP</span>
      </div>
      <div className="menu-grid" id="menu-grid">
        {modules.map((m, i) => {
          const st = moduleStatus(m, save);
          const unlocked = isUnlocked(i);
          return (
            <div
              key={m.id}
              role="button"
              tabIndex={unlocked ? 0 : -1}
              className={"disk-card" + (st.done ? " done" : "") + (!unlocked ? " locked" : "")}
              onClick={() => {
                if (!unlocked) {
                  Sound.err();
                  props.status("DISK LOCKED — VERIFY MODULE " + modules[i - 1].num + " FIRST (or enable INSTRUCTOR mode below).");
                  return;
                }
                Sound.blip();
                props.onOpen(i);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (unlocked) { Sound.blip(); props.onOpen(i); }
                  else {
                    Sound.err();
                    props.status("DISK LOCKED — VERIFY MODULE " + modules[i - 1].num + " FIRST (or enable INSTRUCTOR mode below).");
                  }
                }
              }}
            >
              <div className="floppy" aria-hidden="true" />
              <div className="disk-num">DISK {String(m.num).padStart(2, "0")} · SIDE {m.num % 2 ? "A" : "B"}</div>
              <div className="disk-title" dangerouslySetInnerHTML={{ __html: esc(m.title) }} />
              <div className="disk-blurb" dangerouslySetInnerHTML={{ __html: esc(m.blurb) }} />
              <div className={"st " + (st.done ? "st-done" : !unlocked ? "st-lock" : st.started ? "st-doing" : "st-new")}>
                {st.done ? "✓ VERIFIED" : !unlocked ? "🔒 LOCKED" : st.started ? st.seenCount + "/" + m.pages.length + " PAGES" : "NEW"}
              </div>
            </div>
          );
        })}
        <div
          role="button"
          tabIndex={examUnlocked ? 0 : -1}
          className={"disk-card" + (examDone ? " done" : "") + (!examUnlocked ? " locked" : "")}
          onClick={() => {
            if (!examUnlocked) {
              Sound.err();
              props.status("EXAM LOCKED — FINISH ALL " + modules.length + " MODULES FIRST.");
              return;
            }
            Sound.blip();
            if (examDone) props.onCert();
            else props.onExam();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!examUnlocked) { Sound.err(); props.status("EXAM LOCKED — FINISH ALL " + modules.length + " MODULES FIRST."); }
              else if (examDone) props.onCert();
              else { Sound.blip(); props.onExam(); }
            }
          }}
        >
          <div className="floppy" aria-hidden="true" />
          <div className="disk-num">DISK 99 · GOLD SECTOR</div>
          <div className="disk-title">FINAL EXAMINATION</div>
          <div className="disk-blurb">Twelve questions. One diploma. No pressure.</div>
          <div className={"st " + (examDone ? "st-done" : examUnlocked ? "st-new" : "st-lock")}>
            {examDone ? "✓ CERTIFIED" : examUnlocked ? "NEW" : "🔒 LOCKED"}
          </div>
        </div>
      </div>
      <div className="menu-foot">
        <button className="btn ghost" onClick={props.onGlossary}>📖 GLOSSARY</button>
        <button className="btn ghost" onClick={props.onRefs}>🗂 REFERENCE CARD</button>
        <button className="btn ghost" onClick={props.onSources}>🔎 SOURCES</button>
        <button
          className="btn ghost"
          onClick={() => {
            const now = toggleInstructor();
            props.status(now ? "INSTRUCTOR MODE: ALL DISKS UNLOCKED. NO JUDGMENT." : "INSTRUCTOR MODE OFF.");
            Sound.tick();
          }}
        >
          🎓 INSTRUCTOR: {save.instructor ? "ON" : "OFF"}
        </button>
        <button className="btn ghost danger" onClick={props.onReset}>⟲ RESET PROGRESS</button>
      </div>
    </section>
  );
}