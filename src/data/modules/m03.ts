import type { CourseModule } from "../../types";

export const m03: CourseModule = {
  id: "m3", num: 3, title: "RECIPES",
  blurb: "The .bb file: anatomy, the task pipeline, variables, overrides, and writing your first one.",
  pages: [
    { doc: `
<h3 class="lh">WHAT A RECIPE IS (AND ISN'T)</h3>
<p>A recipe is a <b>.bb file</b> — pure text — describing how to build <em class="hl">one</em> piece of software: where to fetch it, what to patch, how to configure, compile, install and package it. It is not the source code, and it is not the binary. It's the <b>method</b>. A bitbake build consumes recipes and produces packages.</p>
<p>Here is a modern, best-practice-shaped recipe for a fictional CMake-based daemon. Every line is annotated; every pattern on this page is from the docs:</p>
<pre class="code" data-lang="bb" data-ref="https://docs.yoctoproject.org/dev-manual/new-recipe.html" data-reftext="dev-manual/new-recipe.html — Writing a New Recipe (+ Recipe Style Guide)">SUMMARY = "Blinkenlights: blink your board's LEDs from one daemon"
HOMEPAGE = "https://github.com/acme/blinkenlights"
LICENSE = "MIT"
LIC_FILES_CHKSUM = "file://COPYING;md5=&lt;checksum-of-the-license-file&gt;"

SRC_URI = "git://github.com/acme/blinkenlights.git;protocol=https;branch=main"
SRCREV = "&lt;40-hex-characters-of-the-release-tag&gt;"
PV = "1.2.0"

DEPENDS = "libgpiod"
RDEPENDS:\${PN} = "libgpiod"

inherit cmake

PACKAGECONFIG ??= "webui"
PACKAGECONFIG[webui] = "-DWITH_WEBUI=ON,-DWITH_WEBUI=OFF,libmicrohttpd"
</pre>
<ul>
  <li><b>SUMMARY</b> — one-line description. (You'll still see <span class="term-inline">DESCRIPTION</span> in older and core recipes; SUMMARY is the current short-form.)</li>
  <li><b>LICENSE + LIC_FILES_CHKSUM</b> — the license <em class="hl">and</em> a checksum of the license file itself, so a changed/removed license text fails the build. The documented skeleton recipe always pairs them.</li>
  <li><b>SRC_URI / SRCREV</b> — where the source comes from. For git sources, pin an exact revision (SRCREV) — reproducibility starts here. Prefer released versions; a non-tagged revision should carry <span class="term-inline">+git</span> in PV so versions sort correctly.</li>
  <li><b>DEPENDS vs RDEPENDS:\${PN}</b> — DEPENDS = build-time (other <em class="hl">recipes</em> whose sysroots get staged in). RDEPENDS:\${PN} = runtime (packages that must be installed on the target). Note the <span class="term-inline">:\${PN}</span> package override.</li>
  <li><b>inherit cmake</b> — classes carry the build-system know-how. Autotools → <span class="term-inline">inherit autotools</span>, CMake → <span class="term-inline">inherit cmake</span>. You don't write configure/compile steps by hand for these.</li>
  <li><b>PACKAGECONFIG</b> — optional features as switches, so <em class="hl">users</em> of your recipe can toggle functionality (and its dependencies) instead of you forking the recipe.</li>
</ul>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/new-recipe.html" target="_blank" rel="noopener">new-recipe.html</a> · version policy &amp; +git: <a href="https://docs.yoctoproject.org/contributor-guide/recipe-style-guide.html" target="_blank" rel="noopener">Recipe Style Guide</a> · RDEPENDS:\${PN}: <a href="https://docs.yoctoproject.org/dev-manual/new-recipe.html" target="_blank" rel="noopener">new-recipe.html §5.9</a> · PACKAGECONFIG: <a href="https://docs.yoctoproject.org/test-manual/ptest.html" target="_blank" rel="noopener">documented usage</a> + <a href="https://docs.yoctoproject.org/dev-manual/new-recipe.html" target="_blank" rel="noopener">new-recipe.html</a></span></p>

<div class="box bp"><span class="box-t">STYLE-GUIDE GOLDEN RULES</span>
<ul>
  <li><b>Idempotent tasks.</b> Running a task twice must produce the same result. When modifying a file inside a task: copy <span class="term-inline">X</span> → <span class="term-inline">X.orig</span> (only if .orig doesn't exist), restore from .orig, <em class="hl">then</em> modify. Interrupted builds stay recoverable.</li>
  <li><b>BBCLASSEXTEND, not clones.</b> Need a -native or -nativesdk variant? Use <span class="term-inline">BBCLASSEXTEND</span> in one recipe instead of maintaining parallel files.</li>
  <li><b>Versions must sort.</b> Pre-releases use tilde (<span class="term-inline">1.5~rc2</span> sorts before <span class="term-inline">1.5</span>), so upgrades from feeds behave.</li>
</ul>
<span class="code-cap">📖 SOURCE: <a href="https://docs.yoctoproject.org/contributor-guide/recipe-style-guide.html" target="_blank" rel="noopener">Recipe Style Guide §3</a></span></div>
`},
    { doc: `
<h3 class="lh">THE TASK PIPELINE</h3>
<p>Each recipe is a list of tasks. The default target is <span class="term-inline">do_build</span>, and the normal chain is:</p>
<div class="flow">
  <div class="fstep"><b>do_fetch</b>download per SRC_URI</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>do_unpack</b>extract archives</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>do_patch</b>apply patches</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>do_configure</b>autotools/cmake/…</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>do_compile</b>cross-compile</div>
</div>
<div class="flow">
  <div class="fstep"><b>do_install</b>install into \${D}</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>do_package</b>split into .rpm/.ipk/.deb</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>do_package_write_*</b>write package feeds</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>do_build</b>the default target</div>
</div>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/debugging.html" target="_blank" rel="noopener">debugging.html §35.9</a> · per-task reference: <a href="https://docs.yoctoproject.org/ref-manual/tasks.html" target="_blank" rel="noopener">ref-manual/tasks.html</a></span></p>

<h3 class="lh">THE WORKSHOP: WHERE THINGS HAPPEN</h3>
<table class="kv">
<tr><th>PLACE</th><th>WHAT LIVES THERE</th></tr>
<tr><td>\${WORKDIR}</td><td>The recipe's private workshop under tmp/work/…: sources, build tree, logs, packaging output. Find it with <span class="term-inline">bitbake-getvar -r &lt;recipe&gt; WORKDIR</span>.</td></tr>
<tr><td>\${S}</td><td>The unpacked source directory (modern recipes: <span class="term-inline">S = "\${UNPACKDIR}"</span> when files unpack directly).</td></tr>
<tr><td>\${B}</td><td>The build directory — do_configure/do_compile work here, using tools from recipe-sysroot-native against headers/libs in recipe-sysroot.</td></tr>
<tr><td>\${D}</td><td>The "image" staging root — do_install installs here; do_package splits it into packages.</td></tr>
<tr><td>\${WORKDIR}/temp/</td><td>log.do_&lt;task&gt; files. The first place to look when a task fails.</td></tr>
<tr><td>\${WORKDIR}/packages-split/</td><td>One subdirectory per generated package — exactly what went into each .deb/.rpm/.ipk.</td></tr>
</table>
<p><span class="code-cap">📖 DOCUMENTED AT: logs <a href="https://docs.yoctoproject.org/dev-manual/debugging.html" target="_blank" rel="noopener">debugging.html §35.1</a> · S/B/D/\${D} roles <a href="https://docs.yoctoproject.org/dev-manual/devtool.html" target="_blank" rel="noopener">devtool.html §20.3.1.1</a> · WORKDIR <a href="https://docs.yoctoproject.org/dev-manual/new-recipe.html" target="_blank" rel="noopener">new-recipe.html §5.4</a> · packages-split <a href="https://docs.yoctoproject.org/dev-manual/debugging.html" target="_blank" rel="noopener">debugging.html §35.3</a></span></p>

<div class="box tip"><span class="box-t">IMAGES ARE RECIPES TOO</span>
<p>There's no special "image builder" — an image is a recipe whose tasks end in <span class="term-inline">do_rootfs</span> (install the selected packages into a rootfs) and image-creation tasks. That's why Module 5's image recipes look so familiar.</p></div>
`},
    { widget: {
      type: "order", id: "m3-order",
      title: "DRILL: THE NORMAL TASK CHAIN",
      intro: "Place the seven normal recipe tasks in the order BitBake runs them. Click a filled slot to take a task back.",
      items: ["do_fetch", "do_unpack", "do_patch", "do_configure", "do_compile", "do_install", "do_package"],
      successMsg: "PERFECT PIPELINE — fetch, unpack, patch, configure, compile, install, package. That's the normal recipe build chain (debugging.html §35.9).",
    } },
    { doc: `
<h3 class="lh">VARIABLES, OVERRIDES, OPERATORS</h3>
<p>Recipes are data + a little Python. The variable system has sharp edges worth learning early:</p>
<table class="kv">
<tr><th>OPERATOR</th><th>MEANING</th></tr>
<tr><td>=</td><td>Plain (lazy) assignment — references expand when used.</td></tr>
<tr><td>:=</td><td>Immediate assignment — expands right now. Required for things like <span class="term-inline">FILESEXTRAPATHS:prepend := "\${THISDIR}/\${PN}:"</span>.</td></tr>
<tr><td>+=</td><td>Append with a space separator. Fine in recipes; <b>avoid in global config files</b> (parse-order traps) — prefer :append there.</td></tr>
<tr><td>?=</td><td>Default (a "softer" assignment): set only if the variable is undefined; with several ?=, the first wins.</td></tr>
<tr><td>??=</td><td>Weak default: what the variable expands to if no other operator assigned it. A later ??= replaces an earlier weak default; any real assignment (=, :=, +=, ?=) beats it. The PACKAGECONFIG idiom.</td></tr>
<tr><td>:append / :prepend / :remove</td><td>Override operators: modify a variable only under the given condition(s). Note the <b>leading space</b> you must include — :append does not add one.</td></tr>
</table>
<p><span class="code-cap">📖 DOCUMENTED AT: := and FILESEXTRAPATHS <a href="https://docs.yoctoproject.org/dev-manual/layers.html" target="_blank" rel="noopener">layers.html §3.5.1</a> · leading space + :append rationale <a href="https://docs.yoctoproject.org/dev-manual/customizing-images.html" target="_blank" rel="noopener">customizing-images.html §4.1</a> · operators <a href="https://docs.yoctoproject.org/bitbake/bitbake-user-manual/bitbake-user-manual-metadata.html" target="_blank" rel="noopener">BitBake User Manual — metadata</a> · Bootlin on += in global configs <a href="https://bootlin.com/pub/conferences/2024/meetup/dautheribes-yocto-best-practices/dautheribes-yocto-best-practices.pdf" target="_blank" rel="noopener">best practices #6</a></span></p>

<h3 class="lh">OVERRIDES: CONDITIONAL EVERYTHING</h3>
<p>An override scopes a variable to a condition — a package, a machine, a task:</p>
<pre class="code" data-lang="bb" data-ref="https://docs.yoctoproject.org/dev-manual/layers.html" data-reftext="dev-manual/layers.html — Following Best Practices When Creating Layers">RDEPENDS:\${PN}-tools = "lttng-tools"
RDEPENDS:\${PN}-ptest += "make"

DEPENDS:append:rpi = " libgpiod"
do_install:append:rpi () {
    install -m 0644 \${UNPACKDIR}/rpi-config \${D}\${sysconfdir}/
}
FILES:\${PN}:append:rpi = " \${sysconfdir}/rpi-config"</pre>
<ul>
  <li><b>:\${PN}, :\${PN}-dev, :\${PN}-ptest…</b> — per-package settings (new-recipe.html §5.9; ptest.html §3.3).</li>
  <li><b>:rpi, :qemux86-64, :\${MACHINE}</b> — per-machine settings, so one layer serves many boards without leaking config between them (layers.html §3.2).</li>
  <li><b>Task overrides</b> — <span class="term-inline">do_install:append:rpi ()</span> extends a task only for a condition (layers.html §3.5.2).</li>
</ul>

<div class="box retro"><span class="box-t">TIME-CAPSULE WARNING · OLD SYNTAX</span>
<p>Pre-2021 blog posts love the underscore era: <span class="term-inline">do_install_append()</span>, <span class="term-inline">RDEPENDS_package</span>, <span class="term-inline">FILES_\${PN}</span>. Current BitBake and every current doc example use the <b>colon syntax</b> shown above. If you're copy-pasting from a tutorial older than the syntax change, translate it — and when in doubt, grep the current docs for the variable name.</p></div>

<h3 class="lh">EVERY RECIPE IS AN ISLAND (SCOPE!)</h3>
<p>Each recipe gets a <b>private copy</b> of the global datastore — variables set in one recipe are invisible to others, and each task gets its own copy too. When a variable surprises you, interrogate it:</p>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/dev-manual/debugging.html" data-reftext="dev-manual/debugging.html — Viewing Variable Values">bitbake-getvar -r blinkenlights WORKDIR
bitbake-getvar OVERRIDES
bitbake -e blinkenlights | grep ^SRC_URI=</pre>
<p><span class="term-inline">bitbake-getvar</span> also shows <em class="hl">how</em> a variable got its value (including temp values later overridden); <span class="term-inline">bitbake -e</span> dumps the fully-expanded world. Both are in the Debugging chapter (Module 6 goes deeper).</p>
`},
    { doc: `
<h3 class="lh">WRITING YOUR FIRST RECIPE — THREE DOORS</h3>
<ol>
  <li><b>Find a similar recipe.</b> The <a href="https://layers.openembedded.org" target="_blank" rel="noopener">OpenEmbedded Layer Index</a> indexes thousands of community recipes. Starting from something close beats starting from zero.</li>
  <li><b>Let a tool draft it:</b> <span class="term-inline">recipetool create</span> inspects source and auto-generates a base recipe — fetch info, checksums, license detection, build-system detection.</li>
  <li><b>devtool add</b> — same drafting power, plus a workspace for active development (Module 6's whole game).</li>
</ol>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/dev-manual/new-recipe.html" data-reftext="dev-manual/new-recipe.html — Locate or Automatically Create a Base Recipe">recipetool create -o blinkenlights_1.2.0.bb https://github.com/acme/blinkenlights
bitbake blinkenlights</pre>
<p>Then iterate: build, read <span class="term-inline">log.do_configure</span> (did it find every dependency? enable anything you didn't want?), fix DEPENDS, rebuild. The docs are blunt: creating a recipe "is usually an iterative process."</p>

<h3 class="lh">HOUSE RULES</h3>
<ul>
  <li><b>Name:</b> <span class="term-inline">basename_version.bb</span>, lowercase. Don't casually use the reserved suffixes <span class="term-inline">-native</span>, <span class="term-inline">-cross</span>, <span class="term-inline">-initial</span>, <span class="term-inline">-dev</span>.</li>
  <li><b>Place:</b> in <em class="hl">your own layer</em> (Module 4), never edited-in-place inside poky/OE-Core.</li>
  <li><b>Customize others with .bbappend</b>, not copies — details next page.</li>
  <li><b>Use \${PV} in URLs</b>, never hardcoded versions: upgrading then becomes renaming the recipe file.</li>
</ul>

<h3 class="lh">.bbappend: THE POLITE WAY TO CUSTOMIZE</h3>
<p>A <span class="term-inline">.bbappend</span> in <em class="hl">your</em> layer modifies another layer's recipe without copying it — upstream updates flow through automatically. Rules from the docs:</p>
<ul>
  <li>Same root name as the recipe: <span class="term-inline">someapp_3.1.bbappend</span> → <span class="term-inline">someapp_3.1.bb</span>. Mismatch = startup error.</li>
  <li>Version-proof it with the % wildcard: <span class="term-inline">someapp_6.%.bbappend</span> applies to any 6.x.</li>
  <li>Can't rename? <span class="term-inline">BBMASK</span> can exclude the offending recipe (last resort).</li>
  <li>Never overlay an entire recipe — that's the documented anti-pattern. Append only what you change.</li>
</ul>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/layers.html" target="_blank" rel="noopener">layers.html §3.5 (Appending Other Layers Metadata)</a> · migration guidance: <a href="https://docs.yoctoproject.org/migration-guides/migration-general.html" target="_blank" rel="noopener">migration-general.html</a></span></p>

<div class="box tip"><span class="box-t">SEE IT IN THE WILD</span>
<p>The docs' own example: meta-raspberrypi customizes OE-Core's xserver-xf86-config recipe with one small append file — extending the file search path, adding rpi-only config files to SRC_URI, and packaging them conditionally:</p>
<pre class="code" data-lang="bb" data-ref="https://docs.yoctoproject.org/dev-manual/layers.html" data-reftext="dev-manual/layers.html — Installing Additional Files Using Your Layer">FILESEXTRAPATHS:prepend := "\${THISDIR}/\${PN}:"

SRC_URI:append:rpi = " \\
    file://xorg.conf.d/98-pitft.conf \\
    file://xorg.conf.d/99-calibration.conf \\
"
do_install:append:rpi () {
    ...install the rpi configs...
}
FILES:\${PN}:append:rpi = " \${sysconfdir}/X11/xorg.conf.d/*"</pre>
</div>
`},
    { widget: {
      type: "spotbug", id: "m3-bugs",
      title: "DRILL: EXHUME THE RECIPE (5 BUGS)",
      intro: "This recipe was dug up from a 2018 backup. Click every line that's wrong — the panel explains each fix with its documentation source.",
      code: [
        "# recipe file: hello_2.12.2.bb",
        "DESCRIPTION = \"GNU Hello - classic first program\"",
        "HOMEPAGE = \"https://www.gnu.org/software/hello/\"",
        "LICENSE = \"GPL-3.0-only\"",
        "",
        "SRC_URI = \"\${GNU_MIRROR}/hello/hello-2.10.tar.gz\"",
        "",
        "DEPENDS = \"libc6-dev\"",
        "RDEPENDS_package = \"libgcc\"",
        "",
        "do_install_append() {",
        "        install -d \${D}\${bindir}",
        "        install -m 0755 hello \${D}\${bindir}/",
        "}",
        "",
        "inherit autotools gettext",
      ],
      bugs: [
        { line: 5, why: "No LIC_FILES_CHKSUM — the documented skeleton recipe always pairs LICENSE with a checksum of the license file, so license changes can't slip by silently.", fix: "Add LIC_FILES_CHKSUM = \"file://COPYING;md5=&lt;checksum&gt;\" (recipetool/devtool compute it for you)." },
        { line: 6, why: "Hardcoded version 2.10 in the URL — and the recipe file would be named hello_2.12.2.bb, so this fetches the WRONG version. Docs: don't hardcode versions in SRC_URI.", fix: "SRC_URI = \"\${GNU_MIRROR}/hello/hello-\${PV}.tar.gz\" — then upgrades = rename the recipe file." },
        { line: 8, why: "libc6-dev is Debian notation. Recipes must use OpenEmbedded package names.", fix: "DEPENDS = \"glibc\": DEPENDS takes recipe names, and the OE-Core recipe is glibc. libc6-dev is Debian's package name; the docs' glibc-dev example (customizing-images) is about IMAGE_INSTALL package names, a different variable." },
        { line: 9, why: "RDEPENDS_package is legacy underscore syntax from before the override-syntax change.", fix: "RDEPENDS:\${PN} = \"libgcc\" — modern per-package override (new-recipe.html §5.9)." },
        { line: 11, why: "do_install_append() is legacy underscore syntax for task extension.", fix: "do_install:append() { ... } — colon syntax, as in every current doc example (layers.html §3.5.2)." },
      ],
      hint: "CLICK EVERY LINE THAT IS WRONG — THE PANEL EXPLAINS EACH FIX.",
    } },
    { quiz: { title: "Module 3 check", qs: [
      { q: "A recipe (.bb file) is best described as…",
        opts: ["A compiled binary for the target", "The source code of one application", "Text instructions for fetching, configuring, compiling, installing and packaging one piece of software", "A configuration file for the build host"],
        a: 2,
        why: "A recipe describes one piece of software: source location, patches, configuration options, compilation and packaging. The build system consumes recipes and produces packages.",
        ref: { url: "https://docs.yoctoproject.org/dev/overview-manual/concepts.html", text: "concepts.html" } },
      { q: "Which variable declares BUILD-TIME dependencies (other recipes whose sysroots get staged)?",
        opts: ["RDEPENDS:\${PN}", "DEPENDS", "IMAGE_INSTALL", "PACKAGECONFIG"],
        a: 1,
        why: "DEPENDS lists build-time dependencies (recipe names). RDEPENDS:\${PN} lists runtime dependencies for the generated packages — those must exist on the target.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/new-recipe.html", text: "new-recipe.html §5.9" } },
      { q: "Modern syntax to add commands to the install step of a recipe:",
        opts: ["do_install_append() { ... }", "do_install() += { ... }", "do_install:append() { ... }", "install:append do_install() { ... }"],
        a: 2,
        why: "Colon syntax is what current BitBake and all current doc examples use: do_install:append() — optionally with an override like :rpi. The underscore form is legacy from pre-syntax-change tutorials.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/layers.html", text: "layers.html §3.5.2" } },
      { q: "You need one extra config file added to a recipe that lives in another layer. The documented, upgrade-proof approach:",
        opts: ["Copy the recipe into your layer and edit it", "Create a .bbappend in your layer with the same root name", "Fork the upstream layer", "Patch the recipe inside tmp/work by hand"],
        a: 1,
        why: "A .bbappend customizes another layer's recipe without copying it, so upstream updates flow through. Copying whole recipes is the documented anti-pattern, and editing tmp/work is lost on the next clean.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/layers.html", text: "layers.html §3.5" } },
      { q: "Why should SRC_URI use \${PV} instead of a hardcoded version number?",
        opts: ["It compresses the URL", "Hardcoded versions break on upgrade; \${PV} tracks the recipe's version so upgrading = renaming the file", "BitBake refuses literal versions", "It enables parallel fetches"],
        a: 1,
        why: "The docs call this out explicitly: not hard-coding version numbers in SRC_URI means a recipe upgrade is just renaming basename_version.bb — the URL follows automatically.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/new-recipe.html", text: "new-recipe.html §5.5" } },
    ] } },
  ],
};
