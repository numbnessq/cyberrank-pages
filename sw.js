/* global self, caches, fetch, Request, Response, URL */
const version = "374196e27c1e9efed983";
const files = ["assets/AcademyRooms-B-PkxZ1U.js","assets/AcademyRooms-Cijxm96L.css","assets/CtfTraining-C272a_AW.css","assets/CtfTraining-xVqI9G1Y.js","assets/Game-DfiUhEDR.css","assets/Game-QePGBYHu.js","assets/LessonView-CQGMQp_3.js","assets/LocalPractice-BbV4n5au.css","assets/LocalPractice-DVZgl72_.js","assets/Reference-Dc8Pap4E.js","assets/SkillTree-B3N4_2to.js","assets/SkillTree-D6uo32H5.css","assets/StudyGuide-DKEeyoYh.js","assets/StudyGuide-za6h7yEI.css","assets/arrow-down-r_tJ1hPY.js","assets/ctf-reference-9puUVHQQ.js","assets/es-1mVSuzou.js","assets/index-CmYuNbup.css","assets/index-CnZItsMU.js","assets/jsx-runtime-DyZJNswf.js","assets/lessonSources-DorKseE5.js","assets/shield-DQr8hX52.js","bash-practice/README.md","bash-practice/auth.tsv","bash-practice/check.sh","bash-practice/summarize.sh","bash-practice/tasks.sh","example-module.json","fox.jpg","icon-192.png","icon-512.png","ii-bar.webp","ii-home.webp","ii-title.webp","index.html","kitsune-mask.jpg","labs/README.md","labs/access_pilot.py","labs/check.py","labs/fixtures.json","labs/http_lab.py","labs/student.py","manifest.webmanifest","pearl.webp","python-practice/README.txt","python-practice/events.jsonl","python-practice/report.py","python-practice/test_report.py","sakura.webp"];
const scope = new URL(self.registration.scope);
const prefix = "cyberrank-" + scope.pathname + "-";
const name = prefix + version;
const urls = new Set(files.map((path) => new URL(path, scope).href));
const index = new URL("index.html", scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(name);
    await cache.addAll([...urls].map((url) => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const older = (await caches.keys()).filter((key) => key.startsWith(prefix) && key !== name);
    await Promise.all(older.slice(0, -1).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (request.mode === "navigate") {
    event.respondWith(caches.open(name).then(async (cache) => fetch(request).then(response => response.ok ? response : cache.match(index).then(saved => saved ?? response)).catch(async () => (await cache.match(index)) ?? Response.error())));
    return;
  }
  if (urls.has(url.href) || url.pathname.startsWith(scope.pathname + "assets/")) {
    event.respondWith(caches.open(name).then(async (cache) => {
      // Precache fetches and module requests can send different Origin headers.
      // These versioned, same-origin files serve identical bytes.
      const current = await cache.match(request, { ignoreVary: true });
      if (current) return current;
      const older = (await caches.keys()).filter((key) => key.startsWith(prefix) && key !== name).reverse();
      for (const key of older) {
        const found = await (await caches.open(key)).match(request, { ignoreVary: true });
        if (found) return found;
      }
      return fetch(request);
    }));
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(new URL("./#daily", scope).href));
});
