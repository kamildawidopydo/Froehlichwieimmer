import React, { useEffect, useState } from 'react';
import { getApiBase } from '@/lib/apiBase';
import { eur, pct, stamp } from '@/components/krypto/CryptoCharts';

export function CryptoTable() {
  const [data, setData] = useState({ items: [], loading: true, error: false });
  useEffect(() => {
    const load = () => fetch(`${getApiBase()}/api/content/crypto/quotes`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setData({ items: d.items || [], loading: false, error: false }))
      .catch(() => setData((s) => ({ ...s, loading: false, error: !s.items.length })));
    load();
    const id = setInterval(load, 60000);
    return () => clearInterval(id);
  }, []);
  const latest = data.items.filter((i) => i.available).map((i) => i.fetched_at).sort().pop();
  return (
    <div data-testid="crypto-table">
      <h3 className="font-display text-[1.2rem] text-[#0B2D59]">Aktuelle <span className="text-[#FF6500]">Krypto-Kurse</span></h3>
      <div className="mt-2 grid grid-cols-[1fr_auto_auto] gap-x-3 border-b border-[#0B2D59]/10 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#0B2D59]/50">
        <span>Kryptowährung</span><span className="text-right">Kurs (EUR)</span><span className="w-[68px] text-right">24 Std.</span>
      </div>
      <ul>
        {data.items.map((c) => (
          <li key={c.symbol} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 border-b border-[#0B2D59]/8 py-2" data-testid={`crypto-row-${c.symbol}`}>
            <span className="min-w-0 truncate text-[13px] font-semibold text-[#0B2D59]">{c.name} <span className="font-medium text-[#0B2D59]/50">({c.symbol})</span></span>
            {c.available ? (
              <>
                <span className="text-right text-[13px] font-semibold tabular-nums text-[#0B2D59]" data-testid="crypto-row-price">{eur(c.price)} €</span>
                <span className={`w-[68px] text-right text-[12.5px] font-semibold tabular-nums ${c.change_24h_pct == null ? 'text-[#0B2D59]/45' : c.change_24h_pct >= 0 ? 'text-[#137333]' : 'text-[#C62828]'}`} data-testid="crypto-row-change">
                  {c.change_24h_pct == null ? '–' : pct(c.change_24h_pct)}
                </span>
              </>
            ) : <span className="col-span-2 text-right text-[11.5px] text-[#0B2D59]/50" data-testid="crypto-row-missing">nicht verfügbar</span>}
          </li>
        ))}
      </ul>
      {data.loading && !data.items.length ? <p className="py-4 text-[12px] text-[#0B2D59]/50">Kurse werden geladen …</p> : null}
      {data.error ? <p className="py-4 text-[12px] text-[#0B2D59]/60" data-testid="crypto-table-error">Kursdaten derzeit nicht verfügbar</p> : null}
      <p className="mt-2 text-[10.5px] leading-relaxed text-[#0B2D59]/50" data-testid="crypto-table-asof">
        Kurswährung EUR · automatische Aktualisierung alle 60 Sekunden{latest ? ` · letzter Datenabruf ${stamp(latest)} Uhr` : ''}. Kurse können verzögert sein.
      </p>
    </div>
  );
}
