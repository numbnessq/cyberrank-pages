/* global self, caches, fetch, Request, URL */
const version = "47d270415dc67ef82438";
const files = ["assets/AcademyRooms-BcTuI7Ul.js","assets/AcademyRooms-CX-IGztU.css","assets/CtfTraining-4JoiLTx8.js","assets/CtfTraining-C7skqKpJ.css","assets/LessonView-nAiVLzmC.js","assets/LocalPractice-BbV4n5au.css","assets/LocalPractice-MI8vEH8B.js","assets/Reference-C2Vu96w2.js","assets/SkillTree-4OerVzrE.css","assets/SkillTree-CRPBYEGA.js","assets/StudyGuide-Dk_UoMqr.css","assets/StudyGuide-_xc725lt.js","assets/ctf-reference-9puUVHQQ.js","assets/es-1mVSuzou.js","assets/index-Ck_Kkj1o.css","assets/index-rd0w53hf.js","assets/jsx-runtime-DyZJNswf.js","assets/lessonSources-CQ7tuaKh.js","bash-practice/README.md","bash-practice/auth.tsv","bash-practice/check.sh","bash-practice/summarize.sh","bash-practice/tasks.sh","example-module.json","fox.jpg","icon-192.png","icon-512.png","index.html","kitsune-mask.jpg","labs/README.md","labs/access_pilot.py","labs/check.py","labs/fixtures.json","labs/http_lab.py","labs/student.py","manifest.webmanifest","python-practice/README.txt","python-practice/events.jsonl","python-practice/report.py","python-practice/test_report.py","severin/clock-photo.png","severin/ground.png","severin/origins.png","severin/people.png","severin/props.png"];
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
    event.respondWith(caches.open(name).then(async (cache) => await cache.match(index) ?? fetch(request)));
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
