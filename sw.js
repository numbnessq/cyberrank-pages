/* global self, caches, fetch, Request, Response, URL */
const version = "642b39236f45f34bb70b";
const files = ["assets/AcademyRooms-BTd_es9k.js","assets/AcademyRooms-Cijxm96L.css","assets/CtfTraining-BpsrW6Zf.js","assets/CtfTraining-C272a_AW.css","assets/Game-8PI7ap-v.css","assets/Game-C45kEl_w.js","assets/LessonView-C0otqQtB.js","assets/LocalPractice-BXEU8Z6a.js","assets/LocalPractice-BbV4n5au.css","assets/Queries-DO8-nVIQ.js","assets/Reference-CcwmLUwi.js","assets/SkillTree-CCAnA0k_.js","assets/SkillTree-D6uo32H5.css","assets/StudyGuide-2VkWZKo6.js","assets/StudyGuide-za6h7yEI.css","assets/acoustic-guitar-Ca-43db7.glb","assets/asphalt_02-DGB7yJgH.webp","assets/asphalt_02_n-_pZpBh1C.webp","assets/backbar-i0rvzx3Y.webp","assets/bar_chair_round_01-DfAMSjpW.glb","assets/binder_notebook-BJ-TnWE5.glb","assets/black-over-ear-headphones-DwGcMErv.glb","assets/blank-coffee-bag-q8mjwgDT.glb","assets/blue-hatchback-car-Ci8yfp1W.glb","assets/brick_wall_005-mpg9hatc.webp","assets/brick_wall_005_n-BeLWxoj8.webp","assets/burgundy-coupe-car-DFawZ54Q.glb","assets/butter-croissant-pzJK8X7C.glb","assets/car-steering-wheel-mQqsZDWB.glb","assets/cardboard_box_01-TRk5hC1K.glb","assets/carrot_cake-rdFEWZWS.glb","assets/city-BV6jYVDu.hdr","assets/courtyard-BzQMFKj9.webp","assets/ctf-reference-9puUVHQQ.js","assets/desk_lamp_arm_01-DNbeYU6C.glb","assets/drip-coffee-maker-C5XArRGW.glb","assets/electric-coffee-grinder-DySrtCVK.glb","assets/encyclopedia-book-set-D2TMWIur.glb","assets/es-1mVSuzou.js","assets/executive-leather-office-chair-BREF00eC.glb","assets/friends-B_E77Wjc.webp","assets/fronts-CIw5SN0d.webp","assets/gaming-pc-tower-Bf1IP4Nz.glb","assets/grey_plaster_02-D0ZIs08U.webp","assets/grey_plaster_02_n-CDAWi4h3.webp","assets/hanging_industrial_lamp-CO_5cYxI.glb","assets/index-BCoxPora.css","assets/index-DYtlP1Cz.js","assets/jsx-runtime-DyZJNswf.js","assets/lessonSources-B3URr5xb.js","assets/metal_trash_can-BwyVtLIl.glb","assets/modern-floor-lamp-BKUGH1zI.glb","assets/painted_metal_shutter-DsyYZBg7.webp","assets/painted_metal_shutter_n-_j3x8-aT.webp","assets/painted_wooden_bench-lQI8pOEJ.glb","assets/paper-takeaway-coffee-cup-CqbSP_Wn.glb","assets/portable_cassette_player-Bh28F5ou.glb","assets/potted-coffee-plant-ey8z6fsE.glb","assets/potted_plant_01-DjqK1i1K.glb","assets/power_box_01-BvGpp0y_.glb","assets/precast_stone_paving-CWj9TIqE.webp","assets/precast_stone_paving_n-C7SZqkl9.webp","assets/red_brick_03-D1MCA6LV.webp","assets/red_brick_03_n-YRNEEf0I.webp","assets/retail-C76AUZXV.webp","assets/rough_plaster_03-DMY2w9uB.webp","assets/rough_plaster_03_n-DrQVKlAV.webp","assets/round_wooden_table_01-rUgd1NiR.glb","assets/security_light-gui4JyuW.glb","assets/silver-sedan-car-B486uh6g.glb","assets/sofa_02-BWLCqTPe.glb","assets/studio-monitor-speaker-DPs0K2-z.glb","assets/summer-Ch-e_uQU.webp","assets/throw_pillows_01-CSRpIRh3.glb","assets/trashbag-BR7tBqc8.glb","assets/turntable-record-player-DlqrzQFz.glb","assets/utility_box_02-jgGsCZ0d.glb","assets/vintage_day_bed-OvZKz5wL.glb","assets/vista-D5NXdiph.webp","assets/wall_clock-D7MNvB-9.glb","assets/windows-MG6S6Ukj.webp","assets/wood_floor_worn-0mz_CydP.webp","assets/wood_floor_worn_n-CpRJc9PG.webp","assets/wood_table_001-Bw0b5ZpF.webp","assets/wood_table_001_n-CP2TI74N.webp","assets/wooden_bookshelf_worn-DCFXmuiD.glb","bash-practice/README.md","bash-practice/auth.tsv","bash-practice/check.sh","bash-practice/summarize.sh","bash-practice/tasks.sh","example-module.json","fox.jpg","icon-192.png","icon-512.png","ii-bar.webp","ii-cafe.webp","ii-gift.webp","ii-home.webp","ii-lead.webp","ii-live.webp","ii-misha.webp","ii-pasha.webp","ii-paw.webp","ii-sink.webp","ii-snow.webp","ii-step.webp","ii-title.webp","ii-yard.webp","index.html","kitsune-mask.jpg","labs/README.md","labs/access_pilot.py","labs/check.py","labs/fixtures.json","labs/http_lab.py","labs/student.py","manifest.webmanifest","pearl.webp","python-practice/README.txt","python-practice/events.jsonl","python-practice/report.py","python-practice/test_report.py","sakura.webp","sql.js-LICENSE.txt"];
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
