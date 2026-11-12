import React from 'react';
import { Search, X } from 'lucide-react';
import { MARKET_NEWS_CATEGORIES } from './newsMeta';

export const NewsCategoryNav = ({ value, onChange }) => (
  <nav aria-label="Nachrichten-Kategorien" className="-mx-1 overflow-x-auto">
    <ul className="flex w-max gap-1 px-1">
      {MARKET_NEWS_CATEGORIES.map((c) => {
        const active = c.slug === value;
        return (
          <li key={c.slug}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onChange(c.slug)}
              data-testid={`market-news-cat-${c.slug}`}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm transition-colors duration-200 ${
                active
                  ? 'bg-bank-primary font-semibold text-white'
                  : 'text-bank-text-muted hover:bg-bank-surface hover:text-bank-text'
              }`}
            >
              {c.label}
            </button>
          </li>
        );
      })}
    </ul>
  </nav>
);

export const NewsSearch = ({ value, onChange }) => (
  <div className="relative w-full sm:w-72">
    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-bank-text-soft" />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Nachrichten durchsuchen"
      aria-label="Nachrichten durchsuchen"
      data-testid="market-news-search-input"
      className="h-10 w-full rounded-full border border-bank-border bg-bank-surface pl-9 pr-9 text-sm text-bank-text placeholder:text-bank-text-soft focus:border-bank-petrol focus:outline-none focus:ring-2 focus:ring-bank-petrol/30"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        aria-label="Suche zurücksetzen"
        data-testid="market-news-search-clear"
        className="absolute right-3 top-1/2 -translate-y-1/2 text-bank-text-soft hover:text-bank-text"
      >
        <X className="h-4 w-4" />
      </button>
    )}
  </div>
);
