import type { CourseModule } from "../../types";

export const m05: CourseModule = {
  id: "m5", num: 5, title: "IMAGES AND ROOTFS",
  blurb: "Image recipes, features, wic disk images, flashing, and the SDK.",
  pages: [
    { doc: `
<h3 class="lh">IMAGES ARE RECIPES. ACTUALLY.</h3>
<p>There's no separate "image tool" — an image is a recipe that ends in <span class="term-inline">do_rootfs</span> (install your selected packages into a root filesystem) plus image-creation tasks. The docs describe four documented ways to shape an image, from quick-and-dirty to production-grade:</p>

<h3 class="lh" style="color:var(--accent)">ROUTE 1 · local.conf (quick, local only)</h3>
<pre class="code" data-lang="conf" data-ref="https://docs.yoctoproject.org/dev-manual/customizing-images.html" data-reftext="customizing-images.html §4.1 — Customizing Images Using local.conf">IMAGE_INSTALL:append = " strace"

# ...or for ONE image only:
IMAGE_INSTALL:append:pn-core-image-minimal = " strace"</pre>
<div class="box warn"><span class="box-t">THE LEADING SPACE IS NOT OPTIONAL</span>
<p>The docs call this out explicitly: <span class="term-inline">:append</span> does <b>not</b> add a separator space — <span class="term-inline">" strace"</span> with the leading space is correct; <span class="term-inline">"strace"</span> glues onto the previous entry. And use <span class="term-inline">:append</span>, not <span class="term-inline">+=</span>: append takes effect unconditionally and dodges ordering problems with <span class="term-inline">?=</span> assignments elsewhere.</p></div>

<h3 class="lh" style="color:var(--accent)">ROUTE 2 · Your own image recipe (the real way)</h3>
<pre class="code" data-lang="bb" data-ref="https://docs.yoctoproject.org/dev-manual/customizing-images.html" data-reftext="customizing-images.html §4.3 — Customizing Images Using Custom .bb Files">SUMMARY = "Blinken OS"
inherit core-image

IMAGE_INSTALL = "packagegroup-core-x11-base strace dropbear"</pre>
<p>Or base it on an existing image: copy e.g. the sato image recipe and add <span class="term-inline">IMAGE_INSTALL += "strace"</span>. Package names use <b>OpenEmbedded notation</b> — <span class="term-inline">glibc-dev</span>, never Debian's <span class="term-inline">libc6-dev</span>.</p>

<h3 class="lh" style="color:var(--accent)">ROUTE 3 · Package groups (for serious images)</h3>
<p>The docs' recommendation for complex images: a packagegroup recipe that names the groups, with RDEPENDS doing the heavy lifting (this is the docs' own example, lightly trimmed):</p>
<pre class="code" data-lang="bb" data-ref="https://docs.yoctoproject.org/dev-manual/customizing-images.html" data-reftext="customizing-images.html §4.4 — Customizing Images Using Custom Package Groups">DESCRIPTION = "My Custom Package Groups"

inherit packagegroup

PACKAGES = " \\
    \${PN}-apps \\
    \${PN}-tools \\
    "

RDEPENDS:\${PN}-apps = " \\
    dropbear \\
    portmap \\
    psplash"

RDEPENDS:\${PN}-tools = " \\
    oprofile \\
    oprofileui-server \\
    lttng-tools"

RRECOMMENDS:\${PN}-tools = " \\
    kernel-module-oprofile"</pre>
<p>Then your image installs <span class="term-inline">packagegroup-custom-apps</span> and friends via IMAGE_INSTALL. One group, many images, consistent contents.</p>

<h3 class="lh" style="color:var(--accent)">ROUTE 4 · The core-image family (what you start from)</h3>
<table class="kv">
<tr><th>IMAGE</th><th>CHARACTER</th></tr>
<tr><td>core-image-minimal</td><td>The tiny baseline — and note: <b>no SSH server</b>.</td></tr>
<tr><td>core-image-full-cmdline</td><td>Minimal + full command-line toolset, OpenSSH included.</td></tr>
<tr><td>core-image-sato</td><td>The graphical reference demo image, with dropbear SSH (root password disabled).</td></tr>
</table>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/customizing-images.html" target="_blank" rel="noopener">customizing-images.html</a> · image facts: <a href="https://docs.yoctoproject.org/dev-manual/qemu.html" target="_blank" rel="noopener">qemu.html §40.8</a> · hostname customization (§4.5): <span class="term-inline">hostname = "myhostname"</span> in an append, or <span class="term-inline">hostname:pn-base-files</span> in config</span></p>
`},
    { doc: `
<h3 class="lh">IMAGE_FEATURES: SWITCHES, NOT PACKAGES</h3>
<p>Features are high-level toggles that image.bbclass maps to package groups or configuration settings. Two variables, with a documented division of labor:</p>
<div class="cols">
  <div class="col-box">
    <h4>IMAGE_FEATURES</h4>
    <p>Use inside <b>recipes</b> (your image recipes, distro configs) — the permanent, owned configuration.</p>
  </div>
  <div class="col-box">
    <h4>EXTRA_IMAGE_FEATURES</h4>
    <p>Use in <b>local.conf</b> for temporary experiments, or in a distro config for permanent policy. It's added to IMAGE_FEATURES by bitbake.conf — keeping it separate avoids clobbering what the recipe set.</p>
  </div>
</div>
<p>Features you'll actually use, all from current docs:</p>
<ul>
  <li><b>ssh-server-dropbear / ssh-server-openssh</b> — pick your SSH server (minimal ships none; sato defaults to dropbear).</li>
  <li><b>ptest-pkgs</b> — every package's test suite + the ptest-runner in the image (Module 6).</li>
  <li><b>read-only-rootfs</b> — resolves to configuration making the rootfs non-writable; a production-hardening staple.</li>
  <li><b>allow-root-login / allow-empty-password / empty-root-password</b> — dev conveniences that exist as features. Know them; never ship them.</li>
</ul>
<p>The complete list lives in the Reference Manual's <a href="https://docs.yoctoproject.org/ref-manual/features.html" target="_blank" rel="noopener">Image Features</a> section — the docs point there as the authoritative reference, and image.bbclass is the implementation.</p>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/customizing-images.html" target="_blank" rel="noopener">customizing-images.html §4.2</a> · feature names also in <a href="https://docs.yoctoproject.org/dev-manual/devtool.html" target="_blank" rel="noopener">devtool.html §20.3.1.2</a> and <a href="https://docs.yoctoproject.org/test-manual/ptest.html" target="_blank" rel="noopener">ptest.html §3.1</a></span></p>

<div class="box warn"><span class="box-t">SECURITY DEFAULTS MOVED</span>
<p>Modern builds <b>deny root login by default</b> — the Quick Build explicitly tells you to opt in with the <span class="term-inline">core/yocto/root-login-with-empty-password</span> fragment <em class="hl">for development</em>. If you're following an old tutorial that assumes passwordless root just works, that's the difference. Production images: no empty passwords, SSH keys only, read-only rootfs where you can.</p></div>
`},
    { doc: `
<h3 class="lh">WIC: FROM ROOTFS TO BOOTABLE DISK</h3>
<p>A rootfs alone usually isn't bootable — real devices want a partition table, a boot partition (kernel, dtb, maybe initramfs), and the rootfs. <b>Wic</b> ("OpenEmbedded Image Creator") builds partitioned images from your build artifacts, driven by <b>.wks kickstart files</b>:</p>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/dev-manual/wic.html" data-reftext="dev-manual/wic.html — Generate an Image using an Existing Kickstart File">wic list images
wic create mkefidisk -e core-image-minimal</pre>
<p>The docs' own genericx86 kickstart, as an example of .wks syntax (see also the <a href="https://docs.yoctoproject.org/ref-manual/kickstart.html" target="_blank" rel="noopener">.wks reference</a>):</p>
<pre class="code" data-lang="wks" data-ref="https://docs.yoctoproject.org/dev-manual/wic.html" data-reftext="dev-manual/wic.html — genericx86.wks example"># short-description: Create an EFI disk image for genericx86*
part /boot --source bootimg_efi --sourceparams="loader=grub-efi" --ondisk sda --label msdos --active --align 1024
part / --source rootfs --ondisk sda --fstype=ext4 --label platform --align 1024 --use-uuid
part swap --ondisk sda --size 44 --label swap1 --fstype=swap

bootloader --ptable gpt --timeout=5 --append="rootfstype=ext4 console=ttyS0,115200 console=tty0"</pre>
<p><b>In a normal build you don't run wic by hand:</b> set <span class="term-inline">IMAGE_FSTYPES += "wic"</span> (plus <span class="term-inline">WKS_FILE</span>, usually in the machine config) and <span class="term-inline">bitbake</span> produces the .wic alongside the other image types. BSP layers typically ship ready-made kickstarts for their boards — check the board's README first.</p>
<p>For ad-hoc work, wic also runs standalone in "cooked mode" against your build directory (the <span class="term-inline">wic create … -e IMAGE</span> form above), or in raw mode with explicit artifact paths. To use the raw <span class="term-inline">wic</span> tool directly, the docs show:</p>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/dev-manual/wic.html" data-reftext="dev-manual/wic.html — Requirements">bitbake wic-native -c addto_recipe_sysroot
oe-run-native wic-native wic --help
alias wic="oe-run-native wic-native wic"</pre>

<h3 class="lh">FLASHING: bmaptool (or dd)</h3>
<p>Build with block-map support and flash the documented way:</p>
<p><b>Point of caution:</b> the dd line below overwrites everything on /dev/sdX, with no undo. Double-check the device name before running it; a wrong name destroys data.</p>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/dev-manual/bmaptool.html" data-reftext="dev-manual/bmaptool.html — Flashing Images Using bmaptool">IMAGE_FSTYPES += "wic wic.bmap"

oe-run-native bmaptool-native bmaptool copy mkefidisk-201804191017-sda.direct /dev/sdX
# ...or the blunt instrument:
sudo dd if=mkefidisk-201804191017-sda.direct of=/dev/sdX</pre>
<p>bmaptool uses the .bmap file to copy only the blocks that matter (and verify them) — faster and safer than dd for big images. And remember: <span class="term-inline">runqemu</span> can boot <span class="term-inline">.wic.vmdk</span> files directly, so you can test disk images before flashing anything (Module 2).</p>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/wic.html" target="_blank" rel="noopener">wic.html</a> · <a href="https://docs.yoctoproject.org/dev-manual/bmaptool.html" target="_blank" rel="noopener">bmaptool.html</a> · <a href="https://docs.yoctoproject.org/ref-manual/kickstart.html" target="_blank" rel="noopener">kickstart.html</a></span></p>
`},
    { doc: `
<h3 class="lh">THE SDK: GIVING DEVELOPERS A CROSS-ENVIRONMENT</h3>
<p>Application developers shouldn't need the whole build system — they need a cross-toolchain and the target sysroot. Two documented installers:</p>
<ul>
  <li><b>SDK:</b> <span class="term-inline">bitbake -c populate_sdk &lt;image-recipe&gt;</span> — the populate_sdk class builds an installer with the cross-toolchain + sysroot.</li>
  <li><b>Extensible SDK (eSDK):</b> <span class="term-inline">bitbake -c populate_sdk_ext &lt;image-recipe&gt;</span> — the same plus devtool, so devs can iterate on recipes inside the SDK.</li>
</ul>
<div class="box tip"><span class="box-t">THE MODERN ALTERNATIVE · devtool ide-sdk</span>
<p>Since poky 5.0 there's a lighter path: <span class="term-inline">devtool ide-sdk</span> generates the SDK <b>and</b> a ready IDE configuration straight from your build environment — no installer ceremony. With VS Code on your PATH it configures VS Code by default (CMake presets, Meson cross-files, clangd/cpptools IntelliSense, remote GDB/LLDB debugging via gdbserver):</p>
<pre class="code" data-lang="sh" data-ref="https://docs.yoctoproject.org/dev-manual/devtool.html" data-reftext="devtool.html §20.3.1.3 — Generating the SDK and IDE configuration">devtool ide-sdk my-recipe core-image-minimal --target root@192.168.7.2

# QEMU target with slirp networking (ports forwarded automatically):
devtool ide-sdk my-recipe core-image-minimal --target root@localhost --port 2222
runqemu slirp serialstdio snapshot</pre>
<p>It runs the cross-build tools exactly as BitBake would (recipe-sysroot-native's cmake/make/gdb against recipe-sysroot), then every edit-build-deploy-debug cycle happens in the IDE — no bitbake per keystroke. Re-run ide-sdk only when dependencies or build config change. The official <a href="https://github.com/yoctoproject/vscode-bitbake" target="_blank" rel="noopener">vscode-bitbake extension</a> wraps all of this in mouse clicks.</p>
<span class="code-cap">📖 DOCUMENTED AT: <a href="https://docs.yoctoproject.org/dev-manual/devtool.html" target="_blank" rel="noopener">devtool.html §20.3</a> · SDK manual: <a href="https://docs.yoctoproject.org/sdk-manual/index.html" target="_blank" rel="noopener">sdk-manual</a></span></div>
<p class="oc-muted" style="color:var(--dim)">ide-sdk needs the image running on the target to have an SSH server (ssh-server-dropbear or ssh-server-openssh feature) — see Module 2's runqemu notes.</p>
`},
    { widget: {
      type: "builder", id: "m5-builder",
      title: "DRILL: BUILD YOUR OWN IMAGE",
      intro: "Assemble a custom image from the documented customization patterns, build it, then boot it in QEMU. Sizes are simulated; the syntax is not.",
      baseSize: 96,
      options: [
        { id: "strace", label: "strace (package)", type: "pkg", size: 2, note: "the docs' own §4.1 example package — syscall tracer" },
        { id: "dropbear", label: "dropbear (package)", type: "pkg", size: 1, note: "the small SSH server core-image-sato uses" },
        { id: "blinkenlights", label: "blinkenlights (your recipe)", type: "pkg", size: 1, note: "your app from Modules 3 and 6" },
        { id: "ssh-server-dropbear", label: "IMAGE_FEATURE: ssh-server-dropbear", type: "feature", size: 1, note: "adds SSH via the feature system (minimal ships none)" },
        { id: "ptest-pkgs", label: "IMAGE_FEATURE: ptest-pkgs", type: "feature", size: 4, note: "all package test suites + ptest-runner (Module 6)" },
        { id: "read-only-rootfs", label: "IMAGE_FEATURE: read-only-rootfs", type: "feature", size: 0, note: "production hardening: non-writable rootfs" },
      ],
    } },
    { quiz: { title: "Module 5 check", qs: [
      { q: "Why does the documented example write <span class='term-inline'>IMAGE_INSTALL:append = \" strace\"</span> with a leading space?",
        opts: ["BitBake trims stray spaces otherwise", "It's a typo in the docs", ":append does not add a separator space — without it, the entry glues onto the previous one", "The space enables parallel installs"],
        a: 2,
        why: "customizing-images.html §4.1 is explicit: the leading space is required because :append doesn't add one. It also recommends :append over += to avoid ordering problems.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/customizing-images.html", text: "customizing-images.html §4.1" } },
      { q: "Where do the docs say IMAGE_FEATURES and EXTRA_IMAGE_FEATURES belong, respectively?",
        opts: ["IMAGE_FEATURES in recipes; EXTRA_IMAGE_FEATURES in local.conf (temporary) or distro config (permanent)", "Both in local.conf", "IMAGE_FEATURES in local.conf; EXTRA_IMAGE_FEATURES in recipes", "Neither — features were removed in favor of IMAGE_INSTALL"],
        a: 0,
        why: "The documented division: IMAGE_FEATURES from within recipes, EXTRA_IMAGE_FEATURES from local.conf for temporary changes and distro configs for permanent ones — separation avoids overwriting the recipe's features.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/customizing-images.html", text: "customizing-images.html §4.2" } },
      { q: "Which tool creates partitioned, bootable disk images from build artifacts?",
        opts: ["dd", "parted", "bitbake-image-maker", "wic, driven by .wks kickstart files"],
        a: 3,
        why: "Wic (OpenEmbedded Image Creator) generates partitioned images from .wks kickstarts — e.g. 'wic create mkefidisk -e core-image-minimal'. In normal builds you just add wic to IMAGE_FSTYPES.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/wic.html", text: "wic.html" } },
      { q: "core-image-minimal has no SSH server. The documented way to add one:",
        opts: ["Hand-install dropbear into tmp/work", "Enable the ssh-server-dropbear or ssh-server-openssh IMAGE_FEATURE", "Switch to core-image-sato — the only option", "SSH can't be added; use the serial console forever"],
        a: 1,
        why: "Features map to package groups: ssh-server-dropbear (small, what sato uses) or ssh-server-openssh (full-featured, what full-cmdline ships). devtool ide-sdk and deploy-target rely on one being present.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/customizing-images.html", text: "customizing-images.html §4.2" } },
      { q: "What does <span class='term-inline'>devtool ide-sdk</span> generate for you?",
        opts: ["An SDK plus IDE configuration (CMake presets / Meson cross-files, IntelliSense, remote debugging) for cross-development from your build env", "A QEMU disk image", "A packaged .deb of your app", "A bootloader configuration"],
        a: 0,
        why: "ide-sdk builds the SDK and writes the IDE configuration so edit/build/deploy/debug happen directly in the IDE against the exact BitBake toolchain — an alternative to the populate_sdk installers.",
        ref: { url: "https://docs.yoctoproject.org/dev-manual/devtool.html", text: "devtool.html §20.3" } },
    ] } },
  ],
};
