import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import CompanyLogo from '@/components/CompanyLogo';
import { formatNewsTime } from '@/components/market-news/newsMeta';
import { fetchCompanyNews, mergeNews, NewsTags } from '@/components/home/CompanyNewsPanel';

const FIRST = 18;
const MORE = 12;
const CATS = [
  ['alle', 'Alle Nachrichten'], ['dax', 'DAX'], ['unternehmen', 'Unternehmen'], ['quartalszahlen', 'Quartalszahlen'],
  ['dividenden', 'Dividenden'], ['technologie', 'Technologie'], ['automobil', 'Automobil'],
  ['banken', 'Banken & Versicherungen'], ['energie', 'Energie'], ['industrie', 'Industrie'],
];

const Card = ({ it, i, tid }) => (
  <article className="group flex flex-col overflow-hidden rounded-[20px] border border-[#DCEAF5] bg-[#FFFFFF] shadow-[0_18px_40px_-30px_rgba(11,45,89,0.45)] transition-[box-shadow,transform] duration-200 hover:-translate-y-1 hover:shadow-[0_24px_48px_-28px_rgba(11,45,89,0.5)]" data-testid={`${tid}-card-${i}`}>
    <div className="relative aspect-[16/9] overflow-hidden bg-[#DCEAF5]">
      <img src={it.image_url} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      <span className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-[#FFFFFF]/95 py-1 pl-1 pr-3 text-[11px] font-semibold text-[#0B2D59] shadow-sm">
        <CompanyLogo symbol={it.symbol} name={it.company_name} /> {it.symbol}
      </span>
      <span className="absolute bottom-2 right-3 text-[9.5px] text-[#FFFFFF]/85 [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]">Symbolbild</span>
    </div>
    <div className="flex flex-1 flex-col p-5">
      <p className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FF6500]">
        {it.company_name} <NewsTags it={it} />
      </p>
      <h4 className="mt-2 text-[16.5px] font-semibold leading-snug text-[#0B2D59]">{it.title}</h4>
      {it.summary && <p className="mt-2 overflow-hidden text-[13.5px] leading-relaxed text-[#0B2D59]/70 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3]">{it.summary}</p>}
      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <p className="text-[11.5px] leading-snug text-[#0B2D59]/60">{formatNewsTime(it.published_at)}<br />{it.source}</p>
        <a href={it.link} target="_blank" rel="noopener noreferrer" data-testid={`${tid}-read-${i}`} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FF6500] px-3.5 py-2 text-[12.5px] font-semibold text-[#FFFFFF] transition-colors duration-200 hover:bg-[#E85C00]">
          Artikel lesen <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden />
        </a>
      </div>
    </div>
  </article>
);

const useFeed = (cat, symbol, allSymbols, extra) => {
  const [s, setS] = useState({ status: 'loading', items: [], total: 0 });
  const symbols = symbol || allSymbols;
  const ex = JSON.stringify(extra || {});
  const load = useCallback(async () => {
    setS((p) => ({ ...p, status: 'loading' }));
    try {
      const d = await fetchCompanyNews({ ...JSON.parse(ex), symbols, category: cat, scope: 'all', limit: FIRST, per_company: symbol ? 0 : 5 });
      setS({ status: 'ready', items: d.items, total: d.total });
    } catch {
      setS({ status: 'error', items: [], total: 0 });
    }
  }, [cat, symbols, symbol, ex]);
  useEffect(() => { load(); }, [load]);
  const more = async () => {
    const d = await fetchCompanyNews({ ...JSON.parse(ex), symbols, category: cat, scope: 'all', offset: s.items.length, limit: MORE, per_company: symbol ? 0 : 5 });
    setS((p) => ({ ...p, items: mergeNews(p.items, d.items) }));
  };
  return { ...s, more };
};

const DEFAULT_TITLE = <>Aktuelle Entwicklungen an den <span className="text-[#FF6500]">Aktienmärkten</span></>;
const DEFAULT_SUB = 'Unternehmensnachrichten, Marktbewegungen und wirtschaftliche Entwicklungen im Überblick.';

export default function MarketDevelopments({
  companies, extra, cats = CATS, tid = 'market-dev', title = DEFAULT_TITLE, subtitle = DEFAULT_SUB,
}) {
  const [cat, setCat] = useState('alle');
  const [symbol, setSymbol] = useState('');
  const f = useFeed(cat, symbol, companies.map((c) => c.symbol).join(','), extra);
  return (
    <div className="mt-20" data-testid={tid === 'market-dev' ? 'market-developments' : tid}>
      <header className="mx-auto max-w-3xl text-center">
        <h3 className="font-display text-[1.9rem] font-normal leading-[1.15] tracking-tight text-[#0B2D59] sm:text-[2.3rem]">
          {title}
        </h3>
        <p className="mt-4 text-[15px] leading-relaxed text-[#0B2D59]/75">{subtitle}</p>
      </header>
      <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0" role="tablist">
          {cats.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={cat === k} onClick={() => setCat(k)} data-testid={`${tid}-cat-${k}`}
              className={cn('shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors duration-200',
                cat === k ? 'border-[#0B2D59] bg-[#0B2D59] text-[#FFFFFF]' : 'border-[#DCEAF5] bg-[#FFFFFF] text-[#0B2D59] hover:border-[#FF6500]/50 hover:text-[#FF6500]')}>
              {l}
            </button>
          ))}
        </div>
        <select value={symbol} onChange={(e) => setSymbol(e.target.value)} data-testid={`${tid}-company`}
          className="rounded-xl border border-[#DCEAF5] bg-[#FFFFFF] px-3 py-2.5 text-[13.5px] font-medium text-[#0B2D59] focus:outline-none focus:ring-2 focus:ring-[#FF6500]/30 lg:w-64">
          <option value="">Alle Unternehmen</option>
          {companies.map((c) => <option key={c.symbol} value={c.symbol}>{c.company_name || c.symbol}</option>)}
        </select>
      </div>
      {f.status === 'loading' && <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-80 animate-pulse rounded-[20px] bg-[#DCEAF5]/60" />)}</div>}
      {f.status === 'error' && <p className="mt-8 text-center text-[13px] text-[#0B2D59]/70">Nachrichten derzeit nicht erreichbar.</p>}
      {f.status === 'ready' && !f.items.length && (
        <p className="mx-auto mt-8 max-w-xl rounded-2xl border border-dashed border-[#DCEAF5] bg-[#FFFFFF] p-5 text-center text-[13.5px] text-[#0B2D59]/75" data-testid={`${tid}-empty`}>
          Für diese Auswahl liegen derzeit keine Meldungen aus den angebundenen offiziellen Unternehmensquellen vor.
        </p>
      )}
      {f.status === 'ready' && f.items.length > 0 && (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{f.items.map((it, i) => <Card key={it.id} it={it} i={i} tid={tid} />)}</div>
      )}
      {f.status === 'ready' && f.items.length < f.total && (
        <div className="mt-10 flex justify-center">
          <button type="button" onClick={f.more} data-testid={`${tid}-more`} className="rounded-full border border-[#FF6500]/50 bg-[#FFFFFF] px-7 py-3 text-[14px] font-semibold text-[#FF6500] transition-colors duration-200 hover:bg-[#FFF3EB]">
            Weitere Nachrichten laden
          </button>
        </div>
      )}
      <p className="mt-6 text-center text-[11px] text-[#0B2D59]/55">
        Quelle: offizielle Pressemeldungen der Unternehmen · Bilder sind Symbolbilder · „Übersetzt“ = Überschrift und Anriss aus dem Englischen übertragen
      </p>
    </div>
  );
}
