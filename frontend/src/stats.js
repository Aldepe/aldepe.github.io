// Counts visits, errors and loading speed with GoatCounter (ADR-0022): no cookies and nothing personal.
// It is off unless the build sets VITE_GOATCOUNTER with the name of the account.
const ACCOUNT = import.meta.env.VITE_GOATCOUNTER;
const MAX_ERRORS = 5;

/** The address that counts one page view or one event. */
export function countUrl(account, path, { event = false, title = '', referrer = '', screen = '' } = {}) {
  const query = new URLSearchParams({ p: path, t: title, r: referrer, s: screen, rnd: Math.random().toString(36).slice(2) });
  if (event) query.set('e', 'true');
  return `https://${account}.goatcounter.com/count?${query}`;
}

// The limits that Google calls good and poor for each measure (web.dev/vitals).
const LIMITS = { lcp: [2500, 4000], cls: [0.1, 0.25], inp: [200, 500] };

export function rate(measure, value) {
  const [good, poor] = LIMITS[measure];
  if (value <= good) return 'good';
  return value <= poor ? 'fair' : 'poor';
}

const optedOut = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';

function send(path, options) {
  navigator.sendBeacon(countUrl(ACCOUNT, path, { screen: `${screen.width},${screen.height},${devicePixelRatio}`, ...options }));
}

/** Counts each section once per visit. */
const seen = new Set();
export function countSection(route) {
  if (!active || seen.has(route)) return;
  seen.add(route);
  send(`/${route}`, { title: document.title, referrer: seen.size === 1 ? document.referrer : '' });
}

function watchErrors() {
  let sent = 0;
  const report = (error) => {
    if (sent++ < MAX_ERRORS) send(`error: ${String(error?.message ?? error).slice(0, 120)}`, { event: true });
  };
  window.addEventListener('error', (event) => report(event.error ?? event.message));
  window.addEventListener('unhandledrejection', (event) => report(event.reason));
}

/** Measures how fast the page felt, and sends it when the visitor leaves. */
function watchSpeed() {
  const values = {};
  const observe = (type, read, options) => {
    try {
      new PerformanceObserver((list) => list.getEntries().forEach(read)).observe({ type, buffered: true, ...options });
    } catch {
      // This browser does not have that measure.
    }
  };
  observe('largest-contentful-paint', (entry) => (values.lcp = entry.startTime));
  observe('layout-shift', (entry) => entry.hadRecentInput || (values.cls = (values.cls ?? 0) + entry.value));
  observe('event', (entry) => entry.interactionId && (values.inp = Math.max(values.inp ?? 0, entry.duration)), { durationThreshold: 40 });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') return;
    for (const [name, value] of Object.entries(values)) send(`speed: ${name} ${rate(name, value)}`, { event: true });
    for (const name of Object.keys(values)) delete values[name];
  });
}

const active = Boolean(ACCOUNT) && typeof window !== 'undefined' && !optedOut();
if (active) {
  watchErrors();
  watchSpeed();
}
