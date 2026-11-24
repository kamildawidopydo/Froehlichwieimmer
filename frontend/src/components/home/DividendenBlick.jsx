import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ChevronDown, ArrowUpDown, Filter } from 'lucide-react';
import { fetchHomepageStockBundle } from '@/services/stockBundleService';
import CompanyLogo from '@/components/CompanyLogo';
import SectionWaves from '@/components/home/SectionWaves';
import DividendenTable, { fmtNum, fmtDate } from '@/components/home/DividendenTable';
import CompanyNewsPanel from '@/components/home/CompanyNewsPanel';
import MarketDevelopments from '@/components/home/MarketDevelopments';

const DIV_CATS = [
  ['alle', 'Alle Nachrichten'], ['dividenden', 'Dividenden'], ['dividendenerhoehung', 'Dividendenerhöhungen'],
  ['dividendenkuerzung', 'Dividendenkürzungen'], ['sonderdividende', 'Sonderdividenden'], ['hauptversammlung', 'Hauptversammlungen'],
  ['quartalszahlen', 'Quartalszahlen'], ['rueckkauf', 'Aktienrückkäufe'], ['deutschland', 'Deutschland'], ['usa', 'USA'],
];

/**
 * Session 81.00 — „Dividenden im Blick" · Investment Cockpit Phase 4
 *
 * Vollständiger Dividenden-Analysebereich für deutsche Anleger.
 * Datenquelle: `/api/stocks/bundle?include_dividends=true` (gemeinsamer
 * Homepage-Bundle, wiederverwendet Fundamentals- + Dividenden-Caches).
 * Keine Fake-Daten, keine Kaufempfehlungen, keine Hochrechnungen.
 * Fehlende Providerwerte → „—".
 */

const REGIONS = [
  { id: 'DE', label: 'Deutschland', symbols: [
    'SAP', 'SIE', 'ALV', 'DBK', 'IFX', 'RHM',
    'DTE', 'MUV2', 'BAS', 'MBG', 'BMW', 'VOW3',
    'EOAN', 'RWE', 'HEN3', 'BEI', 'ENR', 'DHL',
    'VNA', 'CBK', 'ADS',
  ] },
  { id: 'EU', label: 'Europa',      symbols: [] },   // aktuell keine im Universe
  { id: 'US', label: 'USA',         symbols: ['NVDA', 'AAPL', 'MSFT', 'GOOGL', 'AMZN'] },
];

const YIELD_FILTERS = [
  { id: 'any',  label: 'Alle',     min: null },
  { id: 'ge1',  label: '≥ 1 %',    min: 1 },
  { id: 'ge2',  label: '≥ 2 %',    min: 2 },
  { id: 'ge3',  label: '≥ 3 %',    min: 3 },
];

const SORTS = [
  { id: 'yield_desc', label: 'Dividendenrendite ↓' },
  { id: 'name_asc',   label: 'Unternehmen A–Z' },
  { id: 'ex_asc',     label: 'Nächstes Ex-Datum' },
];

const emDash = '—';
const selectCls = 'min-h-[40px] appearance-none rounded-full border border-[#DCEAF5] bg-[#FFFFFF] py-1.5 pl-4 pr-9 text-[13px] font-medium text-[#0B2D59] shadow-[0_4px_12px_-8px_rgba(11,45,89,0.35)] transition-colors hover:border-[#FF6500]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]/40';
const labelCls = 'flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0B2D59]/70';

const DividendenBlick = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState('DE');
  const [minYieldId, setMinYieldId] = useState('any');
  const [sortId, setSortId] = useState('yield_desc');
  const [monthFilter, setMonthFilter] = useState('all');
  const [divSelected, setDivSelected] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await fetchHomepageStockBundle();
        if (alive) {
          const withDiv = (data.items || []).filter((it) => it.dividends && it.dividends.has_dividends);
          setItems(withDiv);
          setLoading(false);
        }
      } catch {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  // Region-Klassifikation
  const bySymbolRegion = useMemo(() => {
    const map = {};
    REGIONS.forEach((r) => r.symbols.forEach((s) => { map[s] = r.id; }));
    return map;
  }, []);

  // Tabs (nur Regionen mit ≥1 realem Dividenden-Datensatz)
  const availableTabs = useMemo(() => {
    const counts = { DE: 0, EU: 0, US: 0 };
    items.forEach((it) => {
      const reg = bySymbolRegion[it.symbol];
      if (reg && it.dividends?.dividend_yield_pct != null) counts[reg]++;
    });
    return REGIONS.filter((r) => counts[r.id] > 0);
  }, [items, bySymbolRegion]);

  const currentTab = availableTabs.find((t) => t.id === region) || availableTabs[0];

  useEffect(() => {
    if (availableTabs.length && !availableTabs.find((t) => t.id === region)) {
      setRegion(availableTabs[0].id);
    }
  }, [availableTabs, region]);

  // Monats-Filter aus tatsächlich vorhandenen Ex-Daten
  const availableMonths = useMemo(() => {
    const set = new Set();
    items.forEach((it) => {
      const d = it.dividends?.next_ex_dividend_date;
      if (d && d.length >= 7) set.add(d.slice(0, 7));
    });
    return Array.from(set).sort();
  }, [items]);

  // Anzeige-Liste
  const visibleItems = useMemo(() => {
    if (!currentTab) return [];
    const minY = YIELD_FILTERS.find((f) => f.id === minYieldId)?.min ?? null;
    let list = items.filter((it) => bySymbolRegion[it.symbol] === currentTab.id);
    if (minY != null) list = list.filter((it) => Number(it.dividends?.dividend_yield_pct) >= minY);
    if (monthFilter !== 'all') {
      list = list.filter((it) => (it.dividends?.next_ex_dividend_date || '').slice(0, 7) === monthFilter);
    }
    list = [...list].sort((a, b) => {
      const A = a.dividends || {}, B = b.dividends || {};
      if (sortId === 'yield_desc') return Number(B.dividend_yield_pct || -1) - Number(A.dividend_yield_pct || -1);
      if (sortId === 'name_asc')   return String(a.company_name || a.symbol).localeCompare(String(b.company_name || b.symbol), 'de');
      if (sortId === 'ex_asc') {
        const ax = A.next_ex_dividend_date || '9999-99-99';
        const bx = B.next_ex_dividend_date || '9999-99-99';
        return ax.localeCompare(bx);
      }
      return 0;
    });
    return list;
  }, [items, currentTab, minYieldId, sortId, monthFilter, bySymbolRegion]);

  // „Kommende Dividendentermine" — chronologisch, alle Regionen
  const upcoming = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return items
      .filter((it) => it.dividends?.next_ex_dividend_date && it.dividends.next_ex_dividend_date >= today)
      .sort((a, b) => a.dividends.next_ex_dividend_date.localeCompare(b.dividends.next_ex_dividend_date))
      .slice(0, 6);
  }, [items]);

  if (!loading && availableTabs.length === 0) return null;
  const regionItems = currentTab ? items.filter((it) => bySymbolRegion[it.symbol] === currentTab.id) : [];
  const allDivCompanies = items.filter((it) => bySymbolRegion[it.symbol]);

  return (
    <section
      id="home-dividenden-blick"
      aria-labelledby="home-dividenden-blick-heading"
      data-testid="home-dividenden-blick"
      className="relative overflow-hidden border-t border-bank-border bg-[linear-gradient(180deg,#EFF9FF_0%,#FFFFFF_55%,#EFF9FF_100%)] py-20 sm:py-24 lg:py-28"
    >
      <SectionWaves />
      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12 min-[1600px]:max-w-[1600px]">
        <header className="mx-auto max-w-3xl text-center">
          <p className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#0B2D59]">
            <span aria-hidden className="h-[2px] w-8 rounded-full bg-[#FF6500]" />
            Dividenden-Cockpit
          </p>
          <h2
            id="home-dividenden-blick-heading"
            className="mt-5 font-display text-[2.1rem] font-normal leading-[1.1] tracking-tight text-[#0B2D59] sm:text-[2.75rem] lg:text-[3.1rem]"
          >
            Dividenden im <span className="text-[#FF6500]">Blick</span>
          </h2>
          <p className="mx-auto mt-6 max-w-[40rem] text-[15.5px] leading-relaxed text-[#0B2D59]/75 sm:text-base">
            Ausschüttungskennzahlen, Historie und kommende Termine — ausschließlich aus vorhandenen Providerdaten.
          </p>
        </header>

        {loading ? (
          <div className="mt-12 space-y-2">
            {[0,1,2,3].map((i) => (<div key={i} className="h-14 animate-pulse rounded-xl bg-[#DCEAF5]/60" />))}
          </div>
        ) : (
          <>
            {/* Region-Tabs (nur wenn > 1 Region echte Daten hat) */}
            {availableTabs.length > 1 && (
              <div
                role="tablist"
                aria-label="Regionen"
                className="mx-auto mt-12 flex w-fit flex-wrap justify-center gap-1 rounded-full border border-[#DCEAF5] bg-[#FFFFFF] p-1 shadow-[0_8px_20px_-14px_rgba(11,45,89,0.4)]"
                data-testid="dividenden-tablist"
              >
                {availableTabs.map((t) => {
                  const active = currentTab?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      role="tab"
                      aria-selected={active}
                      aria-controls={`dividenden-panel-${t.id}`}
                      id={`dividenden-tab-${t.id}`}
                      tabIndex={active ? 0 : -1}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                          const dir = e.key === 'ArrowRight' ? 1 : -1;
                          const idx = availableTabs.findIndex((x) => x.id === currentTab.id);
                          setRegion(availableTabs[(idx + dir + availableTabs.length) % availableTabs.length].id);
                          e.preventDefault();
                        }
                      }}
                      onClick={() => setRegion(t.id)}
                      data-testid={`dividenden-tab-${t.id}`}
                      className={`min-h-[40px] rounded-full px-5 py-2 text-[13px] font-semibold transition-colors ${
                        active ? 'bg-[#FF6500] text-[#FFFFFF] shadow-[0_8px_18px_-10px_rgba(255,101,0,0.8)]' : 'text-[#0B2D59]/70 hover:bg-[#EFF9FF] hover:text-[#0B2D59]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Filter + Sort */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-4 rounded-2xl border border-[#DCEAF5] bg-[#FFFFFF]/80 px-4 py-4 backdrop-blur-sm sm:justify-between sm:px-6" data-testid="dividenden-filters">
              <div className="flex flex-wrap items-center gap-2">
                <span className={labelCls}><Filter className="h-3.5 w-3.5 text-[#FF6500]" strokeWidth={2} aria-hidden />Rendite</span>
                <div role="group" aria-label="Rendite-Filter" className="flex gap-1">
                  {YIELD_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setMinYieldId(f.id)}
                      aria-pressed={minYieldId === f.id}
                      data-testid={`dividenden-yield-${f.id}`}
                      className={`min-h-[36px] rounded-full border px-3.5 py-1 text-[12.5px] font-semibold tabular-nums transition-colors ${
                        minYieldId === f.id
                          ? 'border-[#FF6500] bg-[#FF6500] text-[#FFFFFF]'
                          : 'border-[#DCEAF5] bg-[#FFFFFF] text-[#0B2D59]/75 hover:border-[#FF6500]/60 hover:text-[#0B2D59]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {availableMonths.length > 0 && (
                <label className="flex items-center gap-2">
                  <span className={labelCls}><CalendarDays className="h-3.5 w-3.5 text-[#FF6500]" strokeWidth={2} aria-hidden />Ex-Monat</span>
                  <span className="relative">
                  <select
                    value={monthFilter}
                    onChange={(e) => setMonthFilter(e.target.value)}
                    data-testid="dividenden-month-select"
                    className={selectCls}
                  >
                    <option value="all">Alle</option>
                    {availableMonths.map((m) => (
                      <option key={m} value={m}>
                        {new Date(`${m}-01`).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF6500]" strokeWidth={2} aria-hidden />
                  </span>
                </label>
              )}

              <label className="flex items-center gap-2">
                <span className={labelCls}><ArrowUpDown className="h-3.5 w-3.5 text-[#FF6500]" strokeWidth={2} aria-hidden />Sortierung</span>
                <span className="relative">
                <select
                  value={sortId}
                  onChange={(e) => setSortId(e.target.value)}
                  data-testid="dividenden-sort-select"
                  className={selectCls}
                >
                  {SORTS.map((s) => (<option key={s.id} value={s.id}>{s.label}</option>))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF6500]" strokeWidth={2} aria-hidden />
                </span>
              </label>
            </div>

            {/* Tabelle / Cards */}
            <div
              role="tabpanel"
              id={`dividenden-panel-${currentTab?.id || 'DE'}`}
              aria-labelledby={`dividenden-tab-${currentTab?.id || 'DE'}`}
              className="mt-8 grid gap-6 min-[1600px]:grid-cols-[minmax(0,1fr)_330px]"
              data-testid={`dividenden-panel-${currentTab?.id || 'DE'}`}
            >
              <div className="min-w-0">
              {visibleItems.length === 0 ? (
                <p className="rounded-2xl border border-[#DCEAF5] bg-[#FFFFFF] py-10 text-center text-[13px] text-[#0B2D59]/70" data-testid="dividenden-empty">
                  Keine Aktien entsprechen den aktuellen Filtern.
                </p>
              ) : (
                <DividendenTable items={visibleItems} label={currentTab?.label} />
              )}
              </div>
              <CompanyNewsPanel
                key={currentTab?.id}
                items={regionItems}
                selected={regionItems.some((i) => i.symbol === divSelected?.symbol) ? divSelected : null}
                onSelect={setDivSelected}
                extra={{ focus: 'dividende' }}
                tid="div-news"
                heading="Aktuelle Dividenden- & Unternehmensnachrichten"
                emptyText={`Derzeit keine Dividenden-, Ergebnis- oder Hauptversammlungsmeldungen aus den angebundenen offiziellen Quellen (${currentTab?.label || ''}).`}
                className="min-[1600px]:h-0 min-[1600px]:min-h-[max(100%,560px)]"
              />
            </div>

            {/* Kommende Dividendentermine — Card-Grid statt Textliste */}
            {upcoming.length > 0 && (
              <div className="mt-14" data-testid="dividenden-upcoming">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF6500]/10 text-[#FF6500]">
                    <CalendarDays className="h-4 w-4" strokeWidth={2} aria-hidden />
                  </span>
                  <h3 className="font-display text-[22px] leading-tight text-[#0B2D59]">
                    Kommende Dividendentermine
                  </h3>
                </div>
                <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-[#0B2D59]/70">
                  Chronologisch nach nächstem Ex-Dividenden-Datum, aus dem vorhandenen Datenbestand.
                </p>
                <ul
                  className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                  aria-label="Liste kommender Ex-Dividenden-Termine"
                >
                  {upcoming.map((r) => {
                    const d = r.dividends || {};
                    return (
                      <li key={r.symbol}>
                        <Link
                          to={`/aktien/${r.symbol}`}
                          data-testid={`div-upcoming-${r.symbol}`}
                          className="group flex h-full flex-col rounded-2xl border border-[#DCEAF5] bg-[#FFFFFF] p-5 shadow-[0_14px_34px_-22px_rgba(11,45,89,0.4)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-22px_rgba(11,45,89,0.5)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]/40"
                        >
                          <div className="flex items-center gap-3">
                            <CompanyLogo symbol={r.symbol} name={r.company_name || r.symbol} />
                            <div className="min-w-0">
                              <p className="text-[15px] font-semibold leading-tight text-[#0B2D59] transition-colors group-hover:text-[#FF6500]">
                                {r.company_name || r.symbol}
                              </p>
                              <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#0B2D59]/55">
                                {r.symbol}
                              </p>
                            </div>
                          </div>
                          <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[#DCEAF5] pt-4 text-[12px]">
                            <div>
                              <dt className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-[#0B2D59]/55">Ex-Dividende</dt>
                              <dd className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#0B2D59]">
                                {fmtDate(d.next_ex_dividend_date)}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-[#0B2D59]/55">Zahlung</dt>
                              <dd className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#0B2D59]">
                                {fmtDate(d.next_payment_date)}
                              </dd>
                            </div>
                            <div className="col-span-2">
                              <dt className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-[#0B2D59]/55">Dividende je Aktie</dt>
                              <dd className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#137333]">
                                {d.dividend_rate_annual != null
                                  ? `${fmtNum(d.dividend_rate_annual)} ${r.currency || ''}`
                                  : emDash}
                              </dd>
                            </div>
                          </dl>
                          <span className="mt-auto inline-flex items-center gap-1.5 self-start pt-4 text-[13px] font-semibold text-[#FF6500]">
                            Analyse öffnen <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" strokeWidth={2} aria-hidden />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <MarketDevelopments
              companies={allDivCompanies}
              extra={{ focus: 'dividende' }}
              cats={DIV_CATS}
              tid="div-dev"
              title={<>Dividenden &amp; Ausschüttungen <span className="text-[#FF6500]">im Fokus</span></>}
              subtitle="Aktuelle Unternehmensmeldungen, Dividendenentscheidungen und Entwicklungen für langfristig orientierte Anleger."
            />

            <div className="mt-10 flex flex-col items-center gap-6">
              <p className="text-center font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#0B2D59]/80" data-testid="dividenden-provenance">
                Datenstand yfinance-Cache · Kurse und Termine können zeitverzögert sein
              </p>
              <Link
                to="/aktien/dividendenkalender"
                data-testid="dividenden-kalender-cta"
                className="group/cmp inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#FF6500] px-7 py-2 text-[15px] font-semibold text-[#FFFFFF] shadow-[0_12px_26px_-12px_rgba(255,101,0,0.75)] transition-[background-color,box-shadow] duration-200 hover:bg-[#E85C00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]/40 focus-visible:ring-offset-2"
              >
                Zum Dividendenkalender <ArrowRight className="h-4 w-4 transition-transform group-hover/cmp:translate-x-0.5" strokeWidth={2} aria-hidden />
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default DividendenBlick;
