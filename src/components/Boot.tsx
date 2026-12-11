import { useEffect, useRef, useState } from "react";
import { esc, REDUCED, sleep } from "../lib/dom";
import { Sound } from "../lib/audio";

/* Built with programmatic padding and ASCII-only content: hand-typed box
   art drifts a character here and there, and a wide glyph (em dash) inside
   the frame breaks the right border in fonts that render it double-width. */
const BOOT_ART_WIDTH = 53;
function bootLine(inner: string) {
  return "│" + inner.padEnd(BOOT_ART_WIDTH) + "│";
}
const BOOT_ART = [
  "┌" + "─".repeat(BOOT_ART_WIDTH) + "┐",
  bootLine(""),
  bootLine("         Y O C T O   A C A D E M Y   v2.6"),
  bootLine("         interactive embedded-linux training"),
  bootLine(""),
  bootLine("   (c) 1984 EDUTRONICS INC. - REFLOPPY 2026 EDITION"),
  bootLine(""),
  "└" + "─".repeat(BOOT_ART_WIDTH) + "┘",
].join("\n");

const BOOT_LINES: [string, string][] = [
  ["EDUTRONICS BIOS v2.60 — POWER-ON SELF TEST", ""],
  ["CPU: MOS 65802 @ 16.0 MHZ", " OK"],
  ["RAM TEST: 65536K BASE + 65536K EXTENDED", " OK"],
  ["DETECTING BUILD HOST", " OK"],
  ["MOUNTING /dev/poky0", " OK"],
  ["LOADING METADATA: recipes, layers, images, classes", " OK"],
  ["VERIFYING 60+ COMMANDS AGAINST OFFICIAL DOCS", " OK"],
  ["CROSS-COMPILER WARMED UP (armv7, aarch64, x86-64, riscv64)", " OK"],
  ["SSTATE CACHE: FRESH · DL_DIR: STOCKED · COFFEE: BREWING", " OK"],
  ["", ""],
  ["YOCTO ACADEMY READY.", ""],
];

const DIM_PREFIXES = ["CPU", "RAM", "DETECT", "MOUNT", "LOADING", "VERIFY", "CROSS", "SSTATE"];

function fullLineHtml(text: string, suffix: string, dim: boolean) {
  return (
    "<div class='" + (dim ? "dim" : "") + "'>" +
    (text.startsWith("YOCTO") && !dim ? '<span class="ok">' : "<span>") + esc(text) + "</span>" +
    (suffix ? '<span class="ok">' + esc(suffix) + "</span>" : "") +
    "</div>"
  );
}

export default function Boot({ onDone }: { onDone: () => void }) {
  const [doneLines, setDoneLines] = useState<string[]>([]);
  const [cur, setCur] = useState("");
  const [ready, setReady] = useState(false);
  const skipRef = useRef(false);
  const alive = useRef(true);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    alive.current = true;
    (async () => {
      if (REDUCED || skipRef.current) {
        setDoneLines(BOOT_LINES.map(([t, s]) => fullLineHtml(t, s, false)));
        setCur("");
      } else {
        for (const [text, suffix] of BOOT_LINES) {
          if (skipRef.current || !alive.current) break;
          const dim = DIM_PREFIXES.some((p) => text.startsWith(p));
          for (let i = 1; i <= text.length; i += 3) {
            if (skipRef.current || !alive.current) break;
            setCur(
              "<div class='" + (dim ? "dim" : "") + "'>" +
              esc(text.slice(0, i)) + "<span class='blink'>█</span></div>"
            );
            Sound.type();
            await sleep(14);
          }
          if (skipRef.current || !alive.current) break;
          setDoneLines((prev) => prev.concat(fullLineHtml(text, suffix, dim)));
          setCur("");
          Sound.tick();
          await sleep(130);
        }
        if (skipRef.current && alive.current) {
          setDoneLines(BOOT_LINES.map(([t, s]) => fullLineHtml(t, s, false)));
          setCur("");
        }
      }
      if (!alive.current) return;
      setReady(true);
      Sound.bootjingle();
    })();
    return () => { alive.current = false; };
  }, []);

  const finish = () => {
    if (!ready) return;
    Sound.blip();
    doneRef.current();
  };

  return (
    <section
      className="view"
      aria-label="boot"
      onClick={(e) => {
        if ((e.target as HTMLElement).id !== "boot-skip") finish();
      }}
    >
      <pre id="boot-art" aria-hidden="true">{BOOT_ART}</pre>
      <div id="boot-lines" role="status">
        {doneLines.map((h, i) => (
          <div key={i} dangerouslySetInnerHTML={{ __html: h }} />
        ))}
        {cur && <div dangerouslySetInnerHTML={{ __html: cur }} />}
      </div>
      <div id="press-key" className={ready ? "" : "hidden"}>
        <button className="btn primary blink" id="btn-boot" onClick={finish} autoFocus>
          ▶ PRESS ANY KEY TO CONTINUE
        </button>
      </div>
      {!ready && (
        <button
          className="btn ghost small"
          id="boot-skip"
          onClick={(e) => { e.stopPropagation(); skipRef.current = true; }}
        >
          SKIP ▸
        </button>
      )}
    </section>
  );
}