import React from 'react';
import { ELEMENTS, USES, RAW_CHAIN } from '@/data/nachhaltigeInfo';

export default function RawMaterials() {
  return (
    <div data-testid="raw-materials">
      <ul className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
        {ELEMENTS.map((e) => (
          <li key={e.sym} className="flex gap-3" data-testid={`element-${e.sym}`}>
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-[17px] ${e.rare ? 'bg-[#0B2D59] text-[#FFFFFF]' : 'bg-[#FFFFFF] text-[#0B2D59] ring-1 ring-[#0B2D59]/15'}`}>{e.sym}</span>
            <span>
              <span className="block text-[15px] font-semibold text-[#0B2D59]">{e.name} <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#FF6500]">{e.rare ? 'Seltene Erde' : 'Strategischer Rohstoff'}</span></span>
              <span className="mt-0.5 block text-[13.5px] leading-relaxed text-[#0B2D59]/75">{e.use}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-6 border-l-2 border-[#FF6500] pl-4 text-[14px] leading-relaxed text-[#0B2D59]/80">
        Lithium, Kupfer und Graphit zählen nicht zu den seltenen Erden, gehören aber zu den für zahlreiche Zukunftstechnologien relevanten Rohstoffen.
      </p>
      <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0B2D59]/60">Einsatzbereiche</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {USES.map((u) => <li key={u} className="rounded-full bg-[#FFFFFF]/80 px-3 py-1 text-[12.5px] font-medium text-[#0B2D59]">{u}</li>)}
      </ul>
      <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {RAW_CHAIN.map(([t, d], i) => (
          <div key={t}>
            <dt className="font-display text-[1.05rem] text-[#0B2D59]"><span className="mr-1.5 text-[#FF6500]">0{i + 1}</span>{t}</dt>
            <dd className="mt-1 text-[13.5px] leading-relaxed text-[#0B2D59]/75">{d}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-[13.5px] font-medium leading-relaxed text-[#0B2D59]">
        Wichtig: Rohstoffunternehmen sind nicht automatisch nachhaltig. Abbau und Verarbeitung können mit erheblichen ökologischen und sozialen Auswirkungen verbunden sein.
      </p>
    </div>
  );
}
