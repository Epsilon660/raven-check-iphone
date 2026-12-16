const CACHE = "raven-check-202612160546";
const FILES = ["./", "index.html", "xlsx.full.min.js", "manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png",
  "tesseract.min.js", "worker.min.js", "tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "eng.traineddata.gz"];
// Fetch fresh copies (never the browser's short-term cache) when a new version installs.
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: "reload"})))).then(() => self.skipWaiting()));
});
// Only this app's own old caches are removed; other apps on epsilon660.github.io keep theirs.
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("raven-check-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  const isPage = e.request.mode === "navigate" || /\/(index\.html)?$/.test(url.pathname);
  if (isPage) {
    // The page: newest from the network when online (4 s limit), saved copy when offline.
    e.respondWith((async () => {
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 4000);
        const r = await fetch(url.origin + url.pathname, {cache: "no-store", signal: ctl.signal});
        clearTimeout(t);
        if (!r.ok) throw new Error(String(r.status));
        const c = await caches.open(CACHE); c.put("index.html", r.clone());
        return r;
      } catch (err) {
        return (await caches.match("index.html")) || (await caches.match("./")) || Response.error();
      }
    })());
    return;
  }
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(hit => hit || fetch(e.request)));
});
