// Grown-up "Update" button. sw.js swaps versions only after everything downloaded; saved progress is never touched.
(() => {
  const prefix = document.currentScript.dataset.cache;
  const [btn, msg, ver] = ["updateBtn", "updateMsg", "appVersion"].map(id => document.getElementById(id));
  const say = t => msg.textContent = t;
  const sw = location.protocol !== "file:" && navigator.serviceWorker;
  if (!sw) { btn.disabled = true; say("Updates work in the online version."); return; }
  // "own" is false on a first visit served by another app's worker (Dino Room covers the castle folder)
  const own = sw.controller?.scriptURL === new URL("sw.js", location.href).href;
  let ready = false;
  const version = async () => {
    const v = (await caches.keys()).map(k => k.match("^" + prefix + "-v(\\d+)$")).filter(Boolean).map(m => +m[1]);
    ver.textContent = v.length ? "Version " + Math.min(...v) : "";   // lowest = the one in use while a newer one downloads
  };
  const updated = () => { ready = true; btn.textContent = "▶ Restart now"; say("Updated ✓ Press Restart now."); version(); };
  // The page changes hands while the new worker is still deleting the old cache: read the version again once it is done.
  const watch = () => sw.controller?.addEventListener("statechange", version);
  sw.addEventListener("controllerchange", () => { watch(); own ? updated() : version(); });
  watch();
  const registered = sw.register("sw.js");
  registered.catch(() => {});
  btn.onclick = async () => {
    if (ready) return location.reload();
    btn.disabled = true; say("Checking…");
    let worker = null;
    try {
      const reg = await registered;
      reg.onupdatefound = () => worker = reg.installing;
      await reg.update();
      worker = worker || reg.installing || reg.waiting;
      if (!worker) { if (ready) updated(); else say("Up to date ✓"); return; }
      say("Downloading… keep this open.");
      await new Promise((ok, no) => {
        const look = () => worker.state === "activated" ? ok() : worker.state === "redundant" && no(Error("install failed"));
        worker.addEventListener("statechange", look); look();
      });
      updated();
    } catch (e) {
      say(worker ? "Download did not finish. The old version still works. Try again." : "No internet. Nothing was changed.");
    } finally { btn.disabled = false; }
  };
  version();
})();
