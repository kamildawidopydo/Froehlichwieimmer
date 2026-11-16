import { getApiBase } from '@/lib/apiBase';
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight, ExternalLink, RefreshCw } from 'lucide-react';
import Eyebrow from '@/components/editorial/Eyebrow';
import SafeNewsImage from '@/components/news/SafeNewsImage';
import { cn } from '@/lib/utils';

const api = axios.create({ baseURL: `${getApiBase()}/api` });
const CACHE_KEY = 'fv_home_market_news_v2';
const POLL_MS = 10 * 60 * 1000;
const STALE_DAYS = 7;

const CAT_LABEL = {
  boerse: 'Börse & Aktien',
  zinsen: 'Zinsen & Geldpolitik',
  wirtschaft: 'Wirtschaft & Konjunktur',
  unternehmen: 'Unternehmen',
  immobilien: 'Immobilien',
  rohstoffe: 'Gold & Rohstoffe',
};

const WEALTH_RX = /\b(vermögen\w*|geldvermögen|sparen|spar\w*|altersvorsorge|rente\w*|private[nr]? haushalte?|household|savings|pension\w*|anleger\w*)\b/i;

const FILTERS = [
  { id: 'alle', label: 'Alle', match: () => true },
  { id: 'boerse', label: 'Börse', match: (it) => it.category === 'boerse' },
  { id: 'wirtschaft', label: 'Wirtschaft', match: (it) => ['wirtschaft', 'unternehmen', 'immobilien'].includes(it.category) },
  { id: 'zinsen', label: 'Zinsen', match: (it) => it.category === 'zinsen' },
  { id: 'gold', label: 'Gold', match: (it) => it.category === 'rohstoffe' },
  { id: 'vermoegen', label: 'Vermögensaufbau', match: (it) => WEALTH_RX.test(`${it.title} ${it.summary}`) },
];

const fmt = (iso) =>
  new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso)) + ' Uhr';

const isStale = (iso) => Date.now() - new Date(iso).getTime() > STALE_DAYS * 86400000;

const normalize = (items) =>
  items
    .filter((it) => it.lang === 'de' || it.translated)
    .map((it) => ({ ...it, title: it.title_de || it.title, summary: it.summary_de || it.summary }))
    .sort((a, b) => new Date(b.published_at) - new Date(a.published_at));

const articleHref = (it) => `/news/finanznachrichten/${encodeURIComponent(it.id)}`;

function useMarketNews() {
  const [state, setState] = useState(() => {
    try {
      const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      return c ? { ...c, loading: true, offline: false } : { items: [], updatedAt: null, loading: true, offline: false };
    } catch {
      return { items: [], updatedAt: null, loading: true, offline: false };
    }
  });

  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .get('/market-news', { params: { offset: 8, limit: 40 } })
        .then((res) => {
          if (!alive) return;
          const next = { items: normalize(res.data.items || []), updatedAt: res.data.updated_at || new Date().toISOString() };
          setState({ ...next, loading: false, offline: false });
          try { localStorage.setItem(CACHE_KEY, JSON.stringify(next)); } catch { /* quota */ }
        })
        .catch(() => { if (alive) setState((s) => ({ ...s, loading: false, offline: true })); });
    load();
    const iv = setInterval(load, POLL_MS);
    return () => { alive = false; clearInterval(iv); };
  }, []);

  return state;
}

function Meta({ it, className }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]', className)}>
      <span className="font-mono uppercase tracking-[0.18em] text-bank-accent-strong">{CAT_LABEL[it.category] || it.category}</span>
      <span aria-hidden className="text-bank-border">·</span>
      <time dateTime={it.published_at} className="tabular-nums text-bank-text-muted">{fmt(it.published_at)}</time>
      {isStale(it.published_at) && (
        <span className="rounded-full bg-bank-surface-elev px-2 py-0.5 text-[10px] font-medium text-bank-text-muted" data-testid="news-stale-badge">
          Älter als {STALE_DAYS} Tage
        </span>
      )}
    </div>
  );
}

const SourceLink = ({ it }) => (
  <a
    href={it.url}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex items-center gap-1 text-[11.5px] text-bank-text-muted underline-offset-4 hover:text-bank-primary hover:underline"
    data-testid={`news-source-${it.id}`}
  >
    {it.license || `Quelle: ${it.source}`} <ExternalLink size={11} strokeWidth={1.8} aria-hidden />
  </a>
);

function LeadStory({ it }) {
  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-[0_6px_24px_rgba(15,35,65,0.06)]" data-testid="home-news-top">
      <Link to={articleHref(it)} className="group block" tabIndex={-1} aria-hidden>
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-bank-surface-elev">
          <SafeNewsImage src={it.image_url} category={it.category} alt="" loading="eager" className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.015]" />
        </div>
      </Link>
      <div className="p-6 sm:p-8">
        <Meta it={it} />
        <h3 className="mt-3 font-serif text-[26px] leading-[1.12] text-bank-text sm:text-[32px]" data-testid="home-news-top-headline">
          <Link to={articleHref(it)} className="hover:text-bank-primary">{it.title}</Link>
        </h3>
        {it.summary && <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-bank-text-muted line-clamp-3">{it.summary}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link
            to={articleHref(it)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-bank-primary px-5 text-[14px] font-medium text-white transition-colors hover:bg-bank-primary-hover"
            data-testid="home-news-top-cta"
          >
            Artikel lesen <ArrowRight size={15} strokeWidth={1.8} />
          </Link>
          <SourceLink it={it} />
        </div>
        {it.image_is_symbol && <p className="mt-4 text-[10.5px] text-bank-text-muted/80">{it.image_credit}</p>}
      </div>
    </article>
  );
}

function NewsCard({ it }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_6px_24px_rgba(15,35,65,0.06)]" data-testid={`home-news-card-${it.id}`}>
      <Link to={articleHref(it)} className="group block" tabIndex={-1} aria-hidden>
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-bank-surface-elev">
          <SafeNewsImage src={it.image_thumb || it.image_url} category={it.category} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.02]" />
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <Meta it={it} />
        <h4 className="mt-2.5 font-serif text-[18px] leading-snug text-bank-text">
          <Link to={articleHref(it)} className="hover:text-bank-primary">{it.title}</Link>
        </h4>
        {it.summary && <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-bank-text-muted">{it.summary}</p>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-4">
          <Link to={articleHref(it)} className="inline-flex min-h-[40px] items-center gap-1 text-[13.5px] font-medium text-bank-primary hover:underline" data-testid={`home-news-card-link-${it.id}`}>
            Weiterlesen <ArrowRight size={13} strokeWidth={1.8} />
          </Link>
          <SourceLink it={it} />
        </div>
      </div>
    </article>
  );
}

function FilterBar({ active, onChange, counts }) {
  return (
    <div role="tablist" aria-label="Nachrichten filtern" className="mt-7 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-testid="home-news-filters">
      {FILTERS.map((f) => {
        const sel = active === f.id;
        return (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={sel}
            onClick={() => onChange(f.id)}
            className={cn(
              'inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-medium transition-colors',
              sel ? 'bg-bank-ink text-white' : 'bg-white text-bank-text shadow-[0_2px_10px_rgba(15,35,65,0.06)] hover:bg-bank-surface-elev',
            )}
            data-testid={`home-news-filter-${f.id}`}
          >
            {f.label}
            <span className={cn('tabular-nums text-[11px]', sel ? 'text-white/70' : 'text-bank-text-muted')}>{counts[f.id]}</span>
          </button>
        );
      })}
    </div>
  );
}

const Skeleton = () => (
  <div aria-hidden>
    <div className="mt-8 aspect-[16/9] w-full animate-pulse rounded-2xl bg-bank-surface-elev" />
    <div className="mt-6 grid gap-6 sm:grid-cols-2">
      {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-[330px] animate-pulse rounded-2xl bg-bank-surface-elev" />)}
    </div>
  </div>
);

export default function HomeMarketNewsMagazine() {
  const { items, updatedAt, loading, offline } = useMarketNews();
  const [active, setActive] = useState('alle');
  const [shown, setShown] = useState(8);

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.id, items.filter(f.match).length])), [items]);
  const list = useMemo(() => items.filter(FILTERS.find((f) => f.id === active).match), [items, active]);
  const [lead, ...rest] = list;

  return (
    <div data-testid="home-news-main">
      <Eyebrow>Aktuelle Nachrichten</Eyebrow>
      <h2 className="mt-3 font-serif text-3xl leading-[1.05] text-bank-text sm:text-4xl lg:text-[42px]">
        Wichtige Themen.<br />Klar eingeordnet.
      </h2>
      {updatedAt && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-[12px] text-bank-text-muted" data-testid="home-news-updated">
          <RefreshCw size={12} strokeWidth={1.8} aria-hidden />
          {offline ? 'Verbindung unterbrochen – zuletzt geladen ' : 'Automatisch aktualisiert · Stand '}
          <time dateTime={updatedAt} className="tabular-nums">{fmt(updatedAt)}</time>
        </p>
      )}

      <FilterBar active={active} onChange={(id) => { setActive(id); setShown(8); }} counts={counts} />

      {loading && !items.length ? (
        <Skeleton />
      ) : !lead ? (
        <p className="mt-8 rounded-2xl bg-white p-6 text-[14px] text-bank-text-muted shadow-[0_6px_24px_rgba(15,35,65,0.06)]" data-testid="home-news-empty">
          {items.length
            ? 'Zu diesem Thema liegt aus unseren Quellen derzeit keine aktuelle Meldung vor.'
            : 'Nachrichten konnten gerade nicht geladen werden. Bitte versuchen Sie es später erneut.'}
        </p>
      ) : (
        <>
          <div className="mt-6"><LeadStory it={lead} /></div>
          {rest.length > 0 && (
            <div className="mt-6 grid gap-6 sm:grid-cols-2" data-testid="home-news-grid">
              {rest.slice(0, shown).map((it) => <NewsCard key={it.id} it={it} />)}
            </div>
          )}
          {rest.length > shown && (
            <div className="mt-8">
              <button
                type="button"
                onClick={() => setShown((n) => n + 6)}
                className="inline-flex min-h-[44px] items-center rounded-full bg-white px-5 text-[14px] font-medium text-bank-text shadow-[0_2px_10px_rgba(15,35,65,0.08)] hover:bg-bank-surface-elev"
                data-testid="home-news-load-more"
              >
                Weitere Meldungen anzeigen
              </button>
            </div>
          )}
        </>
      )}
      <p className="mt-6 text-[11px] leading-relaxed text-bank-text-muted">
        Meldungen offizieller Stellen (u. a. Deutsche Bundesbank, Destatis, EZB, Federal Reserve, EU-Kommission). Englische Originale werden automatisiert ins Deutsche übertragen; maßgeblich ist die verlinkte Originalquelle.
      </p>
    </div>
  );
}
