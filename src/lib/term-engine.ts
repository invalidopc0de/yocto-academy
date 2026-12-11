/* The simulated build-host terminal. Kept imperative on purpose: the
   async command runner, focus handling and fast-forward behavior are
   fiddly, and this version is battle-tested. React components mount it
   into a container ref and tear it down on unmount. */

import type { Term, TermState, TerminalScenario } from "../types";
import { el, esc, REDUCED, sleep } from "./dom";
import { Sound } from "./audio";
import { completeWidget } from "./store";

function splitCmd(line: string): string[] {
  const out: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) out.push(m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[3]);
  return out;
}

const JOKES: Record<string, string> = {
  sudo: "NICE TRY. You are already root in this simulator. Your sudo privileges: absolute.",
  whoami: "a fine human, probably caffeinated. Rank pending.",
  make: "make: *** No rule to make target 'world'. In Yocto you would say: bitbake world — and yes, that target is real (the layer-compatibility tests run it).",
  vim: "vim is not installed in 1984. Continue with the suggested commands.",
  emacs: "the mode line is blinking at you. It says: use the chips below.",
  coffee: "brewing... done. Caffeine level: optimal for reading recipe syntax.",
  tea: "proper. Steeped for four minutes, like a well-behaved do_fetch.",
};

export function mountTerminal(container: HTMLElement, cfg: TerminalScenario, key: string): void {
  const st: TermState = Object.assign({ cwd: "src", used: {}, inTarget: false }, cfg.st0 || {});
  container.innerHTML = "";
  const box = el("div", "term-box");
  const bar = el("div", "term-bar");
  bar.innerHTML = "<span>▚ " + esc(cfg.title) + "</span><span class='dots'><i></i><i></i><i></i></span>";
  box.appendChild(bar);
  const out = el("div", "term-out");
  out.setAttribute("role", "log");
  box.appendChild(out);
  const inrow = el("div", "term-in");
  const promptEl = el("span", "prompt");
  const input = document.createElement("input");
  input.type = "text";
  input.autocomplete = "off";
  input.setAttribute("autocapitalize", "off");
  input.setAttribute("autocorrect", "off");
  input.spellcheck = false;
  input.setAttribute("aria-label", "simulated terminal input");
  inrow.appendChild(promptEl);
  inrow.appendChild(input);
  box.appendChild(inrow);
  const sugs = el("div", "term-sugs");
  box.appendChild(sugs);
  const checks = el("div", "term-checks");
  box.appendChild(checks);
  container.appendChild(box);

  function promptText(): string {
    if (cfg.prompt) return cfg.prompt(st);
    return st.inTarget
      ? "root@qemux86-64:~# "
      : "cadet@yocto-tron:~/bitbake-builds" + (st.cwd === "build" ? "/build" : "") + "$ ";
  }
  function setPrompt() {
    promptEl.textContent = promptText();
  }

  const term: Term = {
    skip: false,
    busy: false,
    out: (text, cls) => {
      const lines = Array.isArray(text) ? text : [text];
      const made = lines.map((ln) => {
        const d = el("div", cls ? "t-" + cls : "t-out");
        d.textContent = ln;
        out.appendChild(d);
        return d;
      });
      out.scrollTop = out.scrollHeight;
      return made[0];
    },
    async say(lines, cls, delay) {
      const d = delay == null ? 110 : delay;
      for (const ln of lines) {
        term.out(ln, cls || undefined);
        if (!REDUCED && !term.skip && d) await sleep(d);
      }
    },
    setPrompt,
    print(text, cls) {
      term.out(text, cls);
    },
    progress(label, steps, delay) {
      return (async () => {
        const line = term.out("", "t-dim");
        const n = steps || 16;
        for (let i = 1; i <= n; i++) {
          if (term.skip) { i = n; }
          const filled = "█".repeat(i);
          const empty = "░".repeat(n - i);
          line.textContent = label + ": " + Math.round((i / n) * 100) + "% |" + filled + empty + "|";
          if (!REDUCED && !term.skip) await sleep(delay || 55);
        }
      })();
    },
    clear() { out.innerHTML = ""; },
  };

  // suggestion chips
  (cfg.sugs || []).forEach((sg) => {
    const cmd = typeof sg === "string" ? sg : sg.cmd;
    const label = typeof sg === "string" ? sg : sg.label || cmd;
    const chip = el("button", "chip", label);
    chip.onclick = async () => {
      if (term.busy) {
        // fast-forward whatever is running, then execute the requested command
        term.skip = true;
        let waited = 0;
        while (term.busy && waited < 15000) { await sleep(60); waited += 60; }
        if (term.busy) return;
      }
      input.value = "";
      void execute(cmd);
    };
    sugs.appendChild(chip);
  });

  function updateChips() {
    sugs.querySelectorAll<HTMLElement>(".chip").forEach((chip, i) => {
      const sg = cfg.sugs[i];
      const cmd = typeof sg === "string" ? sg : sg.cmd;
      chip.classList.toggle("used", !!st.used?.[cmd]);
    });
  }
  function updateChecks() {
    checks.innerHTML = "";
    if (!cfg.checks || !cfg.checks.length) return;
    checks.appendChild(el("span", "chk-t", "MISSION CHECKLIST"));
    let all = true;
    cfg.checks.forEach((c) => {
      const done = !!c.test(st);
      if (!done) all = false;
      const d = el("div", done ? "chk-done" : "", (done ? "☑ " : "☐ ") + c.label);
      checks.appendChild(d);
    });
    if (all && !checks.querySelector(".widget-done")) {
      const wd = el("div", "widget-done", "★ INTERACTION COMPLETE");
      checks.appendChild(wd);
      if (completeWidget(key, checks)) Sound.ok();
      if (cfg.onDone) cfg.onDone(st);
    }
  }

  async function execute(line: string) {
    if (term.busy) return;
    term.busy = true;
    term.skip = false;
    input.disabled = true;
    setPrompt();
    term.out(promptText() + line, "cmd");
    if (!st.used) st.used = {};
    st.used[line.trim()] = true;
    updateChips();
    try {
      const parts = splitCmd(line);
      const cmd = (parts[0] || "").toLowerCase();
      const args = parts.slice(1);
      const handler = resolveCmd(cmd, args, line);
      if (handler) await handler(term, args, st);
      else await unknownCmd(term, cmd, line);
    } catch (err) {
      const e = err as Error;
      term.out("ACADEMY GLITCH: " + (e && e.message ? e.message : String(err)), "err");
    }
    updateChecks();
    term.busy = false;
    input.disabled = false;
    input.focus();
  }

  function resolveCmd(cmd: string, args: string[], line: string) {
    const cmds = cfg.cmds || {};
    if (cmds[cmd]) return cmds[cmd].run;
    for (const alias of Object.keys(cmds)) {
      const a = cmds[alias].alias;
      if (a && a.includes(cmd)) return cmds[alias].run;
    }
    if (cmd === "help" || cmd === "?") return helpRun;
    if (cmd === "clear" || cmd === "cls") return clearRun;
    void args;
    void line;
    return null;
  }
  async function helpRun(t: Term) {
    t.out("AVAILABLE COMMANDS IN THIS SIMULATION:", "sys");
    Object.entries(cfg.cmds || {}).forEach(([name, c]) => {
      t.out("  " + name.padEnd(34) + (c.help || ""), "dim");
    });
    t.out("  help".padEnd(36) + "show this list", "dim");
    t.out("  clear".padEnd(36) + "clear the screen", "dim");
    t.out("TIP: click the suggestion chips, or use ↑/↓ for history and Tab to complete.", "dim");
  }
  async function clearRun(t: Term) { t.clear(); }

  async function unknownCmd(t: Term, cmd: string, line: string) {
    if (cmd === "rm") {
      t.out("REFUSED. This is a floppy disk, not a file system. Nothing was deleted. Your anxiety is valid, though.", "err");
      Sound.err();
      return;
    }
    const joke = JOKES[cmd];
    if (joke) { t.out(joke, "sys"); Sound.blip(); return; }
    t.out(cmd + ": command not found.", "err");
    t.out("This training terminal only implements what the documentation describes — no made-up commands here. Type 'help', or click a suggestion chip. (" + line.trim().split(" ")[0] + " is not part of this simulation.)", "dim");
    Sound.err();
  }

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const v = input.value;
      input.value = "";
      if (v.trim()) {
        st.hist = st.hist || [];
        st.hist.push(v.trim());
        st.histIdx = st.hist.length;
        void execute(v.trim());
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      st.hist = st.hist || [];
      if (st.hist.length) {
        st.histIdx = Math.max(0, (st.histIdx == null ? st.hist.length : st.histIdx) - 1);
        input.value = st.hist[st.histIdx] || "";
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      st.hist = st.hist || [];
      if (st.hist.length) {
        st.histIdx = Math.min(st.hist.length, (st.histIdx == null ? st.hist.length : st.histIdx) + 1);
        input.value = st.hist[st.histIdx] || "";
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const v = input.value.trim();
      if (!v) return;
      const names = Object.keys(cfg.cmds || {}).concat(["help", "clear"]);
      const hit = names.filter((n) => n.startsWith(v));
      if (hit.length === 1) input.value = hit[0] + " ";
      else if (hit.length > 1) term.out(hit.join("   "), "dim");
    }
  });
  out.addEventListener("click", () => { term.skip = true; });

  setPrompt();
  updateChecks();
  (async () => {
    if (cfg.intro && cfg.intro.length) await term.say(cfg.intro, null, 90);
    input.focus();
  })();
}