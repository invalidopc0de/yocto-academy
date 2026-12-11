import type { TerminalScenario } from "../../types";
import { simNote, PROGRESS_LINES } from "./shared";
import { Sound } from "../../lib/audio";

export function termScenarioSetup(): TerminalScenario {
  return {
    id: "term-setup",
    title: "FIRST BUILD — GUIDED SIMULATION",
    st0: { cwd: "src" },
    intro: [
      "YOCTO-TRON TRAINING SHELL v2.6 — simulated build host",
      "You are in ~/bitbake-builds with your layers already cloned",
      "(bitbake, openembedded-core, meta-yocto, per the manual setup page).",
      "This simulation is pinned to the yocto-6.0.1 LTS branch: best practice #1.",
      "",
      "Type 'help' or click a suggestion chip below. Click the output to fast-forward.",
      "",
    ],
    cmds: {
      ls: {
        help: "list files",
        run: async (term, args, st) => {
          if (st.inTarget) { term.out("bin  boot  dev  etc  home  lib  proc  root  run  sys  tmp  usr  var", "out"); return; }
          if (st.cwd === "build") term.out(args[0] === "conf" ? "bblayers.conf  local.conf  toolcfg.conf" : "conf  tmp", "out");
          else term.out("layers/", "out");
        },
      },
      pwd: { help: "print working directory", run: async (term, args, st) => {
        term.out(st.inTarget ? "/root" : st.cwd === "build" ? "/home/cadet/bitbake-builds/build" : "/home/cadet/bitbake-builds", "out");
      } },
      "source": {
        alias: ["."],
        help: "source oe-init-build-env — create & enter the build dir",
        run: async (term, args, st) => {
          const joined = args.join(" ");
          if (!/oe-init-build-env/.test(joined)) {
            term.out("usage: source ./layers/openembedded-core/oe-init-build-env", "err");
            return;
          }
          if (st.cwd === "build") { term.out("Build environment already initialized — you are in build/.", "dim"); return; }
          await term.say([
            "### Shell environment set up for builds. ###",
            "You had no conf/local.conf file. This configuration file has therefore been",
            "created for you with some default values. You may wish to edit it. For example,",
            "to select a different MACHINE (target hardware). See conf/local.conf for more",
            "information, as common configuration options are commented out.",
            "You had no conf/bblayers.conf file. This configuration file has therefore been",
            "created for you with some default values. To add additional metadata",
            "layers into your configuration please add entries to conf/bblayers.conf.",
            "",
            "The Yocto Project has extensive documentation online at:",
            "    https://docs.yoctoproject.org",
            "",
            "### Shell environment set up for builds. ###",
            "Now you can run 'bitbake <target>'",
            "",
            "Common targets are:",
            "    core-image-minimal",
            "    core-image-full-cmdline",
            "    core-image-sato",
            "    core-image-weston",
            "    meta-toolchain",
            "    meta-ide-support",
            "",
            "You can also run generated QEMU images with a command like 'runqemu qemux86-64'.",
          ], null, 26);
          st.cwd = "build";
          st.env = true;
          term.out("", "out");
          term.out("✔ build environment initialized (this is the classic manual setup; bitbake-setup automates it)", "ok");
        },
      },
      "cat": {
        help: "print a file (try: cat conf/local.conf)",
        run: async (term, args, st) => {
          const f = (args[0] || "").replace(".\\/", "");
          if (st.inTarget) {
            if (f === "/etc/os-release") {
              term.out('ID=poky\nNAME="Poky"\nVERSION="6.0 (wrynose)"\nVERSION_ID="6.0"\nPRETTY_NAME="Poky (Yocto Project Reference Distro) 6.0 (wrynose)"', "out");
            } else term.out("cat: " + f + ": No such file (try /etc/os-release)", "err");
            return;
          }
          if (f === "conf/local.conf") {
            await term.say([
              "# (excerpt — the full file is mostly comments)",
              'MACHINE = "qemux86-64"',
              "#DL_DIR ?= \"\${TOPDIR}/downloads\"",
              "#SSTATE_DIR ?= \"\${TOPDIR}/sstate-cache\"",
              "#PARALLEL_MAKE = \"-j 8\"",
              "#BB_NUMBER_THREADS = \"8\"",
              'PACKAGE_CLASSES ?= "package_rpm"',
            ], null, 60);
            term.out("↑ defaults per the docs: qemux86-64 target, RPM package manager", "dim");
          } else if (f === "conf/bblayers.conf") {
            await term.say([
              "BBLAYERS ?= \" \\",
              "  /home/cadet/bitbake-builds/layers/openembedded-core/meta \\",
              "  /home/cadet/bitbake-builds/layers/meta-yocto/meta-poky \\",
              "  /home/cadet/bitbake-builds/layers/meta-yocto/meta-yocto-bsp \\",
              "  \"",
            ], null, 60);
            term.out("↑ the active layer list. bitbake-layers add/remove-layer edits this file.", "dim");
          } else if (f === "conf/toolcfg.conf") {
            term.out("toolcfg.conf belongs to bitbake-setup managed builds (fragments: distro/poky, machine/qemux86-64).", "dim");
          } else {
            term.out("cat: " + f + ": No such file. Try: ls conf", "err");
          }
        },
      },
      "bitbake-config-build": {
        help: "list/enable configuration fragments",
        run: async (term, args, st) => {
          if (args[0] === "list-fragments") {
            await term.say([
              "Available fragments:",
              "  core/yocto/root-login-with-empty-password   (disabled)",
              "  core/yocto/sstate-mirror-cdn               (disabled)",
              "  distro/poky                                 (enabled)",
              "  machine/qemux86-64                          (enabled)",
            ], null, 70);
            return;
          }
          if (args[0] === "enable-fragment") {
            const frag = args[1] || "";
            if (/root-login-with-empty-password/.test(frag)) {
              term.out("Fragment core/yocto/root-login-with-empty-password enabled.", "ok");
              term.out("(dev convenience — never ship empty root passwords to production)", "dim");
              st.fragment = true;
            } else if (/sstate-mirror-cdn/.test(frag)) {
              term.out("Fragment core/yocto/sstate-mirror-cdn enabled. Builds will pull prebuilt artifacts where possible.", "ok");
            } else {
              term.out("Unknown fragment: " + (frag || "(none)") + ". Try: bitbake-config-build list-fragments", "err");
            }
            return;
          }
          term.out("usage: bitbake-config-build list-fragments | enable-fragment <fragment>", "err");
        },
      },
      bitbake: {
        help: "build a target (try: bitbake core-image-minimal)",
        run: async (term, args, st) => {
          if (!st.env) {
            term.out("ERROR: OE build environment not initialized.", "err");
            term.out("Run: source ./layers/openembedded-core/oe-init-build-env  first.", "dim");
            Sound.err();
            return;
          }
          const target = args.find((a) => !a.startsWith("-")) || "";
          if (!target) { term.out("usage: bitbake <target>   e.g. bitbake core-image-minimal", "err"); return; }
          if (!/^[a-z0-9._+-]+$/i.test(target)) { term.out("bitbake: suspicious target name: " + target, "err"); return; }
          term.out("NOTE: Started bitbake server...", "out");
          await term.say(PROGRESS_LINES, null, 240);
          term.out("", "out");
          term.out("NOTE: Making target " + target, "out");
          term.out("NOTE: Executing Tasks", "out");
          await term.progress("  building " + target + " (this is the part that takes HOURS on a cold cache)", 22, 90);
          await term.say([
            "NOTE: Recipes of target " + target + " is complete.",
            "",
            "tmp/deploy/images/" + (st.machine || "qemux86-64") + "/" + target + "-" + (st.machine || "qemux86-64") + ".ext4",
            "tmp/deploy/images/" + (st.machine || "qemux86-64") + "/" + target + "-" + (st.machine || "qemux86-64") + ".ext4.bz2",
          ], null, 120);
          simNote(term);
          st.built = target;
          Sound.ok();
        },
      },
      runqemu: {
        help: "boot the image in QEMU (try: runqemu qemux86-64 snapshot nographic)",
        run: async (term, args, st) => {
          if (!st.built) {
            term.out("ERROR: no image built yet for this machine.", "err");
            term.out("Build one first: bitbake core-image-minimal", "dim");
            Sound.err();
            return;
          }
          const snap = args.includes("snapshot");
          const nographic = args.includes("nographic");
          await term.say([
            "QEMU-ready. Booting " + st.built + " ...",
            (nographic ? "(nographic: serial console in this shell)" : "(graphical console would open in a window)"),
            snap ? "(snapshot mode: rootfs changes will NOT persist — perfect for testing)" : "",
            "",
            "[    0.000000] Linux version 6.18.0 (yocto-builder@buildhost) (gcc 15.2, GNU ld 2.45) #1 SMP PREEMPT_DYNAMIC",
            "[    0.000000] Command line: console=ttyS0,115200 root=/dev/ram0 rw",
            "[    0.311204] random: crng init done",
            "[    1.882140] Please press Enter to activate this console.",
            "",
            "Poky 6.0 (wrynose)",
            "qemux86-64 login: ",
          ], null, 130);
          if (!st.fragment) {
            term.out("Login failed. The modern default denies root login — enable the dev fragment:", "warn");
            term.out("  bitbake-config-build enable-fragment core/yocto/root-login-with-empty-password", "dim");
            Sound.err();
            return;
          }
          await term.say(["root", "", "Poky 6.0 (wrynose)", "qemux86-64 /dev/ttyS0", "", "Welcome! You are inside the image you built.", "Try: uname -a   ·   cat /etc/os-release   ·   ls /   ·   exit", ""], null, 120);
          st.inTarget = true;
          st.bootedLogin = true;
          term.setPrompt();
          Sound.ok();
        },
      },
      uname: {
        help: "kernel info (inside QEMU)",
        run: async (term, args, st) => {
          if (!st.inTarget) { term.out("Linux yocto-tron 6.18.0-generic #1 SMP x86_64 (host — run 'runqemu' to get inside an image)", "dim"); return; }
          term.out("Linux qemux86-64 6.18.0 #1 SMP PREEMPT_DYNAMIC x86_64", "out");
        },
      },
      exit: {
        help: "leave the QEMU target",
        run: async (term, args, st) => {
          if (!st.inTarget) { term.out("You are already out. There is no escape from BitBake.", "sys"); return; }
          st.inTarget = false;
          term.out("logout", "out");
          term.out("Connection to QEMU closed. (Ctrl-C in a real runqemu window does the same.)", "dim");
          term.setPrompt();
        },
      },
    },
    sugs: [
      "source ./layers/openembedded-core/oe-init-build-env",
      "ls",
      "cat conf/local.conf",
      "cat conf/bblayers.conf",
      "bitbake-config-build list-fragments",
      "bitbake-config-build enable-fragment core/yocto/root-login-with-empty-password",
      "bitbake core-image-minimal",
      "runqemu qemux86-64 snapshot nographic",
      "uname -a",
      "exit",
    ],
    checks: [
      { label: "initialize the build environment (source oe-init-build-env)", test: (st) => st.env },
      { label: "explore the config files (cat conf/local.conf)", test: (st) => !!st.used?.["cat conf/local.conf"] },
      { label: "build an image (bitbake core-image-*)", test: (st) => !!st.built },
      { label: "boot it in QEMU and log in (runqemu ...)", test: (st) => st.bootedLogin },
    ],
    onDone: (st) => { st.finishedSetup = true; },
  };
}
