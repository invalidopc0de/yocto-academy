/* Small single-pass syntax highlighter for the course's code blocks.
   One combined regex; each rule contributes exactly one capture group.
   Applied to pre.code[data-lang] blocks after they are inserted, and
   it appends the 📖 citation caption from data-ref/data-reftext. */

import { esc } from "./dom";

type Rule = [string, string];

function buildHL(rules: Rule[]) {
  let src = "";
  for (const [s] of rules) src += (src ? "|" : "") + "(" + s + ")";
  const re = new RegExp(src, "gm");
  const tests = rules.map(([s]) => new RegExp("^(?:" + s + ")$"));
  return (text: string) =>
    text.replace(re, (match) => {
      for (let i = 0; i < rules.length; i++) {
        if (tests[i].test(match)) return "<span class='" + rules[i][1] + "'>" + match + "</span>";
      }
      return match;
    });
}

export const HL: Record<string, (text: string) => string> = {
  bb: buildHL([
    ['"(?:[^"\\\\\\n]|\\\\.)*"', "s"],
    ["#[^\\n]*", "c"],
    ["\\$\\{[^}\\n]*\\}", "v"],
    ["\\b(?:inherit|require|include|addtask|deltask|export|unset|python|bb\\.utils\\.contains)\\b", "k"],
    ["\\bdo_[a-z_]+(?:\\(\\))?\\b", "t"],
    [":(?:append|prepend|remove)\\b", "o"],
    ["\\+=|\\?\\?=|\\?=|:=|\\.=|=", "o"],
    ["\\b[A-Z][A-Z0-9_]+\\b", "v"],
  ]),
  sh: buildHL([
    ["^\\$(?:[ \\t]+[^\\s;&|()]+)?", "p"],
    ['"(?:[^"\\\\\\n]|\\\\.)*"', "s"],
    ["#[^\\n]*", "c"],
  ]),
  wks: buildHL([
    ["#[^\\n]*", "c"],
    ["\\b(?:part|bootloader|partition|partno)\\b", "k"],
    ["--[\\w-]+", "o"],
    ['"(?:[^"\\\\\\n]|\\\\.)*"', "s"],
  ]),
  json: buildHL([
    ['"(?:[^"\\\\]|\\\\.)*"', "s"],
    ["-?\\d+(?:\\.\\d+)?", "n"],
    ["\\b(?:true|false|null)\\b", "k"],
  ]),
  yaml: buildHL([
    ['"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'', "s"],
    ["#[^\\n]*", "c"],
    ["^[ \\t]*[\\w.-]+(?=\\s*:)", "k"],
    ["-?\\d+(?:\\.\\d+)?", "n"],
    ["\\b(?:true|false|null|yes|no)\\b", "k"],
  ]),
  /* libconfig-ish: sw-description, swupdate.cfg; also directive-style files like chrony.conf */
  cfg: buildHL([
    ['"(?:[^"\\\\\\n]|\\\\.)*"', "s"],
    ["\\/\\*[\\s\\S]*?\\*\\/|\\/\\/[^\\n]*|#[^\\n]*", "c"],
    ["-?\\d+(?:\\.\\d+)?", "n"],
    ["\\b(?:true|false|null)\\b", "k"],
    ["\\b[a-zA-Z][\\w.-]*(?=\\s*[:=])", "k"],
    ["^[ \\t]*[a-z][\\w-]*(?=[ \\t])", "k"],
  ]),
};
HL.conf = HL.bb;

/* Highlight every code block under root and attach citation captions
   to blocks that carry a data-ref. Idempotent: re-running on the same
   DOM never double-highlights (text is re-read) nor double-captions. */
export function highlightAll(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("pre.code[data-lang]").forEach((pre) => {
    const lang = pre.dataset.lang;
    if (!lang || lang === "tree" || lang === "none" || !HL[lang]) return;
    const text = pre.textContent || "";
    pre.innerHTML = HL[lang](esc(text));
  });
  root.querySelectorAll<HTMLElement>("pre.code[data-ref]").forEach((pre) => {
    let sib = pre.nextElementSibling;
    while (sib && sib.classList && sib.classList.contains("code-cap")) sib = sib.nextElementSibling;
    if (sib && sib.classList && sib.classList.contains("code-cap")) return;
    const cap = document.createElement("div");
    cap.className = "code-cap";
    cap.innerHTML =
      "📖 DOCUMENTED AT: <a href='" + pre.dataset.ref + "' target='_blank' rel='noopener'>" +
      esc(pre.dataset.reftext || pre.dataset.ref || "") + "</a>";
    pre.parentNode?.insertBefore(cap, pre.nextSibling);
  });
}