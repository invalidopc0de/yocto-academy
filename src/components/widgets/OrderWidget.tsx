import { useMemo, useRef, useState } from "react";
import type { WidgetConfig } from "../../types";
import { shuffle } from "../../lib/dom";
import { Sound } from "../../lib/audio";
import { completeWidget } from "../../lib/store";

interface Placed {
  text: string;
  correct: number;
}

export default function OrderWidget({ w, doneKey }: { w: WidgetConfig; doneKey: string }) {
  const items = (w.items as string[]) || [];
  const pool = useMemo(() => shuffle(items.map((t, i) => ({ t, correct: i }))), [items]);
  const n = items.length;
  const [placed, setPlaced] = useState<(Placed | null)[]>(() => new Array(n).fill(null));
  const [usedPool, setUsedPool] = useState<Set<number>>(new Set());
  const [badSlots, setBadSlots] = useState<Set<number>>(new Set());
  const [solved, setSolved] = useState(false);
  const [msg, setMsg] = useState<{ text: string; cls: string }>({ text: "", cls: "order-msg" });
  const msgRef = useRef<HTMLDivElement>(null);

  const check = (final: (Placed | null)[]) => {
    const allOk = final.every((p, i) => p && p.correct === i);
    if (allOk) {
      setSolved(true);
      setMsg({
        text: w.successMsg || "PERFECT PIPELINE — that is exactly the order BitBake runs the normal recipe tasks.",
        cls: "order-msg ok",
      });
      completeWidget(doneKey, msgRef.current);
      Sound.ok();
    } else {
      const bad = new Set<number>();
      final.forEach((p, i) => { if (!p || p.correct !== i) bad.add(i); });
      setBadSlots(bad);
      setMsg({ text: "NOT QUITE — the red slots are out of place. Click them to take the tasks back.", cls: "order-msg bad" });
      Sound.err();
      setTimeout(() => setBadSlots(new Set()), 1100);
    }
  };

  const placeChip = (poolIdx: number) => {
    if (usedPool.has(poolIdx)) return;
    const empty = placed.findIndex((p) => p === null);
    if (empty === -1) {
      setMsg({ text: "Slots are full — click one to take a task back.", cls: "order-msg" });
      return;
    }
    const it = pool[poolIdx];
    const next = placed.slice();
    next[empty] = { text: it.t, correct: it.correct };
    setPlaced(next);
    setUsedPool(new Set(usedPool).add(poolIdx));
    setMsg({ text: "", cls: "order-msg" });
    Sound.tick();
    if (next.every((p) => p)) check(next);
  };

  const takeBack = (i: number) => {
    const p = placed[i];
    if (!p) return;
    const next = placed.slice();
    next[i] = null;
    setPlaced(next);
    const pi = pool.findIndex((it) => it.t === p.text);
    if (pi >= 0) {
      const u = new Set(usedPool);
      u.delete(pi);
      setUsedPool(u);
    }
    setMsg({ text: "", cls: "order-msg" });
    setBadSlots(new Set());
    Sound.tick();
  };

  return (
    <div>
      <h3 className="lh">{w.title || "PUT THE TASKS IN ORDER"}</h3>
      <p>{w.intro || "Click the tasks in the order BitBake runs them. Click a filled slot to take a task back out."}</p>
      <div className="order-wrap">
        <div className="order-slots">
          {placed.map((p, i) => (
            <div
              key={i}
              className={"slot" + (p ? " filled" : "") + (badSlots.has(i) ? " bad" : "") + (solved ? " ok" : "")}
              onClick={() => takeBack(i)}
            >
              <span className="slot-n">{i + 1}</span>
              <span className="slot-t">{p ? p.text : ""}</span>
            </div>
          ))}
        </div>
        <div className="order-pool">
          {pool.map((it, i) => (
            <button key={i} className={"ochip" + (usedPool.has(i) ? " used" : "")} onClick={() => placeChip(i)}>
              {it.t}
            </button>
          ))}
        </div>
        <div ref={msgRef} className={msg.cls}>{msg.text}</div>
      </div>
    </div>
  );
}