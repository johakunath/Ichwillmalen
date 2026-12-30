/* An atomic app shell and a complete local picture library, isolated by scope. */
const PREFIX = "ichwillmalen:" + self.registration.scope + ":";
const CACHE = PREFIX + "studio-v26";
const SHELL = [
  "./",
  "index.html",
  "free.html",
  "water.html",
  "coloring.html",
  "stickers.html",
  "puzzle.html",
  "find.html",
  "roads.html",
  "wash.html",
  "stars.html",
  "dig.html",
  "pixel.html",
  "trace.html",
  "pbn.html",
  "styles.css",
  "studio.css",
  "rail.css",
  "drawing.css",
  "painting.css",
  "play.css",
  "explore.css",
  "discovery.css",
  "theme.js",
  "gallery.js",
  "js/icons.js",
  "js/art.js",
  "js/storage.js",
  "js/studio.js",
  "js/sound.js",
  "js/tablet.js",
  "js/home.js",
  "js/drawing.js",
  "js/brushes.js",
  "js/magic-pens.js",
  "js/drag.js",
  "js/stickers.js",
  "js/puzzle.js",
  "js/flood-fill.js",
  "js/coloring.js",
  "js/water.js",
  "js/find.js",
  "js/pen-only.js",
  "js/roads.js",
  "js/wash.js",
  "js/star-pictures.js",
  "js/stars.js",
  "js/dig-bones.js",
  "js/dig.js",
  "js/pbn.js",
  "js/pixel.js",
  "js/legacy-chrome.js",
  "icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "templates/manifest.json",
  "templates/versions.json",
  "manifest.webmanifest",
];
// Skip the browser's HTTP cache: a new version must not store older files.
const fresh = (file) => new Request(file, { cache: "reload" });
const readJson = async (cache, key) => {
  try {
    return await (await cache.match(key)).json();
  } catch (_) {
    return null;
  }
};
// Caches of earlier versions of this app (the one still serving open windows).
async function earlier() {
  const keys = (await caches.keys()).filter(
    (key) => key.startsWith(PREFIX) && key !== CACHE,
  );
  return Promise.all(keys.map((key) => caches.open(key)));
}
let caching;
function cacheLibrary() {
  if (caching) return caching;
  caching = (async () => {
    const cache = await caches.open(CACHE);
    const manifest = await readJson(cache, "templates/manifest.json");
    const files = [
      ...new Set(
        Object.values(manifest)
          .flat()
          .map((item) => item.file),
      ),
    ];
    // templates/versions.json holds a short hash per picture. A picture whose
    // hash is the same in an earlier cache is copied instead of downloaded.
    const versions = (await readJson(cache, "templates/versions.json")) || {};
    const old = [];
    for (const earlierCache of await earlier()) {
      const known = await readJson(earlierCache, "templates/versions.json");
      if (known) old.push([earlierCache, known]);
    }
    async function store(file) {
      if (await cache.match(file)) return;
      for (const [earlierCache, known] of old) {
        if (!versions[file] || known[file] !== versions[file]) continue;
        const copy = await earlierCache.match(file);
        if (copy) return cache.put(file, copy);
      }
      await cache.add(fresh(file));
    }
    let cursor = 0,
      complete = true;
    // Four workers avoid flooding a tablet's radio or decoding queue.
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        while (cursor < files.length) {
          const file = files[cursor++];
          try {
            await store(file);
          } catch (_) {
            complete = false;
          }
        }
      }),
    );
    await cache.put("offline-ready", new Response(complete ? "yes" : "no"));
    return complete;
  })()
    .catch(() => false)
    .finally(() => {
      caching = null;
    });
  return caching;
}
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(SHELL.map(fresh));
      // An update that could not fetch every picture must not replace a
      // version that has them all: fail, and the browser tries again later.
      // Pictures already stored stay in this cache for the next try.
      if (!(await cacheLibrary()) && (await earlier()).length)
        throw new Error("Picture library incomplete");
    })(),
  );
  // Existing open sessions keep their version until they close; no mid-drawing reload.
});
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(PREFIX) && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("message", (event) => {
  if (
    event.data?.type === "CACHE_STATUS" ||
    event.data?.type === "CACHE_LIBRARY"
  ) {
    event.waitUntil(
      cacheLibrary().then((ready) =>
        event.source?.postMessage({ type: "CACHE_STATUS", ready }),
      ),
    );
  }
});
self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url),
    scope = new URL(self.registration.scope);
  if (
    request.method !== "GET" ||
    url.origin !== scope.origin ||
    !url.pathname.startsWith(scope.pathname)
  )
    return;
  let cacheWrite = Promise.resolve();
  const response = (async () => {
    let cache;
    // Queries select local artwork or bypass the old worker during upgrade.
    const key = url.pathname;
    try {
      cache = await caches.open(CACHE);
      const hit = await cache.match(key);
      if (hit) return hit;
    } catch (_) {
      // Storage may be unavailable; the network can still serve the request.
    }
    try {
      const result = await fetch(request);
      if (result.ok && cache) {
        // Clone before the response body is handed to the page.
        const copy = result.clone();
        cacheWrite = Promise.resolve()
          .then(() => cache.put(key, copy))
          .catch(() => {}); // Quota/storage errors must not break a good response.
      }
      return result;
    } catch (_) {
      if (request.mode === "navigate" && cache) {
        try {
          const home = await cache.match("index.html");
          if (home) return home;
        } catch (_) {}
      }
      return new Response("Offline", { status: 503 });
    }
  })();
  event.respondWith(response);
  // Register during dispatch, then keep the worker alive for any pending write.
  // The page receives its response without waiting for the cache write.
  event.waitUntil(response.then(() => cacheWrite).catch(() => {}));
});
