import { useCallback, useEffect, useRef, useState } from 'react';
import { apiUrl } from '@/lib/apiBase';

const PAGE_SIZE = 20;
const MORE_SIZE = 10;
const POLL_MS = 15 * 60 * 1000;

const fetchPage = async ({ category, q, offset, limit, signal }) => {
  const params = new URLSearchParams({ category, q, offset: String(offset), limit: String(limit) });
  const res = await fetch(apiUrl(`/api/market-news?${params}`), { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

export const useMarketNews = ({ category, q }) => {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [sources, setSources] = useState([]);
  const [status, setStatus] = useState('loading');
  const [loadingMore, setLoadingMore] = useState(false);
  const ctrl = useRef(null);

  const load = useCallback(async (silent = false) => {
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    if (!silent) setStatus('loading');
    try {
      const d = await fetchPage({ category, q, offset: 0, limit: PAGE_SIZE, signal: ctrl.current.signal });
      setItems(d.items);
      setTotal(d.total);
      setUpdatedAt(d.updated_at);
      setSources(d.sources || []);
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
      const d = await fetchPage({ category, q, offset: items.length, limit: MORE_SIZE });
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.id));
        return [...prev, ...d.items.filter((i) => !seen.has(i.id))];
      });
      setTotal(d.total);
    } catch {
      /* Folgeseite fehlgeschlagen — bestehende Liste bleibt sichtbar */
    } finally {
      setLoadingMore(false);
    }
  }, [category, q, items.length]);

  return { items, total, updatedAt, sources, status, loadingMore, loadMore, reload: load };
};
