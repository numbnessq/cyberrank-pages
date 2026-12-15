/* global self, caches, fetch, Request, Response, URL */
const version = "a794d7a40bbd821aa3a0";
const files = [".nojekyll","CyberRank-Labs.zip","README.md","RIGHTS.md","assets/AcademyRooms-C5uOheSQ.js","assets/AcademyRooms-Cijxm96L.css","assets/CtfTraining-BgXqbzAF.js","assets/CtfTraining-C272a_AW.css","assets/Game-B-OPkqqc.css","assets/Game-Dy1oyGH1.js","assets/LessonView-BM9R0aEY.js","assets/LocalPractice-BbV4n5au.css","assets/LocalPractice-C1dTYf5s.js","assets/Reference-DPdTfgro.js","assets/SkillTree-BLNtH4Ih.js","assets/SkillTree-D6uo32H5.css","assets/StudyGuide-CpMUNOci.js","assets/StudyGuide-za6h7yEI.css","assets/ctf-reference-9puUVHQQ.js","assets/es-1mVSuzou.js","assets/index-CVlV6yYx.css","assets/index-DR8mwp3C.js","assets/jsx-runtime-DyZJNswf.js","assets/lessonSources-I90ZPgGT.js","assets/shield-IYc09tc2.js","bash-practice/README.md","bash-practice/auth.tsv","bash-practice/check.sh","bash-practice/summarize.sh","bash-practice/tasks.sh","example-module.json","fox.jpg","icon-192.png","icon-512.png","ii-bar.webp","ii-cafe.webp","ii-gift.webp","ii-home.webp","ii-lead.webp","ii-live.webp","ii-misha.webp","ii-pasha.webp","ii-paw.webp","ii-sink.webp","ii-snow.webp","ii-step.webp","ii-title.webp","ii-yard.webp","index.html","kitsune-mask.jpg","labs/README.md","labs/access_pilot.py","labs/check.py","labs/fixtures.json","labs/http_lab.py","labs/student.py","manifest.webmanifest","pearl.webp","python-practice/README.txt","python-practice/events.jsonl","python-practice/report.py","python-practice/test_report.py","sakura.webp"];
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
