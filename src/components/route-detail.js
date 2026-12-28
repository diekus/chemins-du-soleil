import { ICONS } from '../icons.js';
import { dedupeSteps, stepHTML, prefBadgeHTML, safetyNoteHTML, DIFFICULTY_NAME_KEY } from '../route-view.js';
import { loadLeaflet } from '../leaflet-loader.js';
import { isOrientationSupported, requestOrientationPermission, getCompassHeading } from '../compass.js';
import { t } from '../i18n.js';
import { profilePoints, profileSummary } from '../altitude-profile.js';

/**
 * The Routes tab's content: a summary of one search and the routes found, switched with
 * Route 1 | Route 2 | Route 3 tabs, each shown with its altitude graph, map
 * and steps. The map is Leaflet + OpenStreetMap tiles — see specs/mapping.md
 * for why.
 *
 * Set `index` and then `routes`. Picking another route tab fires a bubbling
 * `routechange` event with `detail.index`; app.js answers by updating the
 * link and setting `index`.
 */
// Beyond this, a GPS fix is treated as "not actually on this route" rather
// than shown as a (misleadingly precise-looking) progress percentage.
const OFF_ROUTE_KM = 1.5;

// Following the user zooms in at least this far: close enough to tell the
// lifts and pistes around them apart.
const FOLLOW_ZOOM = 15;

// Gyroscope/magnetometer-driven "rotate with heading" only makes sense on a
// handheld device with those sensors — feature-detected once at module load
// (touch capability is used as the "handheld" proxy) rather than per render.
const COMPASS_AVAILABLE = isOrientationSupported()
  && (('ontouchstart' in window) || navigator.maxTouchPoints > 0);

// The same postures css/foldable.css lays this page out for (flip-style
// top/bottom, book-style left/right). Entering or leaving one resizes the
// map card without necessarily resizing the viewport (folding a Galaxy Z
// Fold half-open keeps the same screen), so Leaflet's own window-resize
// tracking can miss it — see the listener in connectedCallback().
const FOLD_QUERIES = [
  '(device-posture: folded) and (vertical-viewport-segments: 2) and (horizontal-viewport-segments: 1)',
  '(device-posture: folded) and (horizontal-viewport-segments: 2) and (vertical-viewport-segments: 1)',
].map(q => window.matchMedia(q));

class RouteDetail extends HTMLElement {
  // undefined=loading, null=not found (e.g. a broken link), []=no route at the
  // chosen difficulty, [Route, …]=found
  #routes           = undefined;
  #index            = 0;
  #nodes            = new Map();
  #preferDifficulty = null;
  // { from, to, max } of the search shown (node ids, maximum difficulty), or null.
  #search           = null;
  // null=no GPS attempt yet, 'waiting'=watching but no fix, 'denied'=no
  // permission/support, or the { progress, distanceKm, lat, lon, position } result of a live fix
  // (plus stale: true when it's out of date: after a phone lock, or when
  // updates stop, see route-tracking.js).
  #progress         = null;

  #map              = null; // Leaflet map instance for the currently rendered route, if loaded
  #youAreHereMarker = null;
  #rotor            = null; // oversized div Leaflet actually renders into — see #initMap
  // Watches the rendered map card's box: creates the map once the card is
  // visible and rebuilds it when the card changes size — see #watchMapCard().
  #cardObserver     = null;
  #cardSize         = null; // { w, h } the current map was built for
  #cardResizeTimer  = null;
  #compassActive    = false;
  #orientationHandler = null;
  #pendingHeading   = null;
  #rafId            = null;
  // Whether the map card (and its zoom/compass/attribution controls) was
  // skipped on the last render because the device was offline — checked
  // when connectivity returns so the map can be shown once it's actually
  // usable again, see the 'online' listener in connectedCallback().
  #offlineAtRender  = false;
  // 'large' | 'small' — user-toggleable map card height, see #toggleMapSize().
  #mapSize          = 'large';
  // Whether the phone layout's "Map and altitude" panel is open. Only the phone
  // rule in components.css acts on it; other layouts always show the contents.
  #mapOpen          = false;
  // Whether the map keeps itself centred on the user, and the zoom it keeps
  // while doing so (null until first centred) — see #updateFollow().
  #following        = false;
  #followZoom       = null;
  #zooming          = false;
  #locationOffShown = false;
  // { lat, lon } of a "Meet up" shared position, or null — see app.js.
  #meetPoint        = null;

  set nodes(map) { this.#nodes = map instanceof Map ? map : new Map(); }
  set preferDifficulty(val) { this.#preferDifficulty = val || null; }
  /** { from, to, max } (node ids, maximum difficulty) for the summary. Set before `routes`. */
  set search(val) { this.#search = val ?? null; }
  /** { lat, lon } of the shared position for a "Meet up" route, or null. Set before `routes`. */
  set meetPoint(val) { this.#meetPoint = val ?? null; }

  /** undefined=loading, null=not found, []=no route, or the routes found. */
  set routes(val) {
    this.#routes   = val;
    this.#progress = null;
    this.#mapSize  = 'large';
    this.#mapOpen  = false;
    this.#resetFollow();
    this.#render();
  }

  /** Which of `routes` is shown (0-based). Re-renders when routes are already set. */
  set index(val) {
    const i = Number.isInteger(val) && val >= 0 ? val : 0;
    if (i === this.#index) return;
    this.#index = i;
    if (Array.isArray(this.#routes) && this.#routes.length) {
      this.#progress = null;
      this.#mapSize  = 'large';
      this.#resetFollow();
      this.#render();
    }
  }

  get index() { return this.#index; }

  /** The route on screen: undefined (loading), null (none), or a Route. */
  get #route() {
    if (!Array.isArray(this.#routes)) return this.#routes;
    return this.#routes[this.#index] ?? this.#routes[0] ?? null;
  }

  get #label() {
    return this.#currentIndex === 0 ? t('route.bestRoute') : t('route.alternative', { n: this.#currentIndex + 1 });
  }

  /** `index`, clamped to the routes actually found. */
  get #currentIndex() {
    const n = Array.isArray(this.#routes) ? this.#routes.length : 0;
    return this.#index < n ? this.#index : 0;
  }

  /** null | 'waiting' | 'denied' | { progress: 0-1, distanceKm, lat, lon, position, stale? }. Updated live from GPS. */
  set progress(val) {
    this.#progress = val;
    this.#renderProgress();
  }

  connectedCallback() {
    this.addEventListener('click', e => {
      const tab = e.target.closest('.detail-route-tab');
      if (tab) this.#pickRoute(Number(tab.dataset.index));
      if (e.target.closest('.detail-share-btn'))      this.#share();
      if (e.target.closest('.detail-zoom-in'))         this.#map?.zoomIn();
      if (e.target.closest('.detail-zoom-out'))        this.#map?.zoomOut();
      if (e.target.closest('.detail-compass-toggle'))  this.#toggleCompass();
      if (e.target.closest('.detail-follow-toggle'))   this.#toggleFollow();
      if (e.target.closest('.detail-map-size-toggle')) this.#toggleMapSize();
      if (e.target.closest('.detail-map-toggle'))      this.#toggleMapPanel();
    });

    // The map card needs a live network connection (tile images, and the
    // Leaflet library itself on a first-ever visit) — offline, it's hidden
    // in favour of a plain back link rather than showing broken grey tiles
    // (see #render()/#detailHTML()). If connectivity returns while that's
    // the state showing, re-render once to bring the map back.
    window.addEventListener('online', () => {
      if (this.#offlineAtRender && this.#route) this.#render();
    });

    // Route tabs: arrow keys move between them and select (automatic
    // activation), Home/End jump to the ends — the WAI-ARIA tabs pattern.
    this.addEventListener('keydown', e => {
      if (!e.target.closest('.detail-route-tab')) return;
      const n = this.#routes.length;
      const next = { ArrowRight: this.#currentIndex + 1, ArrowLeft: this.#currentIndex - 1, Home: 0, End: n - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      this.#pickRoute((next + n) % n);
    });

    window.addEventListener('localechange', this.#onLocaleChange);
    for (const mq of FOLD_QUERIES) mq.addEventListener('change', this.#onFoldChange);
  }

  /** Asks app.js to show route `i`; focus follows to that tab once it re-renders. */
  #pickRoute(i) {
    if (i === this.#currentIndex) return;
    this.dispatchEvent(new CustomEvent('routechange', { detail: { index: i }, bubbles: true }));
    this.querySelector(`.detail-route-tab[data-index="${this.#currentIndex}"]`)?.focus();
  }

  disconnectedCallback() {
    window.removeEventListener('localechange', this.#onLocaleChange);
    for (const mq of FOLD_QUERIES) mq.removeEventListener('change', this.#onFoldChange);
  }

  // The map card just changed box — rebuild the map, same as #toggleMapSize()
  // and for the same reason (tile grid and compass rotor sized for the old box).
  #onFoldChange = () => {
    if (!this.#map || !this.#route) return;
    this.#teardownMap();
    this.#initMap(this.#route);
  };

  #onLocaleChange = () => {
    if (this.#routes !== undefined) this.#render();
  };

  #render() {
    // Whatever branch we're rendering wipes the previous route's DOM (map
    // container included) — tear the old Leaflet instance down first so it
    // doesn't leak its resize/window listeners.
    this.#cardObserver?.disconnect();
    this.#cardObserver = null;
    this.#teardownMap();

    const r = this.#route;
    if (r === undefined) { this.innerHTML = this.#loadingHTML();  return; }
    if (r === null) {
      this.innerHTML = Array.isArray(this.#routes) ? this.#noRouteHTML() : this.#notFoundHTML();
      return;
    }

    this.#offlineAtRender = !navigator.onLine;
    this.innerHTML = this.#detailHTML(r, this.#offlineAtRender);
    this.#renderProgress();
    if (!this.#offlineAtRender) this.#watchMapCard();
  }

  #teardownMap() {
    this.#stopCompass();
    if (this.#map) {
      this.#map.remove();
      this.#map = null;
    }
    this.#rotor            = null;
    this.#youAreHereMarker = null;
    this.#zooming          = false;
    clearTimeout(this.#cardResizeTimer);
  }

  /**
   * Creates the map as soon as its card has a size, so not while the phone
   * layout's panel is collapsed: Leaflet can't size itself in a hidden box, and
   * nothing should be downloaded for a map nobody sees. Collapsing the panel
   * again (a zero-sized card) leaves the map as it is, zoom included.
   *
   * After that, rebuilds it when the card's box changes: the window or the browser's
   * toolbars changing the visible height (the wide layout fills the dynamic
   * viewport, see layout.css), crossing the 900px breakpoint, the large/small
   * toggle, or a foldable posture change. Rebuilt rather than patched with
   * invalidateSize(), because the compass rotor is sized from the card's
   * diagonal when the map is built (see #initMap). Debounced, so a drag-resize
   * or the toggle's height transition rebuilds once, at the end.
   */
  #watchMapCard() {
    const card = this.querySelector('.detail-map-card');
    if (!card) return;
    this.#cardObserver = new ResizeObserver(() => {
      clearTimeout(this.#cardResizeTimer);
      if (!card.offsetWidth || !card.offsetHeight) return;
      if (!this.#map) { this.#initMap(this.#route); return; }
      this.#cardResizeTimer = setTimeout(() => {
        const w = card.offsetWidth, h = card.offsetHeight;
        if (!w || !h) return;
        if (!this.#map || !this.#route || !card.isConnected) return;
        if (Math.abs(w - this.#cardSize.w) < 2 && Math.abs(h - this.#cardSize.h) < 2) return;
        this.#teardownMap();
        this.#initMap(this.#route);
      }, 150);
    });
    this.#cardObserver.observe(card);
  }

  /** Swaps the map card between its 'large' and 'small' heights. */
  #toggleMapSize() {
    if (!this.#route) return;
    this.#mapSize = this.#mapSize === 'large' ? 'small' : 'large';

    const card = this.querySelector('.detail-map-card');
    card?.classList.toggle('detail-map-card--large', this.#mapSize === 'large');
    card?.classList.toggle('detail-map-card--small', this.#mapSize === 'small');

    const toggleBtn = this.querySelector('.detail-map-size-toggle');
    if (toggleBtn) {
      toggleBtn.textContent = this.#mapSize === 'large' ? t('detail.showSmallerMap') : t('detail.showLargerMap');
      toggleBtn.setAttribute('aria-expanded', String(this.#mapSize === 'large'));
    }

    // The card's height now transitions to its new size; #watchMapCard()
    // rebuilds the map once it settles.
  }

  /**
   * Opens or closes the phone layout's "Map and altitude" panel, in place so
   * focus stays on its button. #watchMapCard() creates the map on first opening.
   */
  #toggleMapPanel() {
    this.#mapOpen = !this.#mapOpen;
    this.querySelector('.detail-map-section')?.classList.toggle('detail-map-section--collapsed', !this.#mapOpen);
    const btn = this.querySelector('.detail-map-toggle');
    btn?.setAttribute('aria-expanded', String(this.#mapOpen));
    btn?.querySelector('.chevron')?.classList.toggle('chevron--up', this.#mapOpen);
    if (!this.#mapOpen) this.#stopCompass(); // no sensors for a map that's hidden
  }

  // ── Map ───────────────────────────────────────────────────────────────────

  async #initMap(route) {
    const container = this.querySelector('.detail-map');
    if (!container) return;

    // route.steps[i] always connects nodeCoords[i] → nodeCoords[i+1] (one
    // step per path edge), which is what lets each step be drawn in its own
    // difficulty colour below.
    const nodeCoords = route.path.map(id => this.#nodes.get(id));
    const hasCoords  = n => n && typeof n.lat === 'number' && typeof n.lon === 'number';

    if (!nodeCoords.some(hasCoords)) {
      container.textContent = t('detail.mapUnavailable');
      return;
    }

    let L;
    try {
      L = await loadLeaflet();
    } catch (err) {
      console.error(err);
      container.textContent = t('detail.mapLoadFailed');
      return;
    }

    // The route may have changed (or the page navigated away) while Leaflet
    // was loading — bail out rather than mount a map for a stale route.
    // Likewise if the page was re-rendered (this container is gone), another
    // resize already mounted the map, or the panel was collapsed meanwhile
    // (opening it again calls this again).
    if (this.#route !== route || !container.isConnected || this.#map) return;
    if (!container.offsetWidth || !container.offsetHeight) return;

    container.innerHTML = '';

    // Leaflet mounts into this inner "rotor" div rather than .detail-map
    // itself, sized to the visible box's own diagonal and centred within
    // it — so that when compass mode rotates it, there's always enough
    // rendered map behind the (overflow:hidden) visible window to cover it,
    // whatever the rotation angle. Leaflet's own zoom/attribution controls
    // anchor to *this* (oversized, off-centre-cropped) container's corners,
    // which sit outside the visible viewport, so they're built as ordinary
    // fixed siblings of .detail-map instead (see .detail-zoom-controls /
    // .detail-map-attribution in #detailHTML and components.css).
    const rotor = document.createElement('div');
    rotor.className = 'detail-map-rotor';
    const size = Math.ceil(Math.hypot(container.offsetWidth, container.offsetHeight)) || 600;
    rotor.style.width  = `${size}px`;
    rotor.style.height = `${size}px`;
    container.appendChild(rotor);
    this.#rotor = rotor;
    const card = container.closest('.detail-map-card');
    if (card) this.#cardSize = { w: card.offsetWidth, h: card.offsetHeight };

    // trackResize is off because #watchMapCard() handles resizes: Leaflet's own
    // would measure 0 × 0, and shift the map, while the panel is collapsed.
    const map = L.map(rotor, { scrollWheelZoom: false, zoomControl: false, attributionControl: false, trackResize: false });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(map);

    const style       = getComputedStyle(this);
    const cssVar      = name => style.getPropertyValue(name).trim();
    const primaryColor = cssVar('--color-primary') || '#1E7FBF';
    const fillColor     = cssVar('--color-surface') || '#ffffff';
    // Lifts carry no piste colour anywhere else in the app either (see the
    // route-step list) — drawn as a solid neutral line, not a slope colour.
    const liftColor      = cssVar('--color-text-secondary') || '#6B6B6B';
    const SLOPE_COLOR_VAR = {
      green: '--color-slope-green',
      blue:  '--color-slope-blue',
      red:   '--color-slope-red',
      black: '--color-slope-black',
    };

    // One polyline per step, coloured by that step's own difficulty, rather
    // than a single line for the whole route.
    const segments = [];
    route.steps.forEach((step, i) => {
      const from = nodeCoords[i], to = nodeCoords[i + 1];
      if (!hasCoords(from) || !hasCoords(to)) return; // gap — skip, don't misdraw
      const latlngs = [[from.lat, from.lon], [to.lat, to.lon]];
      segments.push(step.type === 'lift'
        ? L.polyline(latlngs, { color: liftColor, weight: 3, opacity: 0.95 })
        : L.polyline(latlngs, { color: cssVar(SLOPE_COLOR_VAR[step.difficulty]) || primaryColor, weight: 4, opacity: 0.9 }));
    });
    const firstValid = nodeCoords.find(hasCoords);
    const lastValid   = [...nodeCoords].reverse().find(hasCoords);

    // The route ends at the network node nearest the shared position — a
    // dashed connector covers the last stretch, so the map never implies the
    // piste network itself goes exactly there.
    const meet = this.#meetPoint;
    if (meet && lastValid) {
      segments.push(L.polyline([[lastValid.lat, lastValid.lon], [meet.lat, meet.lon]], {
        color: primaryColor, weight: 3, opacity: 0.9, dashArray: '4 8',
      }));
    }
    segments.forEach(seg => seg.addTo(map));

    const bounds = segments.length > 0 ? L.featureGroup(segments).getBounds() : null;

    const followed = this.#following && this.#progress?.position;
    if (followed) {
      map.setView([followed.lat, followed.lon], this.#followZoom ??= FOLLOW_ZOOM);
    } else if (bounds && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [24, 24] });
    } else if (firstValid) {
      map.setView([firstValid.lat, firstValid.lon], 15);
    }

    if (firstValid) {
      L.circleMarker([firstValid.lat, firstValid.lon], {
        radius: 7, color: primaryColor, weight: 2, fillColor: primaryColor, fillOpacity: 1,
      }).addTo(map).bindTooltip(t('detail.start'));
    }
    if (lastValid && lastValid !== firstValid) {
      L.circleMarker([lastValid.lat, lastValid.lon], {
        radius: 7, color: primaryColor, weight: 2, fillColor, fillOpacity: 1,
      }).addTo(map).bindTooltip(t('detail.finish'));
    }
    if (meet) {
      L.marker([meet.lat, meet.lon], {
        icon: L.divIcon({ className: 'detail-meet-marker', html: ICONS.pin, iconSize: [32, 32], iconAnchor: [16, 30] }),
        keyboard: false,
      }).addTo(map).bindTooltip(t('meet.sharedLocation'));
    }

    // Only the user's own drag fires dragstart, never setView().
    map.on('dragstart', () => this.#stopFollowing());
    map.on('keydown', e => { if (e.originalEvent.key.startsWith('Arrow')) this.#stopFollowing(); });
    map.on('zoomstart', () => { this.#zooming = true; });
    map.on('zoomend', () => {
      this.#zooming = false;
      if (!this.#following || this.#followZoom === null) return;
      this.#followZoom = map.getZoom();
      this.#centreOnUser();
    });

    this.#map = map;
    this.#updateMapMarker(L); // in case a GPS fix already arrived while Leaflet was loading
    this.#updateFollow();
  }

  // ── Following the user ────────────────────────────────────────────────────

  #resetFollow() {
    this.#following        = false;
    this.#followZoom       = null;
    this.#locationOffShown = false;
  }

  #toggleFollow() {
    if (this.#progress === 'denied') {
      this.#locationOffShown = !this.#locationOffShown;
    } else {
      this.#following  = !this.#following;
      this.#followZoom = null;
    }
    this.#updateFollow();
  }

  #stopFollowing() {
    if (!this.#following) return;
    this.#following = false;
    this.#updateFollow();
  }

  /**
   * Brings the follow button, the message on the map and the map's centre in
   * line with #following and the latest position.
   */
  #updateFollow() {
    const p = this.#progress;
    if (p !== 'denied') {
      this.#locationOffShown = false;
    } else if (this.#following) {
      this.#following        = false;
      this.#locationOffShown = true;
    }

    this.querySelector('.detail-follow-toggle')?.setAttribute('aria-pressed', String(this.#following));

    const messageEl = this.querySelector('.detail-map-message');
    const message = this.#locationOffShown ? t('detail.turnOnLocation')
      : this.#following && !p?.position ? t('detail.findingPosition')
      : '';
    // Only on a change, so screen readers don't repeat it with every update.
    if (messageEl && messageEl.textContent !== message) messageEl.textContent = message;

    if (!this.#map) return;
    // Pinching and double-tapping zoom around the user, not the fingers.
    this.#map.options.touchZoom       = this.#following ? 'center' : true;
    this.#map.options.doubleClickZoom = this.#following ? 'center' : true;
    if (this.#following) this.#centreOnUser();
  }

  #centreOnUser() {
    const pos = this.#progress?.position;
    if (!pos || !this.#map || this.#zooming) return; // zoomend centres again
    this.#followZoom ??= Math.max(this.#map.getZoom(), FOLLOW_ZOOM);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.#map.setView([pos.lat, pos.lon], this.#followZoom, still ? { animate: false } : {});
  }

  // ── Compass (heading-up rotation) ────────────────────────────────────────

  /** Toggles device-orientation-driven map rotation on/off, requesting permission on first use. */
  async #toggleCompass() {
    if (this.#compassActive) { this.#stopCompass(); return; }

    const granted = await requestOrientationPermission();
    const statusEl = this.querySelector('.detail-compass-status');
    if (!granted) {
      if (statusEl) statusEl.textContent = t('detail.enableOrientation');
      return;
    }
    if (statusEl) statusEl.textContent = '';

    this.#compassActive = true;
    this.querySelector('.detail-compass-toggle')?.setAttribute('aria-pressed', 'true');

    // Dragging/pinch-zoom/double-click-zoom all convert a screen pixel to a
    // map coordinate assuming the container is unrotated — which it visibly
    // no longer is once the rotor spins — so they're disabled for as long as
    // compass mode is active rather than silently panning/zooming to the
    // wrong place. Only the (rotation-independent) custom zoom buttons and
    // pinch-free scrolling stay available.
    this.#map?.dragging.disable();
    this.#map?.touchZoom.disable();
    this.#map?.doubleClickZoom.disable();

    this.#orientationHandler = event => {
      const heading = getCompassHeading(event);
      if (heading == null) return;
      this.#pendingHeading = heading;
      if (this.#rafId != null) return;
      this.#rafId = requestAnimationFrame(() => {
        this.#rafId = null;
        if (this.#rotor) this.#rotor.style.transform = `translate(-50%, -50%) rotate(${-this.#pendingHeading}deg)`;
      });
    };
    // Chrome/Android fire 'deviceorientationabsolute'; iOS Safari only ever
    // fires plain 'deviceorientation' (with webkitCompassHeading attached) —
    // both are listened for, and getCompassHeading() ignores whichever one
    // doesn't carry a trustworthy north-referenced reading on this device.
    window.addEventListener('deviceorientationabsolute', this.#orientationHandler);
    window.addEventListener('deviceorientation', this.#orientationHandler);
  }

  #stopCompass() {
    this.#compassActive = false;
    this.querySelector('.detail-compass-toggle')?.setAttribute('aria-pressed', 'false');

    if (this.#orientationHandler) {
      window.removeEventListener('deviceorientationabsolute', this.#orientationHandler);
      window.removeEventListener('deviceorientation', this.#orientationHandler);
      this.#orientationHandler = null;
    }
    if (this.#rafId != null) { cancelAnimationFrame(this.#rafId); this.#rafId = null; }
    if (this.#rotor) this.#rotor.style.transform = 'translate(-50%, -50%) rotate(0deg)';

    this.#map?.dragging.enable();
    this.#map?.touchZoom.enable();
    this.#map?.doubleClickZoom.enable();
  }

  /**
   * Adds/moves/removes the live "you are here" marker to match the current GPS
   * state. It shows the real position, on or off the route.
   */
  #updateMapMarker(L) {
    if (!this.#map) return;
    L ??= window.L;

    const p = this.#progress;

    if (!p?.position) {
      if (this.#youAreHereMarker) {
        this.#map.removeLayer(this.#youAreHereMarker);
        this.#youAreHereMarker = null;
      }
      return;
    }

    const latlng = [p.position.lat, p.position.lon];
    if (this.#youAreHereMarker) {
      this.#youAreHereMarker.setLatLng(latlng);
    } else {
      const icon = L.divIcon({
        className: 'route-map-you-are-here',
        iconSize:  [16, 16],
      });
      this.#youAreHereMarker = L.marker(latlng, { icon, zIndexOffset: 1000, keyboard: false })
        .addTo(this.#map)
        .bindTooltip(t('detail.youAreHere'));
    }
    this.#youAreHereMarker.getElement()?.classList.toggle('route-map-you-are-here--stale', !!p.stale);
  }

  /**
   * Updates the progress rail/status text in place (not a full re-render) so
   * frequent GPS ticks don't reset scroll position or interrupt the share
   * status message. No-ops if the route itself isn't currently rendered.
   */
  #renderProgress() {
    const fillEl   = this.querySelector('.route-progress-fill');
    const dotEl    = this.querySelector('.route-progress-dot');
    const statusEl = this.querySelector('.route-progress-status');
    if (!fillEl || !dotEl || !statusEl) return;

    const p = this.#progress;
    dotEl.classList.toggle('route-progress-dot--stale', !!p?.stale);

    const setBar = pct => {
      fillEl.style.height = `${pct}%`;
      dotEl.style.top      = `${pct}%`;
      dotEl.hidden         = pct === null;
    };

    if (p === null) {
      setBar(null);
      statusEl.textContent = '';
    } else if (p === 'waiting') {
      setBar(null);
      statusEl.textContent = t('detail.findingPosition');
    } else if (p === 'denied') {
      setBar(null);
      statusEl.textContent = t('detail.locationOff');
    } else if (p.distanceKm > OFF_ROUTE_KM) {
      setBar(null);
      statusEl.textContent = p.stale ? t('detail.updatingPosition') : t('detail.notOnRoute');
    } else {
      const pct = Math.max(0, Math.min(100, Math.round(p.progress * 100)));
      setBar(pct);
      if (p.stale)        statusEl.textContent = t('detail.updatingPosition');
      else if (pct >= 99) statusEl.textContent = t('detail.arrived');
      else                statusEl.textContent = t('detail.trackingProgress', { pct });
    }

    this.#updateMapMarker();
    this.#updateFollow();
  }

  // ── Templates ─────────────────────────────────────────────────────────────

  #detailHTML(route, offline) {
    const displaySteps = dedupeSteps(route.steps, this.#nodes);
    const stops = t('route.stops', { count: displaySteps.length });
    const steps = displaySteps.map(s => stepHTML(s, this.#nodes)).join('');

    const prefCount = this.#preferDifficulty
      ? displaySteps.filter(s => s.difficulty === this.#preferDifficulty).length
      : 0;
    const prefBadge = prefBadgeHTML(this.#preferDifficulty, prefCount);
    const profile   = this.#profileHTML(route);

    // Offline, there's no map to show — the tile imagery needs a live
    // connection regardless of whether Leaflet itself happens to be cached
    // (see specs/mapping.md) — so the map card (and its zoom/
    // compass/attribution controls, which only make sense alongside a map)
    // is replaced by a short note.
    const map = offline ? `
        <p class="detail-map-offline">${t('detail.mapOffline')}</p>
    ` : `
        <div class="detail-map-card detail-map-card--${this.#mapSize}">
          <div class="detail-map" role="group" aria-label="${t('detail.mapOf', { label: this.#label })}">${t('detail.loadingMap')}</div>

          <div class="detail-zoom-controls">
            <button type="button" class="detail-zoom-in" aria-label="${t('detail.zoomIn')}">+</button>
            <button type="button" class="detail-zoom-out" aria-label="${t('detail.zoomOut')}">&minus;</button>
          </div>

          <div class="detail-map-toggles">
            <button type="button" class="detail-follow-toggle" aria-pressed="${this.#following}" aria-label="${t('detail.followPosition')}">
              ${ICONS.locate}
            </button>
            ${COMPASS_AVAILABLE ? `
            <button type="button" class="detail-compass-toggle" aria-pressed="false" aria-label="${t('detail.rotateMap')}">
              ${ICONS.compass}
            </button>` : ''}
          </div>

          <p class="detail-map-message" role="status" aria-live="polite"></p>

          <p class="detail-map-attribution">
            &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors
          </p>
        </div>

        <button type="button" class="detail-map-size-toggle btn-text" aria-expanded="${this.#mapSize === 'large'}">
          ${this.#mapSize === 'large' ? t('detail.showSmallerMap') : t('detail.showLargerMap')}
        </button>
    `;

    // On phones the map and the altitude graph sit in one collapsible panel
    // above the route. Everywhere else CSS hides the toggle and shows the
    // contents whatever #mapOpen says (see .detail-map-content).
    const mapSection = `
      <div class="detail-map-section${this.#mapOpen ? '' : ' detail-map-section--collapsed'}">
        <button type="button" class="detail-map-toggle" aria-expanded="${this.#mapOpen}" aria-controls="detail-map-content">
          <span>${t('detail.mapAndAltitude')}</span>
          <span class="chevron${this.#mapOpen ? ' chevron--up' : ''}" aria-hidden="true">${ICONS.chevronDown}</span>
        </button>
        <div class="detail-map-content" id="detail-map-content">
          ${map}
          ${profile}
        </div>
      </div>
    `;

    // The search summary and route tabs are the page's header, first in the DOM so keyboard
    // focus reaches them before any map control. The altitude graph travels
    // with the map, or offline with the note in its place (it's pinned beside
    // the route on wide screens, see layout.css).
    return `
      <div class="detail-route-header">
        ${this.#summaryHTML()}
        ${this.#tabsHTML()}
      </div>

      ${mapSection}

      <div class="detail-body">
        ${!offline && COMPASS_AVAILABLE ? '<p class="detail-compass-status" role="status" aria-live="polite"></p>' : ''}

        <div class="route-card detail-card" id="detail-route-panel"
          ${this.#routes.length > 1 ? `role="tabpanel" aria-labelledby="detail-route-tab-${this.#currentIndex}"` : ''}>
          <span class="route-card-header">
            <span class="route-label">${this.#label}</span>
            ${prefBadge}
            <span class="route-stops" aria-label="${t('route.stopsAriaLabel', { count: route.steps.length })}">${stops}</span>
          </span>

          <div class="route-progress">
            <div class="route-progress-track">
              <div class="route-progress-fill"></div>
              <div class="route-progress-dot" hidden></div>
            </div>
            <ol class="route-steps" aria-label="${this.#label}">${steps}</ol>
          </div>
          <p class="route-progress-status" role="status" aria-live="polite"></p>
        </div>

        <div class="detail-actions">
          <button type="button" class="btn-find detail-share-btn">
            <span class="detail-share-icon" aria-hidden="true">${ICONS.share}</span>
            ${t('detail.shareRoute')}
          </button>
        </div>
        <p class="detail-share-status" role="status" aria-live="polite"></p>
        ${safetyNoteHTML()}
      </div>
    `;
  }

  /** Route 1 | Route 2 | Route 3, only when more than one route was found. */
  #tabsHTML() {
    const n = this.#routes.length;
    if (n < 2) return '';
    const cur = this.#currentIndex;
    const tabs = this.#routes.map((_, i) => `
      <button type="button" role="tab" class="detail-route-tab"
        id="detail-route-tab-${i}"
        data-index="${i}"
        aria-selected="${i === cur}"
        aria-controls="detail-route-panel"
        tabindex="${i === cur ? 0 : -1}">${t('routes.tab', { n: i + 1 })}</button>`).join('');
    return `<div class="detail-route-tabs" role="tablist" aria-label="${t('routes.tabsLabel')}">${tabs}</div>`;
  }

  /**
   * What was searched: "Morzine → Champéry", then the maximum and (if any)
   * preferred difficulty. An arrow rather than "from A to B", since French,
   * Spanish and Italian prepositions depend on the place name. Difficulties
   * come from a link anyone can write, so only known ones are shown.
   */
  #summaryHTML() {
    const from = this.#nodes.get(this.#search?.from)?.name;
    const to   = this.#meetPoint ? t('meet.sharedLocation') : this.#nodes.get(this.#search?.to)?.name;
    if (!from || !to) return '';

    const part = (key, d) => Object.hasOwn(DIFFICULTY_NAME_KEY, d ?? '')
      ? `<span class="detail-summary-part"><span class="diff-dot" data-d="${d}" aria-hidden="true"></span>${t(key, { difficulty: t(DIFFICULTY_NAME_KEY[d]) })}</span>`
      : '';
    const parts = [
      part('routes.summaryMax', this.#search.max),
      part('routes.summaryPrefer', this.#preferDifficulty),
    ].filter(Boolean).join(' <span aria-hidden="true">·</span> ');

    return `
      <div class="detail-summary">
        <h2 class="detail-summary-ends" aria-label="${t('home.fromLabel')}: ${from}. ${t('home.toLabel')}: ${to}">
          <span>${from}</span> <span class="detail-summary-arrow">${ICONS.arrowRight}</span> <span>${to}</span>
        </h2>
        ${parts ? `<p class="detail-summary-difficulty">${parts}</p>` : ''}
      </div>`;
  }

  /**
   * Altitude along the route (see altitude-profile.js): pistes in their
   * difficulty colour, lifts dashed, start/highest/finish and counts below.
   * Points are evenly spaced, as the network has no piste lengths.
   */
  #profileHTML(route) {
    const points  = profilePoints(route, this.#nodes);
    const summary = profileSummary(route, this.#nodes);
    if (!summary) return '';

    const W = 300, H = 100, PAD = 6;
    const xs = points.map(p => p.x), es = points.map(p => p.elevation);
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    const lo = Math.min(...es),  hi = Math.max(...es);
    const sx = x => ((x - x0) / ((x1 - x0) || 1)) * W;
    const sy = e => PAD + (1 - (e - lo) / ((hi - lo) || 1)) * (H - PAD * 2);
    const xy = p => `${sx(p.x).toFixed(1)} ${sy(p.elevation).toFixed(1)}`;

    const area = `M${sx(points[0].x).toFixed(1)} ${H} L${points.map(xy).join(' L')} L${sx(points.at(-1).x).toFixed(1)} ${H} Z`;
    const lines = points.slice(1).map((p, i) => {
      const kind = p.type === 'lift' ? 'lift' : (p.difficulty ?? 'blue');
      return `<path class="profile-line" data-d="${kind}" d="M${xy(points[i])} L${xy(p)}"/>`;
    }).join('');

    const m = v => t('routes.metres', { m: v });
    const lifts  = t('routes.lifts',  { count: summary.lifts });
    const pistes = t('routes.pistes', { count: summary.pistes });
    const aria = t('routes.profileAria', {
      start: summary.start, top: summary.top, finish: summary.finish,
      lifts, pistes, climbed: summary.climbed,
    });

    return `
      <figure class="detail-profile">
        <svg class="profile-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${aria}">
          <path class="profile-area" d="${area}"/>
          ${lines}
        </svg>
        <div class="profile-scale" aria-hidden="true">
          <span>${t('routes.start')} <strong>${m(summary.start)}</strong></span>
          <span>${t('routes.top')} <strong>${m(summary.top)}</strong></span>
          <span>${t('routes.finish')} <strong>${m(summary.finish)}</strong></span>
        </div>
        <figcaption class="profile-caption">
          <span class="profile-counts" aria-hidden="true">${lifts} · ${pistes} · ${t('routes.climbed', { m: summary.climbed })}</span>
          <span class="profile-note">${t('routes.approximate')}</span>
        </figcaption>
      </figure>
    `;
  }

  // The summary goes without .detail-route-header here: foldable.css pins that
  // strip to a segment, while this message stays in the normal flow.
  #noRouteHTML() {
    return `
      ${this.#summaryHTML()}
      <div class="no-route" role="status">
        <span class="no-route-icon" aria-hidden="true">${ICONS.ski}</span>
        <p class="no-route-title">${t('route.noRouteTitle')}</p>
        <p>${t('route.noRouteBody')}</p>
      </div>
      ${this.#backLinkHTML()}
    `;
  }

  #loadingHTML() {
    return `
      <div class="skeleton-card detail-skeleton" role="status" aria-busy="true" aria-label="${t('detail.loadingRoute')}"></div>
    `;
  }

  #notFoundHTML() {
    return `
      <div class="no-route" role="status">
        <span class="no-route-icon" aria-hidden="true">${ICONS.ski}</span>
        <p class="no-route-title">${t('detail.routeNotFound')}</p>
        <p>${t('detail.routeNotFoundBody')}</p>
      </div>
      ${this.#backLinkHTML()}
    `;
  }

  /** Back to Home's search form: the Routes tab has no results list to go back to. */
  #backLinkHTML() {
    return `
      <a href="#home" class="detail-back">
        <span aria-hidden="true">${ICONS.back}</span> ${t('routes.newSearch')}
      </a>
    `;
  }

  // ── Share ─────────────────────────────────────────────────────────────────

  async #share() {
    const statusEl = this.querySelector('.detail-share-status');
    const url = location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: t('detail.shareTitle'), url });
        return;
      }
      await navigator.clipboard.writeText(url);
      if (statusEl) statusEl.textContent = t('detail.linkCopied');
    } catch (err) {
      if (err?.name === 'AbortError') return; // user dismissed the share sheet
      console.error('Share failed:', err);
      if (statusEl) statusEl.textContent = t('detail.shareFailed');
    }
  }
}

customElements.define('route-detail', RouteDetail);
