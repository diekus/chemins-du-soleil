const CACHE_NAME = 'chemins-du-soleil-v54';

const PRECACHE = [
  '/',
  '/index.html',
  '/offline.html',
  '/privacy.html',
  '/setup.html',
  '/reference.html',
  '/disclaimer.html',
  '/changelog.html',
  '/manifest.json',
  '/css/base.css',
  '/css/layout.css',
  '/css/components.css',
  '/css/foldable.css',
  '/fonts/nunito-latin.woff2',
  '/fonts/nunito-latin-ext.woff2',
  '/fonts/nunito-cyrillic.woff2',
  '/fonts/nunito-cyrillic-ext.woff2',
  '/fonts/nunito-vietnamese.woff2',
  '/images/logo.png',
  '/images/icon.png',
  '/images/icon-192.png',
  '/images/icon-maskable.png',
  '/src/app.js',
  '/src/blob-bg.js',
  '/src/graph.js',
  '/src/pathfinder.js',
  '/src/weather.js',
  '/src/conditions.js',
  '/src/geo.js',
  '/src/route-tracking.js',
  '/src/wake.js',
  '/src/format.js',
  '/src/countries.js',
  '/src/icons.js',
  '/src/i18n.js',
  '/src/theme.js',
  '/src/route-view.js',
  '/src/steps.js',
  '/src/altitude-profile.js',
  '/src/animate-height.js',
  '/src/leaflet-loader.js',
  '/src/compass.js',
  '/src/meetup.js',
  '/src/places.js',
  '/src/search-text.js',
  '/src/analytics.js',
  '/src/setup.js',
  '/src/disclaimer.js',
  '/src/changelog-page.js',
  '/src/release-notes.js',
  '/src/reference.js',
  '/src/reference-page.js',
  '/src/components/segmented-control.js',
  '/src/components/difficulty-selector.js',
  '/src/components/preference-selector.js',
  '/src/components/route-detail.js',
  '/src/components/station-input.js',
  '/src/components/tab-bar.js',
  '/src/components/location-gate.js',
  '/src/components/weather-hero.js',
  '/src/components/avalanche-banner.js',
  '/src/components/weather-caution-list.js',
  '/src/components/resort-conditions-list.js',
  '/src/components/settings-panel.js',
  '/src/components/swipe-panel.js',
  '/src/components/whats-new-card.js',
  '/data/network.json',
  '/data/resorts.json',
  '/data/places.json',
  '/data/changelog.json',
  '/locale/en.json',
  '/locale/fr.json',
  '/locale/es.json',
  '/locale/it.json',
  '/locale/nl.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // cache.addAll() lets the browser's own HTTP cache satisfy these
      // fetches, which can silently re-store an already-stale response into
      // the fresh CACHE_NAME bucket — bumping CACHE_NAME alone doesn't help
      // if the underlying fetch was never forced past that HTTP cache.
      // {cache:'reload'} forces a real network round-trip for every file.
      Promise.all(PRECACHE.map((url) => fetch(url, { cache: 'reload' }).then((res) => cache.put(url, res))))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Live-conditions data origins: always hit the network. Caching these here would
// let a stale response be served transparently and stamped as "current" by the
// app — the app's own localStorage cache already handles the offline case
// honestly (with a real "last updated" time), so the SW must stay out of the way.
const NETWORK_ONLY_ORIGINS = [
  'https://api.open-meteo.com',
  // Avalanche risk: our proxy in front of open-piste (workers/open-piste-proxy/).
  'https://open-piste-proxy.open-piste-proxy.workers.dev',
  // Anonymous usage counting (src/analytics.js): never cache the counter script or its hits.
  'https://gc.zgo.at',
  'https://chemins-soleil.goatcounter.com',
];

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  if (NETWORK_ONLY_ORIGINS.some(origin => event.request.url.startsWith(origin))) {
    event.respondWith(fetch(event.request));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => {
          if (event.request.mode === 'navigate') {
            return caches.match('/offline.html');
          }
        });
    })
  );
});
