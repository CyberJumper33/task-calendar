const scope = new URL(self.registration.scope);
const appPage = new URL('index.html', scope);
const cacheName = 'task-calendar-offline:' + scope.href;

self.addEventListener('install', event => {
  event.waitUntil(installCalendar());
});

async function installCalendar() {
  const cache = await caches.open(cacheName);
  await cache.add(new Request(appPage, {cache: 'reload'}));
  await self.skipWaiting();
}

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  const isCalendarPage = url.origin === scope.origin &&
    (url.pathname === scope.pathname || url.pathname === appPage.pathname);
  if (request.mode === 'navigate' && request.method === 'GET' && isCalendarPage) {
    event.respondWith(openCalendar(request));
  }
});

async function openCalendar(request) {
  let response;
  try {
    response = await fetch(request);
  } catch {
    return await caches.match(appPage, {cacheName}) ?? Response.error();
  }

  if (response.ok) {
    // Keep the offline copy fresh whenever the online page loads successfully.
    try {
      const cache = await caches.open(cacheName);
      await cache.put(appPage, response.clone());
    } catch (error) {
      console.warn('Task Calendar could not refresh its offline copy.', error);
    }
    return response;
  }

  return await caches.match(appPage, {cacheName}) ?? response;
}
