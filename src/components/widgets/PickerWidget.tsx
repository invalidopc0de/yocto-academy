import { useRef, useState } from "react";
import type { WidgetConfig } from "../../types";
import { esc } from "../../lib/dom";
import { Sound } from "../../lib/audio";
import { completeWidget } from "../../lib/store";

interface VerdictRow {
  name: string;
  mark: string;
  why: string;
  color: string;
}

export default function PickerWidget({ w, doneKey }: { w: WidgetConfig; doneKey: string }) {
  const layers = w.layers || [];
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [assembled, setAssembled] = useState(false);
  const [conf, setConf] = useState("");
  const [rows, setRows] = useState<VerdictRow[]>([]);
  const [allOk, setAllOk] = useState(false);
  const verdictRef = useRef<HTMLDivElement>(null);

  const toggle = (idx: number) => {
    if (assembled) return;
    const next = new Set(sel);
    if (next.has(idx)) next.delete(idx);
    else {
      next.add(idx);
      Sound.tick();
    }
    setSel(next);
    setConf("");
    setRows([]);
    setAllOk(false);
  };

  const assemble = () => {
    const chosen = layers.filter((_, i) => sel.has(i));
    let c = 'BBLAYERS ?= " \\\n';
    chosen.forEach((l) => { c += "  /home/cadet/bitbake-builds/layers/" + l.name + " \\\n"; });
    c += '  "';
    setConf(c);
    const out: VerdictRow[] = [];
    let ok = chosen.length > 0;
    layers.forEach((l, i) => {
      const isSel = sel.has(i);
      if (isSel && l.ok) out.push({ name: l.name, mark: "✔", why: l.why, color: "var(--ok)" });
      else if (isSel && !l.ok) { out.push({ name: l.name, mark: "✘", why: l.why, color: "var(--err)" }); ok = false; }
      else if (!isSel && l.ok) { out.push({ name: l.name, mark: "…MISSING", why: l.why, color: "var(--warn)" }); ok = false; }
      else out.push({ name: l.name, mark: "·", why: l.why, color: "var(--dim)" });
    });
    setRows(out);
    setAllOk(ok);
    setAssembled(ok);
    if (ok) {
      if (completeWidget(doneKey, verdictRef.current)) Sound.ok();
    } else {
      Sound.err();
    }
  };

  const reset = () => {
    setSel(new Set());
    setConf("");
    setRows([]);
    setAllOk(false);
    setAssembled(false);
  };

  const chipCls = (l: { name: string; ok: boolean }, i: number) => {
    let cls = "pk-chip";
    if (sel.has(i)) cls += " on";
    if (assembled || rows.length) {
      const isSel = sel.has(i);
      if (isSel && l.ok) cls += " right";
      else if (isSel && !l.ok) cls += " wrong";
      else if (!isSel && l.ok) cls += " missed";
    }
    return cls;
  };

  return (
    <div>
      <h3 className="lh">{w.title || "ASSEMBLE THE LAYER STACK"}</h3>
      <div className="pk-wrap">
        <div className="pk-scenario">{w.scenarioText}</div>
        <div className="pk-pool">
          {layers.map((l, i) => (
            <button key={i} className={chipCls(l, i)} onClick={() => toggle(i)}>
              {l.name}
            </button>
          ))}
        </div>
        <button className="btn primary" onClick={assemble}>⚙ ASSEMBLE bblayers.conf</button>
        {conf && <div className="pk-out">{conf}</div>}
        {rows.length > 0 && (
          <div className="pk-verdict" ref={verdictRef} style={{ display: "" }}>
            {rows.map((r, i) => (
              <div key={i} style={{ color: r.color }}>
                <b>{r.mark} {r.name}</b> — {r.why}
              </div>
            ))}
            {allOk && (
              <div style={{ color: "var(--ok)", marginTop: 8 }}>
                ★ STACK ASSEMBLED CORRECTLY — that is a production-shaped layer setup.
              </div>
            )}
          </div>
        )}
        {!assembled && rows.length > 0 && (
          <button className="btn ghost small" style={{ marginTop: 10 }} onClick={reset}>↻ RESET SELECTION</button>
        )}
      </div>
    </div>
  );
}