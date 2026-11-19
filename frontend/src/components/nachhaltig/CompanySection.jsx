import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SectionWaves from '@/components/home/SectionWaves';
import { SectionHead, Reveal } from '@/components/nachhaltig/Eyebrow';
import { getApiBase } from '@/lib/apiBase';
import { COMPANIES } from '@/data/nachhaltigeInfo';

const fmt = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Spark({ closes }) {
  const min = Math.min(...closes); const max = Math.max(...closes); const span = max - min || 1;
  const pts = closes.map((c, i) => `${(i / (closes.length - 1)) * 100},${28 - ((c - min) / span) * 26}`).join(' ');
  const up = closes[closes.length - 1] >= closes[0];
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-8 w-24" aria-hidden>
      <polyline points={pts} fill="none" stroke={up ? '#137333' : '#C62828'} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Quote({ q, currency }) {
  if (!q?.closes?.length || q.closes.length < 2) return <p className="text-[12px] text-[#0B2D59]/50">Kursdaten derzeit nicht verfügbar</p>;
  const last = q.closes[q.closes.length - 1];
  const chg = ((last / q.closes[0]) - 1) * 100;
  return (
    <div className="flex items-center gap-3" data-testid="company-quote">
      <Spark closes={q.closes} />
      <div className="leading-tight">
        <p className="text-[15px] font-semibold tabular-nums text-[#0B2D59]">{fmt.format(last)} {currency === 'EUR' ? '€' : currency}</p>
        <p className={`text-[12px] font-medium tabular-nums ${chg >= 0 ? 'text-[#137333]' : 'text-[#C62828]'}`}>{chg >= 0 ? '+' : ''}{fmt.format(chg)} % · 1 Monat</p>
      </div>
    </div>
  );
}

function Company({ c, q, currency }) {
  return (
    <article className="flex flex-col border-t border-[#0B2D59]/12 pt-6" data-testid={`company-${c.ticker}`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FF6500]">{c.sector}</p>
      <h3 className="mt-1.5 font-display text-[1.3rem] leading-tight text-[#0B2D59]">{c.name}</h3>
      <p className="mt-1 text-[12.5px] text-[#0B2D59]/60">{c.ticker} · {c.exchange}</p>
      <p className="mt-3 text-[14px] leading-relaxed text-[#0B2D59]/80">{c.desc} {c.focus}</p>
      <dl className="mt-3 space-y-2 text-[13px] leading-relaxed">
        <div><dt className="font-semibold text-[#0B2D59]">Bezug zur Nachhaltigkeit</dt><dd className="text-[#0B2D59]/75">{c.esg}</dd></div>
        <div><dt className="font-semibold text-[#0B2D59]">Wesentliche Risiken</dt><dd className="text-[#0B2D59]/75">{c.risk}</dd></div>
      </dl>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
        <Quote q={q} currency={currency} />
        <Link to={`/aktien/${encodeURIComponent(c.symbol)}`} className="group inline-flex items-center gap-1 text-[13.5px] font-semibold text-[#FF6500] hover:text-[#E85400]" data-testid={`company-link-${c.ticker}`}>
          Kursdetails <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </article>
  );
}

export default function CompanySection() {
  const [data, setData] = useState({ items: {}, currency: 'EUR', asOf: null });
  useEffect(() => {
    const ctrl = new AbortController();
    const syms = COMPANIES.map((c) => c.symbol).join(',');
    fetch(`${getApiBase()}/api/stocks/sparklines?range=1mo&symbols=${encodeURIComponent(syms)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.items) return;
        const asOf = Object.values(d.items).map((v) => v?.as_of).filter(Boolean).sort().pop() || null;
        setData({ items: d.items, currency: d.currency || 'EUR', asOf });
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  return (
    <section className="relative overflow-hidden py-20" aria-labelledby="companies-heading" data-testid="company-section">
      <SectionWaves />
      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
        <SectionHead eyebrow="Unternehmen entdecken" id="companies-heading">Börsennotierte Unternehmen aus <span className="text-[#FF6500]">Zukunftsbranchen</span></SectionHead>
        <p className="mx-auto mt-5 max-w-[46rem] text-center text-[14.5px] leading-relaxed text-[#0B2D59]/75">
          Beispielhafte Unternehmen aus den vorgestellten Branchen. Die Angaben zum Nachhaltigkeitsbezug beschreiben die Geschäftstätigkeit und stellen kein ESG-Rating dar. Die Auswahl dient ausschließlich der Information und ist keine individuelle Anlageempfehlung.
        </p>
        <Reveal className="mt-12 grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
          {COMPANIES.map((c) => <Company key={c.symbol} c={c} q={data.items[c.symbol]} currency={data.currency} />)}
        </Reveal>
        <p className="mt-10 text-center text-[11.5px] leading-relaxed text-[#0B2D59]/55" data-testid="company-data-note">
          Kurse: letzte verfügbare Schlusskurse, in Euro umgerechnet, Veränderung über einen Monat{data.asOf ? ` · Stand ${new Date(data.asOf).toLocaleDateString('de-DE')}` : ''}. Vergangene Entwicklungen sind kein verlässlicher Indikator für künftige Ergebnisse.
        </p>
      </div>
    </section>
  );
}
