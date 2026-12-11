import type { CourseModule } from "../../types";

const KAS_INTRO = "https://kas.readthedocs.io/en/latest/intro.html";
const KAS_START = "https://kas.readthedocs.io/en/latest/userguide/getting-started.html";
const KAS_CMD = "https://kas.readthedocs.io/en/latest/userguide/cmdline.html";
const KAS_CONF = "https://kas.readthedocs.io/en/latest/userguide/project-configuration.html";
const KAS_CONT = "https://kas.readthedocs.io/en/latest/userguide/kas-container.html";
const KAS_REPO = "https://github.com/siemens/kas";

export const m08: CourseModule = {
  id: "m8", num: 8, title: "REPRODUCIBLE BUILDS WITH KAS",
  blurb: "One YAML manifest: exact layers, exact revisions, one command, on any machine and in CI.",
  pages: [
    { doc: `
<h3 class="lh">WHY DECLARATIVE BUILDS?</h3>
<p class="lede">Module 2 taught you to clone layers by hand and configure <span class="term-inline">local.conf</span> yourself. That works, until it doesn't: someone on the team bumps a layer branch, CI checks out "master" today and something different tomorrow, and the bug you fixed last week reappears because nobody pinned a revision.</p>
<p><b>kas</b> (a Siemens project, community tooling; not part of the Yocto Project docs, and labeled as such everywhere here) is "a setup tool for bitbake based projects." One YAML file declares:</p>
<ul>
<li>which <b>repositories</b> to check out, at which <b>commit, branch or tag</b>,</li>
<li>which <b>layers</b> inside them belong to the build,</li>
<li>the <b>MACHINE</b>, <b>DISTRO</b> and <b>target</b>,</li>
<li>extra lines for <span class="term-inline">local.conf</span> / <span class="term-inline">bblayers.conf</span> (the <span class="term-inline">*_conf_header</span> entries).</li>
</ul>
<p>Then <span class="term-inline">kas build yourfile.yml</span> checks the repos out, writes the config files, and runs BitBake. Same file, same lockfile, same bits: on your laptop, a colleague's laptop, or a CI runner.</p>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="${KAS_INTRO}" target="_blank" rel="noopener">kas docs — Introduction</a> · repo: <a href="${KAS_REPO}" target="_blank" rel="noopener">github.com/siemens/kas</a></span></p>

<div class="box tip"><span class="box-t">KAS vs BITBAKE-SETUP</span>
<p>Both automate setup. <span class="term-inline">bitbake-setup</span> (Module 2) is the Yocto Project's own tool, driven by configuration templates and fragments. kas is the community alternative driven by per-project YAML manifests, popular when the build spans many repos (poky, meta-openembedded, BSP layers, your own) and when CI needs one reviewable file. They solve the same problem; pick one per project and document the choice.</p></div>
`},
    { doc: `
<h3 class="lh">ANATOMY OF A MANIFEST</h3>
<p>This is the documentation's own minimal oe-core example — two repos, pinned tags <i>and</i> commits, signed-repo verification optional:</p>
<pre class="code" data-lang="yaml" data-ref="${KAS_CONF}" data-reftext="kas — Project Configuration (oe-core example)">header:
  version: 19
  machine: qemux86-64
  distro: nodistro
  target: zlib-native
repos:
  bitbake:
    url: https://github.com/openembedded/bitbake.git
    tag: yocto-6.0.1
    commit: 22021758e66737bcf68dfd2b74adc6a0cb1d42d9
    layers: {}
  core:
    url: https://github.com/openembedded/openembedded-core.git
    tag: yocto-6.0.1
    commit: 06dd66e6220e5ce4ed4b9af4d8231ae5f0a8ce80
    layers:
      meta:</pre>
<p>Key entries (all from the configuration reference):</p>
<table class="kv">
<tr><th>ENTRY</th><th>WHAT IT DOES</th></tr>
<tr><td><span class="term-inline">header.version</span></td><td>Manifest format version: kas refuses files it cannot parse compatibly.</td></tr>
<tr><td><span class="term-inline">machine</span> / <span class="term-inline">distro</span></td><td>Written into local.conf (defaults: qemux86-64 / nodistro; overridable with KAS_MACHINE / KAS_DISTRO).</td></tr>
<tr><td><span class="term-inline">target</span></td><td>What BitBake builds (default: core-image-minimal; KAS_TARGET overrides).</td></tr>
<tr><td><span class="term-inline">repos.&lt;id&gt;.url</span></td><td>Repo to clone. Omit url for "the repo containing this file".</td></tr>
<tr><td><span class="term-inline">commit</span> / <span class="term-inline">branch</span> / <span class="term-inline">tag</span></td><td>Pin the revision. commit = full SHA (most reproducible); tag optional alongside it.</td></tr>
<tr><td><span class="term-inline">layers</span></td><td>Which layers inside the repo go into bblayers.conf (sorted by prio).</td></tr>
<tr><td><span class="term-inline">local_conf_header</span> / <span class="term-inline">bblayers_conf_header</span></td><td>Named blocks prepended to local.conf / bblayers.conf, in deterministic order by entry name.</td></tr>
<tr><td><span class="term-inline">includes</span></td><td>Merge other manifests (in-repo or cross-repo), depth-first, later wins.</td></tr>
<tr><td><span class="term-inline">signed</span> + <span class="term-inline">allowed_signers</span></td><td>Verify repo commit/tag signatures against listed keys.</td></tr>
</table>
<p class="oc-muted" style="color:var(--dim)">YAML 1.1 only (PyYAML): quote keys that look like numbers or booleans. Circular includes are rejected. The manifest pins the umbrella poky repository, which still aggregates meta/, meta-poky/ and meta-yocto-bsp/; the kas documentation's own Poky example does exactly this. The three-repo layout from Module 2 works just as well: what kas cares about is that the layers you list exist.</p>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="${KAS_CONF}" target="_blank" rel="noopener">kas — Project Configuration (full reference)</a></span></p>
`},
    { widget: {
        type: "terminal",
        id: "kas",
        scenario: "kas",
        hint: "FOLLOW THE MISSION CHECKLIST. CLICK OUTPUT TO FAST-FORWARD. TYPE 'HELP' ANYTIME.",
      } },
    { doc: `
<h3 class="lh">THE COMMANDS THAT MATTER</h3>
<pre class="code" data-lang="sh" data-ref="${KAS_CMD}" data-reftext="kas — Command Line Usage">pipx install kas
kas checkout kas.yml        # clone + write configs, no build
kas dump                    # print the flat, merged configuration
kas build kas.yml           # checkout (if needed) + bitbake the target
kas shell                   # a shell inside the configured build environment
kas lock                    # create/update lockfiles pinning exact commits
kas clean | cleansstate | cleanall | purge   # progressively deeper cleanup
kas menu                    # Kconfig-style interactive configuration</pre>
<p>Three power features worth memorizing:</p>
<h3 class="lh" style="color:var(--accent)">COMPOSE MANIFESTS ON THE COMMAND LINE</h3>
<pre class="code" data-lang="sh" data-ref="${KAS_CONF}" data-reftext="kas — Including configuration files via the command line">kas build kas-base.yml:debug-image.yml:board.yml</pre>
<p>Colon-separated files merge like <span class="term-inline">includes</span>: one base manifest plus per-board and per-purpose overlays, without a combined file for every combination. (All combined files must come from the same repo or live outside VCS.)</p>
<h3 class="lh" style="color:var(--accent)">LOCKFILES = REPRODUCIBILITY</h3>
<p><span class="term-inline">kas lock</span> writes <span class="term-inline">&lt;file&gt;.lock.yml</span> with the exact commit each repo was checked out at. Kas loads the lockfile right before the manifest, so a later <span class="term-inline">kas build</span> reproduces the same source tree even if branches moved. Commit the lockfile; that is the whole CI-reproducibility story.</p>
<h3 class="lh" style="color:var(--accent)">CONTAINER BUILDS</h3>
<pre class="code" data-lang="sh" data-ref="${KAS_CONT}" data-reftext="kas — Building in a Container">kas-container build kas.yml</pre>
<p>The <span class="term-inline">kas-container</span> wrapper runs kas inside Docker or Podman using the project's images (<span class="term-inline">ghcr.io/siemens/kas/kas:&lt;version&gt;</span>), mounting exactly the directories you allow. No host toolchain, no "works on my machine": the same command works on a bare CI runner. Rootless Podman is the documented secure default; <span class="term-inline">KAS_CONTAINER_ENGINE</span> forces a backend.</p>
<div class="box retro"><span class="box-t">THIRD-PARTY, FIRST-CLASS</span>
<p>kas is not covered by docs.yoctoproject.org; it is Siemens-maintained community tooling with its own documentation site. That is normal in this ecosystem (the Yocto world runs on meta-* layers of varying provenance), but it means: pin the kas version too, and read its changelog like any other dependency.</p></div>
`},
    { quiz: {
        title: "KAS CHECKPOINT",
        qs: [
          { q: "What does 'kas checkout kas.yml' do?",
            opts: ["Builds the target inside a container", "Exports the image to USB", "Checks out the manifest's repositories and writes the build config, without building", "Deletes the build directory"],
            a: 2, why: "checkout clones/updates the repos and generates local.conf/bblayers.conf from the manifest; building is a separate command (kas build).",
            ref: { url: KAS_CMD, text: "kas — Command Line Usage" } },
          { q: "The most reproducible way to pin a repo's revision in a manifest is…",
            opts: ["branch: master", "commit: <full SHA> (optionally with a tag)", "tag: latest", "leaving it out (kas picks the head)"],
            a: 1, why: "The configuration reference: commit is a full-length commit ID; branch tracks a moving head. For bit-identical rebuilds, pin commits: kas lock generates exactly that in a lockfile.",
            ref: { url: KAS_CONF, text: "kas — Project Configuration" } },
          { q: "Recommended installation method for kas:",
            opts: ["apt install bitbake", "git clone kas && make", "pip install yocto", "pipx install kas"],
            a: 3, why: "The getting-started guide recommends pipx: an isolated virtual environment per tool, dependencies kept correct. (Debian/Ubuntu also package kas, possibly outdated.)",
            ref: { url: KAS_START, text: "kas — Getting Started" } },
          { q: "What does 'kas dump' show?",
            opts: ["A list of installed packages", "The flat, merged configuration kas will use", "The BitBake task graph", "Disk usage of the build"],
            a: 1, why: "dump checks out the repositories and writes the flat version of the configuration to stdout, the fastest way to see what includes/overrides actually produced.",
            ref: { url: KAS_CONT, text: "kas — Building in a Container (dump)" } },
          { q: "kas-container runs kas…",
            opts: ["Only on Windows", "In a QEMU VM it creates", "Inside a Docker/Podman container with the build env preinstalled", "After sourcing oe-init-build-env"],
            a: 2, why: "The wrapper runs kas in the project's container image (ghcr.io/siemens/kas/kas:&lt;version&gt;), decoupling the build from the host: Docker or Podman, rootless Podman preferred.",
            ref: { url: KAS_CONT, text: "kas — Building in a Container" } },
        ],
      } },
  ],
};