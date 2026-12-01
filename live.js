// Live updates: the iPhone app checks for a newer version of the game's web files and switches to it
// the next time the game restarts. No App Store review needed for web-only changes (art, levels, fixes).
// Native changes (plugins, Swift code) still need an App Store update; see scripts/live-version.mjs.
//
// Small downloads: live.json points at files.json, a list of every file with its SHA-256. The updater
// reuses every file the phone already has (built into the app, or from an earlier update) and downloads
// only the ones that changed, each from its own content-addressed copy on the live-files branch.
// If that fails for any reason it falls back to the whole bundle.zip, checked against its SHA-256
// (the updater plugin refuses a zip without a checksum).
(() => {
  const C = window.Capacitor;
  if (!(C && C.isNativePlatform && C.isNativePlatform() && C.registerPlugin)) return;
  const U = C.registerPlugin("CapacitorUpdater");
  const note = (m) => { try { if (window.DIAG) window.DIAG("live " + m); } catch (e) {} };
  // once the game has actually loaded, tell the updater this version works.
  // If it never says so (a broken update), the phone rolls back to the last good version by itself.
  window.addEventListener("load", () => setTimeout(() => {
    const ok = typeof start === "function" && typeof render === "function" && document.getElementById("home");
    if (ok) { try { U.notifyAppReady().catch(() => {}); } catch (e) {} }
  }, 1500));
  const MANIFEST = "https://github.com/honestechceo/10mm/releases/latest/download/live.json";
  const Http = C.registerPlugin("CapacitorHttp");
  const getJson = async (url) => {
    const r = await Http.get({ url, params: { t: String(Date.now()) }, responseType: "json" });
    return typeof r.data === "string" ? JSON.parse(r.data) : r.data;
  };
  let busy = false, lastCheck = 0;
  async function check() {
    if (busy || Date.now() - lastCheck < 10 * 60 * 1000) return;
    busy = true; lastCheck = Date.now();
    try {
      const local = await (await fetch("live-version.json", { cache: "no-store" })).json();
      const m = await getJson(MANIFEST);
      if (!m || !m.url || !m.version) return note("no manifest");
      if (m.fp !== local.fp) return note("not for this app build (" + m.version + ")");
      if (!(+m.n > +local.n)) return note("up to date (" + (local.sha || local.n) + ")");
      let b = null;
      try { const l = await U.list(); b = ((l && l.bundles) || []).find((x) => x.version === m.version && x.status !== "error" && x.status !== "downloading"); } catch (e) {}
      if (b) note("already downloaded " + m.version);
      if (!b && m.files && m.base) {
        try {
          const files = await getJson(m.files);
          const manifest = Object.keys(files).map((name) => ({ file_name: name, file_hash: files[name], download_url: m.base + files[name] }));
          note("downloading changed files for " + m.version);
          b = await U.download({ url: m.url, version: m.version, manifest });
        } catch (e) { b = null; note("small download failed: " + ((e && e.message) || e)); }
      }
      if (!b && m.checksum) {
        note("downloading full bundle " + m.version);
        b = await U.download({ url: m.url, version: m.version, checksum: m.checksum });
      }
      if (b && b.id) { await U.next({ id: b.id }); note("ready, switches on next restart: " + m.version); } // switches over the next time the game restarts
    } catch (e) {
      // no signal, GitHub down, etc.: try again later
      note("failed: " + ((e && e.message) || e));
    } finally { busy = false; }
  }
  setTimeout(check, 5000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(check, 3000); });
})();
