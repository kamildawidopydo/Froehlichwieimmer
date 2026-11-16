import { getApiBase } from '@/lib/apiBase';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight, TrendingUp, TrendingDown, Info } from 'lucide-react';
import Eyebrow from '@/components/editorial/Eyebrow';
import HomeMarketNewsMagazine from '@/components/home/HomeMarketNewsMagazine';
import { cn } from '@/lib/utils';
import { GLASS } from '@/lib/glass';
import { fetchMarketOverview, fetchSidebarStockGroups, formatDisplayPrice, formatChangePct, formatMarketPrice } from '@/services/marketService';

/* ── Sparkline: real backend points, module-level cache, one fetch per symbol ── */
const SPARKLINE_CACHE = new Map(); // symbol → { points, interval, ts }
const SPARKLINE_TTL_MS = 60 * 1000; // 60s

const fetchSparkline = async (apiInstance, symbol) => {
  const cached = SPARKLINE_CACHE.get(symbol);
  if (cached && Date.now() - cached.ts < SPARKLINE_TTL_MS) return cached;
  try {
    const res = await apiInstance.get(`/news-markte/market/sparkline/${symbol}`);
    const points = Array.isArray(res.data?.points) ? res.data.points : [];
    const entry = { points, interval: res.data?.interval || null, prevClose: res.data?.prev_close ?? null, ts: Date.now(), error: false };
    SPARKLINE_CACHE.set(symbol, entry);
    return entry;
  } catch {
    const entry = { points: [], interval: null, prevClose: null, ts: Date.now(), error: true };
    SPARKLINE_CACHE.set(symbol, entry);
    return entry;
  }
};

const Sparkline = ({ points, width = 96, height = 26, positive }) => {
  if (!Array.isArray(points) || points.length < 2) {
    return <span className="inline-block" style={{ width, height }} aria-hidden />;
  }
  const values = points.map((p) => (typeof p === 'number' ? p : (p?.c ?? p?.close ?? p?.value ?? p?.y))).filter(Number.isFinite);
  if (values.length < 2) return <span className="inline-block" style={{ width, height }} aria-hidden />;
  const min = Math.min(...values), max = Math.max(...values);
  const range = max - min || 1;
  const stepX = width / (values.length - 1);
  const d = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${(i * stepX).toFixed(2)},${(height - ((v - min) / range) * height).toFixed(2)}`).join(' ');
  const stroke = positive === true ? '#047857' : positive === false ? '#b91c1c' : '#FF7A59';
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="shrink-0" aria-hidden>
      <path d={d} fill="none" stroke={stroke} strokeWidth={1.4} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
};

/**
 * Session News-Redesign 1/6 — Grundarchitektur (nur Struktur, keine neue Card-Logik).
 *
 * Layout:
 * - Desktop (≥lg): 70/30 Grid – links Nachrichten-Hauptbereich, rechts Markt-Sidebar
 * - Mobile / Tablet: einspaltig, Nachrichten zuerst, dann Marktübersicht
 *
 * Daten:
 * - Nachrichten: GET /api/news/nachrichten?limit=8  (bestehende, einzige Quelle)
 * - Marktdaten:  fetchMarketOverview('EUR')          (bestehender Service, EIN Fetch)
 *
 * Datenregeln (verbindlich für alle 6 Schritte):
 * - Keine Demo-News, keine hardcodierten Preise, keine simulierten Charts
 * - Fehlender Wert → „—"
 * - is_delayed / lastUpdated aus Backend übernommen
 * - Bei fehlenden Bildern greift SafeNewsImage (bestehender SVG-Fallback)
 */

const BASE = getApiBase();
const api = axios.create({ baseURL: `${BASE}/api`, withCredentials: false });

const fmtStamp = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())} Uhr`;
};

// Session 84 · Trust — dezente "Kurs verzögert · Stand …"-Formatierung.
// Zeigt HH:MM Uhr in Europe/Berlin; wenn der Datenstand NICHT vom heutigen
// Handelstag stammt, ergänzen wir das Datum, damit ein Freitags-Schlusskurs
// am Montag nicht wie ein aktueller Kurs aussieht.
const fmtDelayedStamp = (iso) => {
  if (!iso) return '–';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '–';
  const tz = 'Europe/Berlin';
  const now = new Date();
  const dayFmt = new Intl.DateTimeFormat('de-DE', { timeZone: tz, day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeFmt = new Intl.DateTimeFormat('de-DE', { timeZone: tz, hour: '2-digit', minute: '2-digit' });
  const sameDay = dayFmt.format(d) === dayFmt.format(now);
  return sameDay
    ? `${timeFmt.format(d)} Uhr`
    : `${dayFmt.format(d)}, ${timeFmt.format(d)} Uhr`;
};

/* ─── Rechte Spalte: Markt-Sidebar (strukturell) ─────────────────────────── */

const MarketRow = ({ tile, sparkline, prominent }) => {
  const { primary } = formatDisplayPrice(tile);
  // Backend liefert change_percent; marketService normalisiert das zu changePct.
  const pct = tile.changePct ?? tile.change_percent;
  const hasPct = Number.isFinite(pct);
  const up = hasPct && pct >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  const pctColor = !hasPct ? 'text-bank-text-muted' : up ? 'text-emerald-700' : 'text-red-700';
  if (prominent) {
    return (
      <div className="pb-4" data-testid={`market-sidebar-row-${tile.symbol}`}>
        <div className="flex items-baseline justify-between">
          <span className="font-serif text-[18px] text-bank-text-strong">{tile.name || tile.symbol}</span>
          <span className={`inline-flex items-center gap-0.5 text-[12px] font-medium ${pctColor} tabular-nums`}>
            {hasPct ? <Icon size={13} strokeWidth={2} /> : null}
            {hasPct ? formatChangePct(pct) : '—'}
          </span>
        </div>
        <div className="mt-1 flex items-end justify-between gap-3">
          <span className="font-serif text-[22px] text-bank-text tabular-nums">{primary || '—'}</span>
          <Sparkline points={sparkline?.points || []} width={110} height={30} positive={hasPct ? up : null} />
        </div>
      </div>
    );
  }
  return (
    <li className="flex items-center justify-between gap-3 py-2.5" data-testid={`market-sidebar-row-${tile.symbol}`}>
      <span className="min-w-0 flex-1 truncate text-[13px] text-bank-text-strong">{tile.name || tile.symbol}</span>
      <Sparkline points={sparkline?.points || []} width={64} height={20} positive={hasPct ? up : null} />
      <span className="flex flex-col items-end tabular-nums">
        <span className="text-[13px] font-medium text-bank-text">{primary || '—'}</span>
        <span className={`inline-flex items-center gap-0.5 text-[11px] ${pctColor}`}>
          {hasPct ? <Icon size={10} strokeWidth={2} /> : null}
          {hasPct ? formatChangePct(pct) : '—'}
        </span>
      </span>
    </li>
  );
};

/* ─── Stock-Gruppen-Sektion (Beliebte / Gewinner / Verlierer) ─────────── */
const StockGroupRow = ({ row, direction }) => {
  const pct = Number(row.changePct);
  const hasPct = Number.isFinite(pct);
  const up = hasPct && pct >= 0;
  const pctColor = !hasPct
    ? 'text-bank-text-muted'
    : up ? 'text-emerald-700' : 'text-red-700';
  const priceText = row.price != null && Number.isFinite(Number(row.price))
    ? `${formatMarketPrice(row.price)} ${row.currency || 'EUR'}`
    : '—';
  const pctText = hasPct
    ? `${up ? '+' : '−'}${Math.abs(pct).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
    : '—';
  const Icon = direction === 'up' ? TrendingUp : direction === 'down' ? TrendingDown : null;

  return (
    <li
      className="flex items-baseline justify-between gap-3 py-2.5"
      data-testid={`home-market-stock-row-${row.symbol}`}
    >
      <Link
        to={`/aktien/${encodeURIComponent(row.symbol)}`}
        className="min-w-0 flex-1 truncate font-serif text-[14px] leading-tight text-bank-text-strong hover:text-bank-primary hover:underline"
        title={row.name}
      >
        {row.name || row.symbol}
      </Link>
      <span
        className="shrink-0 tabular-nums text-[12.5px] text-bank-text"
        data-testid={`home-market-stock-price-${row.symbol}`}
      >
        {priceText}
      </span>
      <span
        className={`inline-flex w-[62px] shrink-0 items-center justify-end gap-0.5 tabular-nums text-[12px] font-medium ${pctColor}`}
        data-testid={`home-market-stock-change-${row.symbol}`}
      >
        {Icon && hasPct ? <Icon size={11} strokeWidth={2} aria-hidden /> : null}
        <span>{pctText}</span>
      </span>
    </li>
  );
};

const StockGroupSection = ({ eyebrow, title, rows, direction, loading, error, testid, emptyText }) => (
  <section
    className="mt-10 border-t border-bank-border/50 pt-6"
    aria-label={title}
    data-testid={testid}
  >
    <Eyebrow>{eyebrow}</Eyebrow>
    <h3 className="mt-3 font-serif text-[22px] leading-tight text-bank-text">{title}</h3>
    {loading ? (
      <ul className="mt-4 space-y-2" aria-hidden>
        {Array.from({ length: 5 }).map((_, i) => (
          <li key={i} className="flex items-center gap-3 py-1.5">
            <div className="h-3.5 w-32 animate-pulse bg-neutral-100" />
            <div className="ml-auto h-3.5 w-14 animate-pulse bg-neutral-100" />
            <div className="h-3.5 w-12 animate-pulse bg-neutral-100" />
          </li>
        ))}
      </ul>
    ) : error ? (
      <p className="mt-4 text-[13px] text-bank-text-muted">Marktdaten derzeit nicht verfügbar.</p>
    ) : rows.length === 0 ? (
      <p className="mt-4 text-[13px] text-bank-text-muted">{emptyText || 'Keine Werte verfügbar.'}</p>
    ) : (
      <ul className="mt-4 divide-y divide-bank-border/50" data-testid={`${testid}-list`}>
        {rows.map((row) => (
          <StockGroupRow key={row.symbol} row={row} direction={direction} />
        ))}
      </ul>
    )}
  </section>
);

const MarketSidebar = () => {
  const [state, setState] = useState({ loading: true, tiles: [], lastUpdated: null, isDelayed: true, error: false });
  const [sparks, setSparks] = useState({}); // symbol → entry
  const [groups, setGroups] = useState({ loading: true, error: false, popular: [], gainers: [], losers: [], lastUpdated: null });

  useEffect(() => {
    let alive = true;
    fetchMarketOverview('EUR')
      .then((o) => {
        if (!alive) return;
        const tiles = [
          ...o.indices.filter((i) => ['DAX', 'SPX', 'NDX'].includes(i.symbol)),
          ...o.commodities.filter((c) => ['GOLD', 'OIL'].includes(c.symbol)),
          ...o.fx.filter((f) => f.symbol === 'EURUSD'),
        ];
        const stamps = tiles.map((t) => t.lastUpdated).filter(Boolean).map((s) => new Date(s).getTime()).filter(Number.isFinite);
        const oldest = stamps.length ? new Date(Math.min(...stamps)).toISOString() : (o.lastUpdated || null);
        setState({ loading: false, tiles, lastUpdated: oldest, isDelayed: !!o.isDelayed, error: false });
      })
      .catch(() => { if (alive) setState({ loading: false, tiles: [], lastUpdated: null, isDelayed: true, error: true }); });
    return () => { alive = false; };
  }, []);

  // Stock-Gruppen (Beliebte / Gewinner / Verlierer) — EIN Fetch, drei Listen.
  // Backend: /api/news-markte/market/stocks. Keine N+1: alle 3 Module speisen
  // sich aus derselben Antwort (client-seitige Ableitung im Service).
  useEffect(() => {
    let alive = true;
    fetchSidebarStockGroups('EUR')
      .then((g) => {
        if (!alive) return;
        // Session 84 · Trust — prefer the oldest market-data `asOf` of the
        // visible rows; fall back to lastUpdated only if no bar timestamp
        // is available (e.g. yfinance fast_info path).
        const stamp = g.oldestAsOf
          || g.popular[0]?.asOf || g.gainers[0]?.asOf || g.losers[0]?.asOf
          || g.popular[0]?.lastUpdated || g.gainers[0]?.lastUpdated || g.losers[0]?.lastUpdated
          || null;
        setGroups({ loading: false, error: g.total === 0, popular: g.popular, gainers: g.gainers, losers: g.losers, lastUpdated: stamp, asOfKnown: !!(g.oldestAsOf || g.popular[0]?.asOf || g.gainers[0]?.asOf || g.losers[0]?.asOf) });
      })
      .catch(() => { if (alive) setGroups((s) => ({ ...s, loading: false, error: true })); });
    return () => { alive = false; };
  }, []);

  // Parallel-Fetch der Sparklines nur für sichtbare Symbole, mit Modul-Cache (60s TTL)
  useEffect(() => {
    if (!state.tiles.length) return undefined;
    let alive = true;
    const symbols = state.tiles.map((t) => t.symbol);
    Promise.all(symbols.map((s) => fetchSparkline(api, s).then((e) => [s, e])))
      .then((pairs) => { if (alive) setSparks((prev) => ({ ...prev, ...Object.fromEntries(pairs) })); });
    return () => { alive = false; };
  }, [state.tiles]);

  const prominent = state.tiles.find((t) => t.symbol === 'DAX') || state.tiles[0];
  const rest = state.tiles.filter((t) => t !== prominent);

  return (
    <aside
      className={cn('mt-12 self-start rounded-2xl p-6 sm:p-7 lg:mt-0', GLASS)}
      data-testid="home-market-sidebar"
      aria-label="Marktübersicht"
    >
      <Eyebrow>Marktüberblick</Eyebrow>
      <h3 className="mt-3 flex items-baseline gap-1.5 font-serif text-[24px] leading-tight text-bank-text">
        Aktuelle Kurse.
        <span
          tabIndex={0}
          role="button"
          aria-label="Hinweis zu den Kursdaten"
          title="Kursdaten können zeitverzögert sein. Datenstand und Verfügbarkeit können je nach Börsenplatz variieren."
          data-testid="home-market-delayed-info"
          className="group relative -translate-y-0.5 cursor-help text-bank-text-muted transition-colors hover:text-bank-primary focus-visible:text-bank-primary focus-visible:outline-none"
        >
          <Info size={13} strokeWidth={1.8} aria-hidden />
          <span
            role="tooltip"
            className="pointer-events-none absolute right-0 top-full z-10 mt-2 w-64 -translate-y-1 rounded border border-bank-border/60 bg-white p-3 text-[11px] font-normal normal-case leading-relaxed text-bank-text-muted opacity-0 shadow-md transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
          >
            Kursdaten können zeitverzögert sein. Datenstand und Verfügbarkeit können je nach Börsenplatz variieren.
          </span>
        </span>
      </h3>

      {state.loading ? (
        <div className="mt-6 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[22px] animate-pulse bg-neutral-100" />
          ))}
        </div>
      ) : state.tiles.length === 0 ? (
        <p className="mt-6 text-[13px] text-bank-text-muted" data-testid="home-market-sidebar-empty">
          Marktdaten aktuell nicht verfügbar.
        </p>
      ) : (
        <>
          {prominent && (
            <div className="mt-6 border-b border-bank-border/50 pb-4" data-testid="home-market-sidebar-prominent">
              <MarketRow tile={prominent} sparkline={sparks[prominent.symbol]} prominent />
            </div>
          )}
          <ul className="mt-2 divide-y divide-bank-border/50" data-testid="home-market-sidebar-list">
            {rest.map((t) => <MarketRow key={t.symbol} tile={t} sparkline={sparks[t.symbol]} />)}
          </ul>
          {state.lastUpdated && (
            <p className="sr-only" data-testid="home-market-sidebar-timestamp">
              <time dateTime={state.lastUpdated}>{fmtStamp(state.lastUpdated)}</time>
            </p>
          )}
          <Link
            to="/news"
            className="mt-6 inline-flex min-h-[44px] items-center gap-1 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-bank-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bank-primary/70 sm:min-h-0 sm:py-0"
            data-testid="home-market-sidebar-more"
          >
            Zum Marktüberblick <ArrowRight size={12} strokeWidth={1.8} />
          </Link>
        </>
      )}

      {/* ── Ergänzungsmodule: Beliebte Aktien · Gewinner · Verlierer ── */}
      <StockGroupSection
        eyebrow="Beliebte Aktien"
        title="Meistgehandelte Werte."
        rows={groups.popular}
        loading={groups.loading}
        error={groups.error}
        testid="home-market-stocks-popular"
      />
      <StockGroupSection
        eyebrow="Top-Gewinner"
        title="Stärkste Kursgewinne."
        rows={groups.gainers}
        direction="up"
        loading={groups.loading}
        error={groups.error}
        testid="home-market-stocks-gainers"
        emptyText="Aktuell keine markanten Gewinner."
      />
      <StockGroupSection
        eyebrow="Top-Verlierer"
        title="Stärkste Kursverluste."
        rows={groups.losers}
        direction="down"
        loading={groups.loading}
        error={groups.error}
        testid="home-market-stocks-losers"
        emptyText="Aktuell keine markanten Verlierer."
      />
      {!groups.loading && !groups.error && groups.lastUpdated && (
        <p className="sr-only" data-testid="home-market-stocks-timestamp">
          <time dateTime={groups.lastUpdated}>{fmtDelayedStamp(groups.lastUpdated)}</time>
        </p>
      )}
      {!groups.loading && groups.error && (
        <p className="mt-4 text-[10.5px] leading-relaxed text-bank-text-muted" data-testid="home-market-stocks-unavailable">
          Kurs derzeit nicht verfügbar
        </p>
      )}
    </aside>
  );
};

/* ─── Wrapper: 70/30 Grid Desktop, Stack Mobile ─────────────────────────── */

const HomeNewsMarketShell = () => (
  <section
    className="bg-gradient-to-b from-bank-cream/40 to-white py-16 sm:py-20"
    data-testid="home-news-market-shell"
    aria-label="Nachrichten & Marktüberblick"
  >
    <div className="mx-auto max-w-6xl px-6 sm:px-10">
      <div className="grid grid-cols-1 gap-x-8 gap-y-0 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
        <HomeMarketNewsMagazine />
        <MarketSidebar />
      </div>
    </div>
  </section>
);

export default HomeNewsMarketShell;
