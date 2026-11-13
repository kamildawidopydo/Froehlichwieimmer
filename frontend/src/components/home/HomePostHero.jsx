import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, LineChart, ScrollText, Scale } from 'lucide-react';
import { LUCIDE_STROKE } from '@/lib/lucideStroke';
import { cn } from '@/lib/utils';
import siteCopy from '@/data/siteCopy';
import { resolveAccent } from '@/design-system/accents';

const EASE = [0.22, 1, 0.36, 1];
const { home } = siteCopy;
const productTiles = home.productTiles;
const TILE_ICONS = { anleihen: ScrollText, aktien: LineChart, weitere: Scale };

/**
 * Homepage blocks directly under hero — editorial product tile grid.
 */
const HomePostHero = () => {
  const prefersReduced = useReducedMotion();
  // Session 80.44 — Priority-A Rollout: dieser Produkt-Kicker gehört
  // semantisch zum Investment/Wealth-Kontext („So investieren Sie …").
  // Wir migrieren ihn kontrolliert auf den zentralen Gold-Slot — kein
  // Layout-, kein Copy-, kein Spacing-Change.
  const investAcc = resolveAccent('gold');
  const reveal = (i = 0) => ({
    initial: { opacity: 0, y: 22 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-72px' },
    transition: { duration: prefersReduced ? 0 : 0.65, ease: EASE, delay: prefersReduced ? 0 : 0.045 * i },
  });

  return (
    <>
      {/* ── Produktspektrum — tight editorial grid ───────────────── */}
      <section
        id="produkt-uberblick"
        aria-labelledby="home-products-heading"
        className="scroll-mt-24 border-b border-bank-border bg-bank-surface-elev py-16 sm:py-20 lg:scroll-mt-28 lg:py-24"
        data-testid="home-post-hero-products"
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="mx-auto mb-12 max-w-3xl text-center lg:mb-14">
            <p className={`font-mono text-[10.5px] font-semibold uppercase tracking-[0.24em] ${investAcc.text}`}>
              {home.productsEyebrow}
            </p>
            <h2
              id="home-products-heading"
              className="mt-4 text-[clamp(1.65rem,4vw,2.35rem)] font-semibold leading-tight text-bank-text"
            >
              {home.productsTitle}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-bank-text-muted sm:text-lg">
              {home.productsLede}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
            {productTiles.map((p, idx) => {
              const Icon = TILE_ICONS[p.slug] ?? Check;

              return (
                <motion.article
                  key={p.slug}
                  {...reveal(idx)}
                  className={cn(
                    'group/card relative flex min-h-full flex-col overflow-hidden rounded-2xl border border-bank-border/80 bg-white shadow-[0_1px_2px_rgb(var(--bank-ink)/0.04)] transition-shadow duration-300 hover:shadow-[0_18px_40px_-24px_rgb(var(--bank-ink)/0.28)]',
                    idx === 2 && 'sm:col-span-2 lg:col-span-1',
                  )}
                  data-testid={p.testId}
                >
                  <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-bank-coral" />
                  <div className="flex flex-1 flex-col p-6 sm:p-7 lg:p-8">
                    <span
                      aria-hidden
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-bank-coral-border/70 bg-bank-coral-tint text-bank-coral-strong"
                    >
                      <Icon className="h-5 w-5" strokeWidth={LUCIDE_STROKE} />
                    </span>

                    <h3 className="mt-5 break-words text-xl font-semibold text-bank-ink [hyphens:auto] sm:text-[1.35rem]">
                      {p.title}
                    </h3>

                    <p className="mt-3 break-words text-[14px] leading-relaxed text-bank-text-muted [hyphens:auto]">
                      {p.lede}
                    </p>

                    <ul className="mt-6 flex-1 space-y-3 border-t border-bank-border/70 pt-5">
                      {p.points.map((pt) => (
                        <li key={pt} className="flex gap-2.5 text-[13px] leading-snug text-bank-text-muted">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-bank-primary"
                            strokeWidth={2.25}
                            aria-hidden
                          />
                          <span className="min-w-0 break-words [hyphens:auto]">{pt}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-7">
                      <Link
                        to={p.href}
                        className="group/link inline-flex items-center gap-2 rounded-full border border-bank-ink/15 px-5 py-2.5 text-[14px] font-medium text-bank-ink transition-colors hover:border-bank-coral hover:bg-bank-coral-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bank-coral/40"
                        data-testid={`${p.testId}-cta`}
                      >
                        {p.cta}
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-200 group-hover/link:translate-x-0.5"
                          strokeWidth={LUCIDE_STROKE}
                        />
                      </Link>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
};

export default HomePostHero;
