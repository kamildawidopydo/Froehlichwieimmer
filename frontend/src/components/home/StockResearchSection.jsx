import { getApiBase } from '@/lib/apiBase';
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import axios from 'axios';
import { ArrowRight, Info, LineChart } from 'lucide-react';
import { LUCIDE_STROKE } from '@/lib/lucideStroke';
import { cn } from '@/lib/utils';
import StockResearchDashboard from '@/components/home/StockResearchDashboard';
import PotenzialNews from '@/components/home/PotenzialNews';

const EASE = [0.22, 1, 0.36, 1];
const API_BASE = getApiBase();

/**
 * @typedef {Object} StockResearchRow
 * @property {string} company        Unternehmen (z. B. "SAP SE")
 * @property {string} ticker         Ticker-Symbol (z. B. "SAP")
 * @property {number} currentPrice   Aktueller Kurs
 * @property {number} priceTarget    Kursziel
 * @property {number} upsidePct      Abstand in Prozent
 * @property {string} analyst        Analyst / Research-Haus
 * @property {string} asOfDate       ISO-Datum des Datenstands
 * @property {string} source         Quelle
 * @property {string} currency       Währung (z. B. "EUR")
 */

const TABLE_COLUMNS = [
  { key: 'company', label: 'Unternehmen', align: 'left' },
  { key: 'current', label: 'Aktuell', align: 'right' },
  { key: 'target', label: 'Kursziel', align: 'right' },
  { key: 'upside', label: 'Abstand', align: 'right' },
  { key: 'analyst', label: 'Analyst', align: 'left' },
];

const INFO_CARDS = [
  {
    key: 'fundamental',
    kicker: 'Fundamentale Stärke',
    body: 'Wir betrachten Geschäftsmodell, Bilanzqualität, Ertragskraft und langfristige Perspektiven.',
    Icon: LineChart,
  },
];

const EmptyState = () => (
  <div
    className="relative overflow-hidden rounded-2xl border border-bank-border bg-white"
    data-testid="stock-research-empty-state"
  >
    {/* Header row mimicking the future table — signals intent */}
    <div className="hidden border-b border-bank-border bg-bank-mint/50 md:block">
      <div className="grid grid-cols-6 gap-6 px-6 py-4">
        {TABLE_COLUMNS.map((col) => (
          <span
            key={col.key}
            className={cn(
              'font-mono text-[10.5px] font-semibold uppercase tracking-[0.22em] text-bank-primary-strong',
              col.align === 'right' && 'text-right',
            )}
          >
            {col.label}
          </span>
        ))}
      </div>
    </div>

    {/* Empty state body */}
    <div className="px-6 py-14 sm:px-10 sm:py-20">
      <div className="mx-auto flex max-w-[42rem] flex-col items-center text-center">
        <div
          aria-hidden
          className="mb-8 flex h-14 w-14 items-center justify-center rounded-full border border-bank-border bg-bank-mint/60 text-bank-primary-strong"
        >
          <LineChart size={22} strokeWidth={LUCIDE_STROKE} />
        </div>

        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.28em] text-bank-primary-strong/85">
          Research · Datenstand ausstehend
        </p>

        <h3 className="mt-4 font-display text-[1.35rem] font-light leading-snug tracking-tight text-bank-text sm:text-[1.55rem]">
          Aktuell liegen keine verifizierten Analysteneinschätzungen vor.
        </h3>

        <p className="mt-4 max-w-[36rem] text-[14.5px] leading-relaxed text-bank-text-muted">
          Sobald neue, nachvollziehbare Research-Daten verfügbar sind, werden sie hier mit
          Quelle und Datenstand veröffentlicht.
        </p>

        {/* Dezente Skelett-Andeutung — keine simulierten Daten, nur Struktur */}
        <div
          aria-hidden
          className="mt-10 hidden w-full max-w-[36rem] flex-col gap-3 opacity-60 sm:flex"
        >
          {[0.9, 0.75, 0.6].map((w, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="h-2 flex-1 rounded-full bg-bank-border/70" style={{ width: `${w * 100}%` }} />
              <div className="h-2 w-16 rounded-full bg-bank-border/50" />
              <div className="h-2 w-12 rounded-full bg-bank-border/40" />
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

/**
 * Homepage stock research section.
 * Fetches verified analyst rows from `/api/stock-research`. If none are
 * published, the editorial empty-state is rendered instead. Consumers may
 * still pass `rows` explicitly to bypass the fetch (e.g. in Storybook).
 *
 * @param {{ rows?: StockResearchRow[] }} props
 */
const StockResearchSection = ({ rows: rowsProp }) => {
  const prefersReduced = useReducedMotion();
  const [fetched, setFetched] = useState(null); // null while loading
  const [asOf, setAsOf] = useState(null);
  const [tooltipOpen, setTooltipOpen] = useState(false);

  useEffect(() => {
    if (rowsProp !== undefined) {
      setFetched(rowsProp);
      return () => {};
    }
    let alive = true;
    const controller = new AbortController();
    (async () => {
      try {
        // (1) Analyst-Research (Kursziel + Analyst) laden.
        const { data } = await axios.get(`${API_BASE}/api/stock-research`, {
          signal: controller.signal, params: { limit: 12 },
        });
        if (!alive) return;
        const items = Array.isArray(data?.items) ? data.items : [];
        if (items.length === 0) { setFetched([]); return; }

        // (2) Session 88 · Trust — Aktuelle Börsenkurse zentral in EINEM Batch
        // beziehen. `stock_research.current_price` wird ausdrücklich NICHT
        // mehr als aktueller Kurs verwendet.
        //
        // WICHTIG (Schritt 11): Wir verwenden `original_price` + `original_currency`
        // aus dem Batch-Response (native Börsenwährung, z. B. USD für NVDA).
        // Der EUR-konvertierte Feld `price`/`currency` wird bewusst NICHT genutzt,
        // damit die Währung mit dem Analysten-Kursziel (`target_price_currency`)
        // übereinstimmt und `upside_pct` korrekt berechenbar ist.
        const symbols = items.map((it) => String(it.ticker || '').toUpperCase()).filter(Boolean);
        let liveMap = {};
        try {
          const { data: liveResp } = await axios.get(`${API_BASE}/api/news-markte/market/quotes`, {
            params: { symbols: symbols.join(',') }, signal: controller.signal,
          });
          const liveItems = Array.isArray(liveResp?.items) ? liveResp.items : [];
          liveItems.forEach((q) => {
            const sym = String(q.symbol || '').toUpperCase();
            const nativePrice = Number(q.original_price);
            const nativeCcy = q.original_currency ? String(q.original_currency).toUpperCase() : null;
            // Nur übernehmen, wenn BEIDE native Felder vorhanden sind.
            if (sym && Number.isFinite(nativePrice) && nativePrice > 0 && nativeCcy) {
              liveMap[sym] = {
                price: nativePrice,
                currency: nativeCcy,
                asOf: q.as_of || q.last_updated || null,
              };
            }
          });
        } catch (_e) { /* Live-Kurse optional — Research bleibt sichtbar */ }

        if (!alive) return;
        setFetched(items.map((it) => {
          const ticker = String(it.ticker || '').toUpperCase();
          const target = Number(it.target_price);
          const targetCcy = (it.target_price_currency || it.currency || 'EUR').toUpperCase();
          const live = liveMap[ticker] || null;
          const livePrice = live ? live.price : null;
          const liveCcy = live && live.currency ? live.currency.toUpperCase() : null;
          // Kurspotenzial nur, wenn Live-Kurs vorhanden UND Währungen gleich.
          const canComputeUpside =
            Number.isFinite(livePrice) && livePrice > 0 &&
            Number.isFinite(target) && target > 0 &&
            liveCcy && liveCcy === targetCcy;
          const upsidePct = canComputeUpside ? ((target - livePrice) / livePrice) * 100 : null;
          return {
            company: it.company_name,
            ticker,
            currentPrice: Number.isFinite(livePrice) ? livePrice : null,
            currentPriceCurrency: liveCcy,
            priceUnavailable: !Number.isFinite(livePrice),
            priceAsOf: live?.asOf || null,
            priceTarget: Number.isFinite(target) ? target : null,
            targetCurrency: targetCcy,
            upsidePct,
            currencyMismatch: !!(live && liveCcy && liveCcy !== targetCcy),
            analyst: it.analyst || it.research_house || '—',
            // Schritt 14 · `researchFetchedAt` ist der Zeitpunkt, zu dem
            // EssenceInvest den externen Analystenkonsens abgerufen hat —
            // NICHT das Datum einer Analystenmeinung. Für provider_consensus-
            // Rows entspricht research_date dem fetched_at (siehe Schritt 13).
            researchFetchedAt: it.fetched_at || it.research_date || null,
            source: it.source_name,
            sourceUrl: it.source_url,
            // Legacy alias for existing ResearchTable readers.
            currency: liveCcy || targetCcy || 'EUR',
          };
        }));
        setAsOf(data?.as_of || null);
      } catch (err) {
        if (axios.isCancel?.(err) || err?.name === 'CanceledError') return;
        if (!alive) return;
        setFetched([]);
      }
    })();
    return () => { alive = false; controller.abort(); };
  }, [rowsProp]);

  const rows = fetched || [];
  const isLoading = fetched === null;
  const hasData = !isLoading && rows.length > 0;

  // Schritt 14 · Tooltip-Text am ⓘ. Wenn ALLE Zeilen denselben Abruf-Zeitpunkt
  // teilen, zeigen wir das Datum. Bei unterschiedlichen fetched_at-Werten
  // wird KEIN gemeinsamer Zeitpunkt erfunden — dann generischer Text.
  const tooltipText = useMemo(() => {
    const stamps = rows.map((r) => r.researchFetchedAt).filter(Boolean);
    if (stamps.length === 0 || stamps.length !== rows.length) {
      return 'Kursziele basieren auf einem externen Analystenkonsens und werden regelmäßig aktualisiert.';
    }
    const unique = new Set(stamps.map((s) => new Date(s).getTime()));
    if (unique.size !== 1) {
      return 'Kursziele basieren auf einem externen Analystenkonsens und werden regelmäßig aktualisiert.';
    }
    try {
      const dt = new Intl.DateTimeFormat('de-DE', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      }).format(new Date(stamps[0]));
      return `Kursziele basieren auf einem externen Analystenkonsens. Zuletzt abgerufen am ${dt}.`;
    } catch {
      return 'Kursziele basieren auf einem externen Analystenkonsens und werden regelmäßig aktualisiert.';
    }
  }, [rows]);

  useEffect(() => {
    if (window.location.hash !== '#home-stock-research') { return undefined; }
    const t = setTimeout(() => document.getElementById('home-stock-research')?.scrollIntoView({ block: 'start' }), 700);
    return () => clearTimeout(t);
  }, []);

  const reveal = (i = 0) => ({
    initial: { opacity: 0, y: 18 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-72px' },
    transition: { duration: prefersReduced ? 0 : 0.6, ease: EASE, delay: prefersReduced ? 0 : 0.05 * i },
  });

  return (
    <section
      id="home-stock-research"
      aria-labelledby="home-stock-research-heading"
      data-testid="home-stock-research"
      className="relative overflow-hidden border-t border-bank-border bg-[linear-gradient(180deg,#EFF9FF_0%,#FFFFFF_55%,#EFF9FF_100%)] py-20 sm:py-24 lg:py-28"
    >
      <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-24 w-full" viewBox="0 0 1440 96" preserveAspectRatio="none">
        <path d="M0 40 C 240 90, 480 0, 720 36 S 1200 84, 1440 30 L1440 0 L0 0 Z" fill="#DCEFFC" fillOpacity="0.7" />
      </svg>
      <svg aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full" viewBox="0 0 1440 96" preserveAspectRatio="none">
        <path d="M0 60 C 260 10, 520 96, 760 56 S 1220 16, 1440 64 L1440 96 L0 96 Z" fill="#DCEFFC" fillOpacity="0.7" />
        <polyline points="0,80 180,70 360,74 540,58 720,64 900,48 1080,54 1260,40 1440,46" fill="none" stroke="#0B2D59" strokeOpacity="0.06" strokeWidth="2" />
      </svg>
      <div className={cn('relative mx-auto px-5 sm:px-8 lg:px-12', hasData ? 'max-w-[1440px]' : 'max-w-[1200px]')}>
        {/* Header */}
        <motion.header {...reveal(0)} className="mx-auto max-w-3xl text-center">
          <p className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#0B2D59]">
            <span aria-hidden className="h-[2px] w-8 rounded-full bg-[#FF6500]" />
            Exklusive Analysen
          </p>
          <h2
            id="home-stock-research-heading"
            className="mt-5 inline-flex items-center justify-center gap-2 font-display text-[2.1rem] font-normal leading-[1.1] tracking-tight text-[#0B2D59] sm:text-[2.75rem] lg:text-[3.1rem]"
          >
            <span>Aktien mit <span className="text-[#FF6500]">Potenzial</span></span>
            {hasData ? (
              <span className="relative inline-flex" data-testid="stock-research-info-tooltip-wrapper">
                <button
                  type="button"
                  aria-label="Hinweis zum Datenstand des Analystenkonsens"
                  aria-expanded={tooltipOpen}
                  data-testid="stock-research-info-tooltip-trigger"
                  onClick={() => setTooltipOpen((v) => !v)}
                  onMouseEnter={() => setTooltipOpen(true)}
                  onMouseLeave={() => setTooltipOpen(false)}
                  onBlur={() => setTooltipOpen(false)}
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-bank-text-muted transition-colors hover:text-bank-primary-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bank-primary/40 focus-visible:ring-offset-2 sm:h-7 sm:w-7"
                >
                  <Info className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={LUCIDE_STROKE} aria-hidden />
                </button>
                {tooltipOpen ? (
                  <span
                    role="tooltip"
                    data-testid="stock-research-info-tooltip-content"
                    className="absolute left-1/2 top-full z-30 mt-2 w-[min(88vw,320px)] -translate-x-1/2 rounded-xl border border-bank-border bg-white p-3 text-left text-[12.5px] font-normal leading-relaxed text-bank-text-muted shadow-md sm:w-[340px] sm:text-[13px]"
                  >
                    {tooltipText}
                  </span>
                ) : null}
              </span>
            ) : null}
          </h2>
          <div aria-hidden className="mx-auto mt-7 flex h-px w-16 items-center justify-center gap-2">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-bank-primary/45" />
            <span className="h-1 w-1 shrink-0 rounded-full bg-bank-primary/55" />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-bank-primary/45" />
          </div>
          <p className="mx-auto mt-7 max-w-[38rem] text-[15.5px] leading-relaxed text-[#0B2D59]/75 sm:text-base">
            Aktuelle Analysteneinschätzungen und Kursziele im Überblick.
          </p>
        </motion.header>

        {/* Research table or empty state */}
        <motion.div {...reveal(1)} className={cn('mt-14 sm:mt-16', hasData && 'grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] xl:items-start')} data-testid="stock-research-container">
          {hasData ? <StockResearchDashboard rows={rows} /> : <EmptyState />}
          {hasData ? <PotenzialNews /> : null}
        </motion.div>

        {/* Data provenance line (only with real data) */}
        {hasData ? (
          <>
            <p className="mt-7 text-center font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#0B2D59]/80" data-testid="stock-research-as-of">
              Quellen: Analysten-/Research-Angaben der jeweils genannten Anbieter
            </p>
            {/* Session 80.98 — Compare-Handoff aus Investment-Cockpit */}
            <div className="mt-8 flex justify-center">
              <Link
                to="/comparison"
                data-testid="stock-research-compare-cta"
                className="group/cmp inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#FF6500] px-7 py-2 text-[15px] font-semibold text-[#FFFFFF] shadow-[0_12px_26px_-12px_rgba(255,101,0,0.75)] transition-[background-color,box-shadow] duration-200 hover:bg-[#E85C00] hover:shadow-[0_16px_30px_-12px_rgba(255,101,0,0.85)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]/40 focus-visible:ring-offset-2"
              >
                Aktien vergleichen
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/cmp:translate-x-0.5" strokeWidth={2} aria-hidden />
              </Link>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
};

export default StockResearchSection;
