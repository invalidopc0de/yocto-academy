import type { CourseModule } from "../../types";

export const m01: CourseModule = {
  id: "m1", num: 1, title: "THE BIG PICTURE",
  blurb: "Why embedded Linux builds are hard, and what Yocto actually is.",
  pages: [
    { doc: `
<p class="lede">You have a CS degree. You've used <span class="k">apt</span>, <span class="k">gcc</span>, <span class="k">make</span>, maybe Docker. So when a manager says <em class="hl">"build me a Linux system for our new device"</em> — why is that suddenly hard?</p>

<h3 class="lh">THE EMBEDDED LINUX PROBLEM</h3>
<p>A product's Linux system is not one program. It's a whole stack: a bootloader, a kernel with the right drivers, a root filesystem, hundreds of libraries, your application, and a story for updates and security patches — for <em class="hl">your</em> hardware, <em class="hl">your</em> constraints, reproduced identically years later.</p>
<ul>
  <li><b>Cross-compilation.</b> Your fast x86-64 laptop cannot run the ARM binary you need to produce. Every package must be compiled by a cross-toolchain against a <em class="hl">sysroot</em> — a staging area of target headers and libraries.</li>
  <li><b>No app store for your device.</b> Distributions ship package repos for their own supported hardware. Your board's exotic combination of kernel, libc and bootloader has no <span class="term-inline">apt install</span> button.</li>
  <li><b>Version matrices.</b> glibc, kernel, compiler and each library interact. Nobody remembers which combination worked last quarter.</li>
  <li><b>Reproducibility.</b> Security teams (and regulations like the EU Cyber Resilience Act) need to know <em class="hl">exactly</em> what is in an image, built the same way every time.</li>
  <li><b>Scale.</b> That's hundreds of packages that must build in strict dependency order, from source, every time.</li>
</ul>

<div class="box tip"><span class="box-t">THE ANALOGY THAT STICKS</span>
<p><b>apt is a restaurant</b> — it hands you pre-made meals for the national palate. <b>Yocto is a personal chef</b> who cooks every ingredient from scratch, in a dedicated kitchen tuned to your diet, and writes down the exact recipe so anyone can reproduce the meal years later. Slow the first time. Fast forever after. Fully documented.</p></div>

<div class="box ref"><span class="box-t">WHAT IS THE YOCTO PROJECT, EXACTLY?</span>
<p>An open-source collaboration under the Linux Foundation providing <b>tools, metadata and testing resources</b> for building custom Linux images — "regardless of hardware architecture," from microcontrollers to servers. The build engine is <b>BitBake</b>; the base metadata is <b>OpenEmbedded-Core (OE-Core)</b>; together with reference BSPs they form <b>Poky</b>, the reference distribution you learn on.
<span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev/overview-manual/concepts.html" target="_blank" rel="noopener">Overview and Concepts Manual</a> · <a href="https://www.yoctoproject.org" target="_blank" rel="noopener">yoctooproject.org</a></span></p></div>

<h3 class="lh">WHY THIS COURSE EXISTS</h3>
<p>Most Yocto knowledge is scattered across a dozen manuals, a wiki, and conference decks — and half the blog posts out there teach syntax that BitBake deleted years ago. This terminal teaches the <b>current</b> way (Yocto 6.1 "blacksail" era, December 2026), and every single command shows you its documentation link. When in doubt, the link wins.</p>
`},
    { doc: `
<h3 class="lh">THE VOCABULARY MACHINE</h3>
<p>Yocto has its own lexicon. Here is the whole cast — you'll meet each one properly in later modules:</p>
<table class="kv">
<tr><th>TERM</th><th>ONE-LINE DEFINITION</th></tr>
<tr><td>BitBake</td><td>The build engine: parses metadata, builds a task graph, executes tasks. Think "make with a scheduler, a cache, and ambition."</td></tr>
<tr><td>OE-Core</td><td>OpenEmbedded-Core: the base metadata — thousands of recipes for the software you'll build with and into your image.</td></tr>
<tr><td>Poky</td><td>The reference distribution (OE-Core + BitBake + reference BSPs). The "hello world" you start from — and, per best practice, not what you ship.</td></tr>
<tr><td>Recipe (.bb)</td><td>Instructions for building <b>one</b> piece of software: where to fetch it, what to patch, how to configure/compile/install/package it.</td></tr>
<tr><td>Layer (meta-*)</td><td>A git repo of related metadata. The unit of sharing, reuse and organization. Your recipes live in <b>your</b> layer.</td></tr>
<tr><td>BSP</td><td>Board Support Package: a vendor layer carrying hardware enablement — machine configs, kernel, boot firmware.</td></tr>
<tr><td>MACHINE</td><td>The variable naming the target hardware profile you're building for (qemux86-64, raspberrypi5, beagleplay…).</td></tr>
<tr><td>DISTRO</td><td>Policy: init system, features, defaults (poky, poky-tiny, your own mydistro).</td></tr>
<tr><td>Image</td><td>The final artifact: a root filesystem plus kernel and boot files, flashable to a device (often a partitioned <span class="term-inline">.wic</span> disk image).</td></tr>
<tr><td>sstate</td><td>Shared State cache: every task's output, stored by input checksum. The reason rebuilds take minutes, not hours.</td></tr>
<tr><td>SDK / eSDK</td><td>The cross-toolchain + sysroot (+ devtool) handed to application developers so they can build <em class="hl">for</em> the target.</td></tr>
</table>
<p class="oc-muted" style="color:var(--dim)">Definitions follow the Reference Manual glossary — <a href="https://docs.yoctoproject.org/ref-manual/terms.html" target="_blank" rel="noopener">ref-manual/terms.html</a>.</p>

<div class="box retro"><span class="box-t">NAME HISTORY, BECAUSE IT CONFUSES PEOPLE</span>
<p><b>Yocto Project</b> and <b>OpenEmbedded</b> are two communities whose work merged into one stack: Yocto provides the tools/QA/releases wrapper, OE-Core provides the metadata. <b>Poky</b> started as a single umbrella git repo — current documentation instead composes the reference distro from three repos: <span class="term-inline">bitbake</span>, <span class="term-inline">openembedded-core</span> and <span class="term-inline">meta-yocto</span>. The name "Poky" lives on as the reference <em>distro</em>. If an old tutorial says "clone poky," it still roughly works — but the docs now show the three-repo layout (Module 2).</p></div>

<h3 class="lh">RELEASES: A LIVING SYSTEM</h3>
<p>The Yocto Project releases on a roughly six-month cadence (April and October). Every two years an <b>LTS</b> release appears, supported for four years:</p>
<table class="kv">
<tr><th>RELEASE</th><th>CODENAME</th><th>STATUS (DEC 2026)</th></tr>
<tr><td>6.1</td><td>Blacksail</td><td>Current stable — supported until April 2027</td></tr>
<tr><td>6.0</td><td>Wrynose</td><td><b>LTS</b> — the production choice, supported until April 2030 (kernel 6.18, GCC 15.2, glibc 2.43, improved SBOM/CVE tooling)</td></tr>
<tr><td>5.0</td><td>Scarthgap</td><td>Previous LTS — supported until April 2028</td></tr>
</table>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://www.yoctoproject.org/development/releases/" target="_blank" rel="noopener">yoctooproject.org/development/releases</a> · <a href="https://www.yoctoproject.org/blog/2026/05/13/yocto-project-6-0-wrynose-is-here/" target="_blank" rel="noopener">6.0 "Wrynose" announcement</a> · <a href="https://wiki.yoctoproject.org/wiki/Release_calendar" target="_blank" rel="noopener">release calendar wiki</a></span></p>

<div class="box bp"><span class="box-t">BEST PRACTICE #1 (OF MANY)</span>
<p>Always build on a <b>supported</b> release, and use an <b>LTS</b> release for products — you get four years of security fixes instead of seven months. Keep your layers on branches matching the release you target.
<span class="code-cap">📖 SOURCE: <a href="https://bootlin.com/pub/conferences/2024/meetup/dautheribes-yocto-best-practices/dautheribes-yocto-best-practices.pdf" target="_blank" rel="noopener">Bootlin — "10 best practices for Yocto" (2024)</a></span></p></div>
`},
    { doc: `
<h3 class="lh">HOW A BUILD ACTUALLY HAPPENS</h3>
<p>When you run <span class="term-inline">bitbake core-image-minimal</span>, here is the machine you set in motion:</p>
<div class="flow">
  <div class="fstep"><b>METADATA</b>recipes + classes + config, spread across your layers</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>BITBAKE PARSES</b>builds a task graph: thousands of do_* tasks, dependency-ordered</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>TASKS RUN</b>each recipe gets a WORKDIR; native + cross tools against sysroots</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>PACKAGES</b>.rpm / .ipk / .deb files + a package feed</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>ROOTFS → IMAGE</b>do_rootfs installs your selection; ext4 / wic disk image lands in tmp/deploy</div>
</div>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev/overview-manual/concepts.html" target="_blank" rel="noopener">Overview and Concepts</a> · task list: <a href="https://docs.yoctoproject.org/ref-manual/tasks.html" target="_blank" rel="noopener">ref-manual/tasks.html</a></span></p>

<div class="box"><span class="box-t" style="color:var(--accent)">SYSROOTS: THE CROSS-COMPILATION SECRET</span>
<p>Every recipe builds against two staged universes: <b>recipe-sysroot</b> (target headers and libraries — the dependencies your code compiles against) and <b>recipe-sysroot-native</b> (host-runnable tools: the cross-compiler, cmake-native, gdb…). BitBake populates both from other recipes' outputs — which is why the dependency graph is enormous and why order matters.
<span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/devtool.html" target="_blank" rel="noopener">dev-manual/devtool.html §20.3.1.1</a> (RECIPE_SYSROOT / RECIPE_SYSROOT_NATIVE)</span></p></div>

<div class="box"><span class="box-t" style="color:var(--accent)">SSTATE: WHY YOUR SECOND BUILD IS FAST</span>
<p>Every task's output is cached in the <b>shared state cache</b>, keyed by a checksum of everything that went into it (sources, patches, config, dependencies). Change nothing? BitBake restores outputs instead of re-running work — across machines, via mirrors. It is Docker-layer-caching applied to entire package builds. First build: hours (everything from source). Rebuilds: minutes.
<span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev/overview-manual/concepts.html" target="_blank" rel="noopener">concepts.html — "Shared State"</a> · mirrors: <a href="https://docs.yoctoproject.org/dev-manual/sstate-mirrors-setup.html" target="_blank" rel="noopener">dev-manual/sstate-mirrors-setup.html</a></span></p></div>

<div class="box tip"><span class="box-t">MENTAL MODEL UPGRADE</span>
<p>You already know CI systems that build everything from source in dependency order and cache artifacts. BitBake is that — but <b>the entire distribution is the pipeline</b>: toolchain, kernel, libraries, apps, and the final image, all reproducible from text files in git.</p></div>
`},
    { widget: {
      type: "match", id: "m1-match",
      title: "WARM-UP: MATCH THE MACHINERY",
      intro: "Click a term, then its definition. You'll meet all of these again — this is just the name tag check.",
      pairs: [
        { t: "BitBake", d: "Build engine: parses metadata, schedules and executes tasks" },
        { t: "Recipe (.bb)", d: "Instructions for building one piece of software" },
        { t: "Layer", d: "A git repository of related metadata (recipes, classes, config)" },
        { t: "Image", d: "The final flashable output: rootfs + kernel + boot files" },
        { t: "MACHINE", d: "Variable naming the target hardware profile you build for" },
        { t: "sstate", d: "Cache of task outputs keyed by input checksums — fast rebuilds" },
        { t: "BSP", d: "Vendor layer with hardware enablement: machine configs, kernel, firmware" },
        { t: "SDK", d: "Cross-toolchain + sysroot given to application developers" },
      ],
    } },
    { quiz: { title: "Module 1 check", qs: [
      { q: "What is BitBake's job?",
        opts: ["It is the package manager that runs on the target device", "It parses metadata, builds a dependency-ordered task graph, and executes the build tasks", "It emulates the target hardware so you can test images", "It is the official text editor for recipe files"],
        a: 1,
        why: "BitBake is the scheduler/execution engine at the heart of the OpenEmbedded build system — it parses recipes and configuration, then runs the tasks that build your image.",
        ref: { url: "https://docs.yoctoproject.org/dev/overview-manual/concepts.html", text: "concepts.html" } },
      { q: "What fundamentally distinguishes Yocto from <span class='term-inline'>apt</span>?",
        opts: ["Yocto only works offline", "apt cannot install software", "Yocto builds the entire system from source according to recipes, instead of installing prebuilt distro binaries", "Yocto packages are smaller"],
        a: 2,
        why: "Yocto composes a complete Linux system from source with per-package recipes and cross-compilation — there is no prebuilt repo for your hardware's exact stack.",
        ref: { url: "https://docs.yoctoproject.org/dev/overview-manual/concepts.html", text: "concepts.html" } },
      { q: "In current documentation, what is Poky?",
        opts: ["A QEMU machine type", "The reference distribution — composed today from bitbake + openembedded-core + meta-yocto", "A graphical debugger", "The name of the BitBake cache"],
        a: 1,
        why: "Poky is the Yocto Project reference distro. The manual setup clones the three component repos (bitbake, openembedded-core, meta-yocto) rather than one umbrella 'poky' repo as older tutorials describe.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/poky-manual-setup.html", text: "poky-manual-setup.html" } },
      { q: "Why is the first build slow and later builds fast?",
        opts: ["BitBake sleeps between runs", "The first build compiles everything from source; the shared state cache (sstate) then restores task outputs instead of redoing work", "Downloads are cached in the browser", "Later builds skip dependency checking"],
        a: 1,
        why: "Everything is built from source once; each task's output is stored in sstate keyed by input checksums, so unchanged work is restored rather than re-executed.",
        ref: { url: "https://docs.yoctoproject.org/dev/overview-manual/concepts.html", text: "concepts.html — Shared State" } },
      { q: "You're starting a product that must receive security fixes for four years. Which release family do you target (as of Dec 2026)?",
        opts: ["6.1 Blacksail — the newest stable", "6.0 Wrynose — the current LTS, supported until April 2030", "master — always latest", "5.3 Whinlatter — already EOL, but stable"],
        a: 1,
        why: "LTS releases are supported for four years (6.0 Wrynose until April 2030). Regular stable releases only get about seven months of support. Best practice for products: LTS.",
        ref: { url: "https://www.yoctoproject.org/development/releases/", text: "releases page" } },
    ] } },
  ],
};
