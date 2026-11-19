import React, { useEffect, useState } from 'react';
import { getApiBase } from '@/lib/apiBase';
import SectionWaves from '@/components/home/SectionWaves';
import { SectionHead, Reveal } from '@/components/nachhaltig/Eyebrow';
import PickButton from '@/components/nachhaltig/PickButton';
import CompanyCard from '@/components/nachhaltig/CompanyCard';
import { THEME_FILTERS } from '@/data/nachhaltigeInfo';
import { COMPANIES } from '@/data/nachhaltigeProfile';

function FilterBar({ theme, setTheme }) {
  return (
    <div className="mt-10 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Unternehmen nach Thema filtern" data-testid="company-filter-bar">
      {THEME_FILTERS.map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={theme === k} onClick={() => setTheme(k)}
          className={`rounded-full px-4 py-1.5 text-[13.5px] font-semibold transition-[background-color,color] duration-200 ${theme === k ? 'bg-[#0B2D59] text-[#FFFFFF]' : 'bg-[#FFFFFF]/70 text-[#0B2D59] hover:text-[#FF6500]'}`}
          data-testid={`company-filter-${k}`}>{l}</button>
      ))}
    </div>
  );
}

const EtfInfo = () => (
  <div className="mx-auto mt-12 max-w-[44rem] border-l-2 border-[#FF6500] pl-5" data-testid="etf-info">
    <h3 className="font-display text-[1.4rem] text-[#0B2D59]">Nachhaltige ETFs & Fonds</h3>
    <p className="mt-2 text-[14.5px] leading-relaxed text-[#0B2D59]/80">
      Für diesen Bereich sind derzeit keine einzelnen geprüften Produkte hinterlegt. ETFs und Fonds bündeln viele Unternehmen nach festgelegten Regeln oder einer Anlagestrategie; die Nachhaltigkeitskriterien unterscheiden sich je nach Anbieter. Maßgeblich sind der Verkaufsprospekt, das Basisinformationsblatt und die vorvertraglichen Nachhaltigkeitsinformationen. Gerne besprechen wir mögliche Anlageformen persönlich mit Ihnen.
    </p>
  </div>
);


export default function CompanySection({ theme = 'all', setTheme, onInquire, onStock }) {
  const list = theme === 'all' ? COMPANIES : COMPANIES.filter((c) => c.themes.includes(theme));
  const pickStock = (c) => onStock(c.name, c.themes.includes(theme) ? theme : c.themes[0]);
  const [data, setData] = useState({ items: {}, currency: 'EUR' });
  useEffect(() => {
    const ctrl = new AbortController();
    const syms = COMPANIES.map((c) => c.symbol).join(',');
    fetch(`${getApiBase()}/api/stocks/sparklines?range=1mo&symbols=${encodeURIComponent(syms)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.items) return;
        setData({ items: d.items, currency: d.currency || 'EUR' });
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  return (
    <section id="unternehmen" className="relative scroll-mt-20 overflow-hidden py-20" aria-labelledby="companies-heading" data-testid="company-section">
      <SectionWaves />
      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
        <SectionHead eyebrow="Unternehmen entdecken" id="companies-heading">Börsennotierte Unternehmen aus <span className="text-[#FF6500]">Zukunftsbranchen</span></SectionHead>
        <p className="mx-auto mt-5 max-w-[46rem] text-center text-[14.5px] leading-relaxed text-[#0B2D59]/75">
          Beispielhafte Unternehmen aus den vorgestellten Branchen. Die Angaben zum Nachhaltigkeitsbezug beschreiben die Geschäftstätigkeit und stellen kein ESG-Rating dar. Die Auswahl dient ausschließlich der Information und ist keine individuelle Anlageempfehlung.
        </p>
        <FilterBar theme={theme} setTheme={setTheme} />
        {theme === 'etf' ? <EtfInfo /> : (
          <Reveal key={theme} className="mt-10 grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {list.map((c) => <CompanyCard key={c.symbol} c={c} q={data.items[c.symbol]} currency={data.currency} onStock={pickStock} />)}
          </Reveal>
        )}
        <p className="mt-6 text-center text-[11.5px] text-[#0B2D59]/55">Die Zuordnung beschreibt das jeweilige Geschäftsfeld und ist keine Bestätigung einer bestimmten Nachhaltigkeitsbewertung. Mehrfachzuordnungen sind möglich.</p>
        <div className="mt-6 flex justify-center">
          <PickButton onClick={onInquire} testid="company-inquire-btn">Interesse an diesem Investmentbereich? Beratung anfragen</PickButton>
        </div>
        <p className="mt-10 text-center text-[11.5px] leading-relaxed text-[#0B2D59]/55" data-testid="company-data-note">
          Kurse: letzte verfügbare Schlusskurse aus der bestehenden Kursdatenanbindung, bei ausländischen Aktien in Euro umgerechnet, Veränderung über einen Monat. Aktuelle Kurse finden Sie unter „Kursdetails“. Logos sind Marken der jeweiligen Unternehmen; ihre Darstellung dient nur der Identifikation. Vergangene Entwicklungen sind kein verlässlicher Indikator für künftige Ergebnisse.
        </p>
      </div>
    </section>
  );
}
