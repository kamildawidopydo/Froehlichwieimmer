import React from 'react';
import { Link } from 'react-router-dom';
import { NewsImage } from './NewsImage';
import { categoryLabel, formatNewsTime } from './newsMeta';

export const displayTitle = (item) => item.title_de || item.title;
export const displaySummary = (item) => item.summary_de || item.summary;

export const articlePath = (item) => `/news/finanznachrichten/${item.id}`;

export const NewsMetaLine = ({ item }) => (
  <p className="flex flex-wrap items-center gap-x-2 text-xs text-bank-text-muted">
    <time dateTime={item.published_at}>{formatNewsTime(item.published_at)}</time>
    <span aria-hidden="true">·</span>
    <span className="font-medium text-bank-petrol" title={item.license || undefined}>{item.source}</span>
    {item.translated && item.title_de && (
      <span className="whitespace-nowrap rounded bg-bank-bg px-1.5 py-0.5 text-[10px] font-medium text-bank-text-muted" data-testid="news-translated-badge">
        DE-Zusammenfassung
      </span>
    )}
  </p>
);

export const SymbolBadge = () => (
  <span className="pointer-events-none absolute bottom-2 left-2 rounded bg-black/45 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm" data-testid="news-symbol-badge">
    Symbolbild
  </span>
);

export const NewsFeatureCard = ({ item, testId, eager = false }) => (
  <Link
    to={articlePath(item)}
    data-testid={testId}
    className="group flex flex-col overflow-hidden rounded-xl border border-bank-border bg-bank-surface transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bank-petrol"
  >
    <div className="relative aspect-[16/9] overflow-hidden">
      <NewsImage
        src={item.image_url}
        alt={item.title}
        eager={eager}
        source={item.source}
        srcSet={item.image_is_symbol ? `${item.image_thumb} 480w, ${item.image_url} 1200w` : undefined}
        sizes="(min-width: 768px) 50vw, 100vw"
        className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
      />
      {item.image_is_symbol && <SymbolBadge />}
    </div>
    <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-bank-petrol">
        {categoryLabel(item.category)}
      </span>
      <h3 className="line-clamp-4 font-display text-xl font-semibold leading-snug text-bank-text group-hover:underline group-hover:decoration-bank-primary/60 group-hover:underline-offset-4 sm:text-2xl">
        {displayTitle(item)}
      </h3>
      {displaySummary(item) && (
        <p className="line-clamp-3 text-sm leading-relaxed text-bank-text-muted">{displaySummary(item)}</p>
      )}
      <div className="mt-auto pt-1">
        <NewsMetaLine item={item} />
      </div>
    </div>
  </Link>
);

export const NewsHeadline = ({ item, testId }) => (
  <li>
    <Link
      to={articlePath(item)}
      data-testid={testId}
      className="group flex gap-4 rounded-lg px-2 py-3 transition-colors duration-200 hover:bg-bank-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bank-petrol"
    >
      <NewsImage src={item.image_thumb || item.image_url} alt="" className="h-16 w-24 shrink-0 rounded-md" />
      <div className="min-w-0 space-y-1">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-bank-petrol">
          {categoryLabel(item.category)}
        </span>
        <p className="line-clamp-2 text-sm font-semibold leading-snug text-bank-text group-hover:text-bank-primary-strong">
          {displayTitle(item)}
        </p>
        <NewsMetaLine item={item} />
      </div>
    </Link>
  </li>
);
