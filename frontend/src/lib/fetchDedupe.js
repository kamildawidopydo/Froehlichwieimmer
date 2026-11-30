// Bündelt identische, gleichzeitig laufende GET-Anfragen an /api/ zu einer einzigen Netzwerkanfrage.
// Jeder Aufrufer erhält eine eigene Kopie der Antwort; nach Abschluss bleibt das Ergebnis 1,5 s
// wiederverwendbar (fängt doppelte Effekte und mehrfach eingebundene Widgets ab). Auth-Routen ausgenommen.
const WINDOW_MS = 1500;
const inflight = new Map();

export function installFetchDedupe() {
  if (typeof window === 'undefined' || window.__fetchDedupeInstalled) return;
  window.__fetchDedupeInstalled = true;
  const original = window.fetch.bind(window);
  window.fetch = (input, init = {}) => {
    const url = typeof input === 'string' ? input : input?.url;
    const method = (init.method || (typeof input !== 'string' && input?.method) || 'GET').toUpperCase();
    if (method !== 'GET' || !url || !url.includes('/api/') || url.includes('/api/auth/') || init.body || init.signal) {
      return original(input, init);
    }
    const key = `${url}|${init.credentials || ''}`;
    const hit = inflight.get(key);
    if (hit) return hit.then((r) => r.clone());
    const p = original(input, init).then((r) => {
      setTimeout(() => inflight.delete(key), WINDOW_MS);
      return r;
    }, (err) => {
      inflight.delete(key);
      throw err;
    });
    inflight.set(key, p);
    return p.then((r) => r.clone());
  };
}
