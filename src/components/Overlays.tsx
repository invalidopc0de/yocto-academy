import { useMemo, useState } from "react";
import { GLOSSARY } from "../data/glossary";
import { REF_INDEX } from "../data/references";
import { SOURCES } from "../data/sources";

export type OverlayKind = "gloss" | "refs" | "src" | null;

function Overlay({ id, label, onClose, children }: {
  id: string; label: string; onClose: () => void; children: React.ReactNode;
}) {
  return (
    <div
      className="overlay on"
      id={id}
      role="dialog"
      aria-label={label}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="ovl-card">{children}</div>
    </div>
  );
}

function CloseBtn({ onClose }: { onClose: () => void }) {
  return <button className="btn ghost ovl-close" onClick={onClose}>✕ CLOSE</button>;
}

export function GlossaryOverlay({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const terms = useMemo(() => {
    const needle = q.toLowerCase();
    return GLOSSARY.filter((g) => !needle || g.t.toLowerCase().includes(needle) || g.d.toLowerCase().includes(needle));
  }, [q]);
  return (
    <Overlay id="overlay-gloss" label="glossary" onClose={onClose}>
      <div className="ovl-head"><h2>GLOSSARY</h2><CloseBtn onClose={onClose} /></div>
      <div className="gloss-search">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="search terms..."
          aria-label="search glossary"
          autoFocus
        />
      </div>
      <div className="gloss-list">
        {terms.length === 0 && <div className="gterm">NO MATCHES. TRY "RECIPE", "LAYER", "SSTATE"...</div>}
        {terms.map((g, i) => (
          <div className="gterm" key={i}>
            <b>{g.t}</b>
            <br />
            {g.d}
            {g.ref && (
              <span className="gsrc">
                📖 <a href={g.ref} target="_blank" rel="noopener">docs.yoctoproject.org</a>
              </span>
            )}
          </div>
        ))}
      </div>
      <p className="ovl-note">
        Definitions follow the Yocto Project Reference Manual glossary (ref-manual/terms.html) and the manuals cited per term.
      </p>
    </Overlay>
  );
}

export function RefsOverlay({ onClose }: { onClose: () => void }) {
  return (
    <Overlay id="overlay-refs" label="reference card" onClose={onClose}>
      <div className="ovl-head">
        <h2>REFERENCE CARD — EVERY COMMAND, WITH ITS SOURCE</h2>
        <CloseBtn onClose={onClose} />
      </div>
      <p className="screen-sub" style={{ marginBottom: 10 }}>
        Every command taught by this course, verified against the official documentation it cites.
        Checked December 2026 against Yocto Project 6.1 (“blacksail”) / 6.0 LTS (“wrynose”) documentation,
        plus the official docs of kas, SWUpdate and chrony.
      </p>
      <div style={{ overflowX: "auto" }}>
        <table className="ref-table" id="ref-table">
          <thead>
            <tr><th>COMMAND</th><th>WHAT IT DOES</th><th>MODULE</th><th>DOCUMENTED AT</th></tr>
          </thead>
          <tbody>
            {REF_INDEX.map((r, i) => (
              <tr key={i}>
                <td><code>{r.cmd}</code></td>
                <td>{r.what}</td>
                <td>{r.mod}</td>
                <td><a href={r.url} target="_blank" rel="noopener">{r.src}</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Overlay>
  );
}

export function SourcesOverlay({ onClose }: { onClose: () => void }) {
  return (
    <Overlay id="overlay-src" label="sources" onClose={onClose}>
      <div className="ovl-head"><h2>SOURCES &amp; VERIFICATION</h2><CloseBtn onClose={onClose} /></div>
      <div className="src-list">
        {SOURCES.map((s, i) => (
          <div key={i}>
            <b>{s.t}</b>
            <br />
            <a href={s.url} target="_blank" rel="noopener">{s.url}</a>
            <br />
            <span style={{ color: "var(--dim)" }}>{s.note}</span>
          </div>
        ))}
      </div>
      <p className="ovl-note">
        This course was assembled and verified in December 2026. Commands, variable names and syntax reflect
        the Yocto Project 6.1 documentation (and 6.0 LTS where noted). The build ecosystem moves fast —
        when in doubt, the links above are the source of truth.
      </p>
    </Overlay>
  );
}