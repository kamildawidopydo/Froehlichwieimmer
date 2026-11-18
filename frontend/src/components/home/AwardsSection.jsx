import React from 'react';
import SectionWaves from '@/components/home/SectionWaves';

const AWARDS = [
  { src: '/awards/focus-money-2025.webp', w: 261, h: 298, alt: 'FOCUS MONEY – Herausragende Vermögensverwaltung, Ausgabe 49/2025, ntv' },
  { src: '/awards/kununu-top-company-2025.webp', w: 194, h: 268, alt: 'kununu – Top Company 2025' },
  { src: '/awards/gfq-private-banking-2025.webp', w: 231, h: 298, alt: 'Gesellschaft für Qualitätsprüfung – Private Banking Test 2025, Exzellente Qualität, Digital Champion' },
  { src: '/awards/faz-institut-2025.webp', w: 230, h: 298, alt: 'F.A.Z. Institut – Deutschlands meist empfohlene Vermögensverwalter, Basis: Anbieterreputation 10/2025' },
];

export default function AwardsSection() {
  return (
    <section
      aria-labelledby="awards-heading"
      data-testid="awards-section"
      className="relative overflow-hidden bg-[linear-gradient(180deg,#EFF9FF_0%,#FFFFFF_55%,#EFF9FF_100%)] py-20 sm:py-24"
    >
      <SectionWaves />
      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
        <header className="mx-auto max-w-3xl text-center">
          <p className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#0B2D59]">
            <span aria-hidden className="h-[2px] w-8 rounded-full bg-[#FF6500]" />
            Ausgezeichnet
          </p>
          <h2 id="awards-heading" className="mt-5 font-display text-[2.1rem] font-normal leading-[1.1] tracking-tight text-[#0B2D59] sm:text-[2.75rem] lg:text-[3.1rem]">
            Auszeichnungen &amp; <span className="text-[#FF6500]">Anerkennungen</span>
          </h2>
          <p className="mx-auto mt-6 max-w-[36rem] text-[15.5px] leading-relaxed text-[#0B2D59]/75 sm:text-base">
            Qualität, Vertrauen und unabhängige Anerkennung.
          </p>
        </header>
        <ul className="mx-auto mt-12 grid max-w-[900px] grid-cols-2 items-center justify-items-center gap-x-6 gap-y-8 lg:grid-cols-4 lg:gap-x-8" data-testid="awards-list">
          {AWARDS.map((a, i) => (
            <li key={a.src} className="flex w-full justify-center">
              <img
                src={a.src}
                alt={a.alt}
                width={a.w}
                height={a.h}
                loading="lazy"
                decoding="async"
                className="h-auto max-h-[110px] w-auto max-w-full object-contain opacity-85 transition-[transform,opacity] duration-300 ease-out sm:max-h-[130px] lg:max-h-[140px] [@media(hover:hover)]:hover:opacity-100 motion-safe:[@media(hover:hover)]:hover:scale-[1.03]"
                data-testid={`award-${i}`}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
