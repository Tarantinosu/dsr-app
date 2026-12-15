/* DSR+ app shell: keeps the interface available when the network is unavailable. */
var CACHE_PREFIX = 'dsr-web:' + self.registration.scope + ':';
var CACHE_NAME = CACHE_PREFIX + 'v28-scoped-offline-cache';
var APP_SHELL = [
  './',
  './index.html',
  './dsr-local.js',
  './dsr-manual.js',
  './cloud-config.js',
  './dsr-cloud.js',
  './dsr-cloud-ui.js',
  './assets/supabase-2.118.0.js',
  './manifest.webmanifest',
  './assets/tailwind.css',
  './assets/lucide.min.js',
  './assets/xlsx.full.min.js',
  './assets/DSR_Offline.png'
];

var SHELL_URLS = new Set(APP_SHELL.map(function (path) {
  return new URL(path, self.registration.scope).href;
}));

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE_NAME).then(function (cache) {
    return cache.addAll(APP_SHELL);
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (name) {
      return name.indexOf(CACHE_PREFIX) === 0 && name !== CACHE_NAME;
    }).map(function (name) {
      return caches.delete(name);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  var requestUrl = new URL(request.url);
  if (request.method !== 'GET' || requestUrl.origin !== self.location.origin) return;
  var isNavigation = request.mode === 'navigate';
  var scope = new URL(self.registration.scope);
  var indexUrl = new URL('./index.html', scope);
  var isHome = isNavigation && (requestUrl.pathname === scope.pathname ||
    requestUrl.pathname === indexUrl.pathname);
  var cacheKey = isHome ? indexUrl.href : request.url;
  // Do not intercept or store unrelated pages, requests, or user data.
  if (!isHome && (isNavigation || !SHELL_URLS.has(cacheKey))) return;

  event.respondWith(fetch(request).then(function (response) {
    if (!response.ok || response.redirected) return response;
    var copy = response.clone();
    // Cache failures must not turn a successful network response into an error.
    return caches.open(CACHE_NAME).then(function (cache) {
      return cache.put(cacheKey, copy);
    }).catch(function () {}).then(function () { return response; });
  }, function () {
    return caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(cacheKey);
    }).then(function (cached) {
      return cached || Response.error();
    });
  }));
});
