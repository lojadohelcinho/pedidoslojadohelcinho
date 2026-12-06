// Service worker do painel administrativo (Loja do Helcinho)
// Estratégia: rede primeiro (sempre a versão mais nova); se estiver sem internet, usa a cópia guardada.
// Nunca guarda chamadas ao Supabase (dados sempre atuais).
const VERSAO = 'helcinho-admin-v23';
const ARQUIVOS = [
  'admin.html',
  'admin.webmanifest',
  'logo-192.png',
  'logo-512.png',
  'logo-maskable-512.png',
  'logohelcinho.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSAO)
      .then((cache) => Promise.all(ARQUIVOS.map((a) => cache.add(a).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((c) => c !== VERSAO).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // Supabase, CDNs e fontes: direto da rede
  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.ok && ARQUIVOS.some((a) => url.pathname.endsWith('/' + a))) {
          const copia = resp.clone();
          caches.open(VERSAO).then((c) => c.put(req, copia));
        }
        return resp;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('admin.html')))
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
      for (const c of lista) { if ('focus' in c) return c.focus(); }
      return self.clients.openWindow('admin.html');
    })
  );
});
