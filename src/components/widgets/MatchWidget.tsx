import { useMemo, useRef, useState } from "react";
import type { WidgetConfig } from "../../types";
import { shuffle } from "../../lib/dom";
import { Sound } from "../../lib/audio";
import { completeWidget } from "../../lib/store";

export default function MatchWidget({ w, doneKey }: { w: WidgetConfig; doneKey: string }) {
  const pairs = w.pairs || [];
  const terms = useMemo(() => shuffle(pairs.map((p, i) => ({ i, text: p.t }))), [pairs]);
  const defs = useMemo(() => shuffle(pairs.map((p, i) => ({ i, text: p.d }))), [pairs]);
  const [selT, setSelT] = useState<number | null>(null);
  const [selD, setSelD] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [wrong, setWrong] = useState<[number, number] | null>(null);
  const statRef = useRef<HTMLDivElement>(null);

  const tryMatch = (t: number | null, d: number | null) => {
    if (t == null || d == null) return;
    if (t === d) {
      const next = matched.concat(t);
      setMatched(next);
      setSelT(null);
      setSelD(null);
      Sound.ok();
      if (next.length === pairs.length) {
        if (completeWidget(doneKey, statRef.current)) { /* xp pop handled in store */ }
      }
    } else {
      setWrong([t, d]);
      setSelT(null);
      setSelD(null);
      Sound.err();
      setTimeout(() => setWrong(null), 400);
    }
  };

  const allDone = matched.length === pairs.length;

  return (
    <div>
      <h3 className="lh">{w.title || "MATCH THE TERMS"}</h3>
      <p>{w.intro || "Click a term, then its definition. Correct pairs lock in; mismatches shake."}</p>
      <div className="match-wrap">
        <div className="match-grid">
          <div className="match-col">
            {terms.map((t) => {
              const isMatched = matched.includes(t.i);
              const cls =
                "match-item" + (isMatched ? " matched" : "") + (selT === t.i ? " sel" : "") +
                (wrong && wrong[0] === t.i ? " wrongflash" : "");
              return (
                <button
                  key={t.i}
                  className={cls}
                  onClick={() => {
                    if (isMatched) return;
                    setSelT(t.i);
                    tryMatch(t.i, selD);
                  }}
                >
                  {t.text}
                </button>
              );
            })}
          </div>
          <div className="match-col">
            {defs.map((d) => {
              const isMatched = matched.includes(d.i);
              const cls =
                "match-item" + (isMatched ? " matched" : "") + (selD === d.i ? " sel" : "") +
                (wrong && wrong[1] === d.i ? " wrongflash" : "");
              return (
                <button
                  key={d.i}
                  className={cls}
                  onClick={() => {
                    if (isMatched) return;
                    setSelD(d.i);
                    tryMatch(selT, d.i);
                  }}
                >
                  {d.text}
                </button>
              );
            })}
          </div>
        </div>
        <div
          ref={statRef}
          className="match-status"
          style={allDone ? { color: "var(--ok)" } : undefined}
        >
          {allDone ? "ALL PAIRS MATCHED ★" : matched.length + " / " + pairs.length + " PAIRS"}
        </div>
      </div>
    </div>
  );
}