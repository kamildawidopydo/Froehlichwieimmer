import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, TrendingUp, Landmark, Target } from 'lucide-react';
import { fetchHomepageStockBundle } from '@/services/stockBundleService';
import DeutschlandFokusTable, { fmtPct, fmtMcap, fmtSignedPct } from '@/components/home/DeutschlandFokusTable';

// Session 81.03 — erweitertes DE-Universe (21 Titel, aus HOMEPAGE_BUNDLE_SYMBOLS).
const DE_SYMBOLS = [
  'SAP', 'SIE', 'ALV', 'DBK', 'IFX', 'RHM',
  'DTE', 'MUV2', 'BAS', 'MBG', 'BMW', 'VOW3',
  'EOAN', 'RWE', 'HEN3', 'BEI', 'ENR', 'DHL',
  'VNA', 'CBK', 'ADS',
];

const HighlightCard = ({ item, testId, Icon, label, value }) => (
  <Link
    to={`/aktien/${item.symbol}`}
    data-testid={testId}
    className="group rounded-2xl border border-[#DCEAF5] bg-[#FFFFFF] p-5 shadow-[0_14px_34px_-22px_rgba(11,45,89,0.4)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-22px_rgba(11,45,89,0.5)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]/40"
  >
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF9FF] text-[#0B2D59]">
        <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
      </span>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0B2D59]/70">{label}</p>
    </div>
    <p className="mt-4 text-[26px] font-semibold leading-none tabular-nums text-[#0B2D59]">{value}</p>
    <p className="mt-4 text-[15px] font-semibold text-[#0B2D59] transition-colors group-hover:text-[#FF6500]">
      {item.company_name || item.symbol}
    </p>
    <p className="mt-0.5 font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#0B2D59]/55">{item.symbol}</p>
  </Link>
);

const Waves = () => (
  <>
    <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-24 w-full" viewBox="0 0 1440 96" preserveAspectRatio="none">
      <path d="M0 40 C 240 90, 480 0, 720 36 S 1200 84, 1440 30 L1440 0 L0 0 Z" fill="#DCEFFC" fillOpacity="0.7" />
    </svg>
    <svg aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full" viewBox="0 0 1440 96" preserveAspectRatio="none">
      <path d="M0 60 C 260 10, 520 96, 760 56 S 1220 16, 1440 64 L1440 96 L0 96 Z" fill="#DCEFFC" fillOpacity="0.7" />
      <polyline points="0,80 180,70 360,74 540,58 720,64 900,48 1080,54 1260,40 1440,46" fill="none" stroke="#0B2D59" strokeOpacity="0.06" strokeWidth="2" />
    </svg>
  </>
);

const DeutschlandFokus = () => {
  const [state, setState] = useState({ loading: true, items: [] });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await fetchHomepageStockBundle();
        if (alive) {
          const filtered = (data.items || []).filter((it) => DE_SYMBOLS.includes(it.symbol));
          setState({ loading: false, items: filtered });
        }
      } catch {
        if (alive) setState({ loading: false, items: [] });
      }
    })();
    return () => { alive = false; };
  }, []);

  const items = state.items;
  const hasRealData = items.some((it) => it && it.previous_close != null);

  const highlights = useMemo(() => {
    if (!items.length) return null;
    const finite = (v) => v != null && Number.isFinite(Number(v));
    const withYield = items.filter((i) => finite(i.dividend_yield) && Number(i.dividend_yield) > 0);
    const withMcap  = items.filter((i) => finite(i.market_cap)     && Number(i.market_cap)     > 0);
    const withDist  = items.filter((i) => finite(i.distance_from_high_pct));
    const pickMax = (arr, key) => arr.length ? arr.reduce((a, b) => Number(a[key]) >= Number(b[key]) ? a : b) : null;
    const pickMinAbs = (arr, key) => arr.length ? arr.reduce((a, b) => Math.abs(Number(a[key])) <= Math.abs(Number(b[key])) ? a : b) : null;
    return {
      topYield:    pickMax(withYield, 'dividend_yield'),
      topMcap:     pickMax(withMcap, 'market_cap'),
      nearestHigh: pickMinAbs(withDist, 'distance_from_high_pct'),
    };
  }, [items]);

  return (
    <section
      id="home-deutschland-fokus"
      aria-labelledby="home-deutschland-fokus-heading"
      data-testid="home-deutschland-fokus"
      className="relative overflow-hidden border-t border-bank-border bg-[linear-gradient(180deg,#EFF9FF_0%,#FFFFFF_55%,#EFF9FF_100%)] py-20 sm:py-24 lg:py-28"
    >
      <Waves />
      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
        <header className="mx-auto max-w-3xl text-center">
          <p className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#0B2D59]">
            <span aria-hidden className="h-[2px] w-8 rounded-full bg-[#FF6500]" />
            Aktien-Cockpit
          </p>
          <h2
            id="home-deutschland-fokus-heading"
            className="mt-5 font-display text-[2.1rem] font-normal leading-[1.1] tracking-tight text-[#0B2D59] sm:text-[2.75rem] lg:text-[3.1rem]"
          >
            Deutschland im <span className="text-[#FF6500]">Fokus</span>
          </h2>
          <p className="mx-auto mt-6 max-w-[38rem] text-[15.5px] leading-relaxed text-[#0B2D59]/75 sm:text-base">
            Ausgewählte deutsche Unternehmen und wichtige Kennzahlen auf einen Blick.
          </p>
        </header>

        {state.loading ? (
          <div className="mt-12 space-y-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-[#DCEAF5]/60" />
            ))}
          </div>
        ) : !hasRealData ? (
          <p className="mt-12 text-center text-[13px] text-[#0B2D59]/70" data-testid="deutschland-fokus-empty">
            Aktienkennzahlen aktuell nicht verfügbar.
          </p>
        ) : (
          <>
            {highlights && (highlights.topYield || highlights.topMcap || highlights.nearestHigh) && (
              <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5" data-testid="deutschland-fokus-highlights">
                {highlights.topYield && (
                  <HighlightCard item={highlights.topYield} testId="de-highlight-yield" Icon={TrendingUp} label="Höchste Dividendenrendite im Vergleich" value={fmtPct(highlights.topYield.dividend_yield)} />
                )}
                {highlights.topMcap && (
                  <HighlightCard item={highlights.topMcap} testId="de-highlight-mcap" Icon={Landmark} label="Größte Marktkapitalisierung" value={fmtMcap(highlights.topMcap.market_cap)} />
                )}
                {highlights.nearestHigh && (
                  <HighlightCard item={highlights.nearestHigh} testId="de-highlight-near-high" Icon={Target} label="Nächster am 52W-Hoch" value={fmtSignedPct(highlights.nearestHigh.distance_from_high_pct)} />
                )}
              </div>
            )}

            <div className="mt-10">
              <DeutschlandFokusTable items={items} />
            </div>

            <p className="mt-7 text-center font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#0B2D59]/80" data-testid="deutschland-fokus-provenance">
              Datenstand yfinance-Cache · Kurse können zeitverzögert sein
            </p>

            <div className="mt-8 flex justify-center">
              <Link
                to="/comparison"
                data-testid="deutschland-fokus-compare-cta"
                className="group/cmp inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#FF6500] px-7 py-2 text-[15px] font-semibold text-[#FFFFFF] shadow-[0_12px_26px_-12px_rgba(255,101,0,0.75)] transition-[background-color,box-shadow] duration-200 hover:bg-[#E85C00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]/40 focus-visible:ring-offset-2"
              >
                Aktien vergleichen
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/cmp:translate-x-0.5" strokeWidth={2} aria-hidden />
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default DeutschlandFokus;
