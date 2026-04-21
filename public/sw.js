importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.4.1/workbox-sw.js');

if (workbox) {
  console.log('Workbox is loaded 🎉');
  
  workbox.precaching.precacheAndRoute([
    {
      url: '/',
      revision: '1'
    },
    {
      url: '/manifest.json',
      revision: '1'
    },
    {
      url: '/icon-192x192.png',
      revision: '1'
    },
    {
      url: '/icon-512x512.png',
      revision: '1'
    }
  ]);
  
  // 缓存 API 响应
  workbox.routing.registerRoute(
    ({ url }) => url.pathname.startsWith('/api/'),
    new workbox.strategies.NetworkFirst({
      cacheName: 'api-cache',
      plugins: [
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 50,
          maxAgeSeconds: 60 * 60 * 24, // 1 day
        }),
      ],
    })
  );
  
  // 缓存静态资源
  workbox.routing.registerRoute(
    ({ request }) => request.destination === 'script' || request.destination === 'style',
    new workbox.strategies.StaleWhileRevalidate({
      cacheName: 'static-resources',
    })
  );
} else {
  console.error('Workbox could not be loaded. Offline functionality will be limited.');
}