import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, Newspaper } from 'lucide-react';
import { apiUrl } from '@/lib/apiBase';
import { cn } from '@/lib/utils';
import CompanyLogo from '@/components/CompanyLogo';
import { formatNewsTime } from '@/components/market-news/newsMeta';

const FIRST = 20;
const MORE = 10;
const POLL_MS = 15 * 60 * 1000;

export const fetchCompanyNews = async (params) => {
  const p = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const r = await fetch(apiUrl(`/api/company-news?${p}`));
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

export const mergeNews = (prev, next) => [...prev, ...next.filter((i) => !prev.some((x) => x.id === i.id))];

const useCompanyNews = (symbols, selected) => {
  const [s, setS] = useState({ status: 'loading', items: [], total: 0, covered: [], sources: [] });
  const key = symbols.join(',');

  const load = useCallback(async (silent) => {
    if (!silent) setS((p) => ({ ...p, status: 'loading' }));
    try {
      const d = await fetchCompanyNews({ symbols: key, scope: 'all', limit: FIRST, per_company: selected ? 0 : 4 });
      setS({ status: 'ready', items: d.items, total: d.total, covered: d.covered_symbols, sources: d.sources });
    } catch {
      if (!silent) setS((p) => ({ ...p, status: 'error' }));
    }
  }, [key, selected]);

  useEffect(() => {
    load(false);
    const id = setInterval(() => load(true), POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  const more = useCallback(async () => {
    const d = await fetchCompanyNews({ symbols: key, scope: 'all', offset: s.items.length, limit: MORE, per_company: selected ? 0 : 4 });
    setS((p) => ({ ...p, items: mergeNews(p.items, d.items) }));
  }, [key, s.items.length, selected]);

  return { ...s, more };
};

export const NewsTags = ({ it }) => (
  <>
    {it.is_archive && <span className="rounded-full bg-[#DCEAF5] px-1.5 py-px text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#0B2D59]/70">Archiv</span>}
    {it.translated && <span className="rounded-full bg-[#FFF3EB] px-1.5 py-px text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#FF6500]" title={it.original_title || ''}>Übersetzt</span>}
  </>
);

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
        <span className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FF6500]">
          {it.company_name} <NewsTags it={it} />
        </span>
        <span className="mt-0.5 block overflow-hidden text-[14px] font-semibold leading-snug text-[#0B2D59] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] group-hover:text-[#FF6500]">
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
  if (!n.items.length) {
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
      <ul className="mt-4 grid gap-3 md:grid-cols-2 min-[1600px]:grid-cols-1">
        {n.items.map((it, i) => <NewsItem key={it.id} it={it} testId={`company-news-item-${i}`} />)}
      </ul>
      {n.items.length < n.total && (
        <button type="button" onClick={n.more} data-testid="company-news-more" className="mt-4 w-full rounded-full border border-[#FF6500]/40 bg-[#FFFFFF] py-2.5 text-[13px] font-semibold text-[#FF6500] transition-colors duration-200 hover:bg-[#FFF3EB]">
          Weitere Meldungen laden
        </button>
      )}
    </>
  );
};

export default function CompanyNewsPanel({ items, selected, onSelect, className }) {
  const symbols = selected ? [selected.symbol] : items.map((i) => i.symbol);
  const n = useCompanyNews(symbols, selected);
  return (
    <aside className={cn('flex flex-col rounded-[22px] border border-[#DCEAF5] bg-[#EFF9FF] p-4 sm:p-5', className)} data-testid="company-news-panel" aria-labelledby="company-news-heading">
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
      <div className="max-h-[680px] min-h-0 overflow-y-auto [scrollbar-width:thin] min-[1600px]:-mr-2 min-[1600px]:max-h-none min-[1600px]:flex-1 min-[1600px]:pr-2" data-testid="company-news-scroll">
        <Body n={n} selected={selected} />
      </div>
      <p className="mt-4 text-[10.5px] leading-snug text-[#0B2D59]/55">
        Offizielle Pressemeldungen der Unternehmen, automatisch alle 15 Minuten geprüft. „Archiv“ = älter als 24 Stunden, „Übersetzt“ = aus dem Englischen übertragen.
      </p>
    </aside>
  );
}
