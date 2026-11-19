import React, { useEffect, useState } from 'react';
import { Spark } from '@/components/nachhaltig/CompanyCard';
import { getApiBase } from '@/lib/apiBase';

const RANGES = [['1d', '1T'], ['1w', '1W'], ['1mo', '1M'], ['3mo', '3M'], ['6mo', '6M'], ['1y', '1J']];
export const eur = (v) => new Intl.NumberFormat('de-DE', { minimumFractionDigits: v < 10 ? 4 : 2, maximumFractionDigits: v < 10 ? 4 : 2 }).format(v);
export const pct = (v) => `${v > 0 ? '+' : ''}${new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)} %`;
export const stamp = (iso) => new Date(iso).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });

function ChartTile({ c }) {
  if (!c.available) {
    return (
      <div className="rounded-xl border border-[#0B2D59]/10 bg-[#FFFFFF]/70 p-3" data-testid={`crypto-chart-${c.symbol}`}>
        <p className="text-[12.5px] font-semibold text-[#0B2D59]">{c.name} ({c.symbol})</p>
        <p className="mt-3 text-[11.5px] text-[#0B2D59]/55" data-testid="crypto-chart-missing">Kursdaten derzeit nicht verfügbar</p>
      </div>
    );
  }
  const up = (c.change_pct ?? 0) >= 0;
  return (
    <div className="rounded-xl border border-[#0B2D59]/10 bg-[#FFFFFF]/70 p-3" data-testid={`crypto-chart-${c.symbol}`}>
      <p className="truncate text-[12.5px] font-semibold text-[#0B2D59]">{c.name} <span className="font-medium text-[#0B2D59]/55">({c.symbol})</span></p>
      <p className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#0B2D59]" data-testid="crypto-chart-price">{eur(c.price)} €</p>
      {c.change_pct != null ? <p className={`text-[11.5px] font-semibold tabular-nums ${up ? 'text-[#137333]' : 'text-[#C62828]'}`} data-testid="crypto-chart-change">{pct(c.change_pct)}</p> : null}
      <Spark closes={c.series} className="mt-1 h-10 w-full" />
      <p className="mt-1 text-[10px] leading-tight text-[#0B2D59]/50" data-testid="crypto-chart-asof">Kurs {stamp(c.as_of)} · abgerufen {stamp(c.fetched_at)}{c.stale ? ' · verzögert' : ''}</p>
    </div>
  );
}

export function CryptoCharts() {
  const [range, setRange] = useState('1d');
  const [data, setData] = useState({ items: [], loading: true });
  useEffect(() => {
    const ctrl = new AbortController();
    const load = () => fetch(`${getApiBase()}/api/content/crypto/charts?range=${range}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setData({ items: d.items || [], loading: false }))
      .catch((e) => { if (e?.name !== 'AbortError') { setData((s) => ({ ...s, loading: false })); } });
    setData((s) => ({ ...s, loading: true }));
    load();
    const id = setInterval(load, 60000);
    return () => { ctrl.abort(); clearInterval(id); };
  }, [range]);
  return (
    <div data-testid="crypto-charts">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-[1.2rem] text-[#0B2D59]">Kryptowährungen – <span className="text-[#FF6500]">Charts</span></h3>
        <div className="flex gap-1" role="tablist" aria-label="Zeitraum der Krypto-Charts">
          {RANGES.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={range === k} onClick={() => setRange(k)}
              className={`min-w-[34px] rounded-full px-2 py-1 text-[12px] font-semibold transition-[background-color,color] duration-200 ${range === k ? 'bg-[#0B2D59] text-[#FFFFFF]' : 'text-[#0B2D59] hover:text-[#FF6500]'}`}
              data-testid={`crypto-range-${k}`}>{l}</button>
          ))}
        </div>
      </div>
      <div className={`mt-3 grid grid-cols-2 gap-2.5 transition-opacity duration-200 ${data.loading ? 'opacity-60' : ''}`}>
        {data.items.map((c) => <ChartTile key={c.symbol} c={c} />)}
        {!data.loading && !data.items.length ? <p className="col-span-2 text-[12px] text-[#0B2D59]/55" data-testid="crypto-charts-error">Kursdaten derzeit nicht verfügbar</p> : null}
      </div>
    </div>
  );
}
