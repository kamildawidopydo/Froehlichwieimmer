import React from 'react';
import { TrendingUp, ShieldAlert } from 'lucide-react';
import { SectionHead, Reveal } from '@/components/nachhaltig/Eyebrow';
import { CHANCES, RISKS } from '@/data/nachhaltigeInfo';

const Column = ({ title, Icon, items, tone, testid }) => (
  <div data-testid={testid}>
    <h3 className="flex items-center gap-2.5 font-display text-[1.45rem] text-[#0B2D59]">
      <Icon className={`h-5 w-5 ${tone}`} strokeWidth={1.8} aria-hidden />{title}
    </h3>
    <dl className="mt-5 space-y-4">
      {items.map(([k, v]) => (
        <div key={k} className="border-l-2 border-[#0B2D59]/12 pl-4">
          <dt className="text-[15px] font-semibold text-[#0B2D59]">{k}</dt>
          <dd className="mt-0.5 text-[13.5px] leading-relaxed text-[#0B2D59]/75">{v}</dd>
        </div>
      ))}
    </dl>
  </div>
);

export default function ChancesRisks() {
  return (
    <section className="relative mx-auto max-w-[1100px] px-5 py-16 sm:px-8 lg:px-12" aria-labelledby="cr-heading" data-testid="chances-risks">
      <SectionHead eyebrow="Ausgewogen betrachtet" id="cr-heading">Chancen erkennen. <span className="text-[#FF6500]">Risiken verstehen.</span></SectionHead>
      <Reveal className="mt-12 grid grid-cols-1 gap-12 md:grid-cols-2">
        <Column title="Mögliche Chancen" Icon={TrendingUp} items={CHANCES} tone="text-[#137333]" testid="chances-list" />
        <Column title="Mögliche Risiken" Icon={ShieldAlert} items={RISKS} tone="text-[#FF6500]" testid="risks-list" />
      </Reveal>
      <p className="mx-auto mt-10 max-w-[44rem] text-center text-[13px] leading-relaxed text-[#0B2D59]/65">
        Es gibt keine garantierten Erträge oder Wertsteigerungen. Ob eine Anlage zu Ihnen passt, hängt von Ihren Zielen, Ihrer Risikobereitschaft und Ihrer finanziellen Situation ab.
      </p>
    </section>
  );
}
