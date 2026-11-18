import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Building2, CircleDollarSign, Percent, Target, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';

export const SR = {
  navy: '#0B2D59',
  orange: '#FF6500',
  pos: '#137333',
  neg: '#C62828',
  line: '#DCEAF5',
};

export const formatPrice = (value, currency = 'EUR') => {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  try {
    return new Intl.NumberFormat('de-DE', { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
};

const formatUpside = (pct) => {
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}\u202f%`;
};

const COLS = [
  { key: 'company', label: 'Unternehmen', Icon: Building2, align: 'left' },
  { key: 'current', label: 'Aktuell', Icon: CircleDollarSign, align: 'right' },
  { key: 'target', label: 'Kursziel', Icon: Target, align: 'right' },
  { key: 'upside', label: 'Abstand', Icon: Percent, align: 'right' },
  { key: 'analyst', label: 'Analyst', Icon: UserRound, align: 'left' },
];

export function UpsideBadge({ pct }) {
  if (pct == null) return <span className="font-mono text-[12px] text-[#0B2D59]/50">—</span>;
  const up = pct >= 0;
  const Arrow = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold tabular-nums"
      style={{ backgroundColor: up ? '#E6F4EA' : '#FDECEA', color: up ? SR.pos : SR.neg }}
      data-numeric
    >
      {formatUpside(pct)}
      <Arrow className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden />
    </span>
  );
}

export const CompanyMark = () => (
  <span
    aria-hidden
    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border bg-[#EFF9FF]"
    style={{ borderColor: SR.line, color: SR.navy }}
  >
    <Building2 className="h-[18px] w-[18px]" strokeWidth={1.6} />
  </span>
);

const Price = ({ row, target }) => {
  if (!target && row.priceUnavailable) {
    return (
      <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#0B2D59]/55" data-testid={`stock-research-price-unavailable-${row.ticker.toLowerCase()}`}>
        Kurs derzeit nicht verfügbar
      </span>
    );
  }
  return (
    <span className="text-[15px] font-semibold tabular-nums" style={{ color: SR.navy }} data-numeric>
      {target
        ? formatPrice(row.priceTarget, row.targetCurrency || row.currency)
        : formatPrice(row.currentPrice, row.currentPriceCurrency || row.currency)}
    </span>
  );
};

const AnalystCell = ({ row }) => (
  <>
    <p className="text-[14px] font-medium leading-snug" style={{ color: SR.navy }}>{row.analyst}</p>
    {row.source ? <p className="mt-0.5 text-[11.5px] leading-snug text-[#0B2D59]/60">Quelle: {row.source}</p> : null}
  </>
);

function DesktopTable({ rows }) {
  return (
    <table className="hidden w-full border-collapse text-left md:table">
      <thead>
        <tr className="bg-[linear-gradient(90deg,#17466D_0%,#07365C_100%)]">
          {COLS.map(({ key, label, Icon, align }) => (
            <th key={key} scope="col" className={cn('px-5 py-4 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#FFFFFF] lg:px-6', align === 'right' && 'text-right')}>
              <span className={cn('inline-flex items-center gap-2', align === 'right' && 'flex-row-reverse')}>
                <Icon className="h-3.5 w-3.5 opacity-80" strokeWidth={1.8} aria-hidden />
                {label}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, idx) => (
          <tr
            key={`${row.ticker}-${idx}`}
            className="group h-[76px] cursor-pointer border-b border-[#DCEAF5] transition-colors last:border-b-0 odd:bg-[#FFFFFF] even:bg-[#F5FBFF] hover:bg-[#E8F5FF]"
            data-testid={`stock-research-row-${row.ticker.toLowerCase()}`}
            onClick={(e) => {
              const link = e.currentTarget.querySelector('a[data-row-link]');
              if (link && e.target.tagName !== 'A') link.click();
            }}
          >
            <td className="px-5 py-3 lg:px-6">
              <Link
                to={`/aktien/${encodeURIComponent(row.ticker)}`}
                data-row-link
                className="flex items-center gap-3 rounded outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]/40"
                aria-label={`${row.company} · Details öffnen`}
              >
                <CompanyMark />
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold leading-tight transition-colors group-hover:text-[#FF6500]" style={{ color: SR.navy }}>{row.company}</span>
                  <span className="mt-1 block font-mono text-[11px] uppercase tracking-[0.18em] text-[#0B2D59]/55">{row.ticker}</span>
                </span>
              </Link>
            </td>
            <td className="px-5 py-3 text-right lg:px-6"><Price row={row} /></td>
            <td className="px-5 py-3 text-right lg:px-6"><Price row={row} target /></td>
            <td className="px-5 py-3 text-right lg:px-6"><UpsideBadge pct={row.upsidePct} /></td>
            <td className="px-5 py-3 lg:px-6"><AnalystCell row={row} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const Field = ({ label, children, className }) => (
  <div className={className}>
    <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#0B2D59]/55">{label}</dt>
    <dd className="mt-0.5">{children}</dd>
  </div>
);

function MobileCards({ rows }) {
  return (
    <ul className="divide-y divide-[#DCEAF5] md:hidden">
      {rows.map((row, idx) => (
        <li key={`m-${row.ticker}-${idx}`} className={idx % 2 ? 'bg-[#F5FBFF]' : 'bg-[#FFFFFF]'}>
          <Link to={`/aktien/${encodeURIComponent(row.ticker)}`} className="block px-5 py-5 focus-visible:outline-none" aria-label={`${row.company} · Details öffnen`}>
            <div className="flex items-center gap-3">
              <CompanyMark />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold" style={{ color: SR.navy }}>{row.company}</p>
                <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#0B2D59]/55">{row.ticker}</p>
              </div>
              <UpsideBadge pct={row.upsidePct} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
              <Field label="Aktuell"><Price row={row} /></Field>
              <Field label="Kursziel"><Price row={row} target /></Field>
              <Field label="Analyst" className="col-span-2"><AnalystCell row={row} /></Field>
            </dl>
            <span className="mt-3 flex items-center justify-end gap-1.5 text-[12px] font-medium" style={{ color: SR.orange }}>
              Analyse öffnen <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function StockResearchDashboard({ rows }) {
  return (
    <div
      className="overflow-hidden rounded-[22px] border bg-[#FFFFFF] shadow-[0_24px_60px_-30px_rgba(11,45,89,0.35)]"
      style={{ borderColor: SR.line }}
      data-testid="stock-research-table"
    >
      <DesktopTable rows={rows} />
      <MobileCards rows={rows} />
    </div>
  );
}
