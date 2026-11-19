import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getApiBase } from '@/lib/apiBase';
import { NewsThumb, fmtNewsDate } from '@/components/nachhaltig/NewsThumb';

export const POT_FALLBACK = '/images/nachhaltig/technologie.webp';
const PAGE = 5;

function NewsRow({ n }) {
  const to = `/aktien-nachrichten/${n.slug}`;
  return (
    <li className="flex gap-3.5 border-b border-[#DCEAF5] py-3.5 last:border-b-0" data-testid={`potenzial-news-item-${n.id}`}>
      <Link to={to} className="shrink-0" tabIndex={-1} aria-hidden>
        <NewsThumb n={n} fallback={POT_FALLBACK} className="h-[64px] w-[92px] rounded-lg" />
      </Link>
      <div className="min-w-0 flex-1">
        <h4 className="text-[14px] font-semibold leading-snug text-[#0B2D59]">
          <Link to={to} className="line-clamp-2 hover:text-[#FF6500]" data-testid="potenzial-news-title-link">{n.title}</Link>
        </h4>
        <p className="mt-0.5 text-[11.5px] text-[#0B2D59]/55" data-testid="potenzial-news-meta">{fmtNewsDate(n.published_at)} | {n.company}{n.source_name ? ` · ${n.source_name}` : ''}</p>
        {n.summary ? <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[#0B2D59]/70">{n.summary}</p> : null}
        <Link to={to} className="group mt-1 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#FF6500] hover:text-[#E85C00]" data-testid="potenzial-news-read-link">
          Nachricht lesen <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </li>
  );
}

function useNews(symbol) {
  const [s, setS] = useState({ items: [], hasMore: false, loading: true, companies: [] });
  const load = useCallback((offset, append) => {
    const q = new URLSearchParams({ limit: String(PAGE), offset: String(offset) });
    if (symbol) q.set('symbol', symbol);
    return fetch(`${getApiBase()}/api/content/potenzial-news?${q}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setS((p) => ({ items: append ? [...p.items, ...d.items] : d.items, hasMore: d.has_more, loading: false, companies: d.companies || p.companies })))
      .catch(() => setS((p) => ({ ...p, loading: false })));
  }, [symbol]);
  useEffect(() => {
    setS((p) => ({ ...p, loading: true }));
    load(0, false);
    const id = setInterval(() => load(0, false), 15 * 60000);
    return () => clearInterval(id);
  }, [load]);
  return [s, load];
}

export default function PotenzialNews() {
  const [symbol, setSymbol] = useState('');
  const [s, load] = useNews(symbol);
  return (
    <aside className="min-w-0 rounded-[22px] border border-[#DCEAF5] bg-[#FFFFFF] p-5 sm:p-6" data-testid="potenzial-news">
      <h3 className="font-display text-[1.35rem] leading-tight text-[#0B2D59]">Aktuelle <span className="text-[#FF6500]">Aktien-Nachrichten</span></h3>
      <p className="mt-1 text-[13px] text-[#0B2D59]/65">Kurzmeldungen zu den Unternehmen aus unserer Potenzial-Liste.</p>
      <label className="mt-3 flex items-center gap-2 text-[12px] text-[#0B2D59]/65">
        Unternehmen
        <select value={symbol} onChange={(e) => setSymbol(e.target.value)} data-testid="potenzial-news-filter"
          className="min-h-[36px] flex-1 rounded-full border border-[#DCEAF5] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#0B2D59] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]/40">
          <option value="">Alle Unternehmen</option>
          {s.companies.map((c) => <option key={c.symbol} value={c.symbol}>{c.name}</option>)}
        </select>
      </label>
      <ul className="mt-2">{s.items.map((n) => <NewsRow key={n.id} n={n} />)}</ul>
      {s.loading && !s.items.length ? <p className="py-6 text-[13px] text-[#0B2D59]/50">Nachrichten werden geladen …</p> : null}
      {!s.loading && !s.items.length ? <p className="py-6 text-[13px] text-[#0B2D59]/65" data-testid="potenzial-news-empty">Aktuell liegen keine neuen Unternehmensmeldungen vor.</p> : null}
      {s.hasMore ? (
        <button type="button" onClick={() => load(s.items.length, true)} data-testid="potenzial-news-more"
          className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#FF6500]/40 px-4 text-[13px] font-semibold text-[#FF6500] transition-colors duration-200 hover:bg-[#FF6500]/5">
          Weitere Aktien-Nachrichten <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </button>
      ) : null}
      <p className="mt-4 border-t border-[#DCEAF5] pt-3 text-[10.5px] leading-relaxed text-[#0B2D59]/55" data-testid="potenzial-news-disclaimer">
        Die dargestellten Nachrichten und Marktinformationen dienen ausschließlich der allgemeinen Information und stellen keine individuelle Anlageempfehlung dar. Aktieninvestitionen sind mit Risiken verbunden.
      </p>
    </aside>
  );
}
