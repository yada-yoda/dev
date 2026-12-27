// PawPrints service worker: push notifications only.
// Deliberately has NO fetch handler and never touches the Cache API. PawPrints has had
// stale-page bugs, so this file must never serve, store or intercept a page or a request.

self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });

// iOS revokes the permission when a push shows nothing, so every path ends in showNotification.
self.addEventListener('push', e => {
  let n = null;
  try { n = (e.data.json() || {}).notification; } catch(err){ n = null; }
  if(!n || !n.title) n = { title:'PawPrints reminder' };
  const opts = { body: n.body || '', icon: 'icon-192.png', data: { url: n.navigate || '' } };
  if(n.tag) opts.tag = n.tag;
  e.waitUntil(self.registration.showNotification(n.title, opts));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const scope = self.registration.scope;
  const want = (e.notification.data && e.notification.data.url) || '';
  const url = want.startsWith(scope) ? want : scope; // never open anything outside PawPrints
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type:'window', includeUncontrolled:true });
    const open = wins.find(c => c.url.startsWith(scope));
    if(open){ try { await open.focus(); return; } catch(err){ /* fall through and open a window */ } }
    await self.clients.openWindow(url);
  })());
});
