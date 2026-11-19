import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { NewsThumb, fmtNewsDate } from '@/components/nachhaltig/NewsThumb';

export const CRYPTO_FALLBACK = '/images/krypto/fallback.webp';

export function CryptoNewsItem({ n }) {
  const to = `/krypto/nachrichten/${n.slug}`;
  return (
    <article className="flex gap-4 border-t border-[#0B2D59]/10 py-4 first:border-t-0 first:pt-0" data-testid={`crypto-news-item-${n.id}`}>
      <Link to={to} className="shrink-0" tabIndex={-1} aria-hidden>
        <NewsThumb n={n} fallback={CRYPTO_FALLBACK} className="h-[72px] w-[108px] sm:h-[84px] sm:w-[128px]" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#FF6500]">
          {n.topic_label} <span className="font-medium normal-case tracking-normal text-[#0B2D59]/55">· {fmtNewsDate(n.published_at)}</span>
        </p>
        <h3 className="mt-1 font-display text-[1.02rem] leading-snug text-[#0B2D59]">
          <Link to={to} className="hover:text-[#FF6500]" data-testid="crypto-news-title-link">{n.title}</Link>
        </h3>
        {n.summary ? <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[#0B2D59]/70">{n.summary}</p> : null}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-[11.5px] text-[#0B2D59]/55" data-testid="crypto-news-source">Quelle: {n.source_name || 'Originalquelle'}</span>
          <Link to={to} className="group inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#FF6500] hover:text-[#E85400]" data-testid="crypto-news-read-link">
            Nachricht lesen <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}
