import { useCallback, useEffect, useRef, useState } from "react";
import { COURSE } from "./data/course";
import { EXAM_QUESTIONS } from "./data/exam";
import { Sound } from "./lib/audio";
import {
  cyclePhosphor, currentPhos, rankFor, resetProgress, setExamResult, toggleSound, useSave,
} from "./lib/store";
import Boot from "./components/Boot";
import Menu from "./components/Menu";
import LessonView from "./components/LessonView";
import Certificate from "./components/Certificate";
import { GlossaryOverlay, RefsOverlay, SourcesOverlay, type OverlayKind } from "./components/Overlays";

type View = "boot" | "menu" | "lesson" | "exam" | "cert";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const PHOS_LABEL: Record<string, string> = { green: "P1", amber: "P3", ice: "ICE" };

export default function App() {
  const save = useSave();
  const [view, setView] = useState<View>("boot");
  const [modIdx, setModIdx] = useState(0);
  const [page, setPage] = useState(0);
  const [overlay, setOverlay] = useState<OverlayKind>(null);
  const [status, setStatus] = useState("READY.");
  const [party, setParty] = useState(false);
  const konamiIdx = useRef(0);

  /* body classes: phosphor theme, flicker, party mode */
  useEffect(() => {
    document.body.dataset.phos = save.phos;
    document.body.classList.add("flicker");
  }, [save.phos]);

  useEffect(() => {
    Sound.on = save.sound;
  }, [save.sound]);

  /* Escape closes overlays; Konami easter egg */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOverlay(null);
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === KONAMI[konamiIdx.current]) {
        konamiIdx.current++;
        if (konamiIdx.current === KONAMI.length) {
          konamiIdx.current = 0;
          setParty(true);
          setStatus("🌈 PARTY MODE: RGB PHOSPHOR OVERRIDE. IT'S 1984 SOMEWHERE.");
          Sound.fanfare();
          setTimeout(() => setParty(false), 8000);
        }
      } else {
        konamiIdx.current = k === KONAMI[0] ? 1 : 0;
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("party", party);
  }, [party]);

  /* first user gesture unlocks WebAudio */
  useEffect(() => {
    const unlock = () => {
      Sound.ensure();
      document.removeEventListener("keydown", unlock);
      document.removeEventListener("pointerdown", unlock);
    };
    document.addEventListener("keydown", unlock);
    document.addEventListener("pointerdown", unlock);
    return () => {
      document.removeEventListener("keydown", unlock);
      document.removeEventListener("pointerdown", unlock);
    };
  }, []);

  const modules = COURSE;
  const openModule = useCallback((i: number) => {
    setModIdx(i);
    setPage(0);
    setView("lesson");
    setStatus("SELECT A DISK. HOVER THE FLOPPY. ENJOY 1984.");
  }, []);

  const startExam = useCallback(() => {
    setView("exam");
    setStatus("GOOD LUCK. EVERY ANSWER WAS TAUGHT SOMEWHERE IN THE COURSE.");
  }, []);

  const toMenu = useCallback(() => {
    setView("menu");
    setStatus("SELECT A DISK. HOVER THE FLOPPY. ENJOY 1984.");
  }, []);

  const examPass = useCallback((correct: number, n: number) => {
    setExamResult(correct, n);
    setView("cert");
  }, []);

  const m = modules[modIdx];
  const inBoot = view === "boot";

  return (
    <div id="bezel">
      <div id="brandbar">
        <span>EDUCOMPUTER</span>
        <span className="brand">YOCTO-TRON 3000</span>
        <span className="brand-sub">EDUCATION SYSTEM · MODEL 1984 · FIRMWARE 2026.12</span>
        <span id="led" title="power" />
      </div>
      <div id="screen">
        <div id="crt-fx" aria-hidden="true" />
        <div id="topbar" className={inBoot ? "hidden" : ""}>
          <span id="tb-title">YOCTO ACADEMY</span>
          <span id="tb-right">
            <span id="tb-rank">{rankFor(save.xp)}</span>
            <span id="tb-xp">{save.xp} XP</span>
            <button
              className={"ctl" + (save.sound ? "" : " off")}
              id="btn-sound"
              title="toggle sound"
              onClick={() => {
                const now = toggleSound();
                Sound.on = now;
                if (now) Sound.ok();
              }}
            >
              SND:{save.sound ? "ON" : "OFF"}
            </button>
            <button
              className="ctl"
              id="btn-phos"
              title="cycle phosphor"
              onClick={() => { cyclePhosphor(); Sound.blip(); }}
            >
              {PHOS_LABEL[currentPhos()] || "P1"}
            </button>
            <button className="ctl" id="btn-gloss" title="glossary" onClick={() => { setOverlay("gloss"); Sound.tick(); }}>
              DICT
            </button>
            <button className="ctl" id="btn-menu" title="back to menu" onClick={() => { Sound.blip(); toMenu(); }}>
              MENU
            </button>
          </span>
        </div>
        <div id="main">
          {view === "boot" && <Boot onDone={toMenu} />}
          {view === "menu" && (
            <Menu
              modules={modules}
              onOpen={openModule}
              onExam={startExam}
              onCert={() => { setView("cert"); setStatus("WELCOME BACK, GRADUATE."); }}
              onGlossary={() => { setOverlay("gloss"); Sound.tick(); }}
              onRefs={() => { setOverlay("refs"); Sound.tick(); }}
              onSources={() => { setOverlay("src"); Sound.tick(); }}
              onReset={() => {
                if (window.confirm("Wipe all progress? XP, verified disks and the diploma will be lost to the bit bucket.")) {
                  resetProgress();
                  setStatus("MEMORY WIPED. FRESH FLOPPY INSTALLED.");
                  Sound.err();
                }
              }}
              status={setStatus}
            />
          )}
          {view === "lesson" && m && (
            <LessonView
              mod={m}
              page={page}
              totalModules={modules.length}
              onPrev={() => { if (page > 0) setPage(page - 1); }}
              onNext={() => {
                if (page < m.pages.length - 1) setPage(page + 1);
                else toMenu();
              }}
              onMenu={toMenu}
              onExamPass={examPass}
              onNextModule={() => { setModIdx(modIdx + 1); setPage(0); }}
              onTakeExam={startExam}
            />
          )}
          {view === "exam" && (
            <LessonView
              mod={null}
              examQuestions={{ title: "Final Examination", qs: EXAM_QUESTIONS }}
              page={0}
              totalModules={modules.length}
              onPrev={() => {}}
              onNext={toMenu}
              onMenu={toMenu}
              onExamPass={examPass}
              onNextModule={() => {}}
              onTakeExam={startExam}
            />
          )}
          {view === "cert" && <Certificate onMenu={toMenu} />}
        </div>
        <div id="statusbar" className={inBoot ? "hidden" : ""}>
          <span id="status-hint">{status}</span>
          <span className="right">PROGRESS SAVED IN THIS BROWSER · YOCTO-TRON OS v2.6</span>
        </div>
      </div>

      {overlay === "gloss" && <GlossaryOverlay onClose={() => setOverlay(null)} />}
      {overlay === "refs" && <RefsOverlay onClose={() => setOverlay(null)} />}
      {overlay === "src" && <SourcesOverlay onClose={() => setOverlay(null)} />}
    </div>
  );
}