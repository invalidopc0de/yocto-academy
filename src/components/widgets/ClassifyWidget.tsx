import { useRef, useState } from "react";
import type { ClassifyItem, WidgetConfig } from "../../types";
import { esc } from "../../lib/dom";
import { Sound } from "../../lib/audio";
import { completeWidget } from "../../lib/store";

export default function ClassifyWidget({ w, doneKey }: { w: WidgetConfig; doneKey: string }) {
  const items = (w.items as ClassifyItem[]) || [];
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [verdict, setVerdict] = useState<{ saidGood: boolean; right: boolean } | null>(null);
  const [finished, setFinished] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const it = items[i];

  const answer = (saidGood: boolean) => {
    const right = saidGood === it.good;
    if (right) setScore((s) => s + 1);
    setVerdict({ saidGood, right });
    if (right) Sound.ok();
    else Sound.err();
  };

  const next = () => {
    setVerdict(null);
    if (i + 1 < items.length) setI(i + 1);
    else {
      setFinished(true);
      completeWidget(doneKey, wrapRef.current);
    }
  };

  const restart = () => {
    setI(0);
    setScore(0);
    setVerdict(null);
    setFinished(false);
  };

  const finalScore = score;
  const verdictText =
    finalScore === items.length
      ? "FLAWLESS. The production committee is impressed."
      : finalScore >= Math.ceil(items.length * 0.7)
        ? "Solid. Re-read the misses and you are ready for production duty."
        : "Hmm. These are the mistakes that bite teams in production — worth another read of the module.";

  return (
    <div>
      <h3 className="lh">{w.title || "GOOD PRACTICE OR BAD PRACTICE?"}</h3>
      <p>{w.intro || "Render a verdict on each statement. Every explanation points at where the practice comes from."}</p>
      <div className="cl-wrap" ref={wrapRef}>
        {finished ? (
          <div>
            <div className="cl-count">ROUND COMPLETE</div>
            <div className="cl-score">SCORE: {finalScore} / {items.length}</div>
            <p>{verdictText}</p>
            <button className="btn" onClick={restart}>↻ RUN IT AGAIN</button>
          </div>
        ) : (
          <div>
            <div className="cl-count">
              STATEMENT {i + 1} / {items.length}   ·   SCORE {score}
            </div>
            <div className="cl-statement">{it.s}</div>
            <div className="cl-btns">
              <button className="btn cl-btn" disabled={!!verdict} onClick={() => answer(true)}>👍 GOOD</button>
              <button className="btn danger cl-btn" disabled={!!verdict} onClick={() => answer(false)}>👎 BAD</button>
            </div>
            {verdict && (
              <div
                className={"cl-feedback " + (verdict.right ? "good" : "badf")}
                dangerouslySetInnerHTML={{
                  __html:
                    (verdict.right ? "✔ CORRECT. " : "✘ ACTUALLY " + (it.good ? "GOOD" : "BAD") + ". ") +
                    esc(it.why) +
                    (it.ref ? ' <a href="' + it.ref + '" target="_blank" rel="noopener">[source]</a>' : ""),
                }}
              />
            )}
            {verdict && (
              <button className="btn primary q-next" onClick={next}>
                {i + 1 < items.length ? "NEXT STATEMENT ▶" : "SEE SCORE ✓"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}