// Service worker de Aforos AURPA: permite instalar la app y abrirla sin señal.
// - Todo se pide primero a la red, así cada cambio publicado llega de inmediato;
//   la copia guardada solo se usa cuando no hay señal (por ejemplo, en campo).
// - Nunca se guardan las respuestas del Drive (Apps Script) ni de otros sitios: esas siempre van a la red.
const CACHE = "app-aurpa-v2";
const BASE = ["./", "./index.html", "./manifest.webmanifest", "./logo-aurpa.webp",
  "./iconos/icono-192.png", "./iconos/icono-512.png", "./iconos/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;   // Drive, mapas base y librerías: directo a la red
  const pagina = req.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
  const clave = pagina ? "./index.html" : url.pathname;   // sin «?v=…»: una sola copia por archivo
  // no-cache: siempre pregunta a GitHub si hay versión nueva (si no, el navegador puede mostrar la anterior hasta 10 minutos)
  e.respondWith(fetch(req, { cache: "no-cache" }).then((r) => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(clave, copia)); }
    return r;
  }).catch(() => caches.match(clave).then((enCache) => enCache || caches.match("./index.html"))));
});
