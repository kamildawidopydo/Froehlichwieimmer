import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Building2, CircleDollarSign, Landmark, Percent, Calculator, LineChart, MoveVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SR, CompanyMark } from '@/components/home/StockResearchDashboard';

const emDash = '—';
export const fmtNumber = (n, digits = 2) =>
  n == null || !Number.isFinite(Number(n))
    ? emDash
    : Number(n).toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const fmtPct = (n, digits = 2) =>
  n == null || !Number.isFinite(Number(n))
    ? emDash
    : `${Number(n).toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits })} %`;

export const fmtSignedPct = (n) => {
  if (n == null || !Number.isFinite(Number(n))) return emDash;
  const v = Number(n);
  const sign = v > 0 ? '+' : v < 0 ? '−' : '±';
  return `${sign}${Math.abs(v).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`;
};

export const fmtMcap = (n) => {
  if (n == null || !Number.isFinite(Number(n)) || Number(n) <= 0) return emDash;
  const v = Number(n);
  if (v >= 1e12) return `${(v / 1e12).toLocaleString('de-DE', { maximumFractionDigits: 2 })} Bio.`;
  if (v >= 1e9) return `${(v / 1e9).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Mrd.`;
  if (v >= 1e6) return `${(v / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 0 })} Mio.`;
  return v.toLocaleString('de-DE');
};

const COLS = [
  { key: 'company', label: 'Unternehmen', Icon: Building2 },
  { key: 'price', label: 'Kurs', Icon: CircleDollarSign, right: true },
  { key: 'mcap', label: 'Marktkap.', Icon: Landmark, right: true },
  { key: 'pe', label: 'KGV', Icon: Calculator, right: true },
  { key: 'fpe', label: 'Fwd. KGV', Icon: LineChart, right: true },
  { key: 'div', label: 'Div.-Rendite', Icon: Percent, right: true },
  { key: 'dist', label: '52W-Abstand', Icon: MoveVertical, right: true },
];

export function DistanceBadge({ value, testId }) {
  if (value == null || !Number.isFinite(Number(value))) return <span className="text-[13px] text-[#0B2D59]/50">{emDash}</span>;
  const up = Number(value) >= 0;
  const Arrow = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-semibold tabular-nums"
      style={{ backgroundColor: up ? '#E6F4EA' : '#FDECEA', color: up ? SR.pos : SR.neg }}
      data-testid={testId}
    >
      {fmtSignedPct(value)}
      <Arrow className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden />
    </span>
  );
}

const AnalyseButton = ({ className }) => (
  <span className={cn('inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FF6500] px-3.5 text-[12.5px] font-semibold text-[#FFFFFF] shadow-[0_8px_18px_-10px_rgba(255,101,0,0.8)] transition-colors duration-200 hover:bg-[#E85C00]', className)}>
    Analyse öffnen <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden />
  </span>
);

const LOGO_SYMBOLS = new Set(['SAP', 'SIE', 'ALV', 'DBK', 'IFX', 'RHM', 'DTE', 'MUV2', 'BAS', 'MBG', 'BMW', 'VOW3', 'EOAN', 'RWE', 'HEN3', 'BEI', 'ENR', 'DHL', 'VNA', 'CBK', 'ADS']);

const LogoMark = ({ symbol, name }) => {
  const [failed, setFailed] = useState(false);
  if (failed || !LOGO_SYMBOLS.has(symbol)) return <CompanyMark />;
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCEAF5] bg-[#FFFFFF] shadow-[0_2px_6px_-3px_rgba(11,45,89,0.25)]">
      <img
        src={`/logos/${symbol.toLowerCase()}.svg`}
        alt={`Logo ${name}`}
        width={28}
        height={28}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-7 w-7 object-contain"
        data-testid={`de-logo-${symbol}`}
      />
    </span>
  );
};

const Company = ({ r }) => (
  <span className="flex items-center gap-3">
    <LogoMark symbol={r.symbol} name={r.company_name || r.symbol} />
    <span className="min-w-0">
      <span className="block text-[15px] font-semibold leading-tight transition-colors group-hover:text-[#FF6500]" style={{ color: SR.navy }}>{r.company_name || r.symbol}</span>
      <span className="mt-1 block font-mono text-[11px] uppercase tracking-[0.18em] text-[#0B2D59]/55">{r.symbol}</span>
    </span>
  </span>
);

const num = 'whitespace-nowrap px-3 py-3 text-right text-[14px] font-medium tabular-nums';

function DesktopTable({ items }) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[960px] border-collapse text-left" data-testid="deutschland-fokus-table">
        <caption className="sr-only">Ausgewählte deutsche Aktien mit Kennzahlen</caption>
        <thead>
          <tr className="bg-[linear-gradient(90deg,#17466D_0%,#07365C_100%)]">
            {COLS.map(({ key, label, Icon, right }) => (
              <th key={key} scope="col" className={cn('whitespace-nowrap px-3 py-4 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#FFFFFF] first:pl-5', right && 'text-right')}>
                <span className={cn('inline-flex items-center gap-2', right && 'flex-row-reverse')}>
                  <Icon className="h-3.5 w-3.5 opacity-80" strokeWidth={1.8} aria-hidden />
                  {label}
                </span>
              </th>
            ))}
            <th scope="col" className="px-3 py-4 pr-5" aria-label="Analyse öffnen" />
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.symbol} className="group h-[76px] border-b border-[#DCEAF5] transition-colors last:border-b-0 odd:bg-[#FFFFFF] even:bg-[#F5FBFF] hover:bg-[#E8F5FF]" data-testid={`de-row-${r.symbol}`}>
              <td className="max-w-[250px] py-3 pl-5 pr-3">
                <Link to={`/aktien/${r.symbol}`} className="block rounded outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]/40"><Company r={r} /></Link>
              </td>
              <td className={num} style={{ color: SR.navy }}>{fmtNumber(r.previous_close)} {r.currency || ''}</td>
              <td className={cn(num, 'text-[#0B2D59]/75')}>{fmtMcap(r.market_cap)}</td>
              <td className={num} style={{ color: SR.navy }}>{fmtNumber(r.trailing_pe, 1)}</td>
              <td className={num} style={{ color: SR.navy }}>{fmtNumber(r.forward_pe, 1)}</td>
              <td className={num} style={{ color: SR.navy }}>{fmtPct(r.dividend_yield, 2)}</td>
              <td className="px-3 py-3 text-right"><DistanceBadge value={r.distance_from_high_pct} testId={`de-dist-${r.symbol}`} /></td>
              <td className="py-3 pl-3 pr-5 text-right">
                <Link to={`/aktien/${r.symbol}`} data-testid={`de-analyse-${r.symbol}`} className="inline-block rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]/40 focus-visible:ring-offset-2">
                  <AnalyseButton />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Field = ({ label, children }) => (
  <div>
    <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0B2D59]/55">{label}</dt>
    <dd className="mt-0.5 text-[14px] font-semibold tabular-nums" style={{ color: SR.navy }}>{children}</dd>
  </div>
);

function MobileCards({ items }) {
  return (
    <ul className="space-y-4 md:hidden" data-testid="deutschland-fokus-cards">
      {items.map((r) => (
        <li key={r.symbol} className="overflow-hidden rounded-2xl border border-[#DCEAF5] bg-[#FFFFFF] shadow-[0_12px_30px_-20px_rgba(11,45,89,0.35)]">
          <Link to={`/aktien/${r.symbol}`} className="group block p-5 focus-visible:outline-none" data-testid={`de-card-${r.symbol}`}>
            <div className="flex items-start justify-between gap-3">
              <Company r={r} />
              <DistanceBadge value={r.distance_from_high_pct} testId={`de-card-dist-${r.symbol}`} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[#DCEAF5] pt-4">
              <Field label="Kurs">{fmtNumber(r.previous_close)} {r.currency || ''}</Field>
              <Field label="Marktkap.">{fmtMcap(r.market_cap)}</Field>
              <Field label="KGV">{fmtNumber(r.trailing_pe, 1)}</Field>
              <Field label="Fwd. KGV">{fmtNumber(r.forward_pe, 1)}</Field>
              <Field label="Div.-Rendite">{fmtPct(r.dividend_yield)}</Field>
              <Field label="52W-Abstand">{fmtSignedPct(r.distance_from_high_pct)}</Field>
            </dl>
            <AnalyseButton className="mt-5 w-full justify-center" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function DeutschlandFokusTable({ items }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-[22px] border border-[#DCEAF5] bg-[#FFFFFF] shadow-[0_24px_60px_-30px_rgba(11,45,89,0.35)] md:block">
        <DesktopTable items={items} />
      </div>
      <MobileCards items={items} />
    </>
  );
}
