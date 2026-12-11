import type { CourseModule } from "../../types";

export const m07: CourseModule = {
  id: "m7", num: 7, title: "PRODUCTION",
  blurb: "Your own distro, speed and reproducibility, SBOM/CVE, quality gates, and the ten commandments.",
  pages: [
    { doc: `
<h3 class="lh">SHIP YOUR OWN DISTRO, NOT POKY</h3>
<p>The docs are blunt about it: Poky is "explicitly a <em class="hl">reference</em> distribution for testing and development purposes." It enables most hardware and software features so they can be tested — which means "from a security point of view the attack surface is very large." For production, you're "strongly encouraged to create your own distribution" (and Bootlin's best-practices deck says the same: don't use Poky in production).</p>
<h3 class="lh" style="color:var(--accent)">THE RECIPE (Documented Steps)</h3>
<ol>
  <li><b>Create a distro layer</b> — your distro's metadata lives in its own layer, not in local.conf, so the same configuration reproduces across build machines.</li>
  <li><b>Add <span class="term-inline">conf/distro/mydistro.conf</span></b> with the two required variables, plus whatever policy you own:</li>
</ol>
<pre class="code" data-lang="bb" data-ref="https://docs.yoctoproject.org/dev-manual/custom-distribution.html" data-reftext="custom-distribution.html — Creating Your Own Distribution">DISTRO_NAME = "Blinken OS"
DISTRO_VERSION = "1.0"

# Optional, typically set here (per the docs):
# DISTRO_FEATURES          — policy switches for the whole distro
# DISTRO_EXTRA_RDEPENDS    — packages every image in this distro gets
# DISTRO_EXTRA_RRECOMMENDS
# TCLIBC                   — libc choice
# The docs point at conf/distro/defaultsetup.conf as the basic
# configuration to reference; split parts into conf/distro/include/.</pre>
<ol start="3">
  <li><b>Select it:</b> <span class="term-inline">DISTRO = "mydistro"</span> in local.conf — or the <span class="term-inline">distro/</span> configuration fragment in bitbake-setup builds.</li>
  <li><b>Fill the layer out:</b> distro-specific config-file recipes, .bbappends for existing recipes, your image recipes, a branded psplash screen (SPLASH_IMAGES).</li>
</ol>
<p><b>Starting from a copy of Poky's conf?</b> The docs' caveats: update every <span class="term-inline">:poky</span> override and directory reference, drop the poky-tiny/poky-altcfg/poky-bleeding variants you don't use, and evaluate <em class="hl">every</em> configuration choice — Poky enables far more than a product needs.</p>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/custom-distribution.html" target="_blank" rel="noopener">custom-distribution.html</a> · <a href="https://bootlin.com/pub/conferences/2024/meetup/dautheribes-yocto-best-practices/dautheribes-yocto-best-practices.pdf" target="_blank" rel="noopener">Bootlin best practices #3</a> · DISTRO variable: <a href="https://docs.yoctoproject.org/ref-manual/variables.html" target="_blank" rel="noopener">ref-manual/variables.html</a></span></p>
`},
    { doc: `
<h3 class="lh">MAKE IT FAST, MAKE IT REPRODUCIBLE</h3>
<div class="cols">
  <div class="col-box">
    <h4>PARALLELISM &amp; HOST</h4>
    <ul>
      <li><b>BB_NUMBER_THREADS</b> / <b>BB_NUMBER_PARSE_THREADS</b> — BitBake's execution/parsing threads.</li>
      <li><b>PARALLEL_MAKE</b> / <b>PARALLEL_MAKEINST</b> — flags passed to make in do_compile/do_install.</li>
      <li>Defaults auto-scale for single-socket systems; on big machines, raise them.</li>
      <li>Host tips from the docs: ext4 filesystem, <span class="term-inline">noatime</span> mount, longer commit= interval (data-loss tradeoff).</li>
    </ul>
  </div>
  <div class="col-box">
    <h4>LESS WORK, LESS DATA</h4>
    <ul>
      <li><b>IPK is the fastest packaging backend</b> — and pick a single backend.</li>
      <li><b>rm_work</b> class: deletes workdirs after packaging — faster builds, cleaner disk; tradeoff: you lose the ability to dig into sources afterwards.</li>
      <li><b>INHIBIT_PACKAGE_DEBUG_SPLIT = "1"</b>: skip -dbg packages when you don't need symbols.</li>
      <li>Trim DISTRO_FEATURES you don't use.</li>
    </ul>
  </div>
</div>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/speeding-up-build.html" target="_blank" rel="noopener">speeding-up-build.html</a> (all of the above, including the STATICLIBCONF static-libraries example)</span></p>

<h3 class="lh" style="color:var(--accent)">CACHES THAT SHARE</h3>
<ul>
  <li><b>Shared DL_DIR + SSTATE_DIR</b> across builds, team and CI — the single biggest lever. The Yocto autobuilder runs on exactly this pattern (shared download dir, shared sstate, shared hash-equivalence server).</li>
  <li><b>sstate mirror CDN:</b> <span class="term-inline">bitbake-config-build enable-fragment core/yocto/sstate-mirror-cdn</span> pulls prebuilt artifacts when downloading beats building. Running your own mirror: <a href="https://docs.yoctoproject.org/dev-manual/sstate-mirrors-setup.html" target="_blank" rel="noopener">sstate-mirrors-setup.html</a>; hash equivalence server: <a href="https://docs.yoctoproject.org/dev-manual/hashequivserver.html" target="_blank" rel="noopener">hashequivserver.html</a>.</li>
  <li><b>bitbake-setup's common-sstate</b> setting (default on) gives all your setups one shared sstate dir + hash-equivalence database.</li>
</ul>

<h3 class="lh" style="color:var(--accent)">PIN THE WHOLE STACK IN A MANIFEST</h3>
<p>"Which layers, which revisions, which config?" belongs in git, not in someone's memory. Three documented mechanisms:</p>
<ul>
  <li><b>bitbake-setup</b> — JSON configuration templates in a registry; <span class="term-inline">bitbake-setup init/update/status</span> keeps a setup in sync with its template; <span class="term-inline">site.conf</span> holds shared site settings. (Official, in the BitBake repo.)</li>
  <li><b>bitbake-layers create-layers-setup</b> — writes <span class="term-inline">setup-layers.json</span> + a script that recreates your exact layer set and revisions elsewhere.</li>
  <li><b>kas</b> — the long-standing <em>community</em> tool (not part of Yocto docs): a YAML manifest pinning repos, commits/branches/tags, machine, distro and config headers; <span class="term-inline">kas build</span> checks out, configures and builds. Great for CI; see <a href="https://kas.readthedocs.io/en/latest/" target="_blank" rel="noopener">kas.readthedocs.io</a> and <a href="https://github.com/siemens/kas" target="_blank" rel="noopener">github.com/siemens/kas</a>.</li>
</ul>
<p>Underneath all of it: <b>pinned SRCREVs</b> in recipes (style guide: prefer released versions; <span class="term-inline">+git</span> in PV for non-tagged revisions) and the <a href="https://docs.yoctoproject.org/test-manual/reproducible-builds.html" target="_blank" rel="noopener">Reproducible Builds</a> chapter for proving it.</p>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/bitbake/bitbake-user-manual/bitbake-user-manual-environment-setup.html" target="_blank" rel="noopener">bitbake-setup manual</a> · <a href="https://docs.yoctoproject.org/dev-manual/layers.html" target="_blank" rel="noopener">layers.html §3.9</a> · <a href="https://docs.yoctoproject.org/test-manual/understand-autobuilder.html" target="_blank" rel="noopener">autobuilder architecture</a> · <a href="https://docs.yoctoproject.org/contributor-guide/recipe-style-guide.html" target="_blank" rel="noopener">style guide §3.2</a></span></p>
`},
    { doc: `
<h3 class="lh">SECURITY, SBOM AND CVEs — THE CURRENT MECHANISM</h3>
<p>The 6.0 release leaned hard into this (its announcement cites the EU Cyber Resilience Act arriving over the following years, and advertises "improved SBOM and CVE tracking features, and more secure defaults"). Here's what the current docs describe:</p>

<h3 class="lh" style="color:var(--accent)">SBOM: on by default</h3>
<ul>
  <li>Every image build already produces an <b>SPDX Software Bill of Materials</b>: the <span class="term-inline">create-spdx</span> class is inherited via INHERIT_DISTRO by default.</li>
  <li>Output: <span class="term-inline">tmp/deploy/images/&lt;MACHINE&gt;/&lt;IMAGE&gt;-&lt;MACHINE&gt;.spdx.json</span> — components, licenses, dependencies, sources, applied changes, fixed vulnerabilities.</li>
  <li>Recipe-only SBOM: <span class="term-inline">bitbake &lt;recipe&gt; -c create_recipe_sbom</span>.</li>
  <li>Knobs: SPDX_PRETTY (readable JSON), SPDX_INCLUDE_SOURCES, SPDX_INCLUDE_COMPILED_SOURCES, SPDX_INCLUDE_PACKAGECONFIG, supplier info, CI traceability (SPDX_INVOKED_BY…). Disable entirely only with a good reason: <span class="term-inline">INHERIT_DISTRO:remove = "create-spdx"</span>.</li>
</ul>

<h3 class="lh" style="color:var(--accent)">CVE CHECKING: a fragment away</h3>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/security-manual/vulnerabilities.html" data-reftext="security-manual/vulnerabilities.html — Vulnerability check at build time">bitbake-config-build enable-fragment core/yocto/sbom-cve-check
# ...or in a configuration file:
OE_FRAGMENTS += "core/yocto/sbom-cve-check"</pre>
<p>The <span class="term-inline">sbom-cve-check</span> class then maps every compiled component against the CVE database and drops reports into the deploy directory:</p>
<ul>
  <li><span class="term-inline">&lt;image&gt;-&lt;machine&gt;.rootfs.sbom-cve-check.yocto.json</span> — per component: CVE ids, NVD links, CVSS scores, and status: <b>Patched</b> (a patch in SRC_URI fixed it), <b>Unpatched</b> (investigate!), <b>Ignored</b> (documented reason).</li>
  <li>A matching enriched SPDX file (<span class="term-inline">.rootfs.sbom-cve-check.spdx.json</span>).</li>
  <li>Build-time warnings for unpatched CVEs, e.g.: <span class="term-inline">WARNING: … do_sbom_cve_check: glibc-2.43+git: Found unpatched CVEs: CVE-2010-4756</span>.</li>
</ul>
<p><b>The fix workflow</b> (also documented): update the component, or backport a patch named <span class="term-inline">CVE-xxxx-yyyy.patch</span> whose commit message carries a <span class="term-inline">CVE: CVE-xxxx-yyyy</span> tag and an <span class="term-inline">Upstream-Status:</span> line — sbom-cve-check then flips the status to Patched. Wrong mapping? CVE_PRODUCT / CVE_VERSION fix the name↔NVD matching; genuinely non-applicable CVEs get <span class="term-inline">CVE_STATUS[CVE-xxxx] = "reason: explanation"</span>. The kernel (now its own CVE Numbering Authority, hence the flood) has helper scripts: generate-cve-exclusions.py and improve_kernel_cve_report.py, which cuts kernel-CVE false positives by 70–80%.</p>

<h3 class="lh" style="color:var(--accent)">HARDEN THE IMAGE ITSELF</h3>
<ul>
  <li><b>read-only-rootfs</b> — dedicated chapter in the Security Manual (and a documented IMAGE_FEATURE).</li>
  <li><b>No empty passwords.</b> The root-login fragment is a dev convenience; production images disable it (features like allow-empty-password / empty-root-password exist — know them, don't ship them).</li>
  <li><b>Licenses:</b> LIC_FILES_CHKSUM pairing (Module 3) + the <a href="https://docs.yoctoproject.org/dev-manual/licenses.html" target="_blank" rel="noopener">Working With Licenses</a> chapter; the SBOM is what legal actually reads.</li>
  <li>Supply-chain extras: <a href="https://docs.yoctoproject.org/security-manual/sstate-signing.html" target="_blank" rel="noopener">sstate signing</a> for signed cached artifacts.</li>
</ul>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/sbom.html" target="_blank" rel="noopener">sbom.html</a> · <a href="https://docs.yoctoproject.org/security-manual/vulnerabilities.html" target="_blank" rel="noopener">vulnerabilities.html</a> · <a href="https://www.yoctoproject.org/blog/2026/05/13/yocto-project-6-0-wrynose-is-here/" target="_blank" rel="noopener">6.0 Wrynose announcement</a></span></p>
`},
    { doc: `
<h3 class="lh">QUALITY GATES AND RELEASE ENGINEERING</h3>
<table class="kv">
<tr><th>GATE</th><th>TOOL &amp; WHAT IT CATCHES</th></tr>
<tr><td>Content drift</td><td><b>buildhistory</b> — INHERIT += "buildhistory" + BUILDHISTORY_COMMIT = "1" commits every package/image's contents to a local git repo. buildhistory-diff . HEAD^ prints only the <em>meaningful</em> changes (added files, size jumps, PV/PR moves). Image-info-only mode: BUILDHISTORY_FEATURES = "image". The migration guides' documented QA workflow: enable before upgrading, tag, upgrade, rebuild, diff.</td></tr>
<tr><td>Layer hygiene</td><td><b>yocto-check-layer</b> — the compatibility suite: README present, SECURITY.md, parses cleanly (bitbake -p), environment OK (bitbake -e), world build passes, every patch carries Upstream-Status, signatures stable, LAYERSERIES_COMPAT correct. Passing it is required for the Yocto Project Compatible program (and the logo, for member organizations).</td></tr>
<tr><td>Runtime behavior</td><td><b>ptest + testimage</b> in CI (Module 6) — the same machinery the project's autobuilder uses on release candidates.</td></tr>
<tr><td>Reproducibility</td><td>Pinned SRCREVs, manifests (bitbake-setup/kas/create-layers-setup), and the Reproducible Builds chapter's tests when you want proof.</td></tr>
</table>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/build-quality.html" target="_blank" rel="noopener">build-quality.html</a> · <a href="https://docs.yoctoproject.org/dev-manual/layers.html" target="_blank" rel="noopener">layers.html §3.3</a> · <a href="https://docs.yoctoproject.org/test-manual/yocto-project-compatible.html" target="_blank" rel="noopener">yocto-project-compatible.html</a> · <a href="https://docs.yoctoproject.org/test-manual/understand-autobuilder.html" target="_blank" rel="noopener">understand-autobuilder.html</a></span></p>

<div class="box tip"><span class="box-t">THE CI SHAPE THAT FOLLOWS FROM ALL THIS</span>
<p>Manifest pins the stack → shared DL_DIR/sstate (+ mirror or hash-equivalence server) makes it fast → build produces image + SPDX SBOM + CVE report → ptest/testimage run in QEMU → buildhistory-diff gates content changes → artifacts + reports published. That's the documented pieces assembled into a pipeline; the autobuilder chapter is the canonical reference architecture.</p></div>
`},
    { doc: `
<h3 class="lh">THE TEN COMMANDMENTS OF MODERN YOCTO</h3>
<p>Everything from this course, compressed. Each command cites its source — when a colleague swipes "but the blog says…", this page is your answer.</p>
<ol>
  <li><b>Build on a supported release; LTS for products.</b> Six-month cadence, LTS every two years with four years of support. <span class="code-cap">📖 <a href="https://www.yoctoproject.org/development/releases/" target="_blank" rel="noopener">releases</a> · <a href="https://bootlin.com/pub/conferences/2024/meetup/dautheribes-yocto-best-practices/dautheribes-yocto-best-practices.pdf" target="_blank" rel="noopener">Bootlin #1</a></span></li>
  <li><b>Ship your own distro, not Poky.</b> Poky is a reference with a large attack surface; create conf/distro/yourdistro.conf. <span class="code-cap">📖 <a href="https://docs.yoctoproject.org/dev-manual/custom-distribution.html" target="_blank" rel="noopener">custom-distribution</a> · Bootlin #3</span></li>
  <li><b>Small, focused layers</b> — BSP / distro / apps. No source code, no prebuilt binaries inside layers. <span class="code-cap">📖 <a href="https://docs.yoctoproject.org/dev-manual/layers.html" target="_blank" rel="noopener">layers</a> · Bootlin #4, #5</span></li>
  <li><b>Customize with .bbappend, never copies.</b> Appends survive upgrades; copies rot. <span class="code-cap">📖 <a href="https://docs.yoctoproject.org/dev-manual/layers.html" target="_blank" rel="noopener">layers §3.2, §3.5</a> · <a href="https://docs.yoctoproject.org/migration-guides/migration-general.html" target="_blank" rel="noopener">migration-general</a></span></li>
  <li><b>Modern syntax only:</b> colon overrides (do_install:append(), RDEPENDS:\${PN}), leading space after :append's quote, no legacy underscores from pre-syntax-change tutorials. <span class="code-cap">📖 <a href="https://docs.yoctoproject.org/dev-manual/customizing-images.html" target="_blank" rel="noopener">customizing-images §4.1</a> · <a href="https://docs.yoctoproject.org/dev-manual/layers.html" target="_blank" rel="noopener">layers §3.5</a></span></li>
  <li><b>Pin everything:</b> SRCREV to release tags; +git in PV for non-tagged revisions; AUTOREV is for local experiments only. <span class="code-cap">📖 <a href="https://docs.yoctoproject.org/contributor-guide/recipe-style-guide.html" target="_blank" rel="noopener">style guide §3.2</a></span></li>
  <li><b>Share caches, manifest setups:</b> DL_DIR + sstate everywhere; mirror/CDN or hash-equivalence server; bitbake-setup templates, create-layers-setup, or kas manifests in git. <span class="code-cap">📖 <a href="https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html" target="_blank" rel="noopener">Quick Build</a> · <a href="https://docs.yoctoproject.org/dev-manual/layers.html" target="_blank" rel="noopener">layers §3.9</a> · <a href="https://kas.readthedocs.io/en/latest/" target="_blank" rel="noopener">kas docs</a></span></li>
  <li><b>Debug with the toolkit, in order:</b> task logs → bitbake-getvar / bitbake -e → oe-pkgdata-util → bitbake -g → diffsigs for rebuild mysteries → devshell to reproduce. <span class="code-cap">📖 <a href="https://docs.yoctoproject.org/dev-manual/debugging.html" target="_blank" rel="noopener">debugging.html</a></span></li>
  <li><b>Test automatically:</b> ptest suites in the image, testimage in QEMU/CI, runqemu for humans. If it boots in QEMU, it's testable without hardware. <span class="code-cap">📖 <a href="https://docs.yoctoproject.org/test-manual/runtime-testing.html" target="_blank" rel="noopener">runtime-testing</a> · <a href="https://docs.yoctoproject.org/test-manual/ptest.html" target="_blank" rel="noopener">ptest</a> · <a href="https://docs.yoctoproject.org/dev-manual/qemu.html" target="_blank" rel="noopener">qemu</a></span></li>
  <li><b>Ship it clean:</b> SPDX SBOM (on by default) + sbom-cve-check fragment in every build; read-only rootfs where possible; no empty passwords; licenses checksummed and tracked. <span class="code-cap">📖 <a href="https://docs.yoctoproject.org/dev-manual/sbom.html" target="_blank" rel="noopener">sbom</a> · <a href="https://docs.yoctoproject.org/security-manual/vulnerabilities.html" target="_blank" rel="noopener">vulnerabilities</a> · <a href="https://docs.yoctoproject.org/security-manual/read-only-rootfs.html" target="_blank" rel="noopener">read-only-rootfs</a></span></li>
</ol>
`},
    { widget: {
      type: "classify", id: "m7-classify",
      title: "DRILL: PRODUCTION JUDGMENT",
      intro: "Ten statements from real Yocto teams. Good practice or bad? Every verdict explains itself — and cites.",
      items: [
        { s: "All project recipes go into one meta-acme-everything layer. Easier to find things, right?", good: false,
          why: "Small, focused layers win: split by concern (BSP / distro / apps). One mega-layer means merge conflicts, impossible reuse, and slow parsing. Docs: layers exist to 'isolate different types of customizations from each'; Bootlin: prefer many small layers.",
          ref: "https://docs.yoctoproject.org/dev-manual/layers.html" },
        { s: "Set SRCREV = \"\${AUTOREV}\" in CI so we always build the latest main.", good: false,
          why: "AUTOREV silently breaks reproducibility — 'what exactly did we ship?' stops having an answer. The style guide blesses it for local development and says it's not recommended for published layers. Pin a tag or commit.",
          ref: "https://docs.yoctoproject.org/contributor-guide/recipe-style-guide.html" },
        { s: "Share DL_DIR and SSTATE_DIR between developers and CI runners.", good: true,
          why: "The documented biggest lever: shared downloads and task caches (what the Yocto autobuilder itself runs on). Add a mirror or hash-equivalence server and cold builds stop being cold.",
          ref: "https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html" },
        { s: "The layer set, revisions and config live in a manifest file committed to git (bitbake-setup template, create-layers-setup output, or kas).", good: true,
          why: "Reproducible setup is a feature, not luck: bitbake-setup templates, bitbake-layers create-layers-setup and kas manifests all exist to recreate an exact build environment on any machine.",
          ref: "https://docs.yoctoproject.org/dev-manual/layers.html" },
        { s: "We copied the OE-Core recipe for busybox into our layer because we needed one small change.", good: false,
          why: "The documented anti-pattern: never overlay entire recipes — use a .bbappend for exactly the change. Copies drift from upstream forever; appends keep absorbing updates.",
          ref: "https://docs.yoctoproject.org/dev-manual/layers.html" },
        { s: "New recipes use do_install:append() and RDEPENDS:\${PN} — the colon syntax.", good: true,
          why: "Colon overrides are what current BitBake and every current doc example use (:append, :\${PN}, do_install:append:rpi). Underscore forms from old tutorials are legacy style — don't mix eras in one codebase.",
          ref: "https://docs.yoctoproject.org/dev-manual/layers.html" },
        { s: "Developers use devtool ide-sdk for the inner loop instead of rebuilding through bitbake on every change.", good: true,
          why: "That's exactly what ide-sdk is for: generate the SDK + IDE config once (cross-toolchain, CMake/Meson presets, remote GDB), then edit-build-deploy-debug directly in the IDE.",
          ref: "https://docs.yoctoproject.org/dev-manual/devtool.html" },
        { s: "We ship the unmodified Poky distro to production — it's officially supported, after all.", good: false,
          why: "Poky is explicitly a reference distribution for testing/development; it enables everything, so the attack surface is large. Production: create your own distro configuration (custom-distribution.html says 'strongly encouraged'; Bootlin agrees).",
          ref: "https://docs.yoctoproject.org/dev-manual/custom-distribution.html" },
        { s: "buildhistory is enabled, and every release upgrade gets a buildhistory-diff review before merging.", good: true,
          why: "buildhistory commits package/image contents to git; buildhistory-diff surfaces meaningful changes (added packages, size jumps). It's the migration guides' documented QA workflow for exactly this.",
          ref: "https://docs.yoctoproject.org/dev-manual/build-quality.html" },
        { s: "The vendor's git is down, so we committed their prebuilt .so straight into our layer. Shipping is what matters.", good: false,
          why: "Layers carry metadata, not cargo: best practice is no source code or binaries in layers. If binaries are unavoidable, a recipe that fetches them (the bin_package pattern) keeps the build reproducible and the license trail intact.",
          ref: "https://bootlin.com/pub/conferences/2024/meetup/dautheribes-yocto-best-practices/dautheribes-yocto-best-practices.pdf" },
      ],
    } },
    { quiz: { title: "Module 7 check", qs: [
      { q: "Why shouldn't you ship the unmodified Poky distro to production?",
        opts: ["It's too slow to build", "It's a reference distro: everything enabled, large attack surface — production wants your own distro config", "Poky doesn't receive security fixes", "It only supports QEMU"],
        a: 1,
        why: "custom-distribution.html: Poky is explicitly for testing/development and enables most features, making the attack surface very large. Create conf/distro/yourdistro.conf with the settings you actually own.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/custom-distribution.html", text: "custom-distribution.html" } },
      { q: "How do you turn on build-time CVE checking per the current Security Manual?",
        opts: ["It's a web service — upload your image", "bitbake-config-build enable-fragment core/yocto/sbom-cve-check (or OE_FRAGMENTS += …)", "bitbake --scan-cves", "You can't; use an external scanner only"],
        a: 1,
        why: "The sbom-cve-check fragment/class produces .rootfs.sbom-cve-check.yocto.json (+ enriched SPDX) reports in the deploy dir, with Patched/Unpatched/Ignored statuses and build-time warnings.",
        ref: { url: "https://docs.yoctoproject.org/security-manual/vulnerabilities.html", text: "vulnerabilities.html §4.2" } },
      { q: "Which packaging backend does the docs call the fastest?",
        opts: ["RPM", "DEB", "IPK", "They're identical"],
        a: 2,
        why: "speeding-up-build.html: of the available backends, IPK is the fastest — and selecting a single backend helps.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/speeding-up-build.html", text: "speeding-up-build.html" } },
      { q: "yocto-check-layer exists to…",
        opts: ["Check disk space before building", "Test a layer against the Yocto Project compatibility constraints (README, parsing, world build, patch Upstream-Status…) — required for the Compatible program", "Compare two layer versions", "Lint recipe license files only"],
        a: 1,
        why: "It runs COMMON/BSP/DISTRO test areas against your layer; a PASS is required to apply for Yocto Project Compatible registration. It's also an excellent private pre-publish checklist.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/layers.html", text: "layers.html §3.3" } },
    ] } },
  ],
};
