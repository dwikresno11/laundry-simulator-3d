/*
 * Service worker Juragan Laundry.
 * - Halaman utama: jaringan dulu, salinan cache bila luring.
 * - Berkas build (assets/) dan gambar (aset/): cache dulu, unduh bila belum ada.
 * - Jalur /api/ tidak pernah di-cache supaya progres dan papan peringkat selalu baru.
 * - Notifikasi yang dikirim halaman saat tersembunyi ditampilkan di sini; ketukan membuka game.
 */
const VERSI = 'juragan-v1';
const DASAR = new URL('./', self.location).pathname;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll([DASAR, `${DASAR}aset/logo.webp`, `${DASAR}aset/ikon-192.png`])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((kunci) => Promise.all(kunci.filter((k) => k !== VERSI).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(DASAR) || url.pathname.startsWith(`${DASAR}api/`)) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => {
          const salin = r.clone();
          caches.open(VERSI).then((c) => c.put(DASAR, salin));
          return r;
        })
        .catch(() => caches.match(DASAR)),
    );
    return;
  }
  if (url.pathname.includes('/assets/') || url.pathname.includes('/aset/')) {
    e.respondWith(
      caches.match(req).then((ada) => ada || fetch(req).then((r) => {
        if (r.ok) {
          const salin = r.clone();
          caches.open(VERSI).then((c) => c.put(req, salin));
        }
        return r;
      })),
    );
  }
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((daftar) => {
      const ada = daftar.find((c) => c.url.includes(DASAR));
      return ada ? ada.focus() : self.clients.openWindow(DASAR);
    }),
  );
});
