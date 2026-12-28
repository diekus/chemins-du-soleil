import { loadGraph } from './graph.js';
import { findRoutes } from './pathfinder.js';
import { fetchWeather, weatherIconKey, deriveCautions } from './weather.js';
import { fetchOpenPiste, readAvalanche, conditionsRefreshDue } from './conditions.js';
import { nearestResort, VICINITY_KM, isInPortesDuSoleil } from './geo.js';
import { buildMeetUrl, parseMeetParams, findMeetupRoutes } from './meetup.js';
import { createRouteTracker } from './route-tracking.js';
import { onWake } from './wake.js';
import { relativeTime } from './format.js';
import { FLAGS } from './countries.js';
import { ICONS, WEATHER_ICONS } from './icons.js';
import { animateHeightChange } from './animate-height.js';
import { initLocale, t, getLocale } from './i18n.js';
import { trackView, trackEvent } from './analytics.js';
import { placeSearchItems } from './places.js';
import { loadReleaseNotes, whatsNewState, getSeenId, markSeen, hasPriorUse } from './release-notes.js';
import './components/station-input.js';
import './components/difficulty-selector.js';
import './components/preference-selector.js';
import './components/route-detail.js';
import './components/tab-bar.js';
import './components/location-gate.js';
import './components/weather-hero.js';
import './components/avalanche-banner.js';
import './components/weather-caution-list.js';
import './components/resort-conditions-list.js';
import './components/settings-panel.js';
import './components/swipe-panel.js';
import './components/whats-new-card.js';

await initLocale();

// Whether this device used the app before this load. Taken synchronously,
// before any fetch below can write this visit's own cds: caches (weather,
// conditions), so a brand-new user is never mistaken for a returning one.
// See "What's new" further down.
const PRIOR_USE = hasPriorUse();

// Sharing your own location is Web Share API only (no clipboard fallback).
// Receiving a shared link doesn't need it, so that works everywhere.
const CAN_SHARE_LOCATION = typeof navigator.share === 'function'
  && (navigator.canShare?.({ url: location.href }) ?? true);

// ── Static text: plain HTML nodes have no component of their own to
// re-render themselves, so app.js owns translating them, both now and on
// every locale change (see the 'localechange' listener at the bottom).
function applyStaticTranslations() {
  document.title = t('app.title');
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.getElementById('lbl-start').textContent = t('home.fromLabel');
  document.getElementById('lbl-dest').textContent  = t('home.toLabel');
  swapBtn.setAttribute('aria-label', t('home.swapStations'));
  document.getElementById('lbl-diff').textContent  = t('home.maxDifficultyLabel');
  document.getElementById('lbl-pref').textContent  = t('home.preferredDifficultyLabel');
  updateSubmitLabel();
  startEl.placeholder = t('home.startPlaceholder');
  destEl.placeholder  = t('home.destPlaceholder');
  renderIncomingMeet();
}

const form       = document.querySelector('.search-form');
const startEl    = document.querySelector('station-input[name="start"]');
const destEl     = document.querySelector('station-input[name="destination"]');
const diffEl     = document.querySelector('difficulty-selector');
const prefEl     = document.querySelector('preference-selector');
// Preferring a colour harder than the maximum does nothing, so the preference
// control disables those (and falls back to Any when the maximum drops below it).
prefEl.max = diffEl.value;
diffEl.addEventListener('change', () => { prefEl.max = diffEl.value; });
const errorEl    = document.querySelector('.form-error');
const swapBtn    = document.querySelector('.route-swap');
swapBtn.innerHTML = ICONS.swap;
swapBtn.addEventListener('click', () => {
  const start = startEl.selection;
  startEl.selection = destEl.selection;
  destEl.selection  = start;
});
// The label sits above the input inside the same box: a tap anywhere on that
// half of the box goes to its input, as a <label for> would.
document.querySelectorAll('.route-end').forEach(end => {
  end.addEventListener('click', e => {
    if (!e.target.closest('station-input')) end.querySelector('.si-input')?.focus();
  });
});
const gateEl     = document.querySelector('location-gate');
const heroEl     = document.querySelector('weather-hero');
const alertsAvalancheEl = document.querySelector('#view-alerts avalanche-banner');
const alertsContentEl   = document.querySelector('.alerts-content');
const alertsEmptyEl     = document.querySelector('.alerts-empty');
const cautionListEl     = document.querySelector('weather-caution-list');
const cautionsContentEl = document.querySelector('.cautions-content');
const cautionsEmptyEl   = document.querySelector('.cautions-empty');
const headerEl          = document.querySelector('.app-header');
const headerTempIconEl  = document.querySelector('.header-temp-icon');
const headerTempValueEl = document.querySelector('.header-temp-value');
const resortsOverviewEl = document.querySelector('resort-conditions-list');
const detailEl          = document.querySelector('route-detail');
const modePanelEl       = document.querySelector('#search-mode');
const meetIncomingEl    = document.querySelector('.meet-incoming');
const meetShareBtn      = document.querySelector('.meet-share-btn');
const meetShareStatusEl = document.querySelector('.meet-share-status');
document.querySelectorAll('.meet-icon').forEach(el => { el.innerHTML = ICONS.pin; });
document.querySelector('.meet-share').hidden = !CAN_SHARE_LOCATION;

// Declared here rather than beside the functions that use it further down:
// showView() stops it synchronously from the very first render() call in the
// tab-navigation section below, so this must exist before that point.
const routeTracker = createRouteTracker({
  geolocation: navigator.geolocation,
  onProgress:  progress => { detailEl.progress = progress; },
  isVisible:   () => document.visibilityState === 'visible',
});
// Same reason: render() hands an opened "#meet?..." link to receiveMeet().
let incomingMeet = null; // { lat, lon, time, inArea: boolean|null } — see "Meet up" below

// ── Resort resolution (geolocation / manual pick) ───────────────────────────

const RESORT_STORAGE_KEY = 'cds:selected-resort';

let resolveResortsReady;
const resortsReady = new Promise(resolve => { resolveResortsReady = resolve; });

async function initLocation() {
  const res     = await fetch('data/resorts.json');
  const { resorts } = await res.json();
  gateEl.resorts = resorts;
  resolveResortsReady(resorts);
  loadAlertsOverview(resorts);

  // Silently re-check geolocation on every load (independent of how the
  // resort was resolved) and let the card know whether the device is
  // actually nearby — it stays visible either way (the user may have picked
  // a resort deliberately) but shows a note when it isn't.
  heroEl.hidden = true;
  checkVicinity(resorts).then(inVicinity => {
    heroEl.inVicinity = inVicinity;
    updateHeaderTemp();
  });

  const savedSlug = localStorage.getItem(RESORT_STORAGE_KEY);
  const saved     = savedSlug && resorts.find(r => r.slug === savedSlug);
  if (saved) {
    onResortResolved(saved, false);
  } else {
    gateEl.hidden = false;
  }
}

/** Resolves true if the browser's current position is within VICINITY_KM of any resort. */
function checkVicinity(resorts) {
  return new Promise(resolve => {
    if (!('geolocation' in navigator)) { resolve(false); return; }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const nearest = nearestResort(pos.coords.latitude, pos.coords.longitude, resorts);
        resolve(nearest != null && nearest.km <= VICINITY_KM);
      },
      () => resolve(false),
      { timeout: 10000, maximumAge: 300000 },
    );
  });
}

gateEl.addEventListener('resolved', e => {
  localStorage.setItem(RESORT_STORAGE_KEY, e.detail.resort.slug);
  onResortResolved(e.detail.resort, e.detail.live);
});

heroEl.addEventListener('change-resort', () => {
  localStorage.removeItem(RESORT_STORAGE_KEY);
  selected = null;
  gateEl.reopen();
});

function onResortResolved(resort, live) {
  gateEl.hidden = true;
  heroEl.hidden = false;
  // Reset to loading state while fresh conditions are fetched.
  heroEl.data             = undefined;
  heroEl.avalanche        = undefined;
  loadConditions(resort, live);
}

// { resort, live, attemptedAt } of the last conditions load, or null while no
// resort is selected. Lets onWake() below refresh readings that have aged.
let selected = null;

function loadConditions(resort, live) {
  selected = { resort, live, attemptedAt: Date.now() };
  loadWeather(resort, live);
  loadAvalanche(resort);
}

// ── Weather ──────────────────────────────────────────────────────────────────

const WEATHER_CACHE_PREFIX = 'cds:weather:';

async function loadWeather(resort, live) {
  const cacheKey = WEATHER_CACHE_PREFIX + resort.slug;
  try {
    const weather = await fetchWeather(resort.lat, resort.lon);
    const payload = { ...weather, updatedAt: Date.now() };
    localStorage.setItem(cacheKey, JSON.stringify(payload));
    setHeroData(resort, live, payload);
  } catch (err) {
    console.error('Weather fetch failed, falling back to cached reading:', err);
    const cached = localStorage.getItem(cacheKey);
    setHeroData(resort, live, cached ? JSON.parse(cached) : null);
  }
}

function setHeroData(resort, live, weather) {
  if (!weather) {
    heroEl.data = null;
    headerTempIconEl.innerHTML  = '';
    headerTempValueEl.textContent = '';
    return;
  }
  heroEl.data = {
    resortName: resort.name,
    country:    resort.country,
    elevation:  resort.elevation,
    live,
    ...weather,
  };
  headerTempIconEl.innerHTML    = WEATHER_ICONS[weatherIconKey(weather.weatherCode, weather.isDay)];
  headerTempValueEl.textContent = `${Math.round(weather.temp)}°C`;
}

// ── Avalanche risk ───────────────────────────────────────────────────────────

const CONDITIONS_CACHE_PREFIX = 'cds:conditions:';

async function loadAvalanche(resort) {
  const cacheKey = CONDITIONS_CACHE_PREFIX + resort.slug;
  try {
    const openPiste = await fetchOpenPiste(resort.slug);
    const read    = readAvalanche(openPiste);
    const payload = { ...read, updatedAt: Date.now() };
    localStorage.setItem(cacheKey, JSON.stringify(payload));
    applyConditions(payload);
  } catch (err) {
    console.error('open-piste fetch failed:', err);
    const cached = localStorage.getItem(cacheKey);
    applyConditions(cached ? JSON.parse(cached) : { avalanche: null, updatedAt: null });
  }
}

function applyConditions({ avalanche, updatedAt }) {
  heroEl.avalanche = avalanche ? { ...avalanche, updatedAt } : null;
}

// ── Alerts overview (avalanche risk + weather cautions, all PdS resorts) ────
// Runs once resorts.json is loaded, independent of which resort (if any) the
// user has resolved — you can be skiing in one resort and want to know about
// elevated risk or rough weather in a neighbouring one you might cross into.
// Avalanche risk is live only where open-piste has a matching resort record;
// everywhere else it's excluded rather than guessed — see data/resorts.json
// _meta. Weather cautions (deriveCautions() in weather.js) are threshold
// nudges computed from the same live Open-Meteo reading shown elsewhere in
// the app — not an official weather-service alert (Open-Meteo doesn't have
// one), so they're kept visually and textually distinct from the avalanche
// banner above.

const ALERT_RISK_THRESHOLD = 2;
const ALERTS_CACHE_KEY = 'cds:alerts-overview';

async function loadAlertsOverview(resorts) {
  alertsAvalancheEl.data = undefined;
  cautionListEl.cautions = undefined;

  try {
    const results = await Promise.all(resorts.map(loadResortAlertData));

    const avalanche = results
      .filter(r => r.avalanche && r.avalanche.level >= ALERT_RISK_THRESHOLD)
      .sort((a, b) => b.avalanche.level - a.avalanche.level)
      .map(r => ({ ...r.avalanche, slug: r.slug, name: r.name, country: r.country }));

    const cautions = results
      .filter(r => r.cautions.length > 0)
      .map(r => ({ slug: r.slug, name: r.name, country: r.country, cautions: r.cautions }));

    localStorage.setItem(ALERTS_CACHE_KEY, JSON.stringify({ avalanche, cautions }));
    applyAlertsOverview(avalanche, cautions);
  } catch (err) {
    console.error('Alerts overview fetch failed:', err);
    const cached = JSON.parse(localStorage.getItem(ALERTS_CACHE_KEY) || 'null');
    applyAlertsOverview(cached?.avalanche ?? null, cached?.cautions ?? null);
  }
}

async function loadResortAlertData(resort) {
  const [weather, openPiste] = await Promise.all([
    fetchWeather(resort.lat, resort.lon).catch(() => null),
    fetchOpenPiste(resort.slug).catch(() => ({})),
  ]);
  const { avalanche } = readAvalanche(openPiste);
  return {
    slug:      resort.slug,
    name:      resort.name,
    country:   resort.country,
    avalanche: avalanche ? { ...avalanche, updatedAt: Date.now() } : null,
    cautions:  deriveCautions(weather),
  };
}

function applyAlertsOverview(avalanche, cautions) {
  alertsAvalancheEl.data = avalanche;
  cautionListEl.cautions = cautions;

  const hasAvalanche = !!avalanche && avalanche.length > 0;
  const hasCautions  = !!cautions && cautions.length > 0;
  alertsContentEl.hidden   = !hasAvalanche;
  alertsEmptyEl.hidden     = hasAvalanche;
  cautionsContentEl.hidden = !hasCautions;
  cautionsEmptyEl.hidden   = hasCautions;
  setAlertsAvailable(hasAvalanche || hasCautions);
}

/**
 * Show or remove the Alerts tab from the bottom nav. If it's being removed
 * while the user is currently looking at it, navigate back to Home rather
 * than leaving an orphaned view with no active tab.
 */
function setAlertsAvailable(available) {
  tabBar.alertsAvailable = available;
  if (!available && !views.alerts.hidden) {
    location.hash = 'home';
  }
}

// ── Resorts overview (all Portes du Soleil resorts) ─────────────────────────
// Weather is always live (Open-Meteo covers any coordinate). Avalanche risk is
// live only where open-piste has a matching resort record; everywhere else it
// reports as unavailable rather than guessing — see data/resorts.json _meta.

const RESORTS_OVERVIEW_CACHE_KEY = 'cds:resorts-overview';
let resortsOverviewStarted = false;

async function loadResortsOverview() {
  if (resortsOverviewStarted) return;
  resortsOverviewStarted = true;

  resortsOverviewEl.resorts = undefined;
  const resorts = await resortsReady;

  try {
    const results = await Promise.all(resorts.map(loadResortSummary));
    resortsOverviewEl.resorts = results;
    localStorage.setItem(RESORTS_OVERVIEW_CACHE_KEY, JSON.stringify(results));
  } catch (err) {
    console.error('Resort overview fetch failed:', err);
    const cached = localStorage.getItem(RESORTS_OVERVIEW_CACHE_KEY);
    resortsOverviewEl.resorts = cached ? JSON.parse(cached) : null;
  }
}

async function loadResortSummary(resort) {
  const [weather, openPiste] = await Promise.all([
    fetchWeather(resort.lat, resort.lon).catch(() => null),
    fetchOpenPiste(resort.slug).catch(() => ({})),
  ]);
  const { avalanche } = readAvalanche(openPiste);
  return {
    slug:      resort.slug,
    name:      resort.name,
    country:   resort.country,
    elevation: resort.elevation,
    weather,
    avalanche,
  };
}

// ── Header scroll behaviour ─────────────────────────────────────────────────
// The header shrinks once the page has scrolled at all, and shows the current
// temperature once the weather hero card has scrolled out of view — so the
// reading stays visible while browsing route results further down the page.

// Two thresholds, not one: toggling --compact changes the header's own height
// (padding/logo size), which shifts scrollY right at the boundary and can
// flip a single threshold back and forth every frame. A dead zone between
// "become compact" and "expand again" prevents that feedback loop.
const HEADER_COMPACT_ON  = 40; // px — scroll past this to become compact
const HEADER_COMPACT_OFF = 10; // px — scroll back below this to expand again

function updateHeaderCompact() {
  const y = window.scrollY;
  if (y > HEADER_COMPACT_ON) {
    headerEl.classList.add('app-header--compact');
  } else if (y < HEADER_COMPACT_OFF) {
    headerEl.classList.remove('app-header--compact');
  }
  // Between the two thresholds: leave the current state alone.
}
window.addEventListener('scroll', updateHeaderCompact, { passive: true });

let heroOutOfView = false;

function updateHeaderTemp() {
  headerEl.classList.toggle('app-header--show-temp', heroOutOfView && !views.home.hidden && !heroEl.hidden);
}

const heroObserver = new IntersectionObserver(([entry]) => {
  heroOutOfView = !entry.isIntersecting;
  updateHeaderTemp();
}, { threshold: 0 });
heroObserver.observe(heroEl);

// ── Tab navigation ───────────────────────────────────────────────────────────

const tabBar = document.querySelector('tab-bar');
const views  = {
  home:        document.getElementById('view-home'),
  resorts:     document.getElementById('view-resorts'),
  alerts:      document.getElementById('view-alerts'),
  settings:    document.getElementById('view-settings'),
  routes:      document.getElementById('view-routes'),
};
const routesEmptyEl = document.querySelector('.routes-empty');

// ── Last search, remembered for the Routes tab ──────────────────────────────
// The query string of the last route link shown (from, to, max, pref, i, and
// mlat/mlon for Meet up). Routes are always found again from it, never cached,
// so a changed network can't show an outdated route.
const LAST_ROUTE_KEY = 'cds:last-route';

function rememberRoute(params) {
  try { localStorage.setItem(LAST_ROUTE_KEY, params.toString()); } catch { /* storage unavailable */ }
}

/** The remembered search's params, or null when there is none or it's unusable. */
function rememberedRoute() {
  try {
    const raw = localStorage.getItem(LAST_ROUTE_KEY);
    if (!raw) return null;
    const params = new URLSearchParams(raw);
    return params.get('from') && params.get('to') && params.get('max') ? params : null;
  } catch {
    return null;
  }
}
// Hidden until conditions data actually confirms there's something to alert about.
tabBar.alertsAvailable = false;

// The Routes tab shows one search's routes, addressed as
// "#route?from=..&to=..&max=..&pref=..&i=.." so it can be shared and reopened,
// including on a fresh load once the graph has finished loading below. A bare
// "#routes" (the tab bar's button) stands for the last search remembered.
function parseHash() {
  const raw = location.hash.slice(1);
  if (raw.startsWith('route?')) {
    return { view: 'routes', params: new URLSearchParams(raw.slice('route?'.length)) };
  }
  if (raw === 'routes') return { view: 'routes', params: rememberedRoute() };
  // A shared location ("Meet up") opens on Home, with the meet page showing.
  if (raw.startsWith('meet?')) {
    return { view: 'home', params: null, meet: parseMeetParams(new URLSearchParams(raw.slice('meet?'.length))) };
  }
  return { view: views[raw] ? raw : 'home', params: null };
}

function showView(view, params) {
  // Each view is conceptually its own "page" (most visible on route-detail's
  // full-bleed map hero, whose back/zoom/compass controls sit right at the
  // top) — without this, navigating here mid-scroll (e.g. after focusing the
  // destination input scrolled the page down) leaves those controls stranded
  // off-screen above the viewport, exactly like a real page nav resetting scroll.
  window.scrollTo(0, 0);

  for (const [name, el] of Object.entries(views)) el.hidden = name !== view;
  tabBar.active = view;
  // Live tracking only runs while a route is on screen (see showRoutes).
  if (view !== 'routes') routeTracker.stop();
  updateHeaderTemp();
  if (view === 'resorts') loadResortsOverview();
  if (view === 'routes')  showRoutes(params);
}

// Last hash reported to analytics, so a re-render of the same view (e.g. on
// a locale change) isn't counted as a second visit.
let lastTrackedHash = null;

function render() {
  const { view, params, meet } = parseHash();
  showView(view, params);
  if (meet) receiveMeet(meet);

  // "" and "#home" (or an unknown hash) are the same Home view.
  const trackedHash = view === 'home' && !meet ? '#home' : location.hash;
  if (trackedHash !== lastTrackedHash) {
    lastTrackedHash = trackedHash;
    // Fixed paths only: never the route/meet query strings (meet links carry coordinates).
    const path = meet ? '/meet' : view === 'routes' && params ? '/route' : view === 'home' ? '/' : `/${view}`;
    trackView(path, meet ? 'Meet up link' : view);
  }
}

let graph;
let nodeMap;

let resolveGraphReady;
const graphReady = new Promise(resolve => { resolveGraphReady = resolve; });

tabBar.addEventListener('change', e => {
  // Tapping the tab you're already on does nothing (no map reset on Routes).
  if (parseHash().view === e.detail.view) return;
  location.hash = e.detail.view;
});
window.addEventListener('hashchange', render);
render();

// The search currently on the Routes tab: its link params and routes found.
let shownSearch = null;

async function showRoutes(params) {
  routesEmptyEl.hidden = !!params;
  detailEl.hidden      = !params;
  if (!params) { shownSearch = null; routeTracker.stop(); return; }

  // The tab bar's "#routes" stands for the remembered search: show its full
  // link instead, so sharing from here shares this route.
  if (location.hash.slice(1) === 'routes') history.replaceState(null, '', `#route?${params}`);

  detailEl.routes = undefined; // loading state while the graph/routes resolve
  await graphReady;

  const startId    = params.get('from');
  const endId      = params.get('to');
  const difficulty = params.get('max');
  const preference = params.get('pref') || null;
  const index      = Number(params.get('i')) || 0;

  // A link (or remembered search) naming a station no longer in the network
  // is a broken link, not "no route at this difficulty".
  const known  = nodeMap.has(startId) && nodeMap.has(endId);
  const routes = known ? findRoutes(graph, startId, endId, difficulty, 3, preference) : null;

  // Present on routes found via "Meet up": the shared position itself, which
  // the route's last node only approximates.
  const meetLat = Number(params.get('mlat'));
  const meetLon = Number(params.get('mlon'));
  detailEl.meetPoint = params.has('mlat') && Number.isFinite(meetLat) && Number.isFinite(meetLon)
    ? { lat: meetLat, lon: meetLon }
    : null;

  detailEl.nodes            = nodeMap;
  detailEl.search           = { from: startId, to: endId, max: difficulty };
  detailEl.preferDifficulty = preference;
  detailEl.index            = routes && index < routes.length ? index : 0;
  detailEl.routes           = routes;

  shownSearch = { params, routes };
  if (known) rememberRoute(params);
  trackRoute(routes?.[detailEl.index]);
}

/** (Re)starts live tracking along `route`, or stops it when there's none. */
function trackRoute(route) {
  routeTracker.stop();
  if (!route) return;
  const points = route.path
    .map(id => nodeMap.get(id))
    .filter(n => n && typeof n.lat === 'number' && typeof n.lon === 'number')
    .map(n => ({ lat: n.lat, lon: n.lon }));
  if (points.length >= 2) routeTracker.start(points);
}

// Switching route tabs updates the link in place (no history entry per tab:
// Back leaves the Routes tab) and the remembered search.
detailEl.addEventListener('routechange', e => {
  if (!shownSearch?.routes) return;
  const i = e.detail.index;
  shownSearch.params.set('i', String(i));
  history.replaceState(null, '', `#route?${shownSearch.params}`);
  rememberRoute(shownSearch.params);
  detailEl.index = i;
  trackRoute(shownSearch.routes[i]);
});

// ── Waking up ───────────────────────────────────────────────────────────────
// Locking the phone suspends the page, GPS included, and web apps can't track
// in the background, so everything live catches up when the page is shown again.
// Route tracking only runs while a route's page is open (started in
// showRoutes above, stopped in showView); resume() is a no-op otherwise.
// The Alerts overview is deliberately not refreshed: it reads a failed request
// as "no data", so waking with no signal would clear real warnings.

onWake(() => {
  routeTracker.resume();
  if (selected && conditionsRefreshDue(selected.attemptedAt, Date.now())) {
    loadConditions(selected.resort, selected.live);
  }
});

// ── Bootstrap ────────────────────────────────────────────────────────────────

async function init() {
  // Places (après-ski spots) are optional: if they fail to load, search still
  // offers every lift and village.
  const placesReq = fetch('data/places.json')
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null);
  const res     = await fetch('data/network.json');
  const network = await res.json();

  graph   = loadGraph(network);
  nodeMap = new Map(network.nodes.map(n => [n.id, n]));

  // Junction nodes are routing-internal; only lifts and villages appear in search,
  // plus places, each routed to the lift station it's next to (see places.js).
  const places   = (await placesReq)?.places ?? [];
  const stations = network.nodes
    .filter(nd => nd.station_type !== 'junction')
    .map(({ id, name, country }) => ({ key: id, nodeId: id, name, country }))
    .concat(placeSearchItems(places, nodeMap));
  startEl.stations = stations;
  destEl.stations  = stations;

  resolveGraphReady();
}

// ── Search ───────────────────────────────────────────────────────────────────

/** Shows a search's routes on the Routes tab, starting with the first. */
function openRoutes({ startId, endId, difficulty, preference, meet = null }) {
  const params = new URLSearchParams({ from: startId, to: endId, max: difficulty, i: '0' });
  if (preference) params.set('pref', preference);
  if (meet) {
    params.set('mlat', String(meet.lat));
    params.set('mlon', String(meet.lon));
  }
  location.hash = `route?${params}`;
}

form.addEventListener('submit', e => {
  e.preventDefault();
  errorEl.classList.remove('visible');

  if (modePanelEl.page === 'meet') { findMeetRoute(); return; }

  const startId    = startEl.value;
  const endId      = destEl.value;
  const start      = startEl.selection;
  const end        = destEl.selection;
  const difficulty = diffEl.value;
  const preference = prefEl.value || null;

  if (!startId || !endId) {
    showError(t('app.errorMissingStations'));
    return;
  }
  if (startId === endId) {
    // A place stands in for a lift station, so two different-looking choices
    // (two bars at one gondola, or a bar and its own lift) can be the same spot.
    showError(start.place || end.place
      ? t('place.sameStation', { a: start.name, b: end.name, lift: nodeMap.get(startId)?.name ?? '' })
      : t('app.errorSameStation'));
    return;
  }

  // Counted here, where it's known that the user searched; the Routes tab
  // finds the routes again from the link.
  const found = findRoutes(graph, startId, endId, difficulty, 3, preference).length > 0;
  trackEvent(found ? 'search-route' : 'search-route-none',
    `${selectionLabel(start)} → ${selectionLabel(end)}`);

  openRoutes({ startId, endId, difficulty, preference });
});

/** Shows a message under the form; `info` styles it as a neutral notice rather than an error. */
function showError(msg, { info = false } = {}) {
  errorEl.textContent = msg;
  errorEl.classList.toggle('form-error--info', info);
  errorEl.classList.add('visible');
}

function stationLabel(id) {
  const node = nodeMap.get(id);
  if (!node) return '';
  return `${FLAGS[node.country] ?? ''} ${node.name}`.trim();
}

/** Label for a search option: a place by its own name, anything else by its node. */
function selectionLabel(item) {
  if (!item?.place) return stationLabel(item?.nodeId);
  return `${FLAGS[item.country] ?? ''} ${item.name}`.trim();
}

// ── Meet up (location sharing) ──────────────────────────────────────────────
// The alternative to From → To on the search form's second swipe page. One
// person shares a "#meet?lat=..&lon=..&t=.." link to their position (see
// meetup.js — there's no server, the position lives only in the link); the
// other opens it and gets a route from the lift nearest them to that spot.
// Both ends must be inside Portes du Soleil (isInPortesDuSoleil in geo.js).

function getPosition() {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) { reject(Object.assign(new Error('unsupported'), { code: 1 })); return; }
    navigator.geolocation.getCurrentPosition(resolve, reject,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  });
}

/** Translated message for a failed getPosition(). */
function positionErrorText(err) {
  return err?.code === 1 ? t('meet.locationDenied') : t('meet.locationUnavailable');
}

function setSearchMode(page) {
  form.dataset.mode = page;
  updateSubmitLabel();
  errorEl.classList.remove('visible');
}

function updateSubmitLabel() {
  // Scoped to the search form — <location-gate>'s own "Use my location"
  // button shares the .btn-find class for visual styling only.
  form.querySelector('.btn-find').textContent =
    form.dataset.mode === 'meet' ? t('meet.findRoute') : t('home.findRoute');
}

modePanelEl.addEventListener('swipechange', e => setSearchMode(e.detail.page));
setSearchMode(modePanelEl.page);

async function receiveMeet(meet) {
  if (incomingMeet && incomingMeet.lat === meet.lat && incomingMeet.lon === meet.lon
      && incomingMeet.time === meet.time) return; // same link re-rendered (e.g. locale change)

  incomingMeet = { ...meet, inArea: null };
  renderIncomingMeet(); // first, so the page exists before switching to it
  modePanelEl.page = 'meet';
  setSearchMode('meet');

  await graphReady;
  if (incomingMeet?.lat !== meet.lat || incomingMeet?.lon !== meet.lon) return;
  incomingMeet.inArea = isInPortesDuSoleil(meet.lat, meet.lon, [...nodeMap.values()]);
  renderIncomingMeet();
}

function renderIncomingMeet() {
  // Without Web Share there's nothing on the Meet up page except a received
  // location — so the page (and the Route/Meet up switcher) only exists then.
  if (!CAN_SHARE_LOCATION) modePanelEl.setPageHidden('meet', !incomingMeet);
  form.toggleAttribute('data-has-incoming', !!incomingMeet && incomingMeet.inArea !== false);
  meetIncomingEl.hidden = !incomingMeet;
  if (!incomingMeet) return;

  meetIncomingEl.querySelector('.meet-incoming-meta').textContent =
    incomingMeet.time ? t('meet.incomingShared', { time: relativeTime(incomingMeet.time) }) : '';
  meetIncomingEl.querySelector('.meet-incoming-hint').textContent =
    incomingMeet.inArea === false ? t('meet.incomingOutside') : t('meet.incomingHint');
  meetIncomingEl.classList.toggle('meet-incoming--invalid', incomingMeet.inArea === false);
}

meetIncomingEl.querySelector('.meet-dismiss').addEventListener('click', () => {
  animateHeightChange(modePanelEl, () => {
    incomingMeet = null;
    renderIncomingMeet();
  });
  if (location.hash.startsWith('#meet?')) history.replaceState(null, '', '#home');
  setSearchMode(modePanelEl.page);
  (CAN_SHARE_LOCATION ? meetShareBtn : form.querySelector('station-input[name="start"] .si-input'))?.focus();
});

async function findMeetRoute() {
  if (!incomingMeet || incomingMeet.inArea === false) return;
  const target = { lat: incomingMeet.lat, lon: incomingMeet.lon };

  let pos;
  try {
    pos = await getPosition();
  } catch (err) {
    showError(positionErrorText(err));
    return;
  }
  await graphReady;

  const nodes = [...nodeMap.values()];
  const here  = { lat: pos.coords.latitude, lon: pos.coords.longitude };
  if (!isInPortesDuSoleil(here.lat, here.lon, nodes)) {
    showError(t('meet.outsideArea'));
    return;
  }

  const difficulty = diffEl.value;
  const preference = prefEl.value || null;
  const result = findMeetupRoutes(graph, nodes, here, target, difficulty, preference);

  if (result.status === 'already-there') { showError(t('meet.alreadyThere'), { info: true }); return; }
  if (result.status === 'at-start') {
    showError(t('meet.atStart', { name: stationLabel(result.startId) }), { info: true });
    return;
  }

  trackEvent(result.routes?.length ? 'search-meetup' : 'search-meetup-none');

  // No lift near enough to route between at all: nothing for the Routes tab.
  if (!result.startId || !result.endId) { showError(t('route.noRouteBody')); return; }
  openRoutes({ startId: result.startId, endId: result.endId, difficulty, preference, meet: target });
}

// A link prepared on an earlier tap whose share sheet couldn't open — see
// the NotAllowedError branch below.
let pendingMeetUrl = null;

async function shareMeetUrl(url) {
  await navigator.share({ title: t('meet.shareTitle'), text: t('meet.shareText'), url });
}

meetShareBtn.addEventListener('click', async () => {
  if (!CAN_SHARE_LOCATION) return;
  if (pendingMeetUrl) {
    const url = pendingMeetUrl;
    pendingMeetUrl = null;
    try {
      await shareMeetUrl(url);
      meetShareStatusEl.textContent = '';
      trackEvent('meet-share');
    } catch (err) {
      if (err?.name === 'AbortError') { meetShareStatusEl.textContent = ''; return; }
      console.error('Location share failed:', err);
      meetShareStatusEl.textContent = t('meet.shareFailed');
    }
    return;
  }

  meetShareStatusEl.textContent = t('meet.locating');
  meetShareBtn.disabled = true;
  try {
    let pos;
    try {
      pos = await getPosition();
    } catch (err) {
      meetShareStatusEl.textContent = positionErrorText(err);
      return;
    }
    await graphReady;
    const { latitude: lat, longitude: lon } = pos.coords;
    if (!isInPortesDuSoleil(lat, lon, [...nodeMap.values()])) {
      meetShareStatusEl.textContent = t('meet.outsideArea');
      return;
    }

    const url = buildMeetUrl(location.href, lat, lon);
    try {
      await shareMeetUrl(url);
      meetShareStatusEl.textContent = '';
      trackEvent('meet-share');
    } catch (err) {
      if (err?.name === 'AbortError') { meetShareStatusEl.textContent = ''; return; } // share sheet dismissed
      if (err?.name === 'NotAllowedError') {
        // A slow GPS fix can outlast the tap's user activation, which the
        // share sheet requires — keep the link and let a second tap send it.
        pendingMeetUrl = url;
        meetShareStatusEl.textContent = t('meet.tapAgain');
        return;
      }
      console.error('Location share failed:', err);
      meetShareStatusEl.textContent = t('meet.shareFailed');
    }
  } finally {
    meetShareBtn.disabled = false;
  }
});

// ── What's new (release notes card) ──────────────────────────────────────────
// Shows the latest release from data/changelog.json to returning users until
// they close it (or follow its Changelog link); first-time users are marked
// as having seen it. See src/release-notes.js. Never blocks route finding.

const whatsNewEl = document.querySelector('whats-new-card');

loadReleaseNotes()
  .then(releases => {
    const state = whatsNewState({ releases, seenId: getSeenId(), hasPriorUse: PRIOR_USE });
    if (state.markSeen) markSeen(state.markSeen);
    if (state.show) whatsNewEl.release = state.release;
  })
  .catch(err => console.warn('Release notes unavailable:', err));

whatsNewEl.addEventListener('dismiss', e => {
  markSeen(e.detail.id);
  // Focus is on the close button, which is about to disappear: move it to
  // the next thing on Home rather than letting it fall back to <body>.
  const next = nextFocusableAfter(whatsNewEl);
  whatsNewEl.release = null;
  next?.focus();
});

/** The first visible, focusable element after `el` in the Home tab. */
function nextFocusableAfter(el) {
  const candidates = el.closest('main').querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  );
  return [...candidates].find(c =>
    !el.contains(c)
    && (el.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING)
    && c.getClientRects().length > 0,
  );
}

// ── Locale ───────────────────────────────────────────────────────────────────

applyStaticTranslations();
window.addEventListener('localechange', () => {
  trackEvent(`language-${getLocale()}`);
  applyStaticTranslations();
  // Re-render the current view in the new language. <route-detail> does that
  // itself; finding its routes again would close its map panel and restart tracking.
  if (parseHash().view === 'routes') updateHeaderTemp();
  else render();
});

// ── Usage stats ──────────────────────────────────────────────────────────────

if (matchMedia('(display-mode: standalone), (display-mode: window-controls-overlay)').matches) {
  trackEvent('launch-installed');
}
window.addEventListener('appinstalled', () => trackEvent('app-installed'));

// ── Start ────────────────────────────────────────────────────────────────────

init().catch(err => {
  console.error('Failed to load network data:', err);
  showError(t('app.errorLoadNetwork'));
});

initLocation().catch(err => {
  console.error('Failed to load resorts data:', err);
});
