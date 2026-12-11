import type { TerminalScenario } from "../../types";
import { simNote, PROGRESS_LINES } from "./shared";
import { Sound } from "../../lib/audio";

/* ---------- Module 8 scenario: kas-driven reproducible builds ----------
   Every command here is from the kas documentation:
   - pipx install kas ............ userguide/getting-started.html
   - kas --version / subcommands . userguide/cmdline.html
   - kas checkout / dump / build / shell / lock / menu ... cmdline.html
   - kas-container ............... userguide/kas-container.html
   - manifest contents ........... userguide/project-configuration.html */
export function termScenarioKas(): TerminalScenario {
  const KAS_YML = [
    "header:",
    "  version: 19",
    "  machine: qemux86-64",
    "  distro: poky",
    "  target: core-image-minimal",
    "repos:",
    "  poky:",
    "    url: https://git.yoctoproject.org/poky.git",
    "    tag: yocto-6.1.1",
    "    layers:",
    "      meta:",
    "      meta-poky:",
    "      meta-yocto-bsp:",
  ];
  return {
    id: "term-kas",
    title: "KAS — REPRODUCIBLE BUILDS FROM ONE YAML FILE",
    st0: { cwd: "src" },
    intro: [
      "YOCTO-TRON TRAINING SHELL — you are in ~/bitbake-builds.",
      "Your team wants one command that checks out the exact layers,",
      "configures the build and produces the image — on any machine, in CI.",
      "That command is kas. Mission: install it, inspect a manifest, build,",
      "and pin the revisions so the build is reproducible forever.",
      "",
      "Type 'help' or click a suggestion chip. Click output to fast-forward.",
      "",
    ],
    cmds: {
      "pipx": {
        help: "install kas in an isolated venv (the documented way)",
        run: async (term, args, st) => {
          if (args[0] !== "install" || args[1] !== "kas") {
            term.out("usage: pipx install kas   (the recommended installation method)", "err");
            return;
          }
          await term.say([
            "installed package kas 4.13",
            "  installed binary /home/cadet/.local/bin/kas",
            "done! You can now run 'kas', consider running 'pipx ensurepath'.",
          ], null, 90);
          term.out("✔ kas installed — pipx is the documented install path (getting-started)", "ok");
          st.kas = true;
          Sound.ok();
        },
      },
      kas: {
        help: "the setup tool: build / checkout / dump / shell / lock / menu ...",
        run: async (term, args, st) => {
          if (!st.kas) {
            term.out("kas: command not found. Install it first: pipx install kas", "err");
            term.out("(pipx creates an isolated venv and keeps dependencies correct — getting-started)", "dim");
            Sound.err();
            return;
          }
          const sub = (args[0] || "").toLowerCase();
          const file = args.find((a) => a.endsWith(".yml")) || "kas.yml";
          if (sub === "--version" || sub === "-v") {
            term.out("kas 4.13", "out");
            return;
          }
          if (sub === "checkout") {
            await term.say([
              "kas: checking out repositories ...",
              "  cloning poky from https://git.yoctoproject.org/poky.git (tag yocto-6.1.1)",
              "  checkout done: 3 layers enabled (meta, meta-poky, meta-yocto-bsp)",
              "build config written: local.conf (MACHINE=qemux86-64, DISTRO=poky)",
              "                      bblayers.conf (from the manifest)",
            ], null, 110);
            st.checkedOut = true;
            Sound.ok();
            return;
          }
          if (sub === "dump") {
            if (!st.checkedOut) {
              term.out("kas dump needs the repositories first. Run: kas checkout " + file, "err");
              return;
            }
            term.out("# flat, merged configuration — exactly what kas will use:", "dim");
            await term.say(KAS_YML, null, 55);
            term.out("↑ header/repos/target merged; local_conf_header entries would appear here too", "dim");
            st.dumped = true;
            return;
          }
          if (sub === "build") {
            if (!st.checkedOut) {
              term.out("kas build checks out for you, but let's do it explicitly: kas checkout " + file, "err");
              return;
            }
            term.out("NOTE: Started bitbake server...", "out");
            await term.say(PROGRESS_LINES, null, 160);
            term.out("", "out");
            term.out("NOTE: Making target core-image-minimal", "out");
            term.out("NOTE: Executing Tasks", "out");
            await term.progress("  kas build (the part that takes HOURS on a cold cache)", 22, 90);
            await term.say([
              "NOTE: Recipes of target core-image-minimal is complete.",
              "",
              "build/tmp/deploy/images/qemux86-64/core-image-minimal-qemux86-64.ext4",
            ], null, 110);
            simNote(term);
            st.built = true;
            Sound.ok();
            return;
          }
          if (sub === "shell") {
            if (!st.checkedOut) {
              term.out("kas shell needs the repositories: kas checkout " + file + " first", "err");
              return;
            }
            term.out("Entering the build environment (bitbake available, build/ as cwd)...", "sys");
            term.out("(this is where you would run bitbake <target> manually — like Module 2, but kas configured it)", "dim");
            st.shell = true;
            return;
          }
          if (sub === "lock") {
            await term.say([
              "kas: creating lockfile " + file.replace(/\\.yml$/, ".lock.yml") + " ...",
              "  pinned: poky @ 7e081bd98fdc5435e850d1df79a5e0f1e30293d0",
              "lockfile written. Future checkouts use the pinned commit, not the tag head.",
            ], null, 90);
            st.locked = true;
            term.out("✔ reproducibility: the same YAML + lockfile = the same build, forever", "ok");
            Sound.ok();
            return;
          }
          if (sub === "menu") {
            term.out("kas menu opens a Kconfig-style menu (needs python3-newt on the host).", "dim");
            term.out("Pick machine/target options interactively, then it triggers the build.", "dim");
            return;
          }
          term.out("usage: kas {build,checkout,clean,cleansstate,cleanall,purge,diff,dump,for-all-repos,lock,menu,shell} [options] [kas.yml]", "err");
        },
      },
      "kas-container": {
        help: "run kas inside Docker/Podman — no host toolchain needed",
        run: async (term, args, st) => {
          const sub = (args[0] || "").toLowerCase();
          if (sub !== "build" && sub !== "checkout") {
            term.out("usage: kas-container { build | checkout | dump | lock | shell | clean* | purge | menu } [kas.yml]", "err");
            return;
          }
          await term.say([
            "kas-container: pulling ghcr.io/siemens/kas/kas:5.0 ...",
            "kas-container: starting container (Docker backend detected)",
            "kas: checking out repositories ... (same as native kas, inside the container)",
          ], null, 100);
          if (sub === "build") {
            await term.say(PROGRESS_LINES.slice(0, 2), null, 140);
            term.out("NOTE: Recipes of target core-image-minimal is complete.", "out");
            st.containerBuilt = true;
          } else {
            st.checkedOut = true;
          }
          simNote(term);
          term.out("✔ same manifest, zero host setup — this is the CI story", "ok");
          Sound.ok();
        },
      },
      ls: {
        help: "list files",
        run: async (term, _args, st) => {
          if (st.checkedOut) term.out("build/  kas.yml  layers/", "out");
          else term.out("kas.yml", "out");
        },
      },
      "cat": {
        help: "print a file (try: cat kas.yml)",
        run: async (term, args, st) => {
          const f = (args[0] || "").replace(".\\/", "");
          if (f === "kas.yml") {
            await term.say(KAS_YML, null, 55);
            term.out("↑ a minimal kas manifest: header + machine + distro + repos (project-configuration)", "dim");
          } else if (f.endsWith(".lock.yml")) {
            await term.say([
              "header:",
              "  version: 19",
              "overrides:",
              "repos:",
              "  poky:",
              "    commit: 7e081bd98fdc5435e850d1df79a5e0f1e30293d0",
            ], null, 55);
            term.out("↑ the lockfile pins exact commits; kas loads it right before the manifest", "dim");
          } else {
            term.out("cat: " + f + ": No such file. Try: ls", "err");
          }
          void st;
        },
      },
    },
    sugs: [
      "pipx install kas",
      "kas --version",
      "cat kas.yml",
      "kas checkout kas.yml",
      "kas dump",
      "kas build kas.yml",
      "kas lock kas.yml",
      "kas-container build kas.yml",
      "kas shell kas.yml",
    ],
    checks: [
      { label: "install kas (pipx install kas)", test: (st) => !!st.kas },
      { label: "check out the manifest's layers (kas checkout ...)", test: (st) => !!st.checkedOut },
      { label: "inspect the merged config (kas dump)", test: (st) => !!st.dumped },
      { label: "build the target (kas build ...)", test: (st) => !!st.built },
      { label: "pin revisions for reproducibility (kas lock)", test: (st) => !!st.locked },
    ],
  };
}