import React, { useState } from 'react';
import { ArrowRight, ChevronUp } from 'lucide-react';
import { TOPICS } from '@/data/nachhaltigeAktien';
import PickButton from '@/components/nachhaltig/PickButton';

const THEME_OF = { emobilitaet: 'batterien' };

function TopicCard({ t, onPick }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="flex flex-col" data-testid={`topic-${t.id}`}>
      <img src={t.img} alt={t.alt} width={720} height={480} loading="lazy" decoding="async" className="aspect-[3/2] w-full rounded-2xl object-cover" />
      <h3 className="mt-5 font-display text-[1.4rem] leading-tight text-[#0B2D59]">{t.title}</h3>
      <p className="mt-2 text-[14.5px] leading-relaxed text-[#0B2D59]/75">{t.short}</p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {t.points.map((p) => (
          <li key={p} className="rounded-full bg-[#FFFFFF]/70 px-2.5 py-1 text-[11.5px] font-medium text-[#0B2D59]/80">{p}</li>
        ))}
      </ul>
      {open ? (
        <p className="mt-4 border-l-2 border-[#FF6500] pl-3 text-[14px] leading-relaxed text-[#0B2D59]/80" data-testid={`topic-more-${t.id}`}>{t.more}</p>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="group mt-4 inline-flex w-fit items-center gap-1.5 text-[14px] font-semibold text-[#FF6500] transition-colors hover:text-[#E85400]"
        data-testid={`topic-toggle-${t.id}`}
      >
        {open ? <>Weniger anzeigen <ChevronUp className="h-4 w-4" aria-hidden /></> : <>Mehr erfahren <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></>}
      </button>
      {onPick ? <PickButton onClick={() => onPick(THEME_OF[t.id] || t.id)} testid={`topic-pick-${t.id}`} /> : null}
    </article>
  );
}

export default function TopicGrid({ onPick }) {
  return (
    <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3" data-testid="topic-grid">
      {TOPICS.map((t) => <TopicCard key={t.id} t={t} onPick={onPick} />)}
    </div>
  );
}
