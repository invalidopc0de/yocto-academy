import { useRef, useState } from "react";
import type { WidgetConfig } from "../../types";
import { esc } from "../../lib/dom";
import { Sound } from "../../lib/audio";
import { completeWidget } from "../../lib/store";

export default function SpotbugWidget({ w, doneKey }: { w: WidgetConfig; doneKey: string }) {
  const code = w.code || [];
  const bugs = w.bugs || [];
  const [found, setFound] = useState<Set<number>>(new Set());
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const clickLine = (i: number) => {
    const bug = bugs.find((b) => b.line === i + 1);
    if (bug && !found.has(i)) {
      const next = new Set(found).add(i);
      setFound(next);
      setFlash(null);
      Sound.ok();
      if (next.size === bugs.length) completeWidget(doneKey, panelRef.current);
    } else if (bug) {
      Sound.tick();
    } else {
      Sound.err();
      setFlash("Line " + (i + 1) + ": no bug here. Careful — some of this old-school syntax is still perfectly valid.");
      if (flashTimer.current) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFlash(null), 2400);
    }
  };

  const allFound = found.size === bugs.length;

  return (
    <div>
      <h3 className="lh">{w.title || "SPOT THE BUGS"}</h3>
      <p>{w.intro || "This recipe is a time capsule from an older era of Yocto. Click every line that is wrong — the panel explains each fix."}</p>
      <div className="bug-wrap">
        <div className="bug-code">
          {code.map((line, i) => (
            <div key={i} className={"bugline" + (found.has(i) ? " bug-found" : "")} onClick={() => clickLine(i)}>
              <span className="lno">{i + 1}</span>
              <span dangerouslySetInnerHTML={{ __html: esc(line) }} />
            </div>
          ))}
        </div>
        <div className="bug-panel" ref={panelRef}>
          <div className="bp-h">BUGS FOUND: {found.size} / {bugs.length}</div>
          {bugs.filter((b) => found.has(b.line - 1)).map((b) => (
            <div key={b.line} className="bp-item" dangerouslySetInnerHTML={{ __html: "LINE " + b.line + ": " + esc(b.why) + "<span class='fix'>FIX ▸ " + esc(b.fix) + "</span>" }} />
          ))}
          {flash && (
            <div className="bp-item" style={{ color: "var(--warn)" }}>{flash}</div>
          )}
          {allFound && (
            <div className="bp-item" style={{ color: "var(--ok)" }}>
              ALL BUGS FOUND ★ this recipe now speaks modern BitBake.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}