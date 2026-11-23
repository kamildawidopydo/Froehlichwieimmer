import { useCallback, useEffect, useRef, useState } from 'react';
import { apiUrl } from '@/lib/apiBase';

const PAGE_SIZE = 20;
const MORE_SIZE = 10;
const CURRENT_MAX = 40;
const POLL_MS = 15 * 60 * 1000;

const fetchPage = async ({ category, q, offset, limit, scope, signal }) => {
  const params = new URLSearchParams({ category, q, offset: String(offset), limit: String(limit), scope });
  const res = await fetch(apiUrl(`/api/market-news?${params}`), { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

const dedupe = (prev, next) => {
  const seen = new Set(prev.map((i) => i.id));
  return [...prev, ...next.filter((i) => !seen.has(i.id))];
};

/** Aktuelle Meldungen (letzte 24 h) + separat gekennzeichnetes Archiv. */
export const useMarketNews = ({ category, q }) => {
  const [items, setItems] = useState([]);
  const [archive, setArchive] = useState([]);
  const [currentTotal, setCurrentTotal] = useState(0);
  const [archiveTotal, setArchiveTotal] = useState(0);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [sources, setSources] = useState([]);
  const [unavailable, setUnavailable] = useState([]);
  const [status, setStatus] = useState('loading');
  const [loadingMore, setLoadingMore] = useState(false);
  const ctrl = useRef(null);

  const archiveLen = useRef(0);
  archiveLen.current = archive.length;

  const load = useCallback(async (silent = false) => {
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    const signal = ctrl.current.signal;
    if (!silent) setStatus('loading');
    try {
      const c = await fetchPage({ category, q, offset: 0, limit: CURRENT_MAX, scope: 'current', signal });
      const need = Math.max(PAGE_SIZE - c.items.length, silent ? archiveLen.current : 0, 0);
      const a = await fetchPage({ category, q, offset: 0, limit: Math.max(need, 1), scope: 'archive', signal });
      setItems(c.items);
      setCurrentTotal(c.total);
      setArchive(need ? a.items : []);
      setArchiveTotal(a.total);
      setUpdatedAt(c.updated_at);
      setSources(c.sources || []);
      setUnavailable(c.unavailable_sources || []);
      setStatus('ready');
    } catch (e) {
      if (e.name !== 'AbortError' && !silent) setStatus('error');
    }
  }, [category, q]);

  useEffect(() => {
    load();
    const id = setInterval(() => load(true), POLL_MS);
    return () => { clearInterval(id); ctrl.current?.abort(); };
  }, [load]);

  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    try {
      if (items.length < currentTotal) {
        const d = await fetchPage({ category, q, offset: items.length, limit: MORE_SIZE, scope: 'current' });
        setItems((prev) => dedupe(prev, d.items));
        setCurrentTotal(d.total);
      } else {
        const d = await fetchPage({ category, q, offset: archive.length, limit: MORE_SIZE, scope: 'archive' });
        setArchive((prev) => dedupe(prev, d.items));
        setArchiveTotal(d.total);
      }
    } catch {
      /* Folgeseite fehlgeschlagen — bestehende Liste bleibt sichtbar */
    } finally {
      setLoadingMore(false);
    }
  }, [category, q, items.length, archive.length, currentTotal]);

  const total = currentTotal + archiveTotal;
  const loaded = items.length + archive.length;
  return { items, archive, total, loaded, updatedAt, sources, unavailable, status, loadingMore, loadMore, reload: load };
};
