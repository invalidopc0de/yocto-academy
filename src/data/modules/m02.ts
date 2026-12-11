import type { CourseModule } from "../../types";

export const m02: CourseModule = {
  id: "m2", num: 2, title: "SETTING UP THE LAB",
  blurb: "Build host, bitbake-setup, the config files, and your first image booted in QEMU.",
  pages: [
    { doc: `
<h3 class="lh">THE BUILD HOST: WHAT YOU NEED</h3>
<p>Good news: no special hardware. The official requirements (December 2026 docs) are thirsty but ordinary:</p>
<table class="kv">
<tr><th>RESOURCE</th><th>REQUIREMENT</th></tr>
<tr><td>Disk</td><td>≥ 140 GB free ("much more helps to run multiple builds and reuse build artifacts")</td></tr>
<tr><td>RAM / CPU</td><td>≥ 32 GB RAM and 16 cores recommended "to maximize build performance"</td></tr>
<tr><td>OS</td><td>A supported Linux distribution (recent Fedora, openSUSE, CentOS, Debian, Ubuntu). WSL2 works; Docker/Podman containers work too.</td></tr>
<tr><td>Tool versions</td><td>git ≥ 2.22.0 · tar ≥ 1.28 · Python ≥ 3.9.0 · gcc ≥ 10.1 · GNU make ≥ 4.0</td></tr>
</table>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html" target="_blank" rel="noopener">Yocto Project Quick Build</a> · host prep: <a href="https://docs.yoctoproject.org/dev-manual/start.html" target="_blank" rel="noopener">dev-manual/start.html</a></span></p>

<p>On Ubuntu/Debian, the documented host package set is one command:</p>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html" data-reftext="Quick Build — Build Host Packages">sudo apt-get install build-essential chrpath cpio debianutils diffstat file gawk gcc git iputils-ping libacl1 libcrypt-dev locales python3 python3-git python3-jinja2 python3-pexpect python3-pip python3-subunit socat texinfo unzip wget xz-utils zstd</pre>
<p>And make sure the <span class="term-inline">en_US.UTF-8</span> locale exists (<span class="term-inline">sudo dpkg-reconfigure locales</span> — also in Quick Build).</p>

<div class="box tip"><span class="box-t">NO BOARD? NO PROBLEM</span>
<p>You can learn the entire workflow without hardware: QEMU emulates the target, and <span class="term-inline">runqemu</span> boots the images you build. The Yocto Project itself uses QEMU for its release QA. Real hardware arrives in Module 6 (deploy-target) — or never, if you're here for the concepts.
<span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/qemu.html" target="_blank" rel="noopener">dev-manual/qemu.html</a></span></p></div>
`},
    { doc: `
<h3 class="lh">TWO WAYS IN</h3>
<p><b>Path A — the modern default:</b> <span class="term-inline">bitbake-setup</span>, a tool maintained in the BitBake repo that clones the right layers at the right revisions and creates the build directory from a JSON "configuration template." <b>Path B — the manual setup:</b> clone the repos yourself and run the classic environment script. Path A is what the Quick Build now documents; Path B is what Path A automates, and it's what most BSP READMEs and older tutorials still assume. Learn both.</p>

<h3 class="lh" style="color:var(--accent)">PATH A · bitbake-setup</h3>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html" data-reftext="Quick Build — Install and use bitbake-setup">python3 -m venv --clear ./bitbake-setup-venv
. ./bitbake-setup-venv/bin/activate
pip install bitbake-setup
bitbake-setup init</pre>
<p><span class="term-inline">init</span> is interactive: you pick a configuration template (e.g. <span class="term-inline">poky-master</span> or <span class="term-inline">poky-blacksail</span> for the 6.1 release), a bitbake configuration, a MACHINE (e.g. <span class="term-inline">qemux86-64</span>), a DISTRO (e.g. <span class="term-inline">poky</span>), and a setup directory name. Fully scripted alternative:</p>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html" data-reftext="Quick Build — non-interactive init">bitbake-setup init --non-interactive poky-master poky distro/poky machine/qemux86-64</pre>
<p>The result is a Setup directory containing <span class="term-inline">build/</span> (the BitBake build), <span class="term-inline">layers/</span> (the cloned layers) and <span class="term-inline">config/</span>. Enter it with:</p>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html" data-reftext="Quick Build — Building Your Image, step 1">source poky-master/build/init-build-env</pre>
<p>Configuration in this world is done with <b>fragments</b> via <span class="term-inline">bitbake-config-build</span> — inspect what's on, flip options:</p>
<p><b>Dev convenience only:</b> the first fragment below enables passwordless root login (modern builds deny it). Never ship it to production.</p>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html" data-reftext="Quick Build — bitbake-config-build">bitbake-config-build list-fragments
bitbake-config-build enable-fragment core/yocto/root-login-with-empty-password
bitbake-config-build enable-fragment core/yocto/sstate-mirror-cdn</pre>
<p class="oc-muted" style="color:var(--dim)">The second fragment pulls prebuilt artifacts from Yocto's sstate mirror CDN when your network can download faster than you can build. Fragments reference: <a href="https://docs.yoctoproject.org/ref-manual/fragments.html" target="_blank" rel="noopener">ref-manual/fragments.html</a>.</p>

<h3 class="lh" style="color:var(--accent)">PATH B · MANUAL SETUP (THE CLASSIC, STILL FULLY DOCUMENTED)</h3>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/dev-manual/poky-manual-setup.html" data-reftext="dev-manual/poky-manual-setup.html — Obtaining The Source Repositories">mkdir bitbake-builds
cd bitbake-builds
mkdir layers/
git clone -b yocto-6.1.1 https://git.openembedded.org/bitbake ./layers/bitbake
git clone -b yocto-6.1.1 https://git.openembedded.org/openembedded-core ./layers/openembedded-core
git clone -b yocto-6.1.1 https://git.yoctoproject.org/meta-yocto ./layers/meta-yocto
source ./layers/openembedded-core/oe-init-build-env</pre>
<p>The environment script creates the <span class="term-inline">build/</span> directory (with <span class="term-inline">conf/local.conf</span> and <span class="term-inline">conf/bblayers.conf</span>) and puts the tooling on your PATH. Then:</p>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/dev-manual/poky-manual-setup.html" data-reftext="dev-manual/poky-manual-setup.html — Building Your Image">bitbake core-image-sato
runqemu qemux86-64</pre>

<div class="box retro"><span class="box-t">TIME-CAPSULE WARNING</span>
<p>Older tutorials say <span class="term-inline">git clone git://git.yoctoproject.org/poky</span>. That umbrella repo is the historical entry point; the current docs compose the reference distro from <span class="term-inline">bitbake</span> + <span class="term-inline">openembedded-core</span> + <span class="term-inline">meta-yocto</span> (as above), or let bitbake-setup do it. Same stack, newer packaging. When a 2019 blog post conflicts with docs.yoctoproject.org, the docs win.</p></div>
`},
    { doc: `
<h3 class="lh">THE CONFIG FILES (CLASSIC LAYOUT)</h3>
<p>Two files in <span class="term-inline">build/conf/</span> control everything. bitbake-setup adds a third (<span class="term-inline">toolcfg.conf</span>, fragment-driven) but the classic pair remains the mental model:</p>
<div class="cols">
  <div class="col-box">
    <h4>local.conf — YOUR BUILD'S KNOB PANEL</h4>
    <p>Per-build settings: target machine, package format, threads, cache locations. Defaults after a fresh setup: MACHINE <span class="term-inline">qemux86-64</span>, RPM package manager.</p>
  </div>
  <div class="col-box">
    <h4>bblayers.conf — THE ACTIVE LAYER LIST</h4>
    <p>The <span class="term-inline">BBLAYERS</span> variable lists which layers BitBake parses, top to bottom. <span class="term-inline">bitbake-layers add-layer / remove-layer</span> edits it for you (Module 4).</p>
  </div>
</div>
<pre class="code" data-lang="conf" data-ref="https://docs.yoctoproject.org/dev-manual/layers.html" data-reftext="dev-manual/layers.html — Enabling Your Layer (example from docs)"># POKY_BBLAYERS_CONF_VERSION is increased each time build/conf/bblayers.conf
# changes incompatibly
POKY_BBLAYERS_CONF_VERSION = "2"
BBPATH = "\${TOPDIR}"
BBFILES ?= ""
BBLAYERS ?= " \\
    /home/user/poky/meta \\
    /home/user/poky/meta-poky \\
    /home/user/poky/meta-yocto-bsp \\
    /home/user/mystuff/meta-mylayer \\
    "
</pre>
<p class="oc-muted" style="color:var(--dim)">File roles: <a href="https://docs.yoctoproject.org/ref-manual/structure.html" target="_blank" rel="noopener">ref-manual/structure.html</a>. The example above is the docs' own bblayers example; it still uses the old umbrella-poky paths. In the three-repo layout from Path B, "meta" lives inside openembedded-core/ and meta-poky/meta-yocto-bsp inside the meta-yocto repo (Module 4's show-layers output uses that layout).</p>

<h3 class="lh">MACHINE vs DISTRO — THE TWO AXES</h3>
<ul>
  <li><b>MACHINE</b> = <em class="hl">which hardware</em>: qemux86-64, qemuriscv64, genericarm64, or anything a BSP layer adds (raspberrypi5, beagleplay…). Set in local.conf (classic) or via the <span class="term-inline">machine/…</span> fragment (bitbake-setup).</li>
  <li><b>DISTRO</b> = <em class="hl">which policy</em>: poky (the reference), poky-tiny (size-optimized), poky-altcfg (systemd init), or your own (Module 7).</li>
</ul>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/ref-manual/variables.html" target="_blank" rel="noopener">ref-manual/variables.html</a> (MACHINE, DISTRO) · choices shown in <a href="https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html" target="_blank" rel="noopener">Quick Build</a></span></p>

<div class="box bp"><span class="box-t">BEST PRACTICE #2 · DON'T OVERUSE local.conf</span>
<p>local.conf is for <b>local</b> concerns: thread counts, paths, quick experiments. Anything the whole team or product should share belongs in the distro configuration, machine configuration, or an image recipe — never in one person's local.conf. Keep a <span class="term-inline">local.conf.sample</span> template in your repo, and use <span class="term-inline">site.conf</span> for company-wide settings (proxies, shared caches).
<span class="code-cap">📖 SOURCE: <a href="https://bootlin.com/pub/conferences/2024/meetup/dautheribes-yocto-best-practices/dautheribes-yocto-best-practices.pdf" target="_blank" rel="noopener">Bootlin — 10 best practices, advice 2 &amp; 4</a></span></p></div>

<div class="box bp"><span class="box-t">BEST PRACTICE #3 · SHARE YOUR CACHES</span>
<p>Point <span class="term-inline">DL_DIR</span> (downloaded sources) and <span class="term-inline">SSTATE_DIR</span> (task outputs) at shared locations — across your builds, your team, and CI. Or enable the <span class="term-inline">core/yocto/sstate-mirror-cdn</span> fragment and let Yocto's mirror serve prebuilt artifacts. Fetch failures and multi-hour builds both get rarer.
<span class="code-cap">📖 SOURCE: <a href="https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html" target="_blank" rel="noopener">Quick Build (sstate mirror tip)</a> · <a href="https://docs.yoctoproject.org/ref-manual/variables.html" target="_blank" rel="noopener">DL_DIR / SSTATE_DIR</a> · <a href="https://docs.yoctoproject.org/dev-manual/sstate-mirrors-setup.html" target="_blank" rel="noopener">sstate-mirrors-setup.html</a></span></p></div>
`},
    { widget: {
      type: "terminal", id: "m2-term", scenario: "setup",
      hint: "FOLLOW THE MISSION CHECKLIST. CLICK OUTPUT TO FAST-FORWARD. TYPE 'HELP' ANYTIME.",
    } },
    { doc: `
<h3 class="lh">runqemu: THE FIELD MANUAL</h3>
<p><span class="term-inline">runqemu</span> boots the images you built — it guesses what you mean from whatever you provide (machine name, image name, fstype, or a .wic.vmdk path). The documented forms:</p>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/dev-manual/qemu.html" data-reftext="dev-manual/qemu.html — Running QEMU">runqemu qemux86-64
runqemu qemux86-64 core-image-minimal ext4
runqemu qemux86-64 snapshot nographic
runqemu qemux86-64 ramfs audio
runqemu /home/you/build/tmp/deploy/images/qemux86-64/core-image-minimal-qemux86-64.wic.vmdk</pre>
<table class="kv">
<tr><th>OPTION</th><th>MEANING</th></tr>
<tr><td>snapshot</td><td>Boot with a temporary rootfs — changes do NOT persist after quitting. Perfect for experimentation.</td></tr>
<tr><td>nographic</td><td>No graphical window; serial console in your shell (headless servers love this).</td></tr>
<tr><td>serial</td><td>Expose a serial console on /dev/ttyS0.</td></tr>
<tr><td>slirp</td><td>User-mode networking, no root needed; forwards guest ports 22/23 to host 2222/2323 by default.</td></tr>
<tr><td>kvm</td><td>Hardware acceleration on x86/x86-64 with a VT-capable CPU.</td></tr>
<tr><td>qemuparams="…"</td><td>Escape hatch: raw QEMU parameters, e.g. <span class="term-inline">qemuparams="-m 512"</span>.</td></tr>
</table>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/qemu.html" target="_blank" rel="noopener">dev-manual/qemu.html §40.2, §40.9, §40.10</a></span></p>
<ul>
  <li>Quit: the shutdown icon, or <kbd>Ctrl</kbd>+<kbd>C</kbd> in the runqemu window.</li>
  <li>Switch consoles with <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>2</kbd>/<kbd>3</kbd> (graphical / serial).</li>
  <li>Which images have SSH? <b>core-image-sato</b>: dropbear (root password disabled) · <b>core-image-full-cmdline</b>: OpenSSH · <b>core-image-minimal</b>: none at all.</li>
  <li>Want to poke at a rootfs without booting? <span class="term-inline">runqemu-extract-sdk</span> pulls one apart; <span class="term-inline">runqemu qemux86-64 ./dir</span> boots from a directory over the built-in userspace NFS; <span class="term-inline">runqemu-export-rootfs start|stop|restart</span> controls that server (qemu.html §40.6).</li>
  <li>Recipe fails mid-build? <span class="term-inline">bitbake -k &lt;target&gt;</span> keeps going as far as possible, so one pass shows the whole error list (<a href="https://docs.yoctoproject.org/dev/overview-manual/concepts.html" target="_blank" rel="noopener">concepts.html</a>).</li>
</ul>
<div class="box tip"><span class="box-t">SEE ALSO</span>
<p>Module 6 automates all of this: <span class="term-inline">testimage</span> boots your image under QEMU and runs test suites over SSH without you touching a key. And <span class="term-inline">devtool deploy-target</span> pushes freshly built binaries into a <em class="hl">running</em> target — no reflash.
<span class="code-cap">📖 <a href="https://docs.yoctoproject.org/test-manual/runtime-testing.html" target="_blank" rel="noopener">runtime-testing.html</a> · <a href="https://docs.yoctoproject.org/dev-manual/devtool.html" target="_blank" rel="noopener">devtool.html</a></span></p></div>
`},
    { quiz: { title: "Module 2 check", qs: [
      { q: "In the classic manual setup, what does <span class='term-inline'>source ./layers/openembedded-core/oe-init-build-env</span> do?",
        opts: ["Installs the cross-compiler system-wide", "Creates the build directory with conf/local.conf and conf/bblayers.conf, and sets up the shell for bitbake", "Clones all the layers from the internet", "Starts the first build automatically"],
        a: 1,
        why: "The environment script creates the Build Directory (build/, with the conf files) and prepares your shell; afterward you are standing in the build directory ready to run bitbake.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/poky-manual-setup.html", text: "poky-manual-setup.html" } },
      { q: "Where do you set MACHINE in the classic (non-fragment) flow?",
        opts: ["In conf/bblayers.conf", "In the recipe you're building", "In build/conf/local.conf", "In ~/.bashrc"],
        a: 2,
        why: "local.conf is the per-build configuration file; a fresh setup defaults it to MACHINE qemux86-64. (bitbake-setup builds use machine/… fragments instead.)",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/poky-manual-setup.html", text: "poky-manual-setup.html" } },
      { q: "What does <span class='term-inline'>bitbake-setup init</span> ask you to choose?",
        opts: ["Kernel version and libc", "A configuration template, bitbake configuration, MACHINE, DISTRO, and setup directory name", "Only the target hardware", "Nothing — it is fully automatic"],
        a: 1,
        why: "The interactive init walks you through configuration template (e.g. poky-master), bitbake config, MACHINE (e.g. qemux86-64), DISTRO (e.g. poky) and the setup directory name — or take it all as CLI args with --non-interactive.",
        ref: { url: "https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html", text: "Quick Build" } },
      { q: "Which core image contains NO SSH server?",
        opts: ["core-image-sato", "core-image-full-cmdline", "core-image-minimal", "They all contain dropbear"],
        a: 2,
        why: "Per the QEMU chapter: sato ships dropbear, full-cmdline ships OpenSSH, and core-image-minimal ships no SSH server at all — add ssh-server-dropbear/openssh via IMAGE_FEATURES when you need one (Module 5).",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/qemu.html", text: "qemu.html §40.8" } },
      { q: "You ran <span class='term-inline'>runqemu qemux86-64 snapshot nographic</span>, hacked around, quit. Next boot, your changes are…",
        opts: ["Saved in the sstate cache", "Gone — snapshot mode uses a temporary rootfs", "Committed to the layer's git repo", "Saved in /var/lib/qemu"],
        a: 1,
        why: "snapshot boots with a temporary root filesystem: changes do not remain after quitting QEMU. That's the point — experiment freely.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/qemu.html", text: "qemu.html §40.2" } },
    ] } },
  ],
};
