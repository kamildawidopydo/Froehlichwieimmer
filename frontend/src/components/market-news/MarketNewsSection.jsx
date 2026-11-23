import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Loader2, RefreshCw } from 'lucide-react';
import { useMarketNews } from './useMarketNews';
import { NewsFeatureCard, NewsHeadline } from './NewsCards';
import { NewsCategoryNav, NewsSearch } from './NewsControls';
import { MarketToolsSlot } from './MarketTools';
import { formatNewsTime } from './newsMeta';

const useDebounced = (value, ms = 350) => {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
};

const Skeleton = () => (
  <div className="grid gap-6 md:grid-cols-2" data-testid="market-news-loading" aria-busy="true">
    {[0, 1].map((i) => (
      <div key={i} className="animate-pulse overflow-hidden rounded-xl border border-bank-border bg-bank-surface">
        <div className="aspect-[16/9] bg-bank-bg" />
        <div className="space-y-3 p-6">
          <div className="h-3 w-20 rounded bg-bank-bg" />
          <div className="h-6 w-4/5 rounded bg-bank-bg" />
          <div className="h-4 w-full rounded bg-bank-bg" />
        </div>
      </div>
    ))}
  </div>
);

const Column = ({ lead, rest, idx }) => (
  <div className="flex flex-col gap-3">
    <NewsFeatureCard item={lead} testId={`market-news-feature-${idx}`} eager />
    {rest.length > 0 && (
      <ul className="divide-y divide-bank-border">
        {rest.map((it, i) => (
          <NewsHeadline key={it.id} item={it} testId={`market-news-headline-${idx}-${i}`} />
        ))}
      </ul>
    )}
  </div>
);

const Message = ({ testId, title, text, action }) => (
  <div data-testid={testId} className="rounded-xl border border-bank-border bg-bank-surface px-6 py-10 text-center">
    <p className="font-display text-lg font-semibold text-bank-text">{title}</p>
    <p className="mt-1 text-sm text-bank-text-muted">{text}</p>
    {action}
  </div>
);

const ArchiveBlock = ({ archive, hasCurrent }) => (
  <div className="mt-10" data-testid="market-news-archive">
    <div className="flex items-center gap-3 border-b border-bank-border pb-2">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-bank-petrol">Archiv</p>
      <p className="text-xs text-bank-text-muted">
        {hasCurrent ? 'Meldungen, die älter als 24 Stunden sind' : 'In den letzten 24 Stunden keine neuen Meldungen — ältere Meldungen'}
      </p>
    </div>
    <ul className="mt-2 grid gap-x-6 divide-bank-border md:grid-cols-2">
      {archive.map((it, i) => (
        <NewsHeadline key={it.id} item={it} testId={`market-news-archive-${i}`} />
      ))}
    </ul>
  </div>
);

const CurrentBlock = ({ items }) => {
  const [a, b, ...others] = items;
  const more = others.slice(6);
  return (
    <>
      <div className="grid gap-6 md:grid-cols-2">
        <Column lead={a} rest={others.slice(0, 3)} idx={0} />
        {b && <Column lead={b} rest={others.slice(3, 6)} idx={1} />}
      </div>
      {more.length > 0 && (
        <ul className="mt-4 grid gap-x-6 divide-bank-border md:grid-cols-2" data-testid="market-news-more-list">
          {more.map((it, i) => (
            <NewsHeadline key={it.id} item={it} testId={`market-news-more-${i}`} />
          ))}
        </ul>
      )}
    </>
  );
};

const NewsBody = ({ news }) => {
  const { items, archive, status, total, loaded, loadMore, loadingMore, reload } = news;
  if (status === 'loading') return <Skeleton />;
  if (status === 'error') {
    return (
      <Message
        testId="market-news-error"
        title="Nachrichten vorübergehend nicht verfügbar"
        text="Die Nachrichtenquellen sind derzeit nicht erreichbar. Bitte versuchen Sie es in wenigen Minuten erneut."
        action={
          <button type="button" onClick={() => reload()} data-testid="market-news-retry-btn"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-bank-primary px-5 py-2 text-sm font-semibold text-white hover:bg-bank-primary-hover">
            <RefreshCw className="h-4 w-4" /> Erneut laden
          </button>
        }
      />
    );
  }
  if (!items.length && !archive.length) {
    return <Message testId="market-news-empty" title="Keine passenden Nachrichten" text="Bitte wählen Sie eine andere Kategorie oder ändern Sie den Suchbegriff." />;
  }
  return (
    <>
      {items.length > 0 && <CurrentBlock items={items} />}
      {archive.length > 0 && <ArchiveBlock archive={archive} hasCurrent={items.length > 0} />}
      {loaded < total && (
        <div className="mt-8 flex justify-center">
          <button type="button" onClick={loadMore} disabled={loadingMore} data-testid="market-news-load-more-btn"
            className="inline-flex items-center gap-2 rounded-full border border-bank-primary px-6 py-2.5 text-sm font-semibold text-bank-primary-strong transition-colors duration-200 hover:bg-bank-primary hover:text-white disabled:opacity-60">
            {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
            Weitere Nachrichten laden
          </button>
        </div>
      )}
    </>
  );
};

const MarketNewsSection = () => {
  const [category, setCategory] = useState('alle');
  const [query, setQuery] = useState('');
  const q = useDebounced(query.trim());
  const news = useMarketNews({ category, q });
  const { hash } = useLocation();

  useEffect(() => {
    if (hash === '#finanznachrichten') document.getElementById('finanznachrichten')?.scrollIntoView();
  }, [hash]);

  return (
    <section id="finanznachrichten" aria-labelledby="market-news-title" data-testid="market-news-section"
      className="border-b border-bank-border bg-gradient-to-b from-white to-bank-bg">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-10 sm:px-8 lg:px-12 lg:py-14 xl:px-16">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-bank-petrol">Börse · Wirtschaft · Finanzen</p>
            <h2 id="market-news-title" className="mt-2 font-display text-3xl font-semibold text-bank-text sm:text-4xl">
              Finanznachrichten
            </h2>
            {news.updatedAt && (
              <p className="mt-1 text-xs text-bank-text-muted" data-testid="market-news-updated-at">
                Aktualisiert {formatNewsTime(news.updatedAt)} · automatische Prüfung alle 15 Minuten · Offizielle Originalmeldungen
              </p>
            )}
            {news.unavailable.length > 0 && (
              <p className="mt-1 text-xs text-bank-text-muted" data-testid="market-news-unavailable">
                Derzeit nicht erreichbar: {news.unavailable.map((s) => s.name).join(', ')} — angezeigt werden die zuletzt erfolgreich geladenen Meldungen.
              </p>
            )}
          </div>
          <NewsSearch value={query} onChange={setQuery} />
        </div>
        <div className="mt-6 border-b border-bank-border pb-3">
          <NewsCategoryNav value={category} onChange={setCategory} />
        </div>
        <div className="mt-6 space-y-6">
          <MarketToolsSlot />
          <NewsBody news={news} />
        </div>
        {news.sources.length > 0 && (
          <p className="mt-8 text-[11px] leading-relaxed text-bank-text-soft" data-testid="market-news-attribution">
            Quellen: {news.sources.map((s) => s.license.replace(/^Quelle:\s*/, '')).join(' · ')}.{' '}
            <a href="https://www.govdata.de/dl-de/by-2-0" target="_blank" rel="noopener noreferrer"
              className="underline hover:text-bank-text">Datenlizenz Deutschland – Namensnennung 2.0</a>.
            Deutsche Meldungen werden unverändert übernommen (längere Vorspanntexte gekürzt […]); englische Meldungen erscheinen als gekennzeichnete, KI-gestützte deutsche Zusammenfassung mit Link zum Original.
          </p>
        )}
      </div>
    </section>
  );
};

export default MarketNewsSection;
