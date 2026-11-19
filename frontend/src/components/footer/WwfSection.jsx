import React from 'react';
import { ArrowRight } from 'lucide-react';

const PROJECTS = [
  { name: 'WWF', text: 'Artenschutz weltweit', href: 'https://www.wwf.de/', img: '/images/csr/wwf-panda-thumb.webp', alt: 'Großer Panda im Bambuswald', id: 'wwf' },
  { name: 'UNICEF', text: 'Chancen für Kinder', href: 'https://www.unicef.de/', img: '/images/csr/unicef-kinder.webp', alt: 'Kinder beim Lernen im Klassenzimmer', id: 'unicef' },
  { name: 'Ärzte ohne Grenzen', text: 'Medizinische Hilfe in Krisenregionen', href: 'https://www.aerzte-ohne-grenzen.de/', img: '/images/csr/aerzte-hilfe.webp', alt: 'Medizinische Helfer bei der Versorgung von Patienten', id: 'msf' },
];

export default function WwfSection() {
  return (
    <section aria-labelledby="csr-heading" className="mx-auto max-w-[1440px] px-5 pb-6 pt-2 sm:px-8 lg:px-12" data-testid="csr-strip">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-10">
        <div className="shrink-0 text-center lg:w-[230px] lg:text-left">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#0B2D59]/70">Gesellschaftliche Verantwortung</p>
          <h2 id="csr-heading" className="mt-1.5 font-display text-[1.45rem] leading-tight text-[#0B2D59]">
            Projekte, die wir <span className="text-[#FF6500]">schätzen</span>
          </h2>
        </div>
        <ul className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-0">
          {PROJECTS.map((p) => (
            <li key={p.id} className="min-w-0 sm:border-l sm:border-[#0B2D59]/12 sm:px-4 lg:px-6">
              <a
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]/40"
                data-testid={`csr-link-${p.id}`}
              >
                <img src={p.img} alt={p.alt} width={110} height={75} loading="lazy" decoding="async" className="h-[56px] w-[82px] shrink-0 rounded-lg object-cover lg:h-[75px] lg:w-[110px]" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[16px] leading-tight text-[#0B2D59] transition-colors group-hover:text-[#FF6500]">{p.name}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-[#0B2D59]/70">{p.text}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#FF6500] transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={2} aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-4 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0B2D59]/50" data-testid="csr-disclaimer">
        Unabhängige Vorstellung · Keine bezahlte Kooperation
      </p>
    </section>
  );
}
