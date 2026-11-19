import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const fmt = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const SYM = { EUR: '€' };

function LogoMark({ c }) {
  const [failed, setFailed] = useState(false);
  if (!c.logo || failed) {
    return <span className="font-display text-[1.05rem] leading-none text-[#0B2D59]" data-testid={`company-logo-text-${c.ticker}`}>{c.brand}</span>;
  }
  return <img src={c.logo} alt={`Logo ${c.brand}`} onError={() => setFailed(true)} loading="lazy" className="h-7 w-auto max-w-[120px] object-contain object-left" data-testid={`company-logo-${c.ticker}`} />;
}

export function Spark({ closes, className = 'h-10 w-full' }) {
  const min = Math.min(...closes); const max = Math.max(...closes); const span = max - min || 1;
  const pts = closes.map((v, i) => `${(i / (closes.length - 1)) * 100},${28 - ((v - min) / span) * 26}`).join(' ');
  const up = closes[closes.length - 1] >= closes[0];
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={className} aria-hidden data-testid="company-spark">
      <polyline points={pts} fill="none" stroke={up ? '#137333' : '#C62828'} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Quote({ q, currency, native, asOf }) {
  if (!q?.closes?.length || q.closes.length < 2) {
    return <p className="py-3 text-[12.5px] text-[#0B2D59]/55" data-testid="company-quote-missing">Kursdaten derzeit nicht verfügbar</p>;
  }
  const last = q.closes[q.closes.length - 1];
  const chg = ((last / q.closes[0]) - 1) * 100;
  return (
    <div className="grid grid-cols-[auto_1fr] items-center gap-4 rounded-xl bg-[#FFFFFF]/60 px-4 py-3" data-testid="company-quote">
      <div className="leading-tight">
        <p className="text-[11px] uppercase tracking-[0.12em] text-[#0B2D59]/55">Letzter Schlusskurs</p>
        <p className="mt-0.5 text-[17px] font-semibold tabular-nums text-[#0B2D59]">{fmt.format(last)} {SYM[currency] || currency}</p>
        <p className={`text-[12px] font-medium tabular-nums ${chg >= 0 ? 'text-[#137333]' : 'text-[#C62828]'}`}>{chg >= 0 ? '+' : ''}{fmt.format(chg)} % · 1 Monat</p>
      </div>
      <Spark closes={q.closes} />
      <p className="col-span-2 text-[11px] text-[#0B2D59]/55" data-testid="company-fx-note">
        {native && native !== currency ? `In ${currency} umgerechnet aus ${native}` : `Kurswährung: ${currency}`}
        {asOf ? ` · Datenabruf ${new Date(asOf).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}` : ''}
      </p>
    </div>
  );
}

const List = ({ title, items, dot }) => (
  <div>
    <dt className="font-semibold text-[#0B2D59]">{title}</dt>
    <dd><ul className="mt-1 space-y-1">{items.map((t) => (
      <li key={t} className="flex gap-2 text-[#0B2D59]/75"><span aria-hidden className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />{t}</li>
    ))}</ul></dd>
  </div>
);

export default function CompanyCard({ c, q, currency, onStock }) {
  return (
    <article className="flex flex-col border-t border-[#0B2D59]/12 pt-6" data-testid={`company-${c.ticker}`}>
      <div className="flex h-8 items-center justify-between gap-3">
        <LogoMark c={c} />
        <span className="text-right text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#FF6500]">{c.sector}</span>
      </div>
      <h3 className="mt-3 font-display text-[1.25rem] leading-tight text-[#0B2D59]">{c.name}</h3>
      <p className="mt-1 text-[12.5px] text-[#0B2D59]/60">{c.ticker} · {c.exchange}</p>
      <div className="mt-4"><Quote q={q} currency={currency} native={c.cur} asOf={q?.as_of} /></div>
      {c.note ? <p className="mt-2 text-[11px] text-[#0B2D59]/55" data-testid={`company-note-${c.ticker}`}>{c.note}</p> : null}
      <dl className="mt-4 space-y-3 text-[13px] leading-relaxed">
        <div><dt className="font-semibold text-[#0B2D59]">Unternehmensprofil</dt><dd className="text-[#0B2D59]/75">{c.desc}</dd></div>
        <div><dt className="font-semibold text-[#0B2D59]">Geschäftsschwerpunkte</dt><dd className="text-[#0B2D59]/75">{c.focus}</dd></div>
        <List title="Mögliche Chancen" items={c.chances} dot="bg-[#137333]" />
        <List title="Wesentliche Risiken" items={c.risks} dot="bg-[#FF6500]" />
        <div><dt className="font-semibold text-[#0B2D59]">Nachhaltigkeitsbezug</dt><dd className="text-[#0B2D59]/75">{c.esg}</dd></div>
      </dl>
      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-5">
        <Link to={`/aktien/${encodeURIComponent(c.symbol)}`} className="group inline-flex items-center gap-1 text-[13.5px] font-semibold text-[#FF6500] hover:text-[#E85400]" data-testid={`company-link-${c.ticker}`}>
          Kursdetails <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
        <button type="button" onClick={() => onStock(c)} className="group inline-flex items-center gap-1 text-[13.5px] font-semibold text-[#0B2D59] transition-colors hover:text-[#FF6500]" data-testid={`company-interest-${c.ticker}`}>
          Interesse an dieser Aktie <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </button>
      </div>
    </article>
  );
}
