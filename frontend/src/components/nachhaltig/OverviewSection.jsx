import React from 'react';
import { SectionHead, Reveal } from '@/components/nachhaltig/Eyebrow';
import RawMaterials from '@/components/nachhaltig/RawMaterials';
import PickButton from '@/components/nachhaltig/PickButton';
import { OVERVIEW } from '@/data/nachhaltigeInfo';

function Theme({ t, i, onPick }) {
  return (
    <Reveal className={`grid grid-cols-1 gap-6 border-t border-[#0B2D59]/10 pt-10 lg:gap-12 ${i % 2 ? 'lg:grid-cols-[1fr_300px]' : 'lg:grid-cols-[300px_1fr]'}`}>
      <div className={i % 2 ? 'lg:order-2' : ''}>
        <img src={t.img} alt={t.alt} width={600} height={400} loading="lazy" decoding="async" className="aspect-[3/2] w-full rounded-2xl object-cover" />
      </div>
      <div className={i % 2 ? 'lg:order-1' : ''} data-testid={`overview-${t.id}`}>
        <h3 className="font-display text-[1.6rem] leading-tight text-[#0B2D59]"><span className="mr-2 text-[#FF6500]">{t.letter}.</span>{t.title}</h3>
        <div className="mt-5">
          {t.intro ? (
            <div className="mb-5 space-y-3 text-[14.5px] leading-relaxed text-[#0B2D59]/80" data-testid="overview-intro-technologie">
              {t.intro.map((p) => <p key={p}>{p}</p>)}
            </div>
          ) : null}
          {t.isRaw ? <RawMaterials /> : (
            <>
              <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                {t.items.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[15px] font-semibold text-[#0B2D59]">{k}</dt>
                    <dd className="mt-0.5 text-[13.5px] leading-relaxed text-[#0B2D59]/75">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 border-l-2 border-[#FF6500] pl-4 text-[14px] leading-relaxed text-[#0B2D59]/80" data-testid={`overview-note-${t.id}`}>{t.how}</p>
            </>
          )}
        </div>
        {onPick ? <div className="mt-4"><PickButton onClick={() => onPick(t.id)} testid={`overview-pick-${t.id}`} /></div> : null}
      </div>
    </Reveal>
  );
}

export default function OverviewSection({ onPick }) {
  return (
    <section className="relative mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:px-12" aria-labelledby="overview-heading" data-testid="overview-section">
      <SectionHead eyebrow="Im Detail" id="overview-heading">Investmentmöglichkeiten <span className="text-[#FF6500]">im Überblick</span></SectionHead>
      <div className="mt-12 space-y-10">
        {OVERVIEW.map((t, i) => <Theme key={t.id} t={t} i={i} onPick={onPick} />)}
      </div>
    </section>
  );
}
