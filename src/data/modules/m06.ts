import type { CourseModule } from "../../types";

export const m06: CourseModule = {
  id: "m6", num: 6, title: "THE DEVELOPER WORKFLOW",
  blurb: "The devtool inner loop, automated testing, debugging builds, and upgrades.",
  pages: [
    { doc: `
<h3 class="lh">THE INNER LOOP</h3>
<p>Rebuilding a whole image to test one-line change is a terrible day. <b>devtool</b> is the documented inner-loop tool: it creates a <b>workspace</b> — a scratch layer (you saw its priority-99 entry in Module 4's show-layers output) where recipes and sources live outside your real layers while you iterate.</p>
<div class="flow">
  <div class="fstep"><b>1 · ADD</b>devtool add &lt;uri&gt; drafts a recipe + extracts source into the workspace</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>2 · EDIT</b>hack the source; devtool edit-recipe fixes up the .bb</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>3 · BUILD</b>devtool build &lt;pn&gt; — just that recipe</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>4 · DEPLOY</b>devtool deploy-target pushes into a running target</div>
  <div class="farrow">▶</div>
  <div class="fstep"><b>5 · FINISH</b>devtool finish moves it into your real layer</div>
</div>
<p>The documented command set (all from devtool.html §20):</p>
<table class="kv">
<tr><th>COMMAND</th><th>WHAT IT DOES</th></tr>
<tr><td>devtool add &lt;fetchuri&gt;</td><td>Generates a new recipe from source (workspace recipe + append + extracted git sources). Also: devtool add &lt;recipe&gt; &lt;srctree&gt; for pre-extracted trees.</td></tr>
<tr><td>devtool modify &lt;pn&gt;</td><td>Same idea for an <em>existing</em> recipe: pulls its source into the workspace so you can change it.</td></tr>
<tr><td>devtool edit-recipe &lt;pn&gt;</td><td>Opens the workspace recipe in \$EDITOR.</td></tr>
<tr><td>devtool build &lt;pn&gt;</td><td>Builds just that recipe (fast iteration).</td></tr>
<tr><td>devtool build-image &lt;image&gt;</td><td>Builds an image <em>containing</em> your workspace packages — for full-system testing.</td></tr>
<tr><td>devtool deploy-target &lt;pn&gt; &lt;target&gt;</td><td>Copies the recipe's installed files to a live target running an SSH server — or to a local rootfs directory path. No reflash. --package / --file-glob deploy subsets.</td></tr>
<tr><td>devtool finish &lt;pn&gt; &lt;layer&gt;</td><td>Turns your workspace commits into patches, moves the recipe (or writes a .bbappend) into the target layer, resets the workspace. <b>Commit your changes first</b> — finish works from git history.</td></tr>
<tr><td>devtool reset &lt;pn&gt;</td><td>Bails out: workspace entry removed (source tree preserved).</td></tr>
<tr><td>devtool upgrade &lt;pn&gt;</td><td>Creates a recipe version targeting newer upstream software (page 5 of this module).</td></tr>
</table>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/devtool.html" target="_blank" rel="noopener">devtool.html §20.1–20.5</a> · workspace structure: <a href="https://docs.yoctoproject.org/ref-manual/devtool-reference.html" target="_blank" rel="noopener">devtool-reference</a></span></p>
<div class="box tip"><span class="box-t">THE WORKSPACE LAYOUT</span>
<p>build/workspace/ holds: <b>sources/</b>&lt;pn&gt; (a real git repo — commit here), <b>appends/</b>&lt;pn&gt;/%.bbappend (recipe modifications), <b>recipes/</b> (brand-new recipes), and conf/ for the workspace layer itself. When you finish, devtool sorts everything into your layer and restores the normal build path.</p></div>
`},
    { widget: {
      type: "terminal", id: "m6-term", scenario: "devtool",
      hint: "FULL INNER LOOP: ADD → EDIT → BUILD → DEPLOY → FINISH. MISSION CHECKLIST AT THE BOTTOM.",
    } },
    { doc: `
<h3 class="lh">AUTOMATED TESTING: testimage AND ptest</h3>
<p>You don't have to eyeball QEMU windows. The Test Environment Manual documents two levels of automated testing:</p>
<h3 class="lh" style="color:var(--accent)">testimage — boot the image, run tests over SSH</h3>
<pre class="code" data-lang="conf" data-ref="https://docs.yoctoproject.org/test-manual/runtime-testing.html" data-reftext="runtime-testing.html §4.2 — Running Tests">IMAGE_CLASSES += "testimage"
# ...then:
#   bitbake -c testimage core-image-minimal
# ...or run tests automatically after every successful image build:
TESTIMAGE_AUTO = "1"</pre>
<p>Under the hood: BitBake boots your image with the standard runqemu machinery, waits for the login prompt (TEST_QEMUBOOT_TIMEOUT, default 500s), then runs Python unittest suites over SSH. Suites come from TEST_SUITES — the default set includes ping, ssh, df, syslog, date, dmesg and friends; add your own with <span class="term-inline">TEST_SUITES:append = " mytest"</span> (order matters: dependencies later). Tests live in <span class="term-inline">meta/lib/oeqa/runtime/cases</span> in OE-Core; yours go in <span class="term-inline">&lt;layer&gt;/lib/oeqa/runtime/cases</span>. Boot log: <span class="term-inline">\${WORKDIR}/testimage/qemu_boot_log</span>; results: <span class="term-inline">log.do_testimage</span>. Real hardware works too via TEST_TARGET (simpleremote, GrubTarget, SystemdbootTarget…), and <span class="term-inline">bitbake image -c testexport</span> + <span class="term-inline">./oe-test runtime</span> hands tests to an external scheduler.</p>

<h3 class="lh" style="color:var(--accent)">ptest — upstream test suites, packaged</h3>
<p>ptest-enabled recipes ship their own test suites with a <span class="term-inline">run-ptest</span> script; results print as <span class="term-inline">PASS/FAIL/SKIP: testname</span>. To get them into an image:</p>
<pre class="code" data-lang="conf" data-ref="https://docs.yoctoproject.org/test-manual/ptest.html" data-reftext="ptest.html §3.1 — Adding ptest to Your Build">DISTRO_FEATURES:append = " ptest"
EXTRA_IMAGE_FEATURES += "ptest-pkgs"
# ...or cherry-pick:
IMAGE_INSTALL:append = " e2fsprogs-ptest zlib-ptest"</pre>
<p>Any ptest package pulls in <b>ptest-runner</b>, which loops through the installed suites and summarizes pass/fail on the target. List what's available with <span class="term-inline">oe-pkgdata-util list-pkgs "*-ptest"</span>. Writing your own recipe's ptest support (inherit ptest, run-ptest, do_compile_ptest, RDEPENDS:\${PN}-ptest) is documented in the same chapter.</p>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/test-manual/runtime-testing.html" target="_blank" rel="noopener">runtime-testing.html</a> · <a href="https://docs.yoctoproject.org/test-manual/ptest.html" target="_blank" rel="noopener">ptest.html</a> · manual smoke-testing: <a href="https://docs.yoctoproject.org/dev-manual/qemu.html" target="_blank" rel="noopener">qemu.html</a></span></p>
<div class="box bp"><span class="box-t">CI PATTERN</span>
<p>testimage + ptest in a nightly (or per-merge) pipeline is the documented shape of Yocto QA — the project itself runs QEMU-based tests on every release candidate via its autobuilder. If your image can boot in QEMU, it can be tested in CI without hardware.</p></div>
`},
    { doc: `
<h3 class="lh">WHEN THE BUILD BREAKS: THE DEBUGGING TOOLKIT</h3>
<p>The Debugging chapter (dev-manual/debugging.html) is your map. The essential kit, in the order you'll reach for it:</p>
<table class="kv">
<tr><th>SITUATION</th><th>TOOL</th></tr>
<tr><td>A task failed</td><td>Read <span class="term-inline">\${WORKDIR}/temp/log.do_&lt;task&gt;</span> (and run.do_&lt;task&gt; for the exact commands). Find WORKDIR: <span class="term-inline">bitbake-getvar -r &lt;pn&gt; WORKDIR</span>.</td></tr>
<tr><td>"Why is this variable this value?"</td><td><span class="term-inline">bitbake-getvar [-r &lt;pn&gt;] VAR</span> — shows the value <em>and how it was set</em>. Full dump: <span class="term-inline">bitbake -e &lt;pn&gt;</span> (pipe to grep for one variable).</td></tr>
<tr><td>"What's in this package?"</td><td><span class="term-inline">oe-pkgdata-util list-pkgs / list-pkg-files / find-path / lookup-recipe</span></td></tr>
<tr><td>"Why is BitBake building THAT?"</td><td><span class="term-inline">bitbake -g &lt;pn&gt;</span> → pn-buildlist + task-depends.dot; interactive: <span class="term-inline">bitbake -g -u taskexp &lt;pn&gt;</span> (or taskexp_ncurses).</td></tr>
<tr><td>"Why did it rebuild?"</td><td><span class="term-inline">bitbake-diffsigs</span> compares two sigdata/siginfo files; <span class="term-inline">bitbake -S printdiff</span> finds where signatures diverged; <span class="term-inline">bitbake-dumpsig</span> dumps one file's dependencies.</td></tr>
<tr><td>Re-run one task / force it</td><td><span class="term-inline">bitbake &lt;pn&gt; -c compile -f</span> · <span class="term-inline">-C compile</span> (invalidate + rebuild chain) · <span class="term-inline">-c clean</span> then rebuild · <span class="term-inline">-c listtasks</span> to see what exists.</td></tr>
<tr><td>Live in the build environment</td><td><span class="term-inline">bitbake &lt;pn&gt; -c devshell</span> — a shell with the cross env, sysroots and tools staged (great for reproducing make races; pair with quilt for patches).</td></tr>
<tr><td>BitBake is being weird</td><td><span class="term-inline">bitbake -DDD -v &lt;target&gt;</span> for debug output · <span class="term-inline">bitbake -b path/to/file.bb</span> to build one recipe ignoring dependencies.</td></tr>
<tr><td>Debug the running app</td><td>gdbserver on target + host gdb (debugging.html §35.14), debuginfod for symbol servers, or the ide-sdk remote-debugging setup (Module 5).</td></tr>
</table>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/debugging.html" target="_blank" rel="noopener">debugging.html §35.1–35.17</a> · devshell: <a href="https://docs.yoctoproject.org/dev-manual/development-shell.html" target="_blank" rel="noopener">development-shell.html</a> · quilt: <a href="https://docs.yoctoproject.org/dev-manual/quilt.html" target="_blank" rel="noopener">quilt.html</a></span></p>
<div class="box tip"><span class="box-t">RECIPE-LEVEL LOGGING</span>
<p>Inside python tasks: <span class="term-inline">bb.note / bb.warn / bb.error / bb.fatal</span>; inside shell tasks: <span class="term-inline">bbnote / bbwarn / bberror / bbfatal</span>. They land in the task log (and stdout at the right verbosity). bb.fatal fails the task; bb.error just reports.</p></div>
`},
    { doc: `
<h3 class="lh">UPGRADING AND MAINTAINING</h3>
<h3 class="lh" style="color:var(--accent)">Bumping a version</h3>
<ul>
  <li><b>devtool upgrade &lt;pn&gt;</b> — the documented tool for creating a recipe version that supports newer upstream software (§20.4); it works from your workspace like the rest of the loop.</li>
  <li><b>Manual:</b> rename <span class="term-inline">foo_1.2.0.bb</span> → <span class="term-inline">foo_1.3.0.bb</span>, let \${PV} drive the URLs, fix the checksums the errors quote, re-apply/refresh patches (quilt). The full workflow: <a href="https://docs.yoctoproject.org/dev-manual/upgrading-recipes.html" target="_blank" rel="noopener">upgrading-recipes.html</a>.</li>
  <li><b>AUTOREV</b> (<span class="term-inline">SRCREV = "\${AUTOREV}"</span>) tracks the latest SCM revision — the style guide blesses it "for local development" but says it's "not recommended for published layers." It silently breaks reproducibility: never in production.</li>
</ul>
<h3 class="lh" style="color:var(--accent)">Riding the release train</h3>
<ul>
  <li>Every release ships <b>migration notes</b> listing breaking changes. Real example from 6.0: the DISTRO_FEATURES_DEFAULT/BACKFILL variables were replaced by DISTRO_FEATURES_DEFAULTS / DISTRO_FEATURES_OPTED_OUT — recipes and configs written for 5.x need the new names.</li>
  <li><b>.bbappends survive upgrades</b> better than copied recipes — which is exactly why the migration guide pushes customizations into appends ("isolates your changes from the main recipe, making them much more manageable").</li>
  <li><b>buildhistory is your upgrade witness:</b> enable it <em>before</em> a migration, tag the repo, migrate, rebuild, then <span class="term-inline">buildhistory-diff</span> shows exactly which packages/files/sizes changed — the documented QA workflow for migrations.</li>
</ul>
<pre class="code" data-lang="conf" data-ref="https://docs.yoctoproject.org/dev-manual/build-quality.html" data-reftext="build-quality.html §34.1 — Enabling and Disabling Build History">INHERIT += "buildhistory"
BUILDHISTORY_COMMIT = "1"
# after two builds:
#   buildhistory-diff . HEAD^</pre>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/migration-guides/migration-6.0.html" target="_blank" rel="noopener">migration-6.0.html</a> · <a href="https://docs.yoctoproject.org/migration-guides/migration-general.html" target="_blank" rel="noopener">migration-general.html</a> · <a href="https://docs.yoctoproject.org/dev-manual/build-quality.html" target="_blank" rel="noopener">build-quality.html</a> · AUTOREV: <a href="https://docs.yoctoproject.org/contributor-guide/recipe-style-guide.html" target="_blank" rel="noopener">Recipe Style Guide §3.2</a></span></p>
<div class="box bp"><span class="box-t">LTS CADENCE, PLANNED</span>
<p>New LTS every two years, four years of support (6.0 Wrynose → April 2030). The healthy rhythm: build on the current stable during a release cycle, plan the jump to each LTS, use migration guides + buildhistory-diff + testimage as your safety net. Kernel work has its own manual (<a href="https://docs.yoctoproject.org/kernel-dev/index.html" target="_blank" rel="noopener">kernel-dev</a>) when you outgrow the BSP's kernel recipe.</p></div>
`},
    { quiz: { title: "Module 6 check", qs: [
      { q: "You're iterating on your own app's source. The documented inner loop is…",
        opts: ["bitbake the full image after every change", "devtool add → edit source → devtool build → devtool deploy-target → devtool finish", "edit files directly in tmp/work and re-run do_compile", "rebuild the SDK each time"],
        a: 1,
        why: "devtool's workspace loop: draft the recipe (add), edit, build just the recipe, push binaries to a running target without reflashing, then finish — patches and .bbappend land in your real layer.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/devtool.html", text: "devtool.html §20.1" } },
      { q: "Before <span class='term-inline'>devtool finish</span> can turn your changes into patches, you must…",
        opts: ["Rebuild the image", "Delete the workspace sources", "Commit the changes in the workspace's git repository", "Enable buildhistory"],
        a: 2,
        why: "finish creates patches corresponding to commits in the workspace git repo — the docs state changes must be staged and committed first.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/devtool.html", text: "devtool.html §20.2 step 5" } },
      { q: "<span class='term-inline'>devtool deploy-target</span> requires the target to be…",
        opts: ["A machine running an SSH server (or a local rootfs directory path you name)", "Powered off, waiting to be reflashed", "Running QEMU with KVM", "Registered with the layer index"],
        a: 0,
        why: "The docs: target is a live machine running as an SSH server — or an absolute path to a local pseudo-managed rootfs directory, in which case files are copied directly, no SSH.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/devtool.html", text: "devtool.html §20.1 step 4" } },
      { q: "How do runtime tests run automatically after every successful image build?",
        opts: ["TEST_SUITES = \"auto\"", "bitbake testimage --watch", "They don't — tests are always manual", "TESTIMAGE_AUTO = \"1\" in local.conf (with the testimage class enabled)"],
        a: 3,
        why: "runtime-testing.html §4.2: set TESTIMAGE_AUTO = \"1\" and tests run after each successful image build; manually it's 'bitbake -c testimage image' after IMAGE_CLASSES += \"testimage\".",
        ref: { url: "https://docs.yoctoproject.org/test-manual/runtime-testing.html", text: "runtime-testing.html §4.2" } },
      { q: "Your do_compile failed. First place to look?",
        opts: ["The BitBake wiki", "\${WORKDIR}/temp/log.do_compile", "dmesg on the build host", "buildhistory"],
        a: 1,
        why: "debugging.html §35.1: task logs live at \${WORKDIR}/temp/log.do_&lt;task&gt; (find WORKDIR via bitbake-getvar), with run.do_&lt;task&gt; showing the exact commands executed.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/debugging.html", text: "debugging.html §35.1" } },
      { q: "Which practice breaks reproducibility and the style guide frowns on for published layers?",
        opts: ["Pinning SRCREV to a release tag", "Using .bbappends for local changes", "SRCREV = \"\${AUTOREV}\"", "Building on an LTS release"],
        a: 2,
        why: "AUTOREV tracks the latest SCM revision — useful for local development, but the style guide says it's not recommended for published layers: 'what did we build?' stops having an answer.",
        ref: { url: "https://docs.yoctoproject.org/contributor-guide/recipe-style-guide.html", text: "Recipe Style Guide §3.2" } },
    ] } },
  ],
};
