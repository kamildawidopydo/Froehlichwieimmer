import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import CompanyLogo from '@/components/CompanyLogo';
import { formatMarketPrice } from '@/services/marketService';

export const SidebarEyebrow = ({ children }) => (
  <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#0B2D59]/70">
    <span aria-hidden className="h-[2px] w-5 rounded-full bg-[#FF6500]" />
    {children}
  </p>
);

const fmtPct = (v, digits = 1) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v).toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;

export const StockGroupRow = ({ row, direction }) => {
  const pct = Number(row.changePct);
  const hasPct = Number.isFinite(pct);
  const up = hasPct && pct >= 0;
  const color = !hasPct ? 'text-[#0B2D59]/50' : up ? 'text-[#137333]' : 'text-[#C62828]';
  const priceText = row.price != null && Number.isFinite(Number(row.price))
    ? `${formatMarketPrice(row.price)} ${row.currency || 'EUR'}`
    : '—';
  const Icon = direction === 'up' ? ArrowUpRight : direction === 'down' ? ArrowDownRight : null;
  return (
    <li className="flex items-center gap-2.5 py-2" data-testid={`home-market-stock-row-${row.symbol}`}>
      <CompanyLogo symbol={row.symbol} name={row.name} size="sm" />
      <Link
        to={`/aktien/${encodeURIComponent(row.symbol)}`}
        className="min-w-0 flex-1 truncate text-[13.5px] font-semibold leading-tight text-[#0B2D59] transition-colors hover:text-[#FF6500]"
        title={row.name}
      >
        {row.name || row.symbol}
      </Link>
      <span className="shrink-0 whitespace-nowrap tabular-nums text-[12.5px] text-[#0B2D59]/80" data-testid={`home-market-stock-price-${row.symbol}`}>
        {priceText}
      </span>
      <span className={`inline-flex w-[62px] shrink-0 items-center justify-end gap-0.5 tabular-nums text-[12px] font-semibold ${color}`} data-testid={`home-market-stock-change-${row.symbol}`}>
        {Icon && hasPct ? <Icon size={12} strokeWidth={2.4} aria-hidden /> : null}
        <span>{hasPct ? fmtPct(pct) : '—'}</span>
      </span>
    </li>
  );
};

export const StockGroupSection = ({ eyebrow, title, rows, direction, loading, error, testid, emptyText }) => (
  <section className="mt-10" aria-label={title} data-testid={testid}>
    <SidebarEyebrow>{eyebrow}</SidebarEyebrow>
    <h3 className="mt-2.5 font-display text-[21px] leading-tight text-[#0B2D59]">{title}</h3>
    {loading ? (
      <ul className="mt-4 space-y-2" aria-hidden>
        {Array.from({ length: 5 }).map((_, i) => (
          <li key={i} className="h-6 animate-pulse rounded-md bg-[#DCEAF5]/60" />
        ))}
      </ul>
    ) : error ? (
      <p className="mt-4 text-[13px] text-[#0B2D59]/60">Marktdaten derzeit nicht verfügbar.</p>
    ) : rows.length === 0 ? (
      <p className="mt-4 text-[13px] text-[#0B2D59]/60">{emptyText || 'Keine Werte verfügbar.'}</p>
    ) : (
      <ul className="mt-3" data-testid={`${testid}-list`}>
        {rows.map((row) => <StockGroupRow key={row.symbol} row={row} direction={direction} />)}
      </ul>
    )}
  </section>
);

const RangeRow = ({ r, value, testPrefix }) => (
  <li className="flex items-center gap-2.5 py-2" data-testid={`${testPrefix}-${r.symbol}`}>
    <CompanyLogo symbol={r.symbol} name={r.company_name} size="sm" />
    <Link to={`/aktien/${encodeURIComponent(r.symbol)}`} className="min-w-0 flex-1 truncate text-[13.5px] font-semibold leading-tight text-[#0B2D59] transition-colors hover:text-[#FF6500]" title={r.company_name}>
      {r.company_name || r.symbol}
    </Link>
    <span className="shrink-0 whitespace-nowrap tabular-nums text-[12.5px] text-[#0B2D59]/80">
      {formatMarketPrice(r.previous_close)} {r.currency || ''}
    </span>
    <span className="w-[62px] shrink-0 text-right tabular-nums text-[12px] font-semibold text-[#0B2D59]">{fmtPct(value)}</span>
  </li>
);

export function RangeSections({ items, names = {} }) {
  const valid = (items || []).filter((r) => Number(r.previous_close) > 0).map((r) => ({ ...r, company_name: names[r.symbol] || r.company_name }));
  const nearHigh = valid
    .filter((r) => Number.isFinite(Number(r.distance_from_high_pct)))
    .sort((a, b) => Math.abs(a.distance_from_high_pct) - Math.abs(b.distance_from_high_pct))
    .slice(0, 5);
  const nearLow = valid
    .filter((r) => Number(r.fifty_two_week_low) > 0)
    .map((r) => ({ ...r, dist_low: (Number(r.previous_close) / Number(r.fifty_two_week_low) - 1) * 100 }))
    .sort((a, b) => a.dist_low - b.dist_low)
    .slice(0, 5);
  return (
    <>
      {nearHigh.length > 0 && (
        <section className="mt-10" aria-label="Aktien nahe dem 52-Wochen-Hoch" data-testid="home-market-near-high">
          <SidebarEyebrow>52-Wochen-Hoch</SidebarEyebrow>
          <h3 className="mt-2.5 font-display text-[21px] leading-tight text-[#0B2D59]">Nahe dem Jahreshoch.</h3>
          <p className="mt-1 text-[11.5px] text-[#0B2D59]/60">Abstand des Schlusskurses zum 52-Wochen-Hoch</p>
          <ul className="mt-3">{nearHigh.map((r) => <RangeRow key={r.symbol} r={r} value={Number(r.distance_from_high_pct)} testPrefix="near-high" />)}</ul>
        </section>
      )}
      {nearLow.length > 0 && (
        <section className="mt-10" aria-label="Aktien nahe dem 52-Wochen-Tief" data-testid="home-market-near-low">
          <SidebarEyebrow>52-Wochen-Tief</SidebarEyebrow>
          <h3 className="mt-2.5 font-display text-[21px] leading-tight text-[#0B2D59]">Nahe dem Jahrestief.</h3>
          <p className="mt-1 text-[11.5px] text-[#0B2D59]/60">Abstand des Schlusskurses zum 52-Wochen-Tief</p>
          <ul className="mt-3">{nearLow.map((r) => <RangeRow key={r.symbol} r={r} value={r.dist_low} testPrefix="near-low" />)}</ul>
        </section>
      )}
    </>
  );
}
