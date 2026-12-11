import { useRef, useState } from "react";
import { Sound } from "../lib/audio";
import { rankFor, setName, useSave } from "../lib/store";

function diplomaArt(name: string, xp: number): string {
  const today = new Date().toISOString().slice(0, 10);
  const line = (s: string) => s.padEnd(58).slice(0, 58);
  return (
    "╔" + "═".repeat(58) + "╗\n" +
    "║" + line("          ✦ YOCTO ACADEMY — CLASS OF 2026 ✦          ") + "║\n" +
    "╠" + "═".repeat(58) + "╣\n" +
    "║" + line("") + "║\n" +
    "║" + line("        THIS CERTIFIES THAT                         ") + "║\n" +
    "║" + line("") + "║\n" +
    "║   " + line("      » " + name.toUpperCase() + " «").padEnd(56) + "  ║\n" +
    "║" + line("") + "║\n" +
    "║" + line("   HAS COMPLETED THE FULL YOCTO PROJECT TRAINING    ") + "║\n" +
    "║" + line("   AND PASSED THE FINAL EXAMINATION                 ") + "║\n" +
    "║" + line("") + "║\n" +
    "║" + line("   RANK: " + rankFor(xp) + "   XP: " + xp + "   DATE: " + today).padEnd(56) + "  ║\n" +
    "║" + line("") + "║\n" +
    "║" + line("   RECIPE · LAYER · IMAGE · BITBAKE · DEVTOOL       ") + "║\n" +
    "║" + line("") + "║\n" +
    "║" + line("   MAY YOUR BUILDS BE REPRODUCIBLE                  ") + "║\n" +
    "║" + line("   AND YOUR SSTATE CACHE EVER GREEN.                ") + "║\n" +
    "║" + line("") + "║\n" +
    "╚" + "═".repeat(58) + "╝"
  );
}

export default function Certificate({ onMenu }: { onMenu: () => void }) {
  const save = useSave();
  const [name, setNameState] = useState(save.name || "");
  const [minted, setMinted] = useState(save.exam && save.exam.name ? save.exam.name : null);
  const inputRef = useRef<HTMLInputElement>(null);

  const mint = () => {
    const n = (inputRef.current?.value || "").trim() || "OPERATOR";
    setNameState(n);
    setName(n);
    setMinted(n);
    Sound.fanfare();
  };

  const download = () => {
    if (!minted) return;
    const art = diplomaArt(minted, save.xp);
    const blob = new Blob(
      [art + "\n\nYOCTO-TRON 3000 · verified against docs.yoctoproject.org (Dec 2026)\n"],
      { type: "text/plain" }
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "yocto-academy-diploma.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  return (
    <section className="view" aria-label="certificate">
      <h1 className="screen-title">CERTIFICATION COMPLETE</h1>
      <p className="screen-sub">PRINT YOUR DIPLOMA, CADET.</p>
      <div className="cert-form">
        <input
          ref={inputRef}
          type="text"
          maxLength={40}
          defaultValue={save.name || ""}
          placeholder="YOUR NAME, OPERATOR"
          aria-label="name for the diploma"
        />
        <button className="btn primary" onClick={mint}>MINT DIPLOMA ⚒</button>
      </div>
      <div>
        {minted && (
          <div>
            <pre className="cert-pre">{diplomaArt(minted, save.xp)}</pre>
            <button className="btn ghost small" onClick={download}>⬇ DOWNLOAD AS .TXT</button>
          </div>
        )}
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
        <button className="btn" onClick={onMenu}>⏏ MENU</button>
      </div>
    </section>
  );
}