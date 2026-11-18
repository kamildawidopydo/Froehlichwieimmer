import React from 'react';
import { ArrowDownRight, ArrowUpRight, ArrowLeftRight, BarChart3, Droplet, Gem, Minus, Activity, TrendingUp, TrendingDown } from 'lucide-react';
import MiniSparkline from '@/components/watchlist/MiniSparkline';

export const pctFmt = (n) => {
  if (n == null || !Number.isFinite(Number(n))) return null;
  const v = Number(n);
  const sign = v > 0 ? '+' : v < 0 ? '−' : '±';
  return `${sign}${Math.abs(v).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`;
};

const absFmt = (n, decimals) => {
  if (n == null || !Number.isFinite(Number(n))) return null;
  const v = Number(n);
  const sign = v > 0 ? '+' : v < 0 ? '−' : '±';
  return `${sign}${Math.abs(v).toLocaleString('de-DE', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
};

const trendOf = (n) => {
  if (n == null || !Number.isFinite(Number(n))) return 'flat';
  const v = Number(n);
  if (v > 0.05) return 'up';
  if (v < -0.05) return 'down';
  return 'flat';
};

const TONE = {
  up: { bg: '#E6F4EA', fg: '#137333', Icon: ArrowUpRight },
  down: { bg: '#FDECEA', fg: '#C62828', Icon: ArrowDownRight },
  flat: { bg: '#EEF3F8', fg: '#0B2D59', Icon: Minus },
};

export function ChangeBadge({ pct, testId, className = '' }) {
  const text = pctFmt(pct);
  if (!text) return <span className="text-[13px] text-[#0B2D59]/50" data-testid={testId}>—</span>;
  const t = TONE[trendOf(pct)];
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-semibold tabular-nums ${className}`} style={{ backgroundColor: t.bg, color: t.fg }} data-testid={testId}>
      <t.Icon className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />
      {text}
    </span>
  );
}

const ICONS = { indices: BarChart3, GOLD: Gem, SILVER: Gem, OIL: Droplet, fx: ArrowLeftRight };
const REGION = { DAX: 'DE', SPX: 'US', NDX: 'US', DJI: 'US' };

export function MarketCard({ r, visible }) {
  const Icon = ICONS[r.symbol] || ICONS[r.group] || BarChart3;
  const t = trendOf(r.changePct);
  const priceStr = r.price != null ? Number(r.price).toLocaleString('de-DE', { minimumFractionDigits: r.decimals, maximumFractionDigits: r.decimals }) : '—';
  const abs = absFmt(r.change, r.decimals);
  return (
    <li
      className={`group flex flex-col rounded-2xl border border-[#DCEAF5] bg-[#FFFFFF] p-5 shadow-[0_14px_34px_-22px_rgba(11,45,89,0.4)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-22px_rgba(11,45,89,0.5)] ${visible ? 'animate-in fade-in slide-in-from-bottom-2 duration-500' : 'hidden'}`}
      data-testid={`marktmonitor-row-${r.symbol}`}
      aria-hidden={!visible}
    >
      <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCEAF5] bg-[#EFF9FF] text-[#0B2D59]">
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 whitespace-nowrap text-[15px] font-semibold leading-tight text-[#0B2D59]">
              {r.label}
              {REGION[r.symbol] ? <span className="rounded-md bg-[#EFF9FF] px-1.5 py-0.5 font-mono text-[9.5px] tracking-[0.1em] text-[#0B2D59]/70">{REGION[r.symbol]}</span> : null}
            </p>
            <p className="mt-1 whitespace-nowrap font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#0B2D59]/55">{r.unit || '\u00A0'}</p>
          </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[24px] font-semibold leading-none tabular-nums text-[#0B2D59]" data-testid={`marktmonitor-price-${r.symbol}`}>{priceStr}</p>
        <ChangeBadge pct={r.changePct} testId={`marktmonitor-change-${r.symbol}`} />
      </div>
      {abs ? (
        <p className="mt-2 text-[12.5px] font-semibold tabular-nums" style={{ color: TONE[t].fg }} data-testid={`marktmonitor-abs-${r.symbol}`}>
          {abs}{r.changeCurrency ? ` ${r.changeCurrency}` : ''}
        </p>
      ) : null}
      <div className="min-h-4 flex-1" />
      <div className="rounded-xl bg-[#F5FBFF] px-2 py-2">
        <MiniSparkline symbol={r.symbol} width={240} height={44} strokeWidth={2.2} fill className="block h-11 w-full" />
      </div>
    </li>
  );
}

export function MarktTicker({ rows, symbols }) {
  const items = symbols.map((s) => rows.find((r) => r.symbol === s)).filter((r) => r && r.changePct != null);
  if (!items.length) return null;
  return (
    <div
      className="mx-auto mt-10 flex max-w-full snap-x snap-mandatory items-center gap-2 overflow-x-auto rounded-full bg-[linear-gradient(90deg,#17466D_0%,#07365C_100%)] px-3 py-2.5 shadow-[0_18px_40px_-24px_rgba(11,45,89,0.7)] sm:w-fit sm:justify-center"
      data-testid="marktmonitor-impuls"
      aria-label="Marktbewegungen des aktuellen Datenstands"
    >
      <span className="hidden shrink-0 items-center gap-1.5 pl-2 pr-1 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#FFFFFF]/70 sm:flex">
        <Activity className="h-3.5 w-3.5 text-[#FF6500]" strokeWidth={2.2} aria-hidden /> Marktimpuls
      </span>
      {items.map((r) => {
        const t = trendOf(r.changePct);
        const color = t === 'up' ? '#5EE08A' : t === 'down' ? '#FF8A80' : '#FFFFFF';
        return (
          <div key={r.symbol} className="flex shrink-0 snap-start items-center gap-2 rounded-full bg-[#FFFFFF]/[0.07] px-3.5 py-1.5" data-testid={`impuls-${r.symbol}`}>
            <span className="text-[12px] font-semibold text-[#FFFFFF]">{r.label}</span>
            <span className="text-[12.5px] font-semibold tabular-nums" style={{ color }}>{pctFmt(r.changePct)}</span>
          </div>
        );
      })}
    </div>
  );
}

const HighlightCard = ({ accent, Icon, title, children, testId }) => (
  <div className="flex items-center gap-4 rounded-2xl border border-[#DCEAF5] bg-[#FFFFFF] p-5 shadow-[0_14px_34px_-22px_rgba(11,45,89,0.4)]" data-testid={testId}>
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: accent.bg, color: accent.fg }}>
      <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0B2D59]/65">{title}</p>
      {children}
    </div>
  </div>
);

export function TopMovers({ rows }) {
  const withChg = rows.filter((r) => Number.isFinite(Number(r.changePct)));
  if (!withChg.length) return null;
  const sorted = [...withChg].sort((a, b) => Number(b.changePct) - Number(a.changePct));
  const up = sorted[0];
  const down = sorted[sorted.length - 1];
  const positive = withChg.filter((r) => Number(r.changePct) > 0).length;
  const negative = withChg.filter((r) => Number(r.changePct) < 0).length;
  const total = withChg.length;
  return (
    <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-3" data-testid="marktmonitor-topmovers">
      <HighlightCard accent={TONE.up} Icon={TrendingUp} title="Stärkste Bewegung ↑">
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="truncate text-[16px] font-semibold text-[#0B2D59]">{up?.label ?? '—'}</p>
          <p className="text-[15px] font-semibold tabular-nums text-[#137333]" data-testid="topmover-up">{up ? pctFmt(up.changePct) : '—'}</p>
        </div>
      </HighlightCard>
      <HighlightCard accent={TONE.down} Icon={TrendingDown} title="Stärkste Bewegung ↓">
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="truncate text-[16px] font-semibold text-[#0B2D59]">{down?.label ?? '—'}</p>
          <p className="text-[15px] font-semibold tabular-nums text-[#C62828]" data-testid="topmover-down">{down && Number(down.changePct) < 0 ? pctFmt(down.changePct) : '—'}</p>
        </div>
      </HighlightCard>
      <HighlightCard accent={{ bg: '#E3EEF8', fg: '#0B2D59' }} Icon={BarChart3} title="Marktbreite im Monitor" testId="marktmonitor-breite">
        <p className="mt-1 text-[16px] font-semibold text-[#0B2D59]">
          <span className="tabular-nums">{positive}</span> von <span className="tabular-nums">{total}</span> positiv
        </p>
        <p className="mt-0.5 text-[11.5px] text-[#0B2D59]/60">
          <span className="tabular-nums">{negative}</span> negativ · nur beobachtete Instrumente
        </p>
      </HighlightCard>
    </div>
  );
}
