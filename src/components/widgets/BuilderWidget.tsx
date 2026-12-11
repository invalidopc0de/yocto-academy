import { useEffect, useRef, useState } from "react";
import type { WidgetConfig } from "../../types";
import { esc, REDUCED, sleep } from "../../lib/dom";
import { highlightAll } from "../../lib/highlight";
import { Sound } from "../../lib/audio";
import { completeWidget } from "../../lib/store";

const BUILD_LINES = [
  "NOTE: Started bitbake server...",
  "Loading cache... Parsing recipes...",
  "NOTE: Making target blinken-os",
  "NOTE: Executing Tasks",
  "Running task do_fetch: blinkenlights-1.2.0-r0",
  "Running task do_compile: blinkenlights-1.2.0-r0",
  "Running task do_rootfs: blinken-os-1.0-r0",
  "Running task do_image_complete: blinken-os-1.0-r0",
  "NOTE: Recipes of target blinken-os is complete.",
  "",
  "tmp/deploy/images/qemux86-64/blinken-os-qemux86-64.ext4",
  "[ simulation compressed — a real build takes as long as it takes ]",
];

const BOOT_LINES = [
  "$ runqemu qemux86-64 snapshot nographic",
  "[    0.000000] Linux version 6.18.0 (yocto-builder@buildhost) #1 SMP PREEMPT_DYNAMIC",
  "Poky 6.0 (wrynose)",
  "qemux86-64 login: root",
  "",
  "Welcome to Blinken OS",
  "$ blinkenlights",
  "● ● ○ ○ ○ ●    pattern: heartbeat",
  "$ █",
];

export default function BuilderWidget({ w, doneKey }: { w: WidgetConfig; doneKey: string }) {
  const options = w.options || [];
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [built, setBuilt] = useState(false);
  const [booted, setBooted] = useState(false);
  const [busy, setBusy] = useState(false);
  const preRef = useRef<HTMLPreElement>(null);
  const outRef = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  useEffect(() => {
    if (outRef.current && !outRef.current.textContent) {
      outRef.current.textContent = "Choose your ingredients, then build.";
    }
  }, []);

  const chosen = options.filter((o) => checked[o.id]);
  const pkgs = chosen.filter((o) => o.type !== "feature").map((o) => o.pkg || o.id);
  const feats = chosen.filter((o) => o.type === "feature").map((o) => o.id);
  let code = 'SUMMARY = "Blinken OS — custom image"\n';
  if (pkgs.length) code += 'IMAGE_INSTALL += " ' + pkgs.join(" ") + '"\n';
  if (feats.length) code += 'IMAGE_FEATURES += " ' + feats.join(" ") + '"\n';
  const size = (w.baseSize || 0) + chosen.reduce((a, o) => a + (o.size || 0), 0);

  useEffect(() => {
    if (preRef.current) {
      preRef.current.textContent = code;
      highlightAll(preRef.current.parentNode as ParentNode);
    }
  });

  const typeOut = async (lines: string[], delay: number) => {
    for (const ln of lines) {
      if (!alive.current || !outRef.current) return;
      outRef.current.textContent += (outRef.current.textContent ? "\n" : "") + ln;
      outRef.current.scrollTop = outRef.current.scrollHeight;
      if (!REDUCED) await sleep(delay);
    }
  };

  const build = async () => {
    setBusy(true);
    setBuilt(false);
    if (outRef.current) outRef.current.textContent = "";
    await typeOut(BUILD_LINES, 130);
    if (!alive.current) return;
    setBuilt(true);
    setBusy(false);
    Sound.ok();
  };

  const boot = async () => {
    setBusy(true);
    if (outRef.current) outRef.current.textContent += "\n";
    await typeOut(BOOT_LINES, 150);
    if (!alive.current) return;
    setBooted(true);
    setBusy(false);
    completeWidget(doneKey, outRef.current);
    Sound.fanfare();
  };

  return (
    <div>
      <h3 className="lh">{w.title || "BUILD YOUR OWN IMAGE"}</h3>
      <p>{w.intro || "Pick what goes into your image, watch the recipe write itself, then build and boot it. Everything here follows the documented customization patterns."}</p>
      <div className="bd-wrap">
        <div className="bd-opts">
          <div className="bd-h">IMAGE CONTENTS — BASE: core-image-minimal</div>
          {options.map((o) => (
            <label className="bd-opt" key={o.id}>
              <input
                type="checkbox"
                checked={!!checked[o.id]}
                onChange={() => {
                  setChecked((c) => ({ ...c, [o.id]: !c[o.id] }));
                  Sound.tick();
                }}
              />
              <span>
                <b>{esc(o.label)}</b>
                <span className="bd-note">{esc(o.note)}</span>
              </span>
            </label>
          ))}
        </div>
        <div className="bd-right">
          <pre
            ref={preRef}
            className="code"
            data-lang="bb"
            data-ref="https://docs.yoctoproject.org/dev-manual/customizing-images.html"
            data-reftext="dev-manual/customizing-images.html (Customizing Images)"
          />
          <div className="bd-size">Estimated image size: ~{size} MB (simulated)</div>
          <div className="bd-sizebar">
            <div style={{ width: Math.max(4, Math.min(100, (size / 220) * 100)) + "%" }} />
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn primary" disabled={busy || booted} onClick={build}>⚒ BUILD IMAGE</button>
            {built && (
              <button className="btn" disabled={busy || booted} onClick={boot}>▶ BOOT IN QEMU</button>
            )}
          </div>
          <div className="bd-out" ref={outRef} />
        </div>
      </div>
    </div>
  );
}