import type { CourseModule } from "../../types";

export const m04: CourseModule = {
  id: "m4", num: 4, title: "LAYERS",
  blurb: "meta-* everywhere: anatomy, the ecosystem, bbappend etiquette, and layer best practices.",
  pages: [
    { doc: `
<h3 class="lh">WHAT A LAYER IS</h3>
<p>A layer is a <b>git repository of related metadata</b> — recipes, classes, machine/distro configs, patches. It's the unit of sharing, reuse and organization: hardware in one layer, your distro policy in another, your apps in a third. BitBake parses every layer listed in <span class="term-inline">bblayers.conf</span>, top to bottom.</p>
<p>Create one with the documented tool:</p>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html" data-reftext="Quick Build — Creating Your Own General Layer">bitbake-layers create-layer ../layers/meta-blinken
NOTE: Starting bitbake server...
Add your new layer with 'bitbake-layers add-layer ../layers/meta-blinken'</pre>
<p>By convention the directory is named <span class="term-inline">meta-something</span> — tools and variables assume that prefix. The command generates:</p>
<ul>
  <li><b>conf/layer.conf</b> — the file that makes the directory a layer</li>
  <li><b>recipes-example/example/example.bb</b> — a starter recipe to delete or replace</li>
  <li><b>COPYING.MIT</b> (the layer's own license — MIT is the convention) and a <b>README</b></li>
</ul>

<h3 class="lh">INSIDE layer.conf</h3>
<table class="kv">
<tr><th>VARIABLE</th><th>ROLE</th></tr>
<tr><td>BBPATH</td><td>Adds the layer to BitBake's search path for classes/config/includes (like PATH, but for metadata files).</td></tr>
<tr><td>BBFILES</td><td>Glob defining where this layer's recipes live.</td></tr>
<tr><td>BBFILE_COLLECTIONS</td><td>The layer's unique identifier (e.g. "yoctobsp" for meta-yocto-bsp) — used by LAYERDEPENDS.</td></tr>
<tr><td>BBFILE_PATTERN</td><td>Expands to the layer's directory during parsing.</td></tr>
<tr><td>BBFILE_PRIORITY</td><td>Precedence when the same recipe name exists in multiple layers — higher wins. Default: 6.</td></tr>
<tr><td>LAYERVERSION</td><td>The layer's own version, referenceable from LAYERDEPENDS.</td></tr>
<tr><td>LAYERDEPENDS</td><td>Other layers this one needs (by collection name).</td></tr>
<tr><td>LAYERSERIES_COMPAT</td><td>Yocto release codenames this layer works with (e.g. "blacksail") — the "is this layer current?" signal.</td></tr>
</table>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/layers.html" target="_blank" rel="noopener">layers.html §3.1</a> · each variable: <a href="https://docs.yoctoproject.org/ref-manual/variables.html" target="_blank" rel="noopener">ref-manual/variables.html</a></span></p>

<div class="box warn"><span class="box-t">GLOBAL CONFIG FROM layer.conf: AVOID</span>
<p>The docs carry an explicit warning: providing <b>unconditional global-level configuration</b> from layer.conf "is not a good practice, and should be avoided" — it silently changes every build that includes your layer. If you must configure globally, do it conditionally (the USER_CLASSES + conditional require technique in layers.html §3.6.1).</p></div>
`},
    { doc: `
<h3 class="lh">THE ECOSYSTEM</h3>
<ul>
  <li><b>openembedded-core (meta)</b> — the base: thousands of recipes for the software everything is built from.</li>
  <li><b>meta-yocto (meta-poky, meta-yocto-bsp)</b> — reference distro policy + Yocto's own reference BSP machines.</li>
  <li><b>meta-openembedded</b> — the community warehouse: meta-oe, meta-python, meta-networking, meta-perl and more. Almost every real project uses parts of it.</li>
  <li><b>BSP layers</b> — vendor hardware enablement (meta-raspberrypi and thousands of others). The docs' advice: <em class="hl">use the silicon vendor's BSP layer when possible</em>.</li>
  <li><b>The Layer Index</b> — <a href="https://layers.openembedded.org" target="_blank" rel="noopener">layers.openembedded.org</a>: searchable, branch-per-release. Check it before writing anything from scratch.</li>
</ul>
<p><span class="code-cap">📖 DOCUMENTED AT: repos per <a href="https://docs.yoctoproject.org/dev-manual/poky-manual-setup.html" target="_blank" rel="noopener">poky-manual-setup.html</a> · layer index + vendor advice: <a href="https://docs.yoctoproject.org/dev-manual/layers.html" target="_blank" rel="noopener">layers.html §3.1</a> and <a href="https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html" target="_blank" rel="noopener">Quick Build (BSP layer walkthrough)</a></span></p>

<h3 class="lh">MANAGING LAYERS: bitbake-layers</h3>
<p>One tool, documented subcommands (full list in layers.html §3.7):</p>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/dev-manual/layers.html" data-reftext="dev-manual/layers.html — Adding a Layer / Managing Layers">bitbake-layers add-layer ../layers/meta-raspberrypi
bitbake-layers remove-layer ../layers/meta-raspberrypi
bitbake-layers show-layers
bitbake-layers show-recipes
bitbake-layers show-appends
bitbake-layers show-machines
bitbake-layers --help</pre>
<p>A real <span class="term-inline">show-layers</span> output from the docs — note the workspace layer's priority 99 (devtool's temporary layer, Module 6) and that <b>higher priority wins</b> when recipe names collide:</p>
<pre class="code" data-lang="tree" data-ref="https://docs.yoctoproject.org/dev-manual/layers.html" data-reftext="dev-manual/layers.html — show-layers example output">layer                 path                                             priority
meta                  .../layers/openembedded-core/meta                  5
meta-poky             .../layers/meta-yocto/meta-poky                    5
meta-yocto-bsp        .../layers/meta-yocto/meta-yocto-bsp               5
workspace             .../build/workspace                                99
meta-scottrif         .../build/meta-scottrif                            6</pre>
<p>Also useful: <span class="term-inline">show-overlayed</span> (recipes shadowed by a higher-priority layer), <span class="term-inline">show-cross-depends</span> (dependencies crossing layer boundaries), <span class="term-inline">flatten</span> (collapse everything into one directory), and <span class="term-inline">create-layers-setup</span> — which writes a <span class="term-inline">setup-layers.json</span> + script that can <b>reproduce your exact layer setup on another machine</b>. That last one is your friend for CI and onboarding.</p>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/layers.html" target="_blank" rel="noopener">layers.html §3.7–3.9</a></span></p>
`},
    { doc: `
<h3 class="lh">LAYER BEST PRACTICES</h3>
<p>Straight from the docs and the Bootlin deck — these are the rules experienced teams actually follow:</p>
<ol>
  <li><b>Never overlay entire recipes.</b> Don't copy a recipe into your layer to tweak it — use a .bbappend for exactly what changes. Copies rot on every upgrade.</li>
  <li><b>Don't duplicate include files.</b> Reference them by path relative to their own layer (<span class="term-inline">require recipes-core/foo/bar.inc</span>), or append to the recipes that use them.</li>
  <li><b>Scope machine-specific things to machines.</b> Use machine overrides (<span class="term-inline">DEPENDS:append:rpi = " libgpiod"</span>) and machine-specific file subdirectories, so your layer can't corrupt builds for other boards.</li>
  <li><b>Small, focused layers beat one mega-layer.</b> Split by concern: BSP / distro / applications. Faster parsing, clearer reuse, sane permissions.</li>
  <li><b>No source code, no prebuilt binaries in your layer.</b> Recipes fetch upstream sources; if you must ship a proprietary binary, write a recipe that fetches it (the bin_package pattern exists for this).</li>
  <li><b>Name and branch with the release.</b> meta-* naming; keep a branch per supported Yocto release; declare LAYERSERIES_COMPAT honestly.</li>
  <li><b>Test before you share.</b> The <span class="term-inline">yocto-check-layer</span> script runs the compatibility test suite (README, SECURITY.md, parsing, world build, patch Upstream-Status tags…); passing it is required for the Yocto Project Compatible program.</li>
  <li><b>Capture working setups.</b> <span class="term-inline">bitbake-layers create-layers-setup</span> records layers + revisions for reproducible setup; <span class="term-inline">save-build-conf</span> saves your conf files as a TEMPLATECONF template for the team.</li>
</ol>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/layers.html" target="_blank" rel="noopener">layers.html §3.2, §3.3, §3.9</a> · <a href="https://docs.yoctoproject.org/dev-manual/custom-template-configuration-directory.html" target="_blank" rel="noopener">custom-template-configuration-directory.html</a> · Bootlin: <a href="https://bootlin.com/pub/conferences/2024/meetup/dautheribes-yocto-best-practices/dautheribes-yocto-best-practices.pdf" target="_blank" rel="noopener">10 best practices #1, #3, #4, #5</a></span></p>

<div class="box bp"><span class="box-t">WHY SMALL LAYERS? (THE BOOTLIN ARGUMENT)</span>
<p>One giant <span class="term-inline">meta-acme</span> layer "works" — right up until it doesn't: everyone fights over one repo, unrelated changes block each other, reuse across products is impossible, and parsing chews time. Three small layers (BSP, distro, apps) cost nothing extra and pay off at the first second product. The docs make the same case structurally: layers exist to "isolate different types of customizations from each."</p></div>

<div class="box tip"><span class="box-t">THE COMPATIBILITY BADGE</span>
<p>Want the "Yocto Project Compatible" logo for your layer? Run <span class="term-inline">yocto-check-layer</span> until it passes, then fill the registration form (member organizations only — the docs are explicit about that). The script's test list is also a great private checklist before you publish anything.</p></div>
`},
    { widget: {
      type: "picker", id: "m4-picker",
      title: "DRILL: ASSEMBLE THE LAYER STACK",
      scenarioText: "PRODUCT: an industrial HMI running on a Raspberry Pi 5. You need OE-Core's recipes, the poky distro policy, the Pi's hardware enablement, and your own app recipe (meta-blinken). Toggle the layers that belong in bblayers.conf — two of these chips are traps from a cautionary tale.",
      layers: [
        { name: "meta", ok: true, why: "openembedded-core — the base recipe set. Every build starts here." },
        { name: "meta-poky", ok: true, why: "The poky distro policy layer — provides the DISTRO you're building with." },
        { name: "meta-raspberrypi", ok: true, why: "The Pi's BSP layer — provides the raspberrypi5 machine, kernel and firmware enablement. Vendor BSPs: use them." },
        { name: "meta-blinken", ok: true, why: "Your own layer — your app recipe lives here, not in anyone else's." },
        { name: "meta-yocto-bsp", ok: false, why: "Yocto's reference BSP machines — not needed when meta-raspberrypi provides your machine. Extra layers = extra parsing + wider surface." },
        { name: "meta-legacy", ok: false, why: "The 2019 mega-layer where the team copied whole recipes to tweak them. That's the documented anti-pattern — it rots on every upgrade. Use .bbappends in small layers instead." },
        { name: "meta-binaries", ok: false, why: "Commits prebuilt .so files 'because the vendor never released source.' Best practice says: fetch binaries through a recipe (bin_package pattern) or re-evaluate the vendor. Layers carry metadata, not cargo." },
      ],
    } },
    { quiz: { title: "Module 4 check", qs: [
      { q: "Which file turns a directory into a BitBake layer?",
        opts: ["README", "conf/layer.conf", "bblayers.conf", "local.conf"],
        a: 1,
        why: "conf/layer.conf defines the layer: BBPATH, BBFILES, BBFILE_COLLECTIONS, pattern, priority, dependencies and LAYERSERIES_COMPAT. bitbake-layers create-layer generates it for you.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/layers.html", text: "layers.html §3.1" } },
      { q: "Two layers both provide a recipe named 'widget'. Which one wins?",
        opts: ["Whichever was cloned first", "The one with the higher BBFILE_PRIORITY", "Alphabetically last", "BitBake errors out"],
        a: 1,
        why: "Layer priority decides: the recipe from the layer with the higher BBFILE_PRIORITY number takes precedence (and priority also orders .bbappend application).",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/layers.html", text: "layers.html §3.6" } },
      { q: "LAYERSERIES_COMPAT exists to…",
        opts: ["Pin the git commit of dependent layers", "List the Yocto release codenames this layer is compatible with", "Set the layer's version number", "Declare which machines the layer supports"],
        a: 1,
        why: "It lists Yocto release codenames (lowercase, e.g. \"blacksail\") the layer works with — the quick signal for whether a layer is current for your release.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/layers.html", text: "layers.html §3.1" } },
      { q: "Your team wants to add a patch to a recipe that lives in openembedded-core. The documented approach:",
        opts: ["Copy the recipe into meta-yourcompany and add the patch there", "Edit the recipe in place and commit to your fork of OE-Core", "Create a .bbappend in your own layer with the matching root name", "Put the patch in tmp/work after each build"],
        a: 2,
        why: "A .bbappend in your layer appends to the original recipe (same root name, or a % wildcard for version ranges) so upstream changes keep flowing. Copying whole recipes is explicitly discouraged.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/layers.html", text: "layers.html §3.5" } },
      { q: "Which of these belongs IN a layer?",
        opts: ["A 40 MB prebuilt library blob 'because upstream is down'", "A recipe, a .bbappend, a machine config, a class", "The build output (tmp/) for backup", "Your personal notes about the build"],
        a: 1,
        why: "Layers hold metadata: recipes, appends, classes, configs. Sources and binaries are fetched by recipes — committing blobs (or build output) into layers is a documented anti-pattern.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/layers.html", text: "layers.html §3.2" } },
    ] } },
  ],
};
