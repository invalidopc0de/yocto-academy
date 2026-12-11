import type { TerminalScenario } from "../../types";
import { simNote } from "./shared";
import { Sound } from "../../lib/audio";

export function termScenarioDevtool(): TerminalScenario {
  const RECIPE_TEXT = [
    "SUMMARY = \"Blinkenlights: blink your board LEDs from one daemon\"",
    "HOMEPAGE = \"https://github.com/acme/blinkenlights\"",
    "LICENSE = \"MIT\"",
    "LIC_FILES_CHKSUM = \"file://COPYING;md5=<computed-from-the-real-file>\"",
    "",
    "SRC_URI = \"git://github.com/acme/blinkenlights.git;protocol=https;branch=main\"",
    "SRCREV = \"<40-hex-characters-of-the-release-tag>\"",
    "PV = \"1.2.0\"",
    "",
    "DEPENDS = \"libgpiod\"",
    "RDEPENDS:\${PN} = \"libgpiod\"",
    "",
    "inherit cmake systemd",
    "",
    "SYSTEMD_SERVICE:\${PN} = \"blinkenlights.service\"",
  ].join("\n");
  return {
    id: "term-devtool",
    title: "THE DEVTOOL INNER LOOP — GUIDED SIMULATION",
    st0: { cwd: "build", added: false },
    intro: [
      "YOCTO-TRON TRAINING SHELL — you are in the build directory.",
      "A QEMU target is assumed running with SSH (root@192.168.7.2, per the ide-sdk docs default).",
      "Mission: take a source repo all the way into your own layer, the devtool way.",
      "Type 'help' or click a suggestion chip. Click output to fast-forward.",
      "",
    ],
    cmds: {
      devtool: {
        help: "the inner-loop tool (add / edit-recipe / build / deploy-target / finish / reset)",
        run: async (term, args, st) => {
          const sub = (args[0] || "").toLowerCase();
          if (sub === "add") {
            const uri = args[1];
            if (!uri) { term.out("usage: devtool add <fetchuri>   e.g. devtool add https://github.com/acme/blinkenlights", "err"); return; }
            await term.say([
              "Extracting sources from " + uri + " ...",
              "Cloning into build/workspace/sources/blinkenlights ...",
              "Detecting build system: CMake",
              "Creating recipe in workspace ...",
              "  build/workspace/recipes/blinkenlights/blinkenlights_1.2.0.bb",
              "  build/workspace/appends/blinkenlights/%.bbappend",
              "NOTE: edit the recipe with 'devtool edit-recipe blinkenlights',",
              "      then build it with 'devtool build blinkenlights'.",
            ], null, 90);
            st.added = true;
            Sound.ok();
            return;
          }
          if (sub === "edit-recipe") {
            if (!st.added) { term.out("Nothing in the workspace yet. Start with: devtool add <uri>", "err"); return; }
            term.out("$EDITOR build/workspace/recipes/blinkenlights/blinkenlights_1.2.0.bb", "sys");
            await term.say(RECIPE_TEXT.split("\n"), null, 45);
            term.out("[simulated] you review it, keep it, and save. Real workflow: edit, save, build.", "dim");
            st.edited = true;
            return;
          }
          if (sub === "build") {
            const pn = args[1];
            if (!st.added) { term.out("Workspace is empty. Start with: devtool add <uri>", "err"); return; }
            if (!pn) { term.out("usage: devtool build <recipe>", "err"); return; }
            await term.say([
              "NOTE: Started bitbake server...",
              "Building target: " + pn,
              "NOTE: Executing Tasks",
              "Running task do_compile: " + pn + "-1.2.0-r0",
              "Running task do_install: " + pn + "-1.2.0-r0",
              "Running task do_package: " + pn + "-1.2.0-r0",
              "NOTE: Recipes of target " + pn + " is complete.",
            ], null, 110);
            simNote(term);
            st.built = pn;
            Sound.ok();
            return;
          }
          if (sub === "build-image") {
            const img = args[1];
            if (!img) { term.out("usage: devtool build-image <image>   e.g. devtool build-image core-image-minimal", "err"); return; }
            await term.say([
              "NOTE: Started bitbake server...",
              "Building image target: " + img + " (with workspace packages)",
              "NOTE: Executing Tasks",
              "NOTE: Recipes of target " + img + " is complete.",
            ], null, 110);
            simNote(term);
            st.imgBuilt = img;
            Sound.ok();
            return;
          }
          if (sub === "deploy-target") {
            const pn = args[1];
            const target = args[2];
            if (!st.built) { term.out("Nothing built yet. Run: devtool build " + (pn || "<recipe>"), "err"); return; }
            if (!target) {
              term.out("usage: devtool deploy-target <recipe> <target>", "err");
              term.out("target = a machine running an SSH server (e.g. root@192.168.7.2), or a local rootfs directory path.", "dim");
              return;
            }
            await term.say([
              "Deploying " + pn + " to " + target + " ...",
              "/usr/bin/blinkenlights",
              "/usr/lib/systemd/system/blinkenlights.service",
              "NOTE: Deploy complete. (Files that only live in -dbg/-staticdev/-src packages are skipped.)",
            ], null, 100);
            st.deployed = true;
            Sound.ok();
            return;
          }
          if (sub === "finish") {
            const pn = args[1];
            const layer = args[2];
            if (!st.added) { term.out("Workspace is empty. Nothing to finish.", "err"); return; }
            if (!layer) { term.out("usage: devtool finish <recipe> <layer>   e.g. devtool finish blinkenlights ../../meta-blinken", "err"); return; }
            await term.say([
              "Checking workspace git repository for commits ...",
              "  (any changes you want as patches must be committed first)",
              "Creating patch(es) ...",
              "  0001-blinkenlights-fix-summary.patch",
              "Moving recipe to " + layer + " ...",
              "  " + layer + "/recipes-support/blinkenlights/blinkenlights_1.2.0.bb",
              "  " + layer + "/recipes-support/blinkenlights/blinkenlights_%.bbappend",
              "Resetting workspace entry. The recipe now builds from your layer:",
              "  bitbake blinkenlights",
            ], null, 90);
            st.finished = true;
            Sound.ok();
            return;
          }
          if (sub === "reset") {
            await term.say([
              "Resetting workspace entries ...",
              "(source trees are preserved; recipe/appends are removed from the workspace)",
            ], null, 90);
            st.added = false; st.built = false; st.deployed = false; st.finished = false; st.edited = false;
            return;
          }
          if (sub === "upgrade") {
            term.out("devtool upgrade <recipe> creates a new recipe version for newer upstream software.", "dim");
            term.out("Covered in the module text — the simulation keeps to the core loop.", "dim");
            return;
          }
          term.out("devtool: subcommand not simulated here. Try: add / edit-recipe / build / build-image / deploy-target / finish / reset / upgrade", "err");
        },
      },
      "bitbake-getvar": {
        help: "show a variable (try: bitbake-getvar -r blinkenlights WORKDIR)",
        run: async (term, args, st) => {
          const iR = args.indexOf("-r");
          const pn = iR >= 0 ? args[iR + 1] : "";
          const varname = (args[args.length - 1] || "").toUpperCase();
          if (!pn || !varname) { term.out("usage: bitbake-getvar -r <recipe> <VAR>   e.g. bitbake-getvar -r blinkenlights WORKDIR", "err"); return; }
          term.out("Variable " + varname + ":", "sys");
          if (varname === "WORKDIR") {
            term.out("  Value: \"/home/cadet/bitbake-builds/build/tmp/work/core2-64-poky-linux/" + pn + "/1.2.0-r0\"", "out");
          } else {
            term.out("  Value: \"<simulated>\"", "out");
          }
          term.out("(the output also shows HOW the variable got its value — great for debugging)", "dim");
          st.getvar = true;
        },
      },
      bitbake: {
        help: "build normally (post-finish sanity check)",
        run: async (term, args, st) => {
          const target = args.find((a) => !a.startsWith("-"));
          if (!target) { term.out("usage: bitbake <target>", "err"); return; }
          await term.say(["NOTE: Started bitbake server...", "NOTE: Making target " + target, "NOTE: Executing Tasks", "NOTE: Recipes of target " + target + " is complete."], null, 100);
          simNote(term);
        },
      },
    },
    sugs: [
      "devtool add https://github.com/acme/blinkenlights",
      "devtool edit-recipe blinkenlights",
      "devtool build blinkenlights",
      "devtool deploy-target blinkenlights root@192.168.7.2",
      "devtool finish blinkenlights ../../meta-blinken",
      "bitbake-getvar -r blinkenlights WORKDIR",
      "devtool reset blinkenlights",
    ],
    checks: [
      { label: "add a recipe to the workspace (devtool add ...)", test: (st) => st.added },
      { label: "build it (devtool build ...)", test: (st) => !!st.built },
      { label: "deploy to the target (devtool deploy-target ...)", test: (st) => !!st.deployed },
      { label: "finish: move it into your layer (devtool finish ...)", test: (st) => !!st.finished },
    ],
  };
}
