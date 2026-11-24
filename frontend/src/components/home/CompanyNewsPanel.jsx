import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, Newspaper } from 'lucide-react';
import { apiUrl } from '@/lib/apiBase';
import { cn } from '@/lib/utils';
import CompanyLogo from '@/components/CompanyLogo';
import { formatNewsTime } from '@/components/market-news/newsMeta';

const PAGE = 6;
const POLL_MS = 15 * 60 * 1000;

const get = async (symbols, scope, offset, limit) => {
  const p = new URLSearchParams({ symbols: symbols.join(','), scope, offset: String(offset), limit: String(limit) });
  const r = await fetch(apiUrl(`/api/company-news?${p}`));
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

const useCompanyNews = (symbols) => {
  const [s, setS] = useState({ status: 'loading', current: [], archive: [], ct: 0, at: 0, covered: [], sources: [] });
  const key = symbols.join(',');

  const load = useCallback(async (silent) => {
    if (!silent) setS((p) => ({ ...p, status: 'loading' }));
    try {
      const syms = key.split(',');
      const c = await get(syms, 'current', 0, 20);
      const a = await get(syms, 'archive', 0, Math.max(PAGE - c.items.length, 1));
      setS({ status: 'ready', current: c.items, archive: c.items.length >= PAGE ? [] : a.items, ct: c.total, at: a.total,
        covered: c.covered_symbols, sources: c.sources });
    } catch {
      if (!silent) setS((p) => ({ ...p, status: 'error' }));
    }
  }, [key]);

  useEffect(() => {
    load(false);
    const id = setInterval(() => load(true), POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  const more = useCallback(async () => {
    const d = await get(key.split(','), 'archive', s.archive.length, PAGE);
    setS((p) => ({ ...p, archive: [...p.archive, ...d.items.filter((i) => !p.archive.some((x) => x.id === i.id))], at: d.total }));
  }, [key, s.archive.length]);

  return { ...s, more };
};

const NewsItem = ({ it, testId }) => (
  <li>
    <a
      href={it.link}
      target="_blank"
      rel="noopener noreferrer"
      data-testid={testId}
      className="group flex gap-3 rounded-2xl border border-[#DCEAF5] bg-[#FFFFFF] p-3 shadow-[0_10px_24px_-20px_rgba(11,45,89,0.45)] transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-18px_rgba(11,45,89,0.45)]"
    >
      <CompanyLogo symbol={it.symbol} name={it.company_name} />
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FF6500]">{it.company_name}</span>
        <span className="mt-0.5 block text-[14px] font-semibold leading-snug text-[#0B2D59] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] overflow-hidden group-hover:text-[#FF6500]">
          {it.title}
        </span>
        <span className="mt-1.5 flex items-center gap-1 text-[11.5px] text-[#0B2D59]/60">
          {formatNewsTime(it.published_at)} · {it.source}
          <ArrowUpRight className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden />
        </span>
      </span>
    </a>
  </li>
);

const Body = ({ n, selected }) => {
  if (n.status === 'loading') return <div className="mt-4 space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-[#DCEAF5]/60" />)}</div>;
  if (n.status === 'error') return <p className="mt-4 text-[13px] text-[#0B2D59]/70" data-testid="company-news-error">Nachrichten derzeit nicht erreichbar.</p>;
  if (!n.current.length && !n.archive.length) {
    const uncovered = selected && !n.covered.includes(selected.symbol);
    return (
      <p className="mt-4 rounded-2xl border border-dashed border-[#DCEAF5] bg-[#FFFFFF] p-4 text-[13px] leading-relaxed text-[#0B2D59]/75" data-testid="company-news-empty">
        {uncovered
          ? `Für ${selected.company_name || selected.symbol} ist noch keine frei nutzbare Nachrichtenquelle angebunden.`
          : 'Aktuell keine Unternehmensmeldungen verfügbar.'}
      </p>
    );
  }
  return (
    <>
      {n.current.length > 0 && <ul className="mt-4 grid gap-3 md:grid-cols-2 min-[1600px]:grid-cols-1">{n.current.map((it, i) => <NewsItem key={it.id} it={it} testId={`company-news-item-${i}`} />)}</ul>}
      {n.archive.length > 0 && (
        <div className="mt-5" data-testid="company-news-archive">
          <p className="border-b border-[#DCEAF5] pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0B2D59]/60">
            Archiv · älter als 24 Stunden
          </p>
          <ul className="mt-3 grid gap-3 md:grid-cols-2 min-[1600px]:grid-cols-1">{n.archive.map((it, i) => <NewsItem key={it.id} it={it} testId={`company-news-archive-${i}`} />)}</ul>
        </div>
      )}
      {n.archive.length < n.at && (
        <button type="button" onClick={n.more} data-testid="company-news-more" className="mt-4 w-full rounded-full border border-[#FF6500]/40 bg-[#FFFFFF] py-2.5 text-[13px] font-semibold text-[#FF6500] transition-colors duration-200 hover:bg-[#FFF3EB]">
          Weitere Meldungen laden
        </button>
      )}
    </>
  );
};

export default function CompanyNewsPanel({ items, selected, onSelect, className }) {
  const symbols = selected ? [selected.symbol] : items.map((i) => i.symbol);
  const n = useCompanyNews(symbols);
  return (
    <aside className={cn('rounded-[22px] border border-[#DCEAF5] bg-[#EFF9FF] p-4 sm:p-5', className)} data-testid="company-news-panel" aria-labelledby="company-news-heading">
      <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0B2D59]/70">
        <Newspaper className="h-3.5 w-3.5 text-[#FF6500]" strokeWidth={2} aria-hidden /> {selected ? selected.company_name || selected.symbol : 'Alle Unternehmen der Tabelle'}
      </p>
      <h3 id="company-news-heading" className="mt-2 font-display text-[1.3rem] font-semibold leading-tight text-[#0B2D59]">
        Aktuelle Börsen- &amp; Unternehmens&shy;nachrichten
      </h3>
      <label className="mt-3 block">
        <span className="sr-only">Unternehmen wählen</span>
        <select
          value={selected?.symbol || ''}
          onChange={(e) => onSelect(items.find((i) => i.symbol === e.target.value) || null)}
          data-testid="company-news-select"
          className="w-full rounded-xl border border-[#DCEAF5] bg-[#FFFFFF] px-3 py-2 text-[13.5px] font-medium text-[#0B2D59] focus:outline-none focus:ring-2 focus:ring-[#FF6500]/30"
        >
          <option value="">Alle Unternehmen</option>
          {items.map((i) => <option key={i.symbol} value={i.symbol}>{i.company_name || i.symbol}</option>)}
        </select>
      </label>
      <Body n={n} selected={selected} />
      <p className="mt-4 text-[10.5px] leading-snug text-[#0B2D59]/55">
        Offizielle Pressemeldungen der Unternehmen ({n.sources.join(', ')}), automatisch alle 15 Minuten geprüft. Überschrift und Link zum Original.
      </p>
    </aside>
  );
}
