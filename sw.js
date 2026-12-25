"use strict";

const STATIC_CACHE = "quefolio-static-v26";
const RUNTIME_CACHE = "quefolio-runtime-v26";
const APP_SHELL = [
  "/",
  "/index.html",
  "/offline.html",
  "/archive",
  "/certificates",
  "/about",
  "/work",
  "/activity",
  "/gaming",
  "/lab",
  "/arcade",
  "/css/style.css",
  "/css/certificates.css?v=1",
  "/css/ui-polish.css",
  "/css/site-overhaul.css",
  "/css/home-editorial.css?v=1",
  "/css/home-scroll-transitions.css?v=2",
  "/css/shared-project-transitions.css?v=2",
  "/css/activity-timeline.css?v=1",
  "/css/arcade-seasonal.css?v=3",
  "/css/project.css",
  "/css/site-extras.css",
  "/css/arcade.css",
  "/js/core.js",
  "/js/certificates.js?v=1",
  "/js/home-scroll-transitions.js?v=2",
  "/js/project-image-transitions.js?v=1",
  "/js/activity.js",
  "/js/arcade.js?v=arcade-2",
  "/js/sidebar.js",
  "/js/site-extras.js?v=legal-links-2",
  "/js/ui-polish.js",
  "/assets/logo.svg",
  "/assets/certificates/manifest.json",
  "/assets/certificates/MLH.png",
  "/manifest.webmanifest"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(STATIC_CACHE);
    await Promise.allSettled(APP_SHELL.map(async path => {
      try { await cache.add(new Request(path, { cache: "reload" })); } catch {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keep = new Set([STATIC_CACHE, RUNTIME_CACHE]);
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("quefolio-") && !keep.has(key)).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.url.startsWith("ws:") || request.url.startsWith("wss:")) return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(RUNTIME_CACHE);
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch {
        return (await caches.match(request, { ignoreSearch: true })) ||
          (await caches.match("/offline.html")) ||
          new Response("You’re offline.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    })());
    return;
  }

  if (["style", "script", "image", "font"].includes(request.destination) || url.pathname === "/manifest.webmanifest" || url.pathname === "/assets/certificates/manifest.json") {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      const network = fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(RUNTIME_CACHE).then(cache => cache.put(request, copy)).catch(() => {});
        }
        return response;
      }).catch(() => null);
      if (cached) {
        event.waitUntil(network.then(() => undefined));
        return cached;
      }
      return (await network) || new Response("", { status: 504 });
    })());
  }
});