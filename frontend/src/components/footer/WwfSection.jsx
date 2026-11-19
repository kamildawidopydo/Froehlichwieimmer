import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function WwfSection() {
  return (
    <section aria-labelledby="wwf-heading" className="relative mx-auto max-w-[1200px] px-5 pb-16 pt-6 sm:px-8 lg:px-12" data-testid="wwf-section">
      <header className="mx-auto max-w-3xl text-center">
        <p className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#0B2D59]">
          <span aria-hidden className="hidden h-[2px] w-8 rounded-full bg-[#FF6500] sm:block" />
          Gesellschaftliche Verantwortung
        </p>
        <h2 className="mt-5 font-display text-[2rem] font-normal leading-[1.1] tracking-tight text-[#0B2D59] sm:text-[2.6rem] lg:text-[3rem]">
          Engagement, das wir <span className="text-[#FF6500]">schätzen</span>
        </h2>
        <p className="mx-auto mt-5 max-w-[34rem] text-[15.5px] leading-relaxed text-[#0B2D59]/75 sm:text-base">
          Projekte und Initiativen, die einen positiven Unterschied machen.
        </p>
      </header>

      <div className="mt-12 grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-10 lg:gap-16">
        <img
          src="/images/csr/wwf-panda.webp"
          alt="Großer Panda frisst Bambus im Wald"
          width={800}
          height={1200}
          loading="lazy"
          decoding="async"
          className="aspect-[4/3] w-full rounded-[24px] object-cover object-[50%_30%] md:aspect-[5/4]"
          data-testid="wwf-photo"
        />
        <div className="text-center md:text-left">
          <p className="font-display text-[1.35rem] tracking-[0.02em] text-[#0B2D59]/80" data-testid="wwf-org-name">
            WWF Deutschland
          </p>
          <h3 id="wwf-heading" className="mt-3 font-display text-[1.75rem] leading-tight text-[#0B2D59] sm:text-[2.1rem]">
            Natur bewahren – <span className="text-[#FF6500]">Lebensräume erhalten</span>
          </h3>
          <p className="mt-5 text-[15.5px] leading-relaxed text-[#0B2D59]/75">
            Der WWF setzt sich weltweit für den Schutz bedrohter Arten, den Erhalt wertvoller Lebensräume und eine lebenswerte Umwelt für kommende Generationen ein.
          </p>
          <a
            href="https://www.wwf.de/"
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-8 inline-flex min-h-[50px] items-center gap-2 rounded-full bg-[linear-gradient(90deg,#FF7A1F_0%,#FF6500_55%,#E85400_100%)] px-7 text-[15px] font-semibold text-[#FFFFFF] transition-[transform,filter] duration-300 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF6500]/30 motion-reduce:hover:translate-y-0"
            data-testid="wwf-cta"
          >
            WWF kennenlernen
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" strokeWidth={2} aria-hidden />
          </a>
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0B2D59]/55" data-testid="wwf-disclaimer">
            Unabhängige Vorstellung · Keine bezahlte Kooperation
          </p>
        </div>
      </div>
    </section>
  );
}
