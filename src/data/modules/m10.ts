import type { CourseModule } from "../../types";

const CH_INDEX = "https://chrony-project.org/";
const CH_CONFC = "https://chrony-project.org/doc/latest/chrony.conf.html";
const CH_CONYC = "https://chrony-project.org/doc/latest/chronyc.html";
const CH_LI = "https://layers.openembedded.org/layerindex/recipe/51402/";
const CUST_IMG = "https://docs.yoctoproject.org/dev-manual/customizing-images.html";

export const m10: CourseModule = {
  id: "m10", num: 10, title: "KEEPING TIME WITH CHRONY",
  blurb: "chronyd, chronyc and the four directives that keep an embedded clock honest.",
  pages: [
    { doc: `
<h3 class="lh">WHY A CLOCK IS A FEATURE</h3>
<p class="lede">"It's just the time," until TLS handshakes start failing because the certificate "is not valid yet", log lines from three devices can't be correlated, a cron job fires at the wrong local time, or two nodes in your protocol disagree about who spoke first. Embedded devices make this worse: they boot with a dead or missing RTC battery, sit in warehouses for months, and roam between networks.</p>
<p><b>chrony</b> is "a versatile implementation of the Network Time Protocol (NTP)": it synchronises the system clock with NTP servers, reference clocks (e.g. a GPS receiver), or manual input, and can also act as an NTPv4 (RFC 5905) server and peer for other machines. The design goal is exactly the embedded case: it "is designed to perform well in a wide range of conditions, including intermittent network connections, heavily congested networks, changing temperatures … and systems that do not run continuously, or run on a virtual machine."</p>
<table class="kv">
<tr><th>ACCURACY (FROM THE DOCS)</th><th>TYPICAL</th></tr>
<tr><td>Two machines over the Internet</td><td>within a few milliseconds</td></tr>
<tr><td>Over a LAN</td><td>tens of microseconds</td></tr>
<tr><td>Hardware timestamping / hardware reference clock</td><td>sub-microsecond possible</td></tr>
</table>
<p>Two programs ship together: <b>chronyd</b>, the daemon that steers the clock, and <b>chronyc</b>, the command-line interface you will live in.</p>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="${CH_INDEX}" target="_blank" rel="noopener">chrony-project.org — Introduction</a></span></p>

<div class="box tip"><span class="box-t">SLEW VS STEP</span>
<p>chronyd's default is <b>slewing</b>: it nudges the clock frequency slightly so time flows a bit faster or slower until the offset closes, with no jumps; applications never see time go backwards. <b>Stepping</b> jumps the clock; that breaks timing assumptions, so it is reserved for boot (the <span class="term-inline">makestep</span> directive) or an explicit <span class="term-inline">chronyc makestep</span>. Keep that distinction in mind for the simulation.</p></div>
`},
    { doc: `
<h3 class="lh">CHRONY.CONF: THE FOUR DIRECTIVES THAT MATTER</h3>
<p>The compiled-in config location is <span class="term-inline">/etc/chrony.conf</span>. A production-shaped minimal file:</p>
<pre class="code" data-lang="cfg" data-ref="${CH_CONFC}" data-reftext="chrony.conf(5) — chronyd configuration file">pool 0.pool.ntp.org iburst
driftfile /var/lib/chrony/drift
makestep 1.0 3
rtcsync
allow 192.168.7.0/24</pre>
<ul>
<li><b>pool / server</b>: where time comes from. <span class="term-inline">iburst</span> sends a burst of queries at startup so sync happens fast instead of waiting for the first slow poll. (Servers can also carry options like <span class="term-inline">minpoll/maxpoll</span>, keys, <span class="term-inline">prefer</span>, <span class="term-inline">trust</span>.)</li>
<li><b>driftfile</b>: chronyd's learned model of how your crystal behaves (ppm). Persisted across reboots, so a device that was off for a month still starts close. Do not edit it by hand; it is data, not config.</li>
<li><b>makestep threshold limit</b>: "if the offset is bigger than <i>threshold</i> seconds during the first <i>limit</i> updates, step instead of slew." The documented boot-time rescue: <span class="term-inline">makestep 1.0 3</span> fixes a warehouse-dead clock in seconds, then goes back to gentle slewing forever.</li>
<li><b>rtcsync</b>: periodically copy system time into the RTC, so the hardware clock survives power removal. (Mutually exclusive with <span class="term-inline">rtcfile</span>, which tracks RTC drift instead.)</li>
<li><b>allow / cmdallow</b>: only needed when the device <i>serves</i> time: allow which subnets may query NTP, and which may run chronyc monitoring commands (cmdallow defaults to localhost only).</li>
</ul>
<p>Isolated network with no NTP source at all? The <span class="term-inline">local</span> directive makes chronyd appear synchronised to its own (unsynchronised) clock, the documented pattern for an air-gapped master.</p>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="${CH_CONFC}" target="_blank" rel="noopener">chrony.conf(5)</a> — server, iburst, driftfile, makestep, rtcsync, rtcfile, allow, cmdallow, local</span></p>
`},
    { widget: {
        type: "terminal",
        id: "chrony",
        scenario: "chrony",
        hint: "INSPECT, THEN ACT: tracking → sources → makestep/waitsync → config.",
      } },
    { doc: `
<h3 class="lh">CHRONY IN A YOCTO IMAGE</h3>
<p>The recipe lives in the community <b>meta-networking</b> layer (chrony 4.9 on the master branch; the Layer Index shows the recipe, its version and dependencies). Adding time sync to your image is the same two-step pattern as every other package from Module 5:</p>
<pre class="code" data-lang="bb" data-ref="${CUST_IMG}" data-reftext="dev-manual/customizing-images.html — adding packages to an image">IMAGE_INSTALL:append = " chrony"</pre>
<p>(Leading space inside the quotes, per the customizing-images rules you learned in Module 5. Add meta-networking to <span class="term-inline">bblayers.conf</span> first, or pin it in your kas manifest from Module 8.)</p>
<p>On the device, verify with chronyc: the man page's own examples are what the simulation printed:</p>
<pre class="code" data-lang="sh" data-ref="${CH_CONYC}" data-reftext="chronyc(1) — command-line interface for chronyd">chronyc tracking     # offset, stratum, leap status — the health summary
chronyc sources      # every source: ^ server, = peer, # refclock; * best, + combined
chronyc activity     # how many servers online/offline
chronyc makestep     # force an immediate step (careful: time jumps)
chronyc waitsync 60 0.01   # block until synced, correction < 10ms
chronyc add server time2.example.net iburst   # runtime-only source change</pre>
<p>Two operational notes from the docs:</p>
<ul>
<li><b>waitsync</b> blocks until chronyd has synchronised: the clean way to gate boot scripts on time, so services that need a correct clock (TLS, logs, schedulers) wait instead of guessing.</li>
<li>chronyc talks to chronyd over a Unix domain socket by default (<span class="term-inline">/var/run/chrony/chronyd.sock</span>, root/chrony user) or via IP; only monitoring commands (tracking, sources, activity, waitsync, …) are allowed from the network by default, and even those only from hosts listed in <span class="term-inline">cmdallow</span>. Time control is root-only territory; keep it that way.</li>
</ul>
<div class="box retro"><span class="box-t">DEAD-BATTERY DEVICES</span>
<p>No RTC battery? rtcsync cannot save time across power loss, and a cold boot starts from the epoch. makestep + iburst recovers within seconds of network, but anything that must be correct <i>before</i> the network is up (signed log ingestion, timestamped boot stages) needs a hardware reference: a GPS/PTP clock via the <span class="term-inline">refclock</span> directive, or an RTC that keeps time.</p></div>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="${CH_LI}" target="_blank" rel="noopener">Layer Index — chrony (meta-networking)</a> · <a href="${CH_CONYC}" target="_blank" rel="noopener">chronyc(1)</a></span></p>
`},
    { quiz: {
        title: "CHRONY CHECKPOINT",
        qs: [
          { q: "chronyd normally corrects clock offset by…",
            opts: ["Jumping the clock to NTP time immediately", "Slewing: slightly speeding up or slowing down the clock until the offset closes", "Restarting the system", "Ignoring offsets below 1 second"],
            a: 1, why: "Slewing avoids time jumps that break applications. Stepping is reserved for boot (makestep directive) or an explicit chronyc makestep. The man page even warns that software is 'seriously affected' by jumps.",
            ref: { url: CH_CONYC, text: "chronyc(1) — tracking / makestep" } },
          { q: "makestep 1.0 3 means…",
            opts: ["Step every 1.0 seconds, 3 times", "Slew at 1.0 ppm for 3 seconds", "Step the clock if offset > 1.0s, allowed during the first 3 clock updates", "Wait 1.0s between the 3 NTP servers"],
            a: 2, why: "chrony.conf(5): threshold in seconds and the number of future updates for which stepping is active. Boot-time rescue, then back to slewing.",
            ref: { url: CH_CONFC, text: "chrony.conf(5) — makestep" } },
          { q: "The driftfile exists to…",
            opts: ["Store the list of NTP servers", "Back up /etc/chrony.conf", "Log every time change", "Persist chronyd's learned crystal-drift model across reboots"],
            a: 3, why: "It holds the estimated drift rate (ppm) so a device that was powered off still starts close to correct time. It is machine-managed data, not something you edit.",
            ref: { url: CH_CONFC, text: "chrony.conf(5) — driftfile" } },
          { q: "In Yocto, where does the chrony recipe live, and how does it reach the image?",
            opts: ["openembedded-core only; it is installed by default", "meta-networking layer; IMAGE_INSTALL:append = \" chrony\"", "meta-python; pip install chrony", "It must be compiled by hand on the target"],
            a: 1, why: "The Layer Index lists chrony (4.9 on master) in meta-networking; from there it is a normal package: add the layer, add the package to IMAGE_INSTALL, rebuild the image.",
            ref: { url: CH_LI, text: "Layer Index — chrony recipe" } },
          { q: "A boot script must not run until the clock is correct. The documented tool is…",
            opts: ["sleep 60", "chronyc sources --wait", "chronyc waitsync (optionally with max-tries and a correction threshold)", "systemctl restart chronyd"],
            a: 2, why: "waitsync blocks until chronyd has synchronised, e.g. 'waitsync 60 0.01' waits up to ~10 minutes for a correction under 10ms, exactly the gating primitive the man page documents.",
            ref: { url: CH_CONYC, text: "chronyc(1) — waitsync" } },
        ],
      } },
  ],
};