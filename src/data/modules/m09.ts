import type { CourseModule } from "../../types";

const SW_MAIN = "https://sbabic.github.io/swupdate/swupdate.html";
const SW_DESC = "https://sbabic.github.io/swupdate/sw-description.html";
const SW_YOCTO = "https://sbabic.github.io/swupdate/building-with-yocto.html";
const SW_SURI = "https://sbabic.github.io/swupdate/suricatta.html";
const SW_REPO = "https://github.com/sbabic/swupdate";
const SW_LAYER = "https://github.com/sbabic/meta-swupdate";
const CUST_IMG = "https://docs.yoctoproject.org/dev-manual/customizing-images.html";

export const m09: CourseModule = {
  id: "m9", num: 9, title: "FIELD UPDATES WITH SWUPDATE",
  blurb: "Your device ships. Now what? Signed .swu updates, the swupdate agent, and daemon mode.",
  pages: [
    { doc: `
<h3 class="lh">THE DAY AFTER SHIPPING</h3>
<p class="lede">You built a beautiful image (Module 5). It flashes once, in a factory. Then the device is deployed — in a car, a factory floor, a medical cart — and eighteen months later someone finds a security hole, or support asks for a feature. If updating field devices means sending an engineer with a cable, you have a product, not a platform.</p>
<p><b>SWUpdate</b> (Stefano Babic's project, GPL-2.0 with OpenSSL exception) is "a Linux Update agent with the goal to provide an efficient and safe way to update an embedded" device — from local media (USB stick, SD card), an embedded web server, or a remote backend. It is a <b>framework</b>: installers are pluggable <b>handlers</b> (raw partition writes, UBI volumes, raw NAND flash, bootloader env, even custom FPGA/MCU protocols).</p>
<table class="kv">
<tr><th>CONCEPT</th><th>WHAT IT MEANS</th></tr>
<tr><td>.swu file</td><td>The delivery unit: a <b>cpio archive</b> holding <span class="term-inline">sw-description</span> (first file) plus every artifact — images, scripts, bootloader env files.</td></tr>
<tr><td>sw-description</td><td>The manifest: libconfig syntax (JSON also supported) describing version, hardware compatibility, and how each artifact gets installed.</td></tr>
<tr><td>handler</td><td>The code that installs one artifact type: <span class="term-inline">raw</span>, <span class="term-inline">ubivol</span>, <span class="term-inline">flash</span>, <span class="term-inline">bootloader</span>, …</td></tr>
<tr><td>streaming</td><td>Artifacts can install straight from the network stream (<span class="term-inline">installed-directly</span>) — no temporary copy, for small-RAM targets.</td></tr>
<tr><td>power-off safe</td><td>Updates are transactions: a power cut mid-write leaves the old software bootable (with the right bootloader setup).</td></tr>
</table>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="${SW_MAIN}" target="_blank" rel="noopener">SWUpdate — software update for embedded system</a> · <a href="${SW_REPO}" target="_blank" rel="noopener">github.com/sbabic/swupdate</a></span></p>

<div class="box tip"><span class="box-t">WHY NOT JUST SCP + DD?</span>
<p>Because a field update must survive: bad checksums, wrong hardware revision, power cuts, half-downloaded files, and rollback. SWUpdate checks hashes while streaming, refuses incompatible hardware, marks update transactions in the bootloader environment, and supports signed images. Every one of those is a 3-a.m. page you will otherwise write yourself.</p></div>
`},
    { doc: `
<h3 class="lh">SW-DESCRIPTION: THE MANIFEST</h3>
<p>Everything SWUpdate does on a device is described in this one file inside the .swu:</p>
<pre class="code" data-lang="cfg" data-ref="${SW_DESC}" data-reftext="SWUpdate — syntax and tags with the default parser">software =
{
        version = "1.1.0";
        description = "Product firmware update";

        hardware-compatibility: [ "1.0", "1.2" ];

        images: (
                {
                        filename = "rootfs.ubifs";
                        volume = "rootfs";
                        type = "ubivol";
                        sha256 = "$swupdate_get_sha256(rootfs-qemux86-64.ubifs)";
                        name = "rootfs";
                        version = "1.1.0";
                        install-if-different = true;
                },
                {
                        filename = "uImage.bin";
                        device = "/dev/mmcblk0p1";
                        type = "raw";
                }
        );

        scripts: (
                { filename = "postupdate.lua"; type = "lua"; }
        );

        bootenv: (
                { name = "bootpart"; value = "0:2"; }
        );
};</pre>
<p>The rules that keep fleets alive:</p>
<ul>
<li><b>hardware-compatibility</b> — SWUpdate reads the board revision (e.g. from <span class="term-inline">/etc/hwrevision</span>) and <b>refuses</b> to install if it is not listed. Plain strings or POSIX-regex entries prefixed <span class="term-inline">#RE:</span>.</li>
<li><b>sha256</b> — per-artifact hash; verified while the data streams. Required when images are signed.</li>
<li><b>install-if-different / install-if-higher</b> — compared against <span class="term-inline">/etc/sw-versions</span> (name→version pairs): skip what is already there, refuse downgrades. Version schema: <span class="term-inline">major.minor.rev.build</span> (0..65535 per field) or semantic versioning.</li>
<li><b>scripts</b> — Lua or shell, run pre-/post-install (<span class="term-inline">preinst</span>/<span class="term-inline">postinst</span>/<span class="term-inline">postfailure</span> functions).</li>
<li><b>bootenv</b> — bootloader environment changes (U-Boot, GRUB, EFI Boot Guard).</li>
</ul>
<p><b>Dual copy (A/B):</b> group installs under software collections — <span class="term-inline">stable { copy-1: … copy-2: … }</span> — and select at runtime with <span class="term-inline">swupdate --select stable,alt</span> (or <span class="term-inline">-e "stable,copy1"</span>). One .swu serves both slots; the bootloader logic picks where the next boot goes.</p>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="${SW_DESC}" target="_blank" rel="noopener">SWUpdate — sw-description syntax and tags</a></span></p>
`},
    { doc: `
<h3 class="lh">BUILDING .SWU FILES WITH YOCTO</h3>
<p>The <b>meta-swupdate</b> layer cross-compiles SWUpdate and generates the compound images. Add it to <span class="term-inline">bblayers.conf</span> (it depends on meta-oe, so add that too), then write a recipe that inherits the <span class="term-inline">swupdate</span> class — this is the documentation's template, nearly verbatim:</p>
<pre class="code" data-lang="bb" data-ref="${SW_YOCTO}" data-reftext="meta-swupdate — Template for recipe using the class">DESCRIPTION = "Example recipe generating SWU image"
SECTION = ""
LICENSE = ""

# Add all local files to be added to the SWU
# sw-description must always be in the list.
SRC_URI = " \\
    file://sw-description \\
    "

# images to build before building swupdate image
IMAGE_DEPENDS = "core-image-full-cmdline virtual/kernel"

# images and files that will be included in the .swu image
SWUPDATE_IMAGES = "core-image-full-cmdline uImage"

# a deployable image can have multiple format, choose one
SWUPDATE_IMAGES_FSTYPES[core-image-full-cmdline] = ".ubifs"
SWUPDATE_IMAGES_FSTYPES[uImage] = ".bin"

inherit swupdate</pre>
<p>The class (and <span class="term-inline">swugenerator-native</span> behind it) collects the artifacts from the deploy directory, expands variables, hashes, signs and packs them. conveniences the class gives you:</p>
<ul>
<li><b>Automatic sha256:</b> in sw-description write <span class="term-inline">sha256 = "$swupdate_get_sha256(&lt;file&gt;)"</span> — the class computes it at build time.</li>
<li><b>BitBake variable expansion:</b> <span class="term-inline">version = "@@DISTRO_VERSION@@"</span> inserts the build's variables.</li>
<li><b>Package versions:</b> <span class="term-inline">version = "$swupdate_get_pkgvar(u-boot)"</span> pulls PV (or PKGV with <span class="term-inline">u-boot@PKGV</span>) from package data.</li>
<li><b>Signing:</b> <span class="term-inline">SWUPDATE_SIGNING = "RSA"</span> (or CMS/CUSTOM) + <span class="term-inline">SWUPDATE_PRIVATE_KEY</span> — the .swu gets signed; devices verify before installing.</li>
<li><b>Encryption:</b> <span class="term-inline">SWUPDATE_AES_FILE</span> + <span class="term-inline">SWUPDATE_IMAGES_ENCRYPTED[artifact] = "1"</span> (needs CONFIG_ENCRYPTED_IMAGES).</li>
</ul>
<p>Two shortcuts: <span class="term-inline">inherit swupdate-image</span> on your <i>image recipe itself</i> (single-artifact SWUs, no extra recipe), and <span class="term-inline">MACHINE=&lt;machine&gt; bitbake swupdate-image</span> builds a rescue initrd with SWUpdate already inside — the "device is bricked, mount this and restore" disk.</p>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="${SW_YOCTO}" target="_blank" rel="noopener">meta-swupdate — building with Yocto</a> · layer: <a href="${SW_LAYER}" target="_blank" rel="noopener">github.com/sbabic/meta-swupdate</a></span></p>
`},
    { widget: {
        type: "terminal",
        id: "swupdate",
        scenario: "swupdate",
        hint: "YOU ARE ON THE TARGET. CHECK, DRY-RUN, INSTALL — IN THAT ORDER.",
      } },
    { doc: `
<h3 class="lh">RUNNING IT IN THE FIELD</h3>
<p>On the device, the agent's interface is small:</p>
<pre class="code" data-lang="sh" data-ref="${SW_MAIN}" data-reftext="SWUpdate — Running SWUpdate / command line parameters">swupdate -h                          # usage
swupdate -c -i product-1.1.0.swu     # check: all sw-description files present
swupdate -n -i product-1.1.0.swu     # dry run: verify everything, write nothing
swupdate -i product-1.1.0.swu -v     # install (verbose)
swupdate -w "--document-root ./www --port 8080"   # embedded web UI (Mongoose)
swupdate -d "-u https://updates.example.com/f.swu" # downloader client
swupdate -u "-t default -u http://hawkbit:8080 -i 25"  # suricatta daemon</pre>
<p><b>Suricatta</b> (the "meerkat" — a mongoose-family daemon mode) is how fleets update themselves: it polls a backend (hawkBit via its DAU API, or a simple general-purpose HTTP server that answers 302-with-Location when an update exists), downloads, installs, reboots, and reports the result back using the update state persisted in the bootloader environment (<span class="term-inline">ustate</span>). A systemd unit ships as the documented pattern:</p>
<pre class="code" data-lang="sh" data-ref="${SW_MAIN}" data-reftext="SWUpdate — systemd Integration">[Service]
Type=notify
RuntimeDirectory=swupdate
RuntimeDirectoryPreserve=yes
ExecStart=/usr/bin/swupdate -u '-t default -u http://localhost -i 25'

[Install]
WantedBy=multi-user.target</pre>
<p>And the production checklist this module keeps circling back to:</p>
<ul>
<li><b>Sign your images</b> (SWUPDATE_SIGNING + <span class="term-inline">-k</span> public key on device) — an unsigned update channel is a remote code execution channel.</li>
<li><b>hardware-compatibility</b> in every sw-description — one wrong .swu to the wrong board revision is a recall.</li>
<li><b>Dual copy + bootloader transaction markers</b> — power cuts and bad updates must not brick.</li>
<li><b>install-if-different / install-if-higher</b> — idempotent fleets, no downgrade accidents.</li>
<li>Keep <span class="term-inline">/etc/sw-versions</span> honest — it is the device's memory of what it runs.</li>
</ul>
<p><span class="code-cap">📖 DOCUMENTED AT: <a href="${SW_MAIN}" target="_blank" rel="noopener">SWUpdate — Running SWUpdate</a> · <a href="${SW_SURI}" target="_blank" rel="noopener">Suricatta daemon mode</a> · also: add SWUpdate to an image via <a href="${CUST_IMG}" target="_blank" rel="noopener">IMAGE_INSTALL (dev-manual)</a></span></p>
`},
    { quiz: {
        title: "SWUPDATE CHECKPOINT",
        qs: [
          { q: "A .swu file is…",
            opts: ["A compressed kernel", "A cpio archive containing sw-description plus the update artifacts", "A signed Yocto image recipe", "A Docker image"],
            a: 1, why: "SWUpdate uses cpio (simple, streamable) as the container; sw-description must be the first file, artifacts follow in any order. swugenerator (or the swupdate class) packs it.",
            ref: { url: SW_MAIN, text: "SWUpdate — Image File Format" } },
          { q: "Before installing an update on a fleet device, the safe first commands are…",
            opts: ["swupdate -i file.swu -f", "rm -rf /mnt/update && swupdate", "swupdate -c -i file.swu then swupdate -n -i file.swu", "dd if=file.swu of=/dev/mmcblk0"],
            a: 2, why: "-c checks that everything sw-description references is present; -n dry-runs the whole install without writing. Only then the real -i. Never dd an .swu onto a device.",
            ref: { url: SW_MAIN, text: "SWUpdate — command line parameters" } },
          { q: "install-if-different compares the artifact's name/version against…",
            opts: ["the cloud server's database", "the .swu's sha256", "the bootloader environment", "/etc/sw-versions on the device"],
            a: 3, why: "SWUpdate looks for /etc/sw-versions (pairs of component name and version) and skips installation when name+version match — useful for risky or redundant artifacts like bootloaders.",
            ref: { url: SW_DESC, text: "sw-description — Checking version of installed software" } },
          { q: "In Yocto, generating the .swu from built images is done by…",
            opts: ["Running swugenerator on the host after bitbake", "A recipe that inherits the swupdate class from meta-swupdate, listing SWUPDATE_IMAGES", "bitbake core-image-minimal-swu", "A .bbappend on core-image-minimal"],
            a: 1, why: "meta-swupdate provides the swupdate class: set SWUPDATE_IMAGES + SWUPDATE_IMAGES_FSTYPES[...], put sw-description in SRC_URI, inherit swupdate. (swupdate-image is the single-artifact shortcut; swugenerator runs inside the build.)",
            ref: { url: SW_YOCTO, text: "meta-swupdate — The swupdate class" } },
          { q: "Suricatta is…",
            opts: ["A Yocto layer for SD cards", "The web UI of SWUpdate", "SWUpdate's daemon mode: polls a backend (hawkBit / generic HTTP), installs, reboots, reports status", "A signature scheme"],
            a: 2, why: "Suricatta (meerkat) polls the server for updates, runs the install, reboots, and reports the outcome via the bootloader-persisted update state — the fleet mode. The web UI is the separate Mongoose daemon mode (-w).",
            ref: { url: SW_SURI, text: "Suricatta daemon mode" } },
        ],
      } },
  ],
};