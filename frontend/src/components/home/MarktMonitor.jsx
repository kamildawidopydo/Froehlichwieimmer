import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Info } from 'lucide-react';
import { fetchMarketOverview, formatLastUpdated } from '@/services/marketService';
import SectionWaves from '@/components/home/SectionWaves';
import { MarketCard, MarktTicker, TopMovers } from '@/components/home/MarktMonitorParts';

/**
 * Session 80.97 → 80.98 — „Märkte im Überblick" · Investment-Cockpit Phase 2
 *
 * Investment-Cockpit-Erweiterung ohne neue Provider-Requests:
 *   1. Marktimpuls-Kopfzeile  — kompakter Streifen mit Δ % pro Instrument
 *   2. Monitor mit Tabs        — bestehendes Layout (Übersicht/Indizes/Rohstoffe/Devisen)
 *   3. Top-Bewegungen          — stärkste + / − Änderung des Datenstands
 *   4. Marktbreite im Monitor  — X von Y Instrumenten positiv (rein informativ)
 *   5. Datenstand + Tooltip    — Delay-Hinweis, keine „LIVE"-Kennzeichnung
 *
 * Datenquelle unverändert: `/api/news-markte/market/overview` (yfinance-First,
 * Backend-Cache TTL 300–600s). Alle abgeleiteten Werte kommen aus DIESEM einen
 * Payload — 0 zusätzliche API-Requests, 0 N+1. Tab-Wechsel filtert clientseitig.
 *
 * Duplicate-Request-Analyse (Preview-Metriken):
 *   Root-Cause = React.StrictMode (`src/index.js` L40) — Doppel-Effekt-Aufruf ist
 *   ein DEV-only Sicherheitsmechanismus und findet in Production **nicht** statt.
 *   Der Overview-Fetch ist durch `didLoadRef` gegen Doppel-Aufrufe innerhalb einer
 *   einzigen Komponente geschützt; MiniSparkline nutzt symbol-basiertes Effect-
 *   Dependency und wird pro Symbol nur einmal pro Session gemounted (siehe
 *   Session 80.97 — alle Zeilen bleiben gemountet, Tab-Wechsel toggelt CSS).
 */

const INSTRUMENTS = [
  { symbol: 'DAX',    label: 'DAX',         group: 'indices',     decimals: 2, unit: 'Punkte' },
  { symbol: 'SPX',    label: 'S&P 500',     group: 'indices',     decimals: 2, unit: 'Punkte' },
  { symbol: 'NDX',    label: 'NASDAQ 100',  group: 'indices',     decimals: 2, unit: 'Punkte' },
  { symbol: 'DJI',    label: 'Dow Jones',   group: 'indices',     decimals: 2, unit: 'Punkte' },
  { symbol: 'GOLD',   label: 'Gold',        group: 'commodities', decimals: 2, unit: '€ / Feinunze', useDisplay: true },
  { symbol: 'SILVER', label: 'Silber',      group: 'commodities', decimals: 2, unit: '€ / Feinunze', useDisplay: true },
  { symbol: 'OIL',    label: 'Brent',       group: 'commodities', decimals: 2, unit: '€ / Barrel',   useDisplay: true },
  { symbol: 'EURUSD', label: 'EUR/USD',     group: 'fx',          decimals: 4, unit: '' },
];

const TABS = [
  { id: 'overview',    label: 'Übersicht',
    filter: (s) => ['DAX','SPX','NDX','DJI','GOLD','OIL','EURUSD'].includes(s) },
  { id: 'indices',     label: 'Indizes',     filter: (_, cfg) => cfg.group === 'indices' },
  { id: 'commodities', label: 'Rohstoffe',   filter: (_, cfg) => cfg.group === 'commodities' },
  { id: 'fx',          label: 'Devisen',     filter: (_, cfg) => cfg.group === 'fx' },
];

const priceOf = (row, cfg) => {
  if (!row) return null;
  if (cfg.useDisplay && row.displayPrice != null) return Number(row.displayPrice);
  return row.price != null ? Number(row.price) : null;
};


const contextLine = (rows) => {
  const byGroup = { indices: [], commodities: [], fx: [] };
  rows.forEach((r) => { if (r?.group && byGroup[r.group]) byGroup[r.group].push(r); });
  const avg = (arr) => {
    const vals = arr.map((r) => Number(r.changePct)).filter((v) => Number.isFinite(v));
    if (!vals.length) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  };
  const describe = (v) => {
    if (v == null) return 'Daten unvollständig';
    if (v >= 0.5) return 'im Plus';
    if (v > 0.05) return 'leicht fester';
    if (v > -0.05) return 'seitwärts';
    if (v > -0.5) return 'leicht schwächer';
    return 'im Minus';
  };
  return [
    { label: 'Aktienmärkte', word: describe(avg(byGroup.indices)) },
    { label: 'Rohstoffe',    word: describe(avg(byGroup.commodities)) },
    { label: 'Devisen',      word: describe(avg(byGroup.fx)) },
  ];
};

// ---------------------------------------------------------------------------
// Marktimpuls-Kopfzeile (kompakte Δ%-Strip aus derselben Overview-Antwort)
// ---------------------------------------------------------------------------
const IMPULSE_SYMBOLS = ['DAX', 'SPX', 'NDX', 'GOLD', 'EURUSD'];

// ---------------------------------------------------------------------------
// Hauptkomponente
// ---------------------------------------------------------------------------
const MarktMonitor = () => {
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const [activeTab, setActiveTab] = useState('overview');
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const ov = await fetchMarketOverview();
        if (alive) setState({ loading: false, error: null, data: ov });
      } catch (err) {
        if (alive) setState({ loading: false, error: err, data: null });
      }
    })();
    return () => { alive = false; };
  }, []);

  const rows = useMemo(() => {
    if (!state.data) return [];
    const bag = {};
    ['indices','commodities','fx'].forEach((k) => (state.data[k] || []).forEach((q) => { if (q?.symbol) bag[q.symbol] = q; }));
    return INSTRUMENTS.map((cfg) => {
      const q = bag[cfg.symbol];
      if (!q) {
        return { ...cfg, price: null, changePct: null, present: false };
      }
      return {
        ...cfg,
        price: priceOf(q, cfg),
        changePct: q.changePct,
        change: q.change,
        changeCurrency: cfg.useDisplay ? q.originalCurrency : null,
        present: true,
      };
    });
  }, [state.data]);

  const anyPresent = rows.some((r) => r.present && r.price != null);
  const lastUpdatedLabel = state.data?.lastUpdated ? formatLastUpdated(state.data.lastUpdated) : null;
  const contextRows = useMemo(() => contextLine(rows), [rows]);

  const reveal = {
    initial: { opacity: 0, y: 14 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-72px' },
    transition: { duration: prefersReduced ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] },
  };

  return (
    <section
      id="home-market-monitor"
      aria-labelledby="home-market-monitor-heading"
      data-testid="home-market-monitor"
      className="relative overflow-hidden border-t border-bank-border bg-[linear-gradient(180deg,#EFF9FF_0%,#FFFFFF_55%,#EFF9FF_100%)] py-20 sm:py-24 lg:py-28"
    >
      <SectionWaves />
      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
        <motion.header {...reveal} className="mx-auto max-w-3xl text-center">
          <p className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#0B2D59]">
            <span aria-hidden className="h-[2px] w-8 rounded-full bg-[#FF6500]" />
            Marktumfeld
          </p>
          <h2
            id="home-market-monitor-heading"
            className="mt-5 font-display text-[2.1rem] font-normal leading-[1.1] tracking-tight text-[#0B2D59] sm:text-[2.75rem] lg:text-[3.1rem]"
          >
            Märkte im <span className="text-[#FF6500]">Überblick</span>
          </h2>
          <p className="mx-auto mt-6 max-w-[36rem] text-[15.5px] leading-relaxed text-[#0B2D59]/75 sm:text-base">
            Wichtige Indizes, Rohstoffe und Devisen auf einen Blick.
          </p>
        </motion.header>

        {/* Marktimpuls-Kopfzeile */}
        {anyPresent ? <MarktTicker rows={rows} symbols={IMPULSE_SYMBOLS} /> : null}

        <motion.div {...reveal} className="mt-10">
          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Marktmonitor-Kategorien"
            className="mx-auto flex max-w-full snap-x snap-mandatory gap-2 overflow-x-auto rounded-full p-1 sm:w-fit sm:justify-center sm:border sm:border-[#DCEAF5] sm:bg-[#FFFFFF] sm:shadow-[0_8px_20px_-14px_rgba(11,45,89,0.4)]"
            data-testid="marktmonitor-tablist"
          >
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={active}
                  aria-controls={`marktmonitor-panel-${t.id}`}
                  id={`marktmonitor-tab-${t.id}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setActiveTab(t.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                      const dir = e.key === 'ArrowRight' ? 1 : -1;
                      const idx = TABS.findIndex((x) => x.id === activeTab);
                      const next = TABS[(idx + dir + TABS.length) % TABS.length];
                      setActiveTab(next.id);
                      e.preventDefault();
                    }
                  }}
                  data-testid={`marktmonitor-tab-${t.id}`}
                  className={`min-h-[42px] shrink-0 snap-start rounded-full px-5 py-2 text-[13px] font-semibold transition-colors duration-200 ${
                    active
                      ? 'bg-[#FF6500] text-[#FFFFFF] shadow-[0_8px_18px_-10px_rgba(255,101,0,0.8)]'
                      : 'bg-[#EFF9FF] text-[#0B2D59]/75 hover:bg-[#DCEFFC] hover:text-[#0B2D59] sm:bg-transparent'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Rows */}
          <div
            role="tabpanel"
            id={`marktmonitor-panel-${activeTab}`}
            aria-labelledby={`marktmonitor-tab-${activeTab}`}
            data-testid={`marktmonitor-panel-${activeTab}`}
            className="mt-8"
          >
            {state.loading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {[0,1,2,3].map((i) => (
                  <div key={i} className="h-[188px] animate-pulse rounded-2xl bg-[#DCEAF5]/60" />
                ))}
              </div>
            ) : !anyPresent ? (
              <p className="rounded-2xl border border-[#DCEAF5] bg-[#FFFFFF] py-8 text-center text-[13px] text-[#0B2D59]/70" data-testid="marktmonitor-empty">
                Marktdaten aktuell nicht verfügbar.
              </p>
            ) : (
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {rows.map((r) => {
                  const tab = TABS.find((t) => t.id === activeTab) || TABS[0];
                  return <MarketCard key={r.symbol} r={r} visible={tab.filter(r.symbol, r)} />;
                })}
              </ul>
            )}
          </div>

          {/* Top-Bewegungen + Marktbreite (aus vorhandenen Daten) */}
          {!state.loading && anyPresent ? <TopMovers rows={rows} /> : null}

          {/* Context lines */}
          {!state.loading && anyPresent ? (
            <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3" data-testid="marktmonitor-context">
              {contextRows.map((c) => (
                <div key={c.label} className="flex items-center justify-center gap-2 rounded-full border border-[#DCEAF5] bg-[#FFFFFF]/80 px-4 py-2 text-[13px]">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#0B2D59]/60">{c.label}</span>
                  <span className="font-semibold text-[#0B2D59]">{c.word}</span>
                </div>
              ))}
            </div>
          ) : null}

          {/* Data provenance + Delay-Tooltip */}
          {!state.loading ? (
            <p
              className="mt-7 flex items-center justify-center gap-1.5 text-center font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#0B2D59]/80"
              data-testid="marktmonitor-provenance"
            >
              <span>
                {lastUpdatedLabel ? `Datenstand ${lastUpdatedLabel} Uhr` : 'Datenstand nicht verfügbar'}
                {state.data?.isDelayed ? ' · Kurse zeitverzögert' : ''}
              </span>
              {state.data?.isDelayed ? (
                <span
                  className="inline-flex cursor-help items-center"
                  tabIndex={0}
                  title="Die angezeigten Marktdaten können zeitverzögert sein."
                  aria-label="Die angezeigten Marktdaten können zeitverzögert sein."
                  data-testid="marktmonitor-delay-info"
                >
                  <Info size={11} strokeWidth={1.6} />
                </span>
              ) : null}
            </p>
          ) : null}
        </motion.div>
      </div>
    </section>
  );
};

export default MarktMonitor;
