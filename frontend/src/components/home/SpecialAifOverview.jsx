import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Building2, Compass, KeyRound, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GLASS } from '@/lib/glass';
import { Button } from '@/components/ui/button';

const EASE = [0.22, 1, 0.36, 1];

const overviewFacts = [
  { key: 'struktur', icon: Building2, label: 'Fondsstruktur', value: 'Spezial-AIF im Sinne des KAGB' },
  {
    key: 'anleger',
    icon: Users,
    label: 'Anlegerkreis',
    value: 'Ausschließlich professionelle und semiprofessionelle Anleger',
  },
  {
    key: 'strategie',
    icon: Compass,
    label: 'Anlagestrategie',
    value: 'Einzelheiten zu Strategie und Anlageklassen im Fonds-Dossier',
  },
  { key: 'zugang', icon: KeyRound, label: 'Zugang', value: 'Nach individueller Prüfung — kein öffentliches Angebot' },
];

/**
 * Compact Spezial-AIF teaser on homepage — full dossier at /spezial-aif.
 */
export default function SpecialAifOverview() {
  const prefersReduced = useReducedMotion();

  const reveal = (delay = 0) => ({
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-60px' },
    transition: { duration: prefersReduced ? 0 : 0.55, delay: prefersReduced ? 0 : delay, ease: EASE },
  });

  return (
    <section
      aria-labelledby="special-aif-heading"
      className="relative border-b border-bank-border bg-bank-bg py-16 sm:py-20 lg:py-24"
      data-testid="home-special-aif-overview"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.5]"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 80% 50% at 12% 0%, rgb(var(--bank-accent) / 0.12), transparent 58%), radial-gradient(ellipse 70% 45% at 92% 100%, rgb(var(--bank-gold) / 0.08), transparent 52%)',
        }}
      />

      <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12 xl:gap-16">
          <motion.div {...reveal(0)} className="lg:col-span-5">
            <div
              className={cn(
                'relative w-full overflow-hidden rounded-2xl border border-bank-border/80 bg-bank-surface shadow-[0_24px_60px_-36px_rgb(var(--bank-ink)/0.35)]',
                'aspect-[4/3] sm:aspect-[5/4] lg:aspect-[5/6]'
              )}
            >
              <picture>
                <source media="(min-width: 1024px)" srcSet="/images/spezial-aif/aif-terrasse-see-hoch.webp" type="image/webp" />
                <img
                  src="/images/spezial-aif/aif-terrasse-see-quer.webp"
                  alt="Paar auf der Terrasse einer modernen Villa mit Blick auf See und Berge — symbolisch für einen langfristigen Anlagehorizont."
                  width={1264}
                  height={848}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center"
                  data-testid="home-special-aif-image"
                />
              </picture>
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-bank-bg/25 via-transparent to-transparent"
                aria-hidden
              />
            </div>
          </motion.div>

          <motion.div {...reveal(0.08)} className="lg:col-span-7 lg:justify-self-end">
            <div className="max-w-xl lg:max-w-2xl lg:pl-4 xl:pl-8">
              <p className="flex items-center gap-3 font-mono text-[10.5px] font-semibold uppercase tracking-[0.28em] text-bank-coral-strong">
                <span aria-hidden className="h-px w-8 bg-bank-coral" />
                Spezial-AIF
              </p>
              <h2
                id="special-aif-heading"
                className="font-display mt-4 text-[1.65rem] font-light leading-[1.15] tracking-[-0.02em] text-bank-text sm:text-[1.85rem] lg:text-[2rem]"
                style={{ fontVariationSettings: "'opsz' 144, 'SOFT' 100" }}
              >
                Unser Spezial-AIF im Überblick
              </h2>
              <p className="mt-6 text-[15px] leading-[1.75] text-bank-text-muted">
                Der Fröhlich Vermögensberatung Spezial-AIF richtet sich ausschließlich an professionelle und
                semiprofessionelle Anleger. Alle verbindlichen Angaben zu Struktur, Strategie, Kosten und Risiken finden
                Sie im Fonds-Dossier und in den Vertragsunterlagen.
              </p>
              <ul className="mt-8 grid gap-4 sm:grid-cols-2">
                {overviewFacts.map(({ key, icon: Icon, label, value }) => (
                  <li
                    key={key}
                    className={cn('flex gap-3.5 rounded-xl p-4', GLASS)}
                    data-testid={`home-special-aif-fact-${key}`}
                  >
                    <span
                      aria-hidden
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-bank-coral-tint text-bank-coral-strong"
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-bank-text-muted">
                        {label}
                      </span>
                      <span className="mt-1 block text-[14px] leading-snug text-bank-text">{value}</span>
                    </span>
                  </li>
                ))}
              </ul>

              <p
                className="mt-6 border-l-2 border-bank-coral pl-4 text-[12.5px] leading-relaxed text-bank-text-muted"
                data-testid="home-special-aif-risk-note"
              >
                Kein öffentliches Angebot. Eine Beteiligung ist mit Risiken verbunden — bis hin zum Totalverlust des
                eingesetzten Kapitals. Ausschüttungen und Renditen sind nicht garantiert.
              </p>

              <div className="mt-9">
                <Link to="/spezial-aif" data-testid="home-special-aif-dossier-cta">
                  <Button variant="outline-ink" size="lg" className="gap-2">
                    Zum Fonds-Dossier
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
