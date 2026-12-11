import { useEffect, useRef, useState } from "react";
import type { Quiz } from "../types";
import { esc } from "../lib/dom";
import { Sound } from "../lib/audio";
import {
  awardModuleBonus, recordQuizAttempt, recordQuizResult, useSave,
} from "../lib/store";

interface QuizProps {
  quiz: Quiz;
  modId: string;
  /* exam mode: hand the pass to the parent (certificate flow), no result box */
  onPass?: (correct: number, n: number) => void;
  /* module mode: show the VERIFIED stamp and navigation */
  moduleQuiz?: {
    lastModule: boolean;
    onNextModule: () => void;
    onTakeExam: () => void;
    onMenu: () => void;
  };
}

export default function Quiz({ quiz, modId, onPass, moduleQuiz }: QuizProps) {
  const save = useSave();
  const [runId, setRunId] = useState(0);
  const [i, setI] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [answered, setAnswered] = useState<number | null>(null);
  const [result, setResult] = useState<{ pct: number; pass: boolean; gain: number; firstPass: boolean } | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    recordQuizAttempt(modId);
    setI(0);
    setCorrect(0);
    setAnswered(null);
    setResult(null);
    Sound.blip();
  }, [modId, runId]);

  const n = quiz.qs.length;
  const need = Math.ceil(n * 0.7);
  const q = quiz.qs[i];

  const answer = (oi: number) => {
    if (answered != null) return;
    setAnswered(oi);
    const right = oi === q.a;
    if (right) { setCorrect((c) => c + 1); Sound.ok(); } else Sound.err();
  };

  const finish = () => {
    const finalCorrect = correct;
    const pct = Math.round((finalCorrect / n) * 100);
    const pass = finalCorrect >= need;
    recordQuizResult(modId, finalCorrect, n, pass);
    if (pass && onPass) {
      onPass(finalCorrect, n);
      return;
    }
    const firstModulePass = pass && moduleQuiz ? awardModuleBonus(modId) : false;
    setResult({ pct, pass, gain: 0, firstPass: firstModulePass });
    if (pass) Sound.fanfare();
    else Sound.err();
    window.scrollTo({ top: 0 });
  };

  const next = () => {
    if (i + 1 < n) {
      setI(i + 1);
      setAnswered(null);
      Sound.blip();
    } else {
      finish();
    }
  };

  if (result && result.pass && onPass) return null;

  if (result) {
    const r = result;
    return (
      <div className="quiz q-result">
        <div className="q-progress">{quiz.title.toUpperCase()} · RESULT</div>
        <div className={"score " + (r.pass ? "pass" : "fail")}>
          {correct}/{n}  ({r.pct}%)
        </div>
        {r.pass ? (
          <div>
            <div><span className="stamp">DISK VERIFIED ✓</span></div>
            <div className="md-sub">
              {r.firstPass
                ? "MODULE COMPLETE! +100 XP BONUS AWARDED."
                : "NICE WORK. RETRY ANY TIME TO BRAG ABOUT A HIGHER SCORE."}
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 14 }}>
              {moduleQuiz && !moduleQuiz.lastModule && (
                <button className="btn primary" onClick={() => { Sound.blip(); moduleQuiz.onNextModule(); }}>
                  NEXT MODULE ▶
                </button>
              )}
              {moduleQuiz && moduleQuiz.lastModule && (
                <button className="btn primary" onClick={() => { Sound.blip(); moduleQuiz.onTakeExam(); }}>
                  ⭐ TAKE THE FINAL EXAM
                </button>
              )}
              {moduleQuiz && (
                <button className="btn" onClick={() => { Sound.blip(); moduleQuiz.onMenu(); }}>⏏ MENU</button>
              )}
            </div>
          </div>
        ) : (
          <div>
            <div className="md-sub">
              NEED {need}/{n} TO PASS. REVIEW THE MODULE — THE ANSWERS IN THE EXPLANATIONS ARE THE REAL TEACHING.
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 14 }}>
              <button className="btn primary" onClick={() => { Sound.blip(); setRunId((x) => x + 1); }}>↻ RETRY QUIZ</button>
              {moduleQuiz && (
                <button className="btn" onClick={() => { Sound.blip(); moduleQuiz.onMenu(); }}>⏏ MENU</button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  const best = save.quizzes[modId]?.best || 0;

  return (
    <div className="quiz">
      <div className="q-progress">
        {quiz.title.toUpperCase()} · QUESTION {i + 1}/{n} · BEST SCORE: {best}%
      </div>
      <div className="q-text" dangerouslySetInnerHTML={{ __html: q.q }} />
      <div className="q-opts">
        {q.opts.map((o, oi) => {
          let cls = "q-opt";
          if (answered != null) {
            if (oi === q.a) cls += " ok";
            else if (oi === answered) cls += " bad";
            else cls += " dim";
          }
          return (
            <button key={oi} className={cls} disabled={answered != null} onClick={() => answer(oi)}>
              {String.fromCharCode(65 + oi)}.  {o}
            </button>
          );
        })}
      </div>
      {answered != null && (
        <div>
          <div className={"q-feedback " + (answered === q.a ? "ok" : "bad")}>
            {(answered === q.a ? "✔ CORRECT. " : "✘ NOT QUITE. ")}
            <span className="q-why" dangerouslySetInnerHTML={{ __html: q.why + (q.ref ? ' <a href="' + q.ref.url + '" target="_blank" rel="noopener">[' + esc(q.ref.text) + "]</a>" : "") }} />
          </div>
          <button ref={nextRef} className="btn primary q-next" onClick={next} autoFocus>
            {i + 1 < n ? "NEXT QUESTION ▶" : "FINISH ✓"}
          </button>
        </div>
      )}
    </div>
  );
}