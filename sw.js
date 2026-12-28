const CACHE = "mmb-shell-v6";
const SHELL = [
  "./", "./index.html", "./css/home.css", "./css/style.css", "./css/responsive.css",
  "./css/workbench.css", "./js/app.js", "./js/language.js", "./js/home-catalog.js",
  "./js/navigation.js", "./js/workbench.js", "./js/ai-client.js",
  "./js/advanced-studio.js", "./js/repair.js", "./js/converter-engine.js", "./js/account-feedback.js", "./pages/workbench.html", "./app.webmanifest", "./icon.svg"
];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => {
    if (response.ok) { const copy = response.clone(); caches.open(CACHE).then((cache) => cache.put(request, copy)); }
    return response;
  }).catch(() => caches.match("./index.html"))));
});
