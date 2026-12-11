import { useLayoutEffect, useRef } from "react";
import type { CourseModule } from "../types";
import { highlightAll } from "../lib/highlight";
import { Sound } from "../lib/audio";
import { markPageSeen, useSave } from "../lib/store";
import Quiz from "./Quiz";
import WidgetRouter from "./widgets/WidgetRouter";

interface LessonViewProps {
  mod: CourseModule | null; /* null = final exam */
  examQuestions?: { title: string; qs: import("../types").QuizQuestion[] };
  page: number;
  totalModules: number;
  onPrev: () => void;
  onNext: () => void;
  onMenu: () => void;
  onExamPass: (correct: number, n: number) => void;
  onNextModule: () => void;
  onTakeExam: () => void;
  hint?: string;
}

export default function LessonView(props: LessonViewProps) {
  const { mod, page, totalModules } = props;
  const save = useSave();
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  const isExam = mod == null;
  const m = mod as CourseModule;
  const p = isExam ? null : m.pages[page];

  useLayoutEffect(() => {
    if (!isExam && p && p.doc && bodyRef.current) {
      const div = bodyRef.current.querySelector(".doc-body");
      if (div) highlightAll(div);
    }
    if (mainRef.current) mainRef.current.scrollTop = 0;
    window.scrollTo({ top: 0 });
  });

  useLayoutEffect(() => {
    if (!isExam && m && !save.pages[m.id]?.[String(page)]) {
      markPageSeen(m.id, page);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.id, page]);

  if (isExam) {
    return (
      <section className="view" aria-label="lesson" ref={mainRef}>
        <div className="lesson-head">
          <span id="ls-mod">DISK 99</span>
          <span id="ls-title">FINAL EXAMINATION</span>
          <span id="ls-page">{props.examQuestions ? props.examQuestions.qs.length + " QUESTIONS" : ""}</span>
        </div>
        <div className="page-dots" />
        <div id="ls-body" ref={bodyRef}>
          {props.examQuestions && (
            <Quiz
              quiz={{ title: props.examQuestions.title, qs: props.examQuestions.qs }}
              modId="exam"
              onPass={props.onExamPass}
            />
          )}
        </div>
        <div className="lesson-nav">
          <button className="btn" id="ls-prev" disabled>◀ PREV</button>
          <button className="btn primary" id="ls-next" onClick={props.onMenu}>⏏ EJECT TO MENU</button>
        </div>
      </section>
    );
  }

  const last = page === m.pages.length - 1;
  const doneKey = m.id + ":" + page + ":" + ((p && p.widget && (p.widget.id || p.widget.type)) || "");

  return (
    <section className="view" aria-label="lesson" ref={mainRef}>
      <div className="lesson-head">
        <span id="ls-mod">MODULE {String(m.num).padStart(2, "0")}/{String(totalModules).padStart(2, "0")}</span>
        <span id="ls-title" ref={titleRef}>{m.title}</span>
        <span id="ls-page">PAGE {page + 1} / {m.pages.length}</span>
      </div>
      <div className="page-dots">
        {m.pages.map((pg, i) => (
          <span
            key={i}
            title={pg.quiz ? "quiz" : "page " + (i + 1)}
            className={
              "pdot" + (pg.quiz ? " q" : "") + (i === page ? " cur" : save.pages[m.id]?.[String(i)] ? " seen" : "")
            }
          />
        ))}
      </div>
      <div id="ls-body" ref={bodyRef}>
        {p && p.doc && <div className="doc-body" dangerouslySetInnerHTML={{ __html: p.doc }} />}
        {p && p.widget && <WidgetRouter w={p.widget} doneKey={doneKey} />}
        {p && p.quiz && (
          <Quiz
            quiz={p.quiz}
            modId={m.id}
            moduleQuiz={{
              lastModule: m.num === totalModules,
              onNextModule: props.onNextModule,
              onTakeExam: props.onTakeExam,
              onMenu: props.onMenu,
            }}
          />
        )}
      </div>
      <div className="lesson-nav">
        <button className="btn" id="ls-prev" disabled={page === 0} onClick={props.onPrev}>◀ PREV</button>
        <button className="btn primary" id="ls-next" onClick={() => { Sound.tick(); props.onNext(); }}>
          {last ? "⏏ EJECT TO MENU" : "NEXT ▶"}
        </button>
        <span>{(p && p.widget && p.widget.hint) || (p && p.quiz ? "ANSWER EVERY QUESTION TO VERIFY THIS DISK." : "")}</span>
      </div>
    </section>
  );
}