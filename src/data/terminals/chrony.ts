import type { TerminalScenario } from "../../types";
import { simNote } from "./shared";
import { Sound } from "../../lib/audio";

/* ---------- Module 10 scenario: keeping time with chrony ----------
   Commands and output shapes from the chrony documentation:
   - chronyc tracking / sources / activity / makestep / waitsync / add server
       ... chrony-project.org/doc/latest/chronyc.html (example outputs are
           the man page's own examples)
   - /etc/chrony.conf (compiled-in location) and directives server, driftfile,
     makestep, rtcsync, allow ... chrony.conf(5) */
export function termScenarioChrony(): TerminalScenario {
  const CONF = [
    "# /etc/chrony.conf — the compiled-in default location (chrony.conf(5))",
    "pool 0.pool.ntp.org iburst",
    "driftfile /var/lib/chrony/drift",
    "makestep 1.0 3",
    "rtcsync",
    "allow 192.168.7.0/24",
  ];
  return {
    id: "term-chrony",
    title: "CHRONY — KEEPING TIME ON THE TARGET",
    st0: { inTarget: true },
    intro: [
      "YOCTO-TRON TRAINING SHELL — you are on the TARGET (QEMU image, root shell).",
      "The image ships chrony (recipe from meta-networking, installed via IMAGE_INSTALL).",
      "This board's clock drifted while it was in the warehouse. Mission:",
      "inspect the sync state, force it to step, and check the config.",
      "",
      "Type 'help' or click a suggestion chip. Click output to fast-forward.",
      "",
    ],
    cmds: {
      chronyc: {
        help: "chronyd's command-line interface: tracking, sources, makestep, waitsync ...",
        run: async (term, args, st) => {
          const sub = (args[0] || "").toLowerCase();
          if (!sub) {
            term.out("chronyc with no arguments opens an interactive prompt. Try: chronyc tracking", "dim");
            return;
          }
          if (sub === "tracking") {
            await term.say([
              "Reference ID    : CB00710F (0.pool.ntp.org)",
              "Stratum         : 3",
              "Ref time (UTC)  : Thu Dec 11 09:49:17 2026",
              "System time     : 0.000006523 seconds slow of NTP time",
              "Last offset     : -0.000006747 seconds",
              "RMS offset      : 0.000035822 seconds",
              "Frequency       : 3.225 ppm slow",
              "Residual freq   : -0.000 ppm",
              "Skew            : 0.129 ppm",
              "Root delay      : 0.013639022 seconds",
              "Root dispersion : 0.001100737 seconds",
              "Update interval : 64.2 seconds",
              "Leap status     : Normal",
            ], null, 55);
            term.out("↑ the man page's own example output — 'System time' is the offset to NTP time", "dim");
            st.tracking = true;
            return;
          }
          if (sub === "sources") {
            await term.say([
              "MS Name/IP address         Stratum Poll Reach LastRx Last sample",
              "===============================================================================",
              "#* GPS0                          0   4   377    11   -479ns[ -621ns] +/-  134ns",
              "^? ntp1.example.net              2   6   377    23   -923us[ -924us] +/-   43ms",
              "^+ ntp2.example.net              1   6   377    21  -2629us[-2619us] +/-   86ms",
            ], null, 60);
            term.out("^ = server, # = reference clock · * = selected best, + = combined, ? = not selectable", "dim");
            st.sources = true;
            return;
          }
          if (sub === "activity") {
            await term.say([
              "2 servers online",
              "0 servers offline",
            ], null, 60);
            st.activity = true;
            return;
          }
          if (sub === "makestep") {
            await term.say([
              "chronyd: cancelling remaining correction, stepping the system clock ...",
              "(with no arguments: jump the clock by the pending amount, immediately)",
            ], null, 80);
            term.out("BE WARNED (man page): certain software is seriously affected by time jumps —", "warn");
            term.out("that is why chronyd slews normally. makestep is for boot-time rescue.", "dim");
            st.madeStep = true;
            Sound.ok();
            return;
          }
          if (sub === "waitsync") {
            const tries = args[1] || "60";
            await term.say([
              "waitsync " + tries + " ... waiting for chronyd to synchronise",
              "  attempt 3/60: correction 0.041s — still above threshold",
              "  attempt 7/60: correction 0.008s — synchronised, exiting 0",
            ], null, 140);
            term.out("(waitsync blocks until synced — the documented way to gate boot scripts on time)", "dim");
            st.waited = true;
            Sound.ok();
            return;
          }
          if (sub === "add") {
            if (args[1] === "server" && args[2]) {
              await term.say([
                "add server " + args[2] + (args[3] ? " " + args.slice(3).join(" ") : ""),
                "source added — syntax identical to the 'server' directive in chrony.conf",
              ], null, 70);
              term.out("changes via chronyc are runtime-only; put them in chrony.conf to survive reboots", "dim");
              st.added = true;
              return;
            }
            term.out("usage: chronyc add server <name> [options]   (also: add pool, add peer)", "err");
            return;
          }
          term.out("chronyc commands in this simulation: tracking, sources, activity, makestep, waitsync, add server", "err");
          term.out("Full list: chronyc(1) manual page — chrony-project.org/doc/latest/chronyc.html", "dim");
        },
      },
      "cat": {
        help: "print a file (try: cat /etc/chrony.conf)",
        run: async (term, args, st) => {
          const f = (args[0] || "").replace(".\\/", "");
          if (f === "/etc/chrony.conf") {
            await term.say(CONF, null, 60);
            term.out("↑ pool + iburst, driftfile, makestep 1.0 3, rtcsync, allow — all chrony.conf(5) directives", "dim");
            st.confRead = true;
          } else if (f === "/var/lib/chrony/drift") {
            term.out("3.225 -0.001 0.129 0 0 0 0.0 (the drift file chronyd maintains — do not edit by hand)", "out");
          } else {
            term.out("cat: " + f + ": No such file. Try: cat /etc/chrony.conf", "err");
          }
        },
      },
      ls: {
        help: "list files",
        run: async (term) => {
          term.out("etc/  var/  root/  tmp/  ... (a QEMU target: try cat /etc/chrony.conf)", "out");
        },
      },
      exit: {
        help: "leave the target",
        run: async (term) => {
          term.out("Time keeps even when you leave. chronyd does not sleep.", "sys");
          simNote(term);
        },
      },
    },
    sugs: [
      "chronyc tracking",
      "chronyc sources",
      "chronyc activity",
      "chronyc makestep",
      "chronyc waitsync 30 0.01",
      "chronyc add server time2.example.net iburst",
      "cat /etc/chrony.conf",
    ],
    checks: [
      { label: "inspect the clock (chronyc tracking)", test: (st) => !!st.tracking },
      { label: "look at the time sources (chronyc sources)", test: (st) => !!st.sources },
      { label: "force a step or wait for sync (makestep / waitsync)", test: (st) => !!(st.madeStep || st.waited) },
      { label: "read the configuration (cat /etc/chrony.conf)", test: (st) => !!st.confRead },
    ],
  };
}