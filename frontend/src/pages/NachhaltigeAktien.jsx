import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import PageMeta from '@/components/PageMeta';
import SectionWaves from '@/components/home/SectionWaves';
import TopicGrid from '@/components/nachhaltig/TopicGrid';
import InquiryForm from '@/components/nachhaltig/InquiryForm';
import WwfSection from '@/components/footer/WwfSection';
import CompanySection from '@/components/nachhaltig/CompanySection';
import NewsSection from '@/components/nachhaltig/NewsSection';
import ChancesRisks from '@/components/nachhaltig/ChancesRisks';
import { BASICS } from '@/data/nachhaltigeAktien';
import { THEME_INTEREST } from '@/data/nachhaltigeInfo';

const scrollToId = (id) => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));

const Eyebrow = ({ children }) => (
  <p className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#0B2D59]">
    <span aria-hidden className="h-[2px] w-8 rounded-full bg-[#FF6500]" />{children}
  </p>
);

export default function NachhaltigeAktien() {
  const [theme, setTheme] = useState('all');
  const [preselect, setPreselect] = useState(null);
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) { return undefined; }
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 600);
    return () => clearTimeout(t);
  }, [hash]);
  const pickTheme = (t) => { setTheme(t); scrollToId('unternehmen'); };
  const inquire = () => { setPreselect({ label: THEME_INTEREST[theme], n: Date.now() }); scrollToId('nachhaltig-kontakt'); };
  const stockInterest = (name, key) => { setPreselect({ label: THEME_INTEREST[key], message: `Ich interessiere mich für Informationen zur Aktie von ${name.replace(/\.$/, '')}.`, n: Date.now() }); scrollToId('nachhaltig-kontakt'); };
  return (
    <div className="relative overflow-x-hidden bg-[linear-gradient(180deg,#EFF9FF_0%,#FFFFFF_40%,#EFF9FF_100%)]" data-testid="nachhaltige-aktien-page">
      <PageMeta title="Nachhaltige Aktien mit Zukunft" description="Informationen zu börsennotierten Unternehmen aus Zukunftsbranchen und nachhaltigkeitsorientierten Anlageformen – mit Chancen, Risiken und unverbindlicher Kontaktmöglichkeit." path="/nachhaltige-aktien" />

      <section className="relative overflow-hidden pb-16 pt-28 sm:pt-32">
        <SectionWaves />
        <div className="relative mx-auto max-w-[900px] px-5 sm:px-8">
          <div className="text-center">
            <p className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#0B2D59]">
              <span aria-hidden className="h-[2px] w-8 rounded-full bg-[#FF6500]" />Zukunftsinvestments
            </p>
            <h1 className="mt-5 font-display text-4xl font-normal leading-[1.08] tracking-tight text-[#0B2D59] sm:text-5xl lg:text-6xl">
              Nachhaltige Aktien mit <span className="text-[#FF6500]">Zukunft</span>
            </h1>
            <p className="mt-6 text-[16px] leading-relaxed text-[#0B2D59]/75 sm:text-[17px]">
              Entdecken Sie börsennotierte Unternehmen aus Zukunftsbranchen und informieren Sie sich über Investmentmöglichkeiten, die wirtschaftliche Perspektiven mit ausgewählten Nachhaltigkeitskriterien verbinden.
            </p>
          </div>
        </div>
      </section>

      <section className="relative mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:px-12" aria-labelledby="themen-heading">
        <header className="mx-auto max-w-3xl text-center">
          <Eyebrow>Themenbereiche</Eyebrow>
          <h2 id="themen-heading" className="mt-4 font-display text-[2rem] leading-tight text-[#0B2D59] sm:text-[2.5rem]">Sieben <span className="text-[#FF6500]">Zukunftsfelder</span></h2>
        </header>
        <TopicGrid onPick={pickTheme} />
      </section>

      <NewsSection />
      <CompanySection theme={theme} setTheme={setTheme} onInquire={inquire} onStock={stockInterest} />
      <ChancesRisks />

      <section className="relative mx-auto max-w-[1100px] px-5 py-16 sm:px-8 lg:px-12" aria-labelledby="wissen-heading">
        <header className="mx-auto max-w-3xl text-center">
          <Eyebrow>Gut zu wissen</Eyebrow>
          <h2 id="wissen-heading" className="mt-4 font-display text-[2rem] leading-tight text-[#0B2D59] sm:text-[2.5rem]">Grundlagen für <span className="text-[#FF6500]">Interessierte</span></h2>
        </header>
        <dl className="mt-12 grid grid-cols-1 gap-x-12 gap-y-9 md:grid-cols-2" data-testid="basics-list">
          {BASICS.map((b) => (
            <div key={b.q}>
              <dt className="font-display text-[1.2rem] leading-snug text-[#0B2D59]">{b.q}</dt>
              <dd className="mt-2 text-[14.5px] leading-relaxed text-[#0B2D59]/75">{b.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="nachhaltig-kontakt" className="relative scroll-mt-24 overflow-hidden py-20" aria-labelledby="kontakt-heading">
        <SectionWaves />
        <div className="relative mx-auto max-w-[1000px] px-5 sm:px-8 lg:px-12">
          <header className="mx-auto max-w-3xl text-center">
            <Eyebrow>Kontakt</Eyebrow>
            <h2 id="kontakt-heading" className="mt-4 font-display text-[2rem] leading-tight text-[#0B2D59] sm:text-[2.5rem]">Interesse an <span className="text-[#FF6500]">nachhaltigen Investments?</span></h2>
            <p className="mx-auto mt-5 max-w-[42rem] text-[15.5px] leading-relaxed text-[#0B2D59]/75">
              Sie interessieren sich für nachhaltige Aktien, strategische Rohstoffe oder weitere Zukunftsbranchen? Teilen Sie uns Ihre Interessen mit. Wir melden uns persönlich bei Ihnen, um Ihre Fragen zu besprechen.
            </p>
          </header>
          <InquiryForm preselect={preselect} />
          <p className="mx-auto mt-14 max-w-[52rem] text-center text-[12px] leading-relaxed text-[#0B2D59]/60" data-testid="risk-notice">
            Die dargestellten Informationen dienen der allgemeinen Information und stellen keine individuelle Anlageempfehlung dar. Investitionen in Wertpapiere sind mit Risiken bis hin zum vollständigen Verlust des eingesetzten Kapitals verbunden. Die Nachhaltigkeit einzelner Anlagen hängt von den jeweils zugrunde gelegten Kriterien ab.
          </p>
        </div>
      </section>

      <div className="bg-[#EAF3FC] pt-6" data-testid="nachhaltig-csr-strip">
        <WwfSection />
      </div>
    </div>
  );
}
