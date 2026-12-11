import type { TerminalScenario } from "../../types";
import { simNote } from "./shared";
import { Sound } from "../../lib/audio";

/* ---------- Module 9 scenario: delivering an update with SWUpdate ----------
   Commands from the SWUpdate documentation (sbabic.github.io/swupdate):
   - swupdate -i / -c / -n / -v / -h ....... swupdate.html §Running SWUpdate
   - /etc/sw-versions ...................... sw-description.html §Checking version
   - systemctl start swupdate.service ...... swupdate.html §systemd Integration
   - swupdate -u '-t ... -u ... -i ...' .... swupdate.html §Suricatta parameters */
export function termScenarioSwupdate(): TerminalScenario {
  const SW_DESCRIPTION = [
    "software =",
    "{",
    "    version = \"1.1.0\";",
    "    description = \"Product firmware update\";",
    "",
    "    hardware-compatibility: [ \"1.0\", \"1.2\" ];",
    "",
    "    images: (",
    "        {",
    "            filename = \"rootfs.ubifs\";",
    "            volume = \"rootfs\";",
    "            type = \"ubivol\";",
    "            sha256 = \"$swupdate_get_sha256(rootfs-qemux86-64.ubifs)\";",
    "            name = \"rootfs\";",
    "            version = \"1.1.0\";",
    "            install-if-different = true;",
    "        }",
    "    );",
    "};",
  ];
  return {
    id: "term-swupdate",
    title: "SWUPDATE — SHIP AN UPDATE TO THE FLEET",
    st0: { inTarget: true },
    intro: [
      "YOCTO-TRON TRAINING SHELL — you are on the TARGET (QEMU image, root shell).",
      "The build server produced product-1.1.0.swu; it sits in the current directory",
      "(in real life: copied over from tmp/deploy/images/, a USB stick, or a server).",
      "Mission: check the update, dry-run it, install it, verify versions,",
      "and leave the device reporting to an update server.",
      "",
      "Type 'help' or click a suggestion chip. Click output to fast-forward.",
      "",
    ],
    cmds: {
      swupdate: {
        help: "the update agent: -i install, -c check, -n dry-run, -v verbose, -h help",
        run: async (term, args, st) => {
          const joined = args.join(" ");
          const has = (flag: string) => args.includes(flag) || joined.includes(flag + " ");
          if (has("-h") || args.length === 0) {
            await term.say([
              "SWUpdate - Software Update for Embedded Linux Devices",
              "Usage: swupdate [OPTIONS]",
              "  -i <file>    Run SWUpdate with a local .swu file",
              "  -c           Check the .swu file (sw-description references present)",
              "  -n           Dry-run mode",
              "  -v           Verbose output",
              "  -l <level>   Set log level",
              "  -f <file>    SWUpdate configuration file (swupdate.cfg)",
              "  -N <version> Minimum required version (forbids downgrading)",
              "  -w <parms>   Start the embedded web server (Mongoose)",
              "  -d <parms>   Start the downloader client",
              "  -u <parms>   Start the suricatta daemon client",
              "  --select <sel>  Pick a software collection/mode, e.g. stable,alt",
            ], null, 60);
            return;
          }
          const fileIdx = args.indexOf("-i");
          const file = fileIdx >= 0 ? args[fileIdx + 1] : "";
          const checkMode = has("-c");
          const dryRun = has("-n");
          if (checkMode) {
            if (!file) { term.out("usage: swupdate -c -i <file.swu>", "err"); return; }
            await term.say([
              "sw-description extracted and parsed OK",
              "  version: 1.1.0 · hardware-compatibility: 1.0, 1.2",
              "  artifacts referenced: rootfs.ubifs ... all present in the archive",
              "SWU file check: OK",
            ], null, 90);
            st.checked = true;
            Sound.ok();
            return;
          }
          if (!file) {
            term.out("usage: swupdate -i <file.swu>   (or -c to check, -n to dry-run)", "err");
            return;
          }
          await term.say([
            "sw-description: version 1.1.0 — device hardware revision 1.2: COMPATIBLE",
            dryRun ? "DRY-RUN (-n): artifacts would be installed, nothing written" : "installing ...",
            "  handler 'ubivol': rootfs.ubifs -> volume 'rootfs' ... " + (dryRun ? "[dry-run] OK" : "OK"),
            "  sha256 verified: rootfs.ubifs",
            "  pre-install scripts: none",
            "  post-install scripts: none",
            "  bootloader environment: ustate=1 (STATE_INSTALLED)",
            dryRun ? "Dry run complete. The device is untouched." : "Update installation completed successfully.",
          ], null, 130);
          if (!dryRun) {
            term.out("(this simulation's .swu is unsigned; production updates must be signed, see the checklist)", "dim");
            st.installed = true;
            term.out("(a real run reboots into the new image — swupdate-progress or a post-update command does that)", "dim");
            Sound.ok();
          } else {
            st.dryRun = true;
          }
          if (has("-v")) term.out("(verbose: per-handler progress on stdout)", "dim");
        },
      },
      "cat": {
        help: "print a file (try: cat /etc/sw-versions or cat sw-description)",
        run: async (term, args, st) => {
          const f = (args[0] || "").replace(".\\/", "");
          if (f === "/etc/sw-versions") {
            if (!st.installed) {
              term.out("cat: /etc/sw-versions: No such file (it appears once an update has been installed)", "err");
              return;
            }
            await term.say([
              "rootfs          1.1.0",
              "bootloader      2016.01-rc3-00456-gd4978d",
            ], null, 70);
            term.out("↑ SWUpdate compares against this file for install-if-different / install-if-higher", "dim");
            st.versionsRead = true;
          } else if (f === "sw-description") {
            await term.say(SW_DESCRIPTION, null, 45);
            term.out("↑ the manifest inside every .swu (libconfig syntax; JSON also supported)", "dim");
            st.readDesc = true;
          } else {
            term.out("cat: " + f + ": No such file. Try: ls", "err");
          }
        },
      },
      ls: {
        help: "list files",
        run: async (term, _args, st) => {
          void st;
          term.out("product-1.1.0.swu  sw-description", "out");
        },
      },
      systemctl: {
        help: "manage services (try: systemctl start swupdate.service)",
        run: async (term, args, st) => {
          const sub = args[0] || "";
          const unit = args[1] || "";
          if ((sub === "start" || sub === "enable") && /swupdate/.test(unit)) {
            await term.say([
              "swupdate.service starting ...",
              "ExecStart=/usr/bin/swupdate -u '-t default -u http://update.example.com:8080 -i 25'",
              "suricatta: polling hawkBit for updates (device id 25, tenant default)",
            ], null, 110);
            st.daemon = true;
            term.out("✔ the device now checks in with the update server on its own", "ok");
            Sound.ok();
            return;
          }
          term.out("usage: systemctl start swupdate.service   (the documented systemd integration)", "err");
        },
      },
      exit: {
        help: "leave the target",
        run: async (term) => {
          term.out("There is no exit from the fleet. There is only update.", "sys");
          simNote(term);
        },
      },
    },
    sugs: [
      "swupdate -h",
      "cat sw-description",
      "swupdate -c -i product-1.1.0.swu",
      "swupdate -n -i product-1.1.0.swu",
      "swupdate -i product-1.1.0.swu -v",
      "cat /etc/sw-versions",
      "systemctl start swupdate.service",
    ],
    checks: [
      { label: "check the .swu before installing (swupdate -c -i ...)", test: (st) => !!st.checked },
      { label: "dry-run it (swupdate -n -i ...)", test: (st) => !!st.dryRun },
      { label: "install it (swupdate -i ...)", test: (st) => !!st.installed },
      { label: "see the recorded versions (/etc/sw-versions)", test: (st) => !!st.versionsRead },
      { label: "enable the update daemon (systemctl start swupdate.service)", test: (st) => !!st.daemon },
    ],
  };
}