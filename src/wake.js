/**
 * Calls `callback` once each time the page comes back after being hidden:
 * phone unlocked, app switched back to, tab re-selected, or page restored
 * from the back/forward cache. Browsers may fire both 'visibilitychange' and
 * 'pageshow' for one return, so the hidden flag is what de-duplicates them
 * (and what ignores the ordinary 'pageshow' of a first load).
 */
export function onWake(callback, { doc = document, win = window } = {}) {
  let wasHidden = doc.visibilityState === 'hidden';

  const wake = () => {
    if (!wasHidden || doc.visibilityState === 'hidden') return;
    wasHidden = false;
    callback();
  };

  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState === 'hidden') wasHidden = true;
    else wake();
  });
  win.addEventListener('pagehide', () => { wasHidden = true; });
  win.addEventListener('pageshow', wake);
}
