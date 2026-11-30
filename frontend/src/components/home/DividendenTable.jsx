import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CalendarClock, CircleDollarSign, Coins, Gauge, LineChart, Percent, ShieldCheck, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import CompanyLogo from '@/components/CompanyLogo';

// Zentrale Schwellenwerte für die Rendite-Plaketten (in %)
export const YIELD_BADGE_THRESHOLDS = { high: 4, mid: 2 };

const emDash = '—';
export const fmtPct = (n, d = 2) => (n == null || !Number.isFinite(Number(n)))
  ? emDash
  : `${Number(n).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })} %`;
export const fmtSignedPct = (n) => {
  if (n == null || !Number.isFinite(Number(n))) return emDash;
  const v = Number(n);
  const sign = v > 0 ? '+' : v < 0 ? '−' : '±';
  return `${sign}${Math.abs(v).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`;
};
export const fmtNum = (n, d = 2) => (n == null || !Number.isFinite(Number(n)))
  ? emDash
  : Number(n).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
export const fmtDate = (iso) => {
  if (!iso) return emDash;
  try {
    return new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch { return emDash; }
};

const fmtExDate = (iso) => (iso && iso < new Date().toISOString().slice(0, 10)
  ? <span title="Neuer Ex-Tag noch nicht angekündigt">{fmtDate(iso)} <span className="text-[10.5px] text-[#0B2D59]/50">(zuletzt)</span></span>
  : fmtDate(iso));

export function YieldBadge({ value, testId }) {
  if (value == null || !Number.isFinite(Number(value))) return <span className="text-[13px] text-[#0B2D59]/50">{emDash}</span>;
  const v = Number(value);
  const tone = v >= YIELD_BADGE_THRESHOLDS.high
    ? { bg: '#E6F4EA', fg: '#137333' }
    : v >= YIELD_BADGE_THRESHOLDS.mid
      ? { bg: '#FFF0E5', fg: '#C24E00' }
      : { bg: '#EEF3F8', fg: '#0B2D59' };
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-semibold tabular-nums" style={{ backgroundColor: tone.bg, color: tone.fg }} data-testid={testId}>
      {fmtPct(v)}
    </span>
  );
}

export const DivSparkline = ({ history, width = 72, height = 26 }) => {
  const points = (history || []).filter((h) => (h.total || 0) > 0);
  if (points.length < 2) return <span className="inline-block text-right text-[#0B2D59]/50" style={{ width }}>{emDash}</span>;
  const totals = points.map((p) => p.total);
  const min = Math.min(...totals);
  const max = Math.max(...totals);
  const span = max - min || 1;
  const pad = 3;
  const dx = (width - pad * 2) / (points.length - 1);
  const coords = points.map((p, i) => [pad + i * dx, pad + (height - pad * 2) - ((p.total - min) / span) * (height - pad * 2)]);
  const path = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const up = totals[totals.length - 1] >= totals[0];
  const color = up ? '#137333' : '#C62828';
  const [lx, ly] = coords[coords.length - 1];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="inline-block" data-trend={up ? 'up' : 'down'}>
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="2.5" fill={color} />
    </svg>
  );
};

const COLS = [
  { key: 'company', label: 'Unternehmen', Icon: Building2 },
  { key: 'price', label: 'Kurs', Icon: CircleDollarSign, right: true },
  { key: 'yield', label: 'Div.-Rendite', Icon: Percent, right: true },
  { key: 'dps', label: 'Div./Aktie', Icon: Coins, right: true },
  { key: 'payout', label: 'Payout', Icon: Gauge, right: true },
  { key: 'cagr', label: '5J-CAGR', Icon: TrendingUp, right: true },
  { key: 'stable', label: 'Stab. Jahre', Icon: ShieldCheck, right: true },
  { key: 'ex', label: 'Ex-Tag', Icon: CalendarClock, right: true },
  { key: 'trend', label: '5J-Verlauf', Icon: LineChart, right: true },
];

const Company = ({ r }) => (
  <span className="flex items-center gap-3">
    <CompanyLogo symbol={r.symbol} name={r.company_name || r.symbol} />
    <span className="min-w-0">
      <span className="block text-[15px] font-semibold leading-tight text-[#0B2D59] transition-colors group-hover:text-[#FF6500]">{r.company_name || r.symbol}</span>
      <span className="mt-1 block font-mono text-[11px] uppercase tracking-[0.18em] text-[#0B2D59]/55">{r.symbol}</span>
    </span>
  </span>
);

const num = 'whitespace-nowrap px-2.5 py-3 text-right text-[13.5px] font-medium tabular-nums text-[#0B2D59]';

function DesktopTable({ items, label }) {
  return (
    <div className="hidden overflow-hidden rounded-[22px] border border-[#DCEAF5] bg-[#FFFFFF] shadow-[0_24px_60px_-30px_rgba(11,45,89,0.35)] md:block">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-left" data-testid="dividenden-table">
          <caption className="sr-only">Aktien mit Dividendenkennzahlen — {label}</caption>
          <thead>
            <tr className="bg-[linear-gradient(90deg,#17466D_0%,#07365C_100%)]">
              {COLS.map(({ key, label: l, Icon, right }) => (
                <th key={key} scope="col" className={cn('whitespace-nowrap px-2.5 py-4 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#FFFFFF] first:pl-5', right && 'text-right')}>
                  <span className={cn('inline-flex items-center gap-1', right && 'flex-row-reverse')}>
                    <Icon className="h-3.5 w-3.5 opacity-80" strokeWidth={1.8} aria-hidden />
                    {l}
                  </span>
                </th>
              ))}
              <th scope="col" className="py-4 pl-1 pr-4" aria-label="Analyse" />
            </tr>
          </thead>
          <tbody>
            {items.map((r) => {
              const d = r.dividends || {};
              return (
                <tr key={r.symbol} className="group h-[76px] border-b border-[#DCEAF5] transition-colors last:border-b-0 odd:bg-[#FFFFFF] even:bg-[#F5FBFF] hover:bg-[#E8F5FF]" data-testid={`div-row-${r.symbol}`}>
                  <td className="w-[220px] max-w-[220px] py-3 pl-5 pr-2.5">
                    <Link to={`/aktien/${r.symbol}`} className="block rounded outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]/40"><Company r={r} /></Link>
                  </td>
                  <td className={num}>{fmtNum(r.previous_close)} {r.currency || ''}</td>
                  <td className="px-2.5 py-3 text-right"><YieldBadge value={d.dividend_yield_pct} testId={`div-yield-${r.symbol}`} /></td>
                  <td className={num}>{fmtNum(d.dividend_rate_annual)} {r.currency || ''}</td>
                  <td className={num}>{fmtPct(d.payout_ratio_pct, 1)}</td>
                  <td className={cn(num, 'text-[#0B2D59]/75')}>{fmtSignedPct(d.cagr_5y_pct)}</td>
                  <td className={cn(num, 'text-[#0B2D59]/75')}>{d.stable_or_rising_years != null ? d.stable_or_rising_years : emDash}</td>
                  <td className={cn(num, 'text-[#0B2D59]/75')}>{fmtExDate(d.next_ex_dividend_date)}</td>
                  <td className="px-2.5 py-3 text-right"><DivSparkline history={d.history_5y} /></td>
                  <td className="py-3 pl-1 pr-4 text-right">
                    <Link
                      to={`/aktien/${r.symbol}`}
                      data-testid={`div-analyse-${r.symbol}`}
                      aria-label={`${r.company_name || r.symbol} analysieren`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FF6500] text-[#FFFFFF] shadow-[0_8px_18px_-10px_rgba(255,101,0,0.8)] transition-colors hover:bg-[#E85C00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]/40 focus-visible:ring-offset-2"
                    >
                      <ArrowRight className="h-4 w-4" strokeWidth={2.2} aria-hidden />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const Field = ({ label, children }) => (
  <div>
    <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0B2D59]/55">{label}</dt>
    <dd className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#0B2D59]">{children}</dd>
  </div>
);

function MobileCards({ items }) {
  return (
    <ul className="space-y-4 md:hidden" data-testid="dividenden-cards">
      {items.map((r) => {
        const d = r.dividends || {};
        return (
          <li key={r.symbol} className="overflow-hidden rounded-2xl border border-[#DCEAF5] bg-[#FFFFFF] shadow-[0_12px_30px_-20px_rgba(11,45,89,0.35)]">
            <Link to={`/aktien/${r.symbol}`} className="group block p-5 focus-visible:outline-none" data-testid={`div-card-${r.symbol}`}>
              <div className="flex items-start justify-between gap-3">
                <Company r={r} />
                <YieldBadge value={d.dividend_yield_pct} testId={`div-card-yield-${r.symbol}`} />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[#DCEAF5] pt-4">
                <Field label="Kurs">{fmtNum(r.previous_close)} {r.currency || ''}</Field>
                <Field label="Div./Aktie">{fmtNum(d.dividend_rate_annual)} {r.currency || ''}</Field>
                <Field label="Payout">{fmtPct(d.payout_ratio_pct, 1)}</Field>
                <Field label="5J-CAGR">{fmtSignedPct(d.cagr_5y_pct)}</Field>
                <Field label="Stab. Jahre">{d.stable_or_rising_years != null ? d.stable_or_rising_years : emDash}</Field>
                <Field label="Ex-Tag">{fmtExDate(d.next_ex_dividend_date)}</Field>
              </dl>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-[#F5FBFF] px-3 py-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0B2D59]/55">5J-Verlauf</span>
                <DivSparkline history={d.history_5y} width={140} height={30} />
              </div>
              <span className="mt-5 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-[#FF6500] text-[14px] font-semibold text-[#FFFFFF] shadow-[0_8px_18px_-10px_rgba(255,101,0,0.8)]">
                Aktie analysieren <ArrowRight className="h-4 w-4" strokeWidth={2.2} aria-hidden />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function DividendenTable({ items, label }) {
  return (
    <>
      <DesktopTable items={items} label={label} />
      <MobileCards items={items} />
    </>
  );
}
