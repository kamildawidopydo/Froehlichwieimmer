import React from 'react';
import { SectionHead, Reveal } from '@/components/nachhaltig/Eyebrow';
import { STEPS } from '@/data/nachhaltigeInfo';

export default function ProcessSteps() {
  return (
    <section className="relative mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:px-12" aria-labelledby="steps-heading" data-testid="process-steps">
      <SectionHead eyebrow="So funktioniert die Beratung" id="steps-heading">Ihr Weg zu <span className="text-[#FF6500]">nachhaltigen Investments</span></SectionHead>
      <ol className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([t, d], i) => (
          <li key={t} data-testid={`step-${i + 1}`}>
            <Reveal delay={i * 0.08}>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0B2D59] font-display text-[16px] text-[#FFFFFF]">{i + 1}</span>
                <span aria-hidden className="h-[2px] flex-1 rounded-full bg-[linear-gradient(90deg,#FF6500,transparent)]" />
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FF6500]">Schritt {i + 1}</p>
              <h3 className="mt-1 font-display text-[1.3rem] text-[#0B2D59]">{t}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-[#0B2D59]/75">{d}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
