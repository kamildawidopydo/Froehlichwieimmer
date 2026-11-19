import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SectionWaves from '@/components/home/SectionWaves';
import { SectionHead } from '@/components/nachhaltig/Eyebrow';
import PickButton from '@/components/nachhaltig/PickButton';
import { Spark } from '@/components/nachhaltig/CompanyCard';
import { getApiBase } from '@/lib/apiBase';
import { THEME_FILTERS } from '@/data/nachhaltigeInfo';
import { COMPANIES } from '@/data/nachhaltigeProfile';

const RANGES = [['1d', '1 Tag'], ['1w', '1 Woche'], ['1mo', '1 Monat'], ['1y', '1 Jahr']];
const num = (v, d = 2) => new Intl.NumberFormat('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
const sign = (v) => (v > 0 ? '+' : '');
const stamp = (iso) => new Date(iso).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });

function Pills({ items, value, onChange, prefix, label }) {
  return (
    <div className="flex flex-wrap justify-center gap-2" role="tablist" aria-label={label}>
      {items.map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} onClick={() => onChange(k)}
          className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-[background-color,color] duration-200 ${value === k ? 'bg-[#0B2D59] text-[#FFFFFF]' : 'bg-[#FFFFFF] text-[#0B2D59] ring-1 ring-[#0B2D59]/12 hover:text-[#FF6500]'}`}
          data-testid={`${prefix}-${k}`}>{l}</button>
      ))}
    </div>
  );
}

function Row({ c, q }) {
  const ok = q?.available;
  const up = (q?.change_pct ?? 0) >= 0;
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-t border-[#0B2D59]/10 py-4 md:grid-cols-[1.6fr_1fr_1fr_140px_auto]" data-testid={`market-row-${c.ticker}`}>
      <div className="min-w-0">
        <p className="truncate font-display text-[1.05rem] text-[#0B2D59]">{c.brand}</p>
        <p className="truncate text-[12px] text-[#0B2D59]/60">{c.ticker} · {c.exchange}</p>
      </div>
      {ok ? (
        <>
          <div className="text-right md:text-left" data-testid="market-price">
            <p className="text-[15px] font-semibold tabular-nums text-[#0B2D59]">{num(q.price_eur)} €</p>
            <p className="text-[11.5px] tabular-nums text-[#0B2D59]/60">{q.native_currency !== 'EUR' ? `${num(q.price_native)} ${q.native_currency} · in EUR umgerechnet` : 'Kurswährung EUR'}</p>
          </div>
          <div className="col-span-2 md:col-span-1" data-testid="market-change">
            {q.change_pct != null ? (
              <p className={`text-[13.5px] font-semibold tabular-nums ${up ? 'text-[#137333]' : 'text-[#C62828]'}`}>
                {sign(q.change_pct)}{num(q.change_pct)} % <span className="whitespace-nowrap font-medium">({sign(q.change_native)}{num(q.change_native)} {q.native_currency})</span>
              </p>
            ) : <p className="text-[12.5px] text-[#0B2D59]/55">Tagesveränderung nicht verfügbar</p>}
            <p className="text-[11px] text-[#0B2D59]/55" data-testid="market-asof">Kursstand {stamp(q.as_of)}{q.data_status === 'stale' ? ' · letzter verfügbarer Kurs' : ''}</p>
          </div>
          <div className="col-span-2 md:col-span-1">
            {q.series ? <Spark closes={q.series} className="h-9 w-full" /> : <p className="text-[11.5px] text-[#0B2D59]/50">Kein Verlauf verfügbar</p>}
          </div>
        </>
      ) : <p className="col-span-1 text-right text-[12.5px] text-[#0B2D59]/55 md:col-span-3 md:text-left" data-testid="market-missing">Kursdaten derzeit nicht verfügbar</p>}
      <Link to={`/aktien/${encodeURIComponent(c.symbol)}`} className="group col-span-2 inline-flex items-center gap-1 text-[13px] font-semibold text-[#FF6500] hover:text-[#E85400] md:col-span-1" data-testid={`market-link-${c.ticker}`}>
        Kursdetails <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </li>
  );
}

export default function MarketOverview({ onInquire }) {
  const [filter, setFilter] = useState('all');
  const [range, setRange] = useState('1mo');
  const [data, setData] = useState({ items: {}, loading: true });
  useEffect(() => {
    const ctrl = new AbortController();
    setData((d) => ({ ...d, loading: true }));
    fetch(`${getApiBase()}/api/content/sustainable-market?range=${range}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setData({ items: d.items || {}, loading: false }))
      .catch((e) => { if (e?.name !== 'AbortError') { setData({ items: {}, loading: false }); } });
    return () => ctrl.abort();
  }, [range]);
  const list = filter === 'all' ? COMPANIES : COMPANIES.filter((c) => c.themes.includes(filter));
  return (
    <section id="boersenueberblick" className="relative scroll-mt-20 overflow-hidden py-16" aria-labelledby="market-heading" data-testid="market-overview">
      <SectionWaves />
      <div className="relative mx-auto max-w-[1100px] px-5 sm:px-8">
        <SectionHead eyebrow="Börsenüberblick" id="market-heading">Nachhaltige Aktien & <span className="text-[#FF6500]">Zukunftsbranchen</span></SectionHead>
        <p className="mx-auto mt-4 max-w-[46rem] text-center text-[14.5px] leading-relaxed text-[#0B2D59]/75">
          Verfolgen Sie die Kursentwicklung ausgewählter börsennotierter Unternehmen aus erneuerbaren Energien, strategischen Rohstoffen, Technologie und nachhaltigkeitsbezogenen Wirtschaftsbereichen.
        </p>
        <div className="mt-8 space-y-3" data-testid="market-controls">
          <Pills items={THEME_FILTERS} value={filter} onChange={setFilter} prefix="market-filter" label="Börsenüberblick filtern" />
          <Pills items={RANGES} value={range} onChange={setRange} prefix="market-range" label="Zeitraum des Kursverlaufs" />
        </div>
        <ul className={`mt-8 transition-opacity duration-200 ${data.loading ? 'opacity-60' : ''}`} data-testid="market-list">
          {list.map((c) => <Row key={c.symbol} c={c} q={data.items[c.symbol]} />)}
        </ul>
        <p className="mt-6 text-center text-[11.5px] leading-relaxed text-[#0B2D59]/55" data-testid="market-note">
          Kurse aus der bestehenden Kursdatenanbindung der Website, zeitverzögert. Tagesveränderung gegenüber dem Schlusskurs des vorherigen Handelstags in der Kurswährung. Ausländische Kurse in Euro umgerechnet mit dem Wechselkurs zum jeweiligen Zeitpunkt. Vergangene Entwicklungen sind kein verlässlicher Indikator für künftige Ergebnisse; keine Anlageempfehlung.
        </p>
        <div className="mt-6 flex justify-center">
          <PickButton onClick={onInquire} testid="market-inquire-btn">Interesse an nachhaltigen Aktien? Beratung anfragen</PickButton>
        </div>
      </div>
    </section>
  );
}
