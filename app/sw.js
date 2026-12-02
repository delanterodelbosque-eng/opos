// Service worker: la app funciona sin conexión. Interfaz: caché primero; datos: red primero.
const VERSION = "opos-v19";
const APP = ["./", "index.html", "css/app.css", "manifest.webmanifest", "icono.svg",
  ...["app", "ui", "util", "fsrs", "puntuacion", "maestria", "rpg", "misiones", "liga", "recordatorios", "estado", "sesion", "articulos", "vistas", "juego", "audio", "papel", "oposicion", "mazmorra", "escritos", "herramientas", "guardado", "mundo", "paisaje", "mundovista", "dominio", "progresion", "progresovista", "consejos", "tutorial", "clases"].map((m) => `js/${m}.js`)];

self.addEventListener("install", (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(APP)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.includes("/datos")) {
    e.respondWith(fetch(e.request).then((r) => { const copia = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copia)); return r; })
      .catch(() => caches.match(e.request)));
  } else {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
  }
});
self.addEventListener("notificationclick", (e) => { e.notification.close(); e.waitUntil(self.clients.openWindow("./#/inicio")); });
