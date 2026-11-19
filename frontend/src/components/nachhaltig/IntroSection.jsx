import React from 'react';
import SectionWaves from '@/components/home/SectionWaves';
import { Eyebrow, Reveal } from '@/components/nachhaltig/Eyebrow';
import { INTRO } from '@/data/nachhaltigeInfo';

export default function IntroSection() {
  return (
    <section className="relative overflow-hidden py-20" aria-labelledby="intro-heading" data-testid="intro-section">
      <SectionWaves />
      <Reveal className="relative mx-auto max-w-[900px] px-5 text-center sm:px-8">
        <Eyebrow>Was sind nachhaltige Aktien?</Eyebrow>
        <h2 id="intro-heading" className="mt-4 font-display text-[2rem] leading-tight text-[#0B2D59] sm:text-[2.5rem]">
          Nachhaltig investieren – <span className="text-[#FF6500]">Unternehmen mit Zukunftsperspektiven</span> entdecken
        </h2>
        <div className="mx-auto mt-8 max-w-[44rem] space-y-4 text-[15.5px] leading-relaxed text-[#0B2D59]/80 sm:text-[16.5px]">
          {INTRO.map((p, i) => (
            <p key={i} className={i === 2 ? 'border-l-2 border-[#FF6500] pl-4 text-left' : ''}>{p}</p>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
