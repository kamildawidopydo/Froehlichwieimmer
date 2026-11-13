import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import LaptopMockup from '@/components/editorial/LaptopMockup';
import PhoneMockup from '@/components/editorial/PhoneMockup';
import DashboardShowcase from '@/components/editorial/DashboardShowcase';

const EASE = [0.22, 1, 0.36, 1];

const CHAPTERS = [
  {
    eyebrow: '01 — Überblick',
    heading: 'Heute gut entscheiden. Morgen flexibel bleiben.',
    paragraphs: [
      'Finanzielle Ziele und persönliche Lebensumstände können sich verändern. Deshalb sollte eine Anlagestrategie nicht nur zu Ihrer aktuellen Situation passen, sondern auch zukünftige Möglichkeiten berücksichtigen.',
      'Ob Vermögensaufbau, Kapitalanlage oder langfristige finanzielle Planung: Gemeinsam betrachten wir Ihre Möglichkeiten und entwickeln eine Strategie, die sich an Ihren individuellen Zielen orientiert.',
    ],
  },
  {
    eyebrow: '02 — Erreichbarkeit',
    heading: 'Persönliche Beratung. Wann immer Sie uns brauchen.',
    paragraphs: [
      'Digitale Lösungen schaffen Transparenz und erleichtern den Überblick über Ihre Geldanlagen. Bei wichtigen finanziellen Entscheidungen bleibt ein persönlicher Ansprechpartner jedoch besonders wertvoll.',
      'Wir begleiten Sie bei Fragen zu Ihren Anlagen, bei Veränderungen Ihrer Lebenssituation und bei wichtigen finanziellen Entscheidungen – verständlich, individuell und mit dem Blick für das Wesentliche.',
    ],
  },
];

export default function PlatformShowcase() {
  const reduce = useReducedMotion();
  const fade = (i = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 18 },
    whileInView: reduce ? undefined : { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-80px' },
    transition: { duration: reduce ? 0 : 0.55, delay: reduce ? 0 : 0.06 * i, ease: EASE },
  });

  return (
    <section
      aria-labelledby="platform-showcase-title"
      className="relative border-t border-bank-border bg-bank-bg py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
        {/* LEDE + TABLET */}
        <div className="grid gap-x-12 gap-y-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-x-16">
          <motion.div {...fade(0)} className="max-w-3xl">
            {/* Session 80.26d — Blush editorial dateline (subtle brand signature). */}
            <p className="mb-3 inline-flex items-center gap-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.32em] text-bank-rose-strong">
              <span aria-hidden className="inline-block h-px w-6 bg-bank-rose/70" />
              Seit 2020
            </p>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.28em] text-bank-gold">
              Investmentplattform &amp; Vermögensberatung
            </p>
            <h2
              id="platform-showcase-title"
              className="mt-6 font-display text-[clamp(1.85rem,4vw+0.6rem,3rem)] font-light leading-[1.05] tracking-[-0.02em] text-bank-text"
              style={{ fontVariationSettings: "'opsz' 144, 'SOFT' 100" }}
            >
              Ihr Vermögen. Ein Überblick. Alle Möglichkeiten.
              <br />
              <span className="text-bank-primary">Persönlich beraten. Digital bestens aufgestellt.</span>
            </h2>
            <p className="mt-8 font-display text-[1.15rem] font-light leading-[1.5] tracking-[-0.005em] text-bank-text sm:text-[1.35rem]">
              Gute Vermögensberatung verbindet persönliche Nähe mit digitalen Möglichkeiten. Mit EssenceInvest behalten Sie
              Ihre Geldanlagen im Blick – übersichtlich, transparent und auf Ihre individuellen Ziele ausgerichtet.
            </p>
            <div className="mt-8 space-y-5 text-[15.5px] leading-[1.85] text-bank-text-muted sm:text-[16px]">
              <p>
                Ob Tagesgeld, Festgeld, Aktien, Anleihen oder Investmentfonds: Wir unterstützen Sie dabei, unterschiedliche
                Anlagemöglichkeiten zu vergleichen und fundierte Entscheidungen zu treffen.
              </p>
              <p>
                Dabei stehen nicht einzelne Produkte im Mittelpunkt, sondern Ihre persönliche Lebenssituation, Ihre
                finanziellen Ziele und eine langfristig durchdachte Vermögensstrategie.
              </p>
              <p>
                Wir nehmen uns Zeit, hören zu und begleiten Sie mit Erfahrung, Sorgfalt und einem klaren Blick für Chancen
                und Risiken.
              </p>
            </div>
          </motion.div>

          {/* Laptop + Smartphone rechts (Desktop) / darunter (Mobile) */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: reduce ? 0 : 0.65, delay: reduce ? 0 : 0.15, ease: EASE }}
            className="relative"
            data-testid="platform-devices-mockup"
          >
            <div className="relative mx-auto w-full max-w-[640px] pb-[10%] pr-[12%] lg:ml-auto">
              <LaptopMockup>
                <DashboardShowcase canvasWidth={1280} canvasHeight={800} />
              </LaptopMockup>
              <PhoneMockup
                src="/vorschau/depot-mobil"
                title="Mobile Depotansicht (Demo)"
                className="absolute bottom-0 right-0 z-10 w-[24%] min-w-[92px]"
              />
            </div>
            <p className="mt-4 text-center font-mono text-[10px] uppercase tracking-[0.24em] text-bank-text-muted lg:text-right" data-testid="platform-demo-label">
              Demoansicht mit Beispielwerten
            </p>
          </motion.div>
        </div>

        {/* KAPITEL — nummerierte editorial Struktur */}
        <div className="mt-20 grid gap-x-14 gap-y-16 sm:mt-24 lg:grid-cols-2 lg:gap-y-20">
          {CHAPTERS.map((c, i) => (
            <motion.article
              key={c.heading}
              {...fade(i + 1)}
              className="border-t border-bank-border pt-10"
            >
              <p className="font-mono text-[10.5px] uppercase tracking-[0.28em] text-bank-gold">{c.eyebrow}</p>
              <h3
                className="mt-5 font-display text-[1.55rem] font-light leading-[1.15] tracking-[-0.015em] text-bank-text sm:text-[1.75rem]"
                style={{ fontVariationSettings: "'opsz' 144, 'SOFT' 100" }}
              >
                {c.heading}
              </h3>
              <div className="mt-6 space-y-4 text-[15px] leading-[1.8] text-bank-text-muted">
                {c.paragraphs.map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
              </div>
            </motion.article>
          ))}
        </div>

        {/* PULLQUOTE */}
        <motion.figure {...fade(3)} className="mt-24 border-l-2 border-bank-gold/60 pl-6 sm:mt-28 sm:pl-8">
          <blockquote
            className="max-w-4xl font-display text-[clamp(1.35rem,2.8vw+0.6rem,2rem)] font-light leading-[1.2] tracking-[-0.015em] text-bank-text"
            style={{ fontVariationSettings: "'opsz' 144, 'SOFT' 100" }}
          >
            Ihre Ziele im Mittelpunkt. Ihr Vermögen im Blick.
          </blockquote>
          <figcaption className="mt-6 max-w-2xl text-[14.5px] leading-relaxed text-bank-text-muted">
            Individuelle Beratung, transparente Anlagemöglichkeiten und eine langfristige Perspektive – für finanzielle
            Entscheidungen, die zu Ihrem Leben passen.
          </figcaption>
        </motion.figure>

        {/* CTA */}
        <motion.div {...fade(4)} className="mt-20 flex flex-wrap items-center gap-3 border-t border-bank-border pt-12 sm:mt-24 sm:gap-4">
          <Link
            to="/contact"
            data-testid="platform-showcase-cta-contact"
            className={cn(buttonVariants({ variant: 'default', size: 'lg' }), 'inline-flex cursor-pointer')}
          >
            Persönliches Gespräch vereinbaren
            <ArrowUpRight className="ml-2 h-4 w-4" strokeWidth={1.6} aria-hidden />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
