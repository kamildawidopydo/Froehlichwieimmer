import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Loader2 } from 'lucide-react';
import PageMeta from '@/components/PageMeta';
import { apiUrl } from '@/lib/apiBase';
import { NewsImage } from '@/components/market-news/NewsImage';
import { NewsHeadline, NewsMetaLine, SymbolBadge, displayTitle } from '@/components/market-news/NewsCards';
import { categoryLabel } from '@/components/market-news/newsMeta';

const BackLink = () => (
  <Link to="/#finanznachrichten" data-testid="article-back-link"
    className="inline-flex items-center gap-2 text-sm font-medium text-bank-text-muted transition-colors hover:text-bank-text">
    <ArrowLeft className="h-4 w-4" /> Zurück zu den Finanznachrichten
  </Link>
);

const StateBox = ({ testId, children }) => (
  <div data-testid={testId} className="mx-auto max-w-3xl px-5 py-24 text-center text-bank-text-muted">{children}</div>
);

const PROSE = 'space-y-4 text-base leading-relaxed text-bank-text';

const GermanSummary = ({ a }) => (
  <div data-testid="article-summary-de">
    <p className="mb-4 rounded-lg border border-bank-border bg-bank-surface px-4 py-2 text-xs text-bank-text-muted" data-testid="article-translation-note">
      Deutsche Zusammenfassung der englischen Originalmeldung, KI-gestützt erstellt und in einem zweiten, unabhängigen KI-Prüfschritt mit dem Original abgeglichen (Zahlen, Beträge, Daten, Namen, Entscheidungen). Maßgeblich ist der Originaltext.
    </p>
    <div className={PROSE}>{a.body_de.map((p, i) => <p key={i}>{p}</p>)}</div>
  </div>
);

const OriginalToggle = ({ a }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-8 border-t border-bank-border pt-4">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} data-testid="article-original-toggle"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-bank-petrol hover:underline">
        {open ? 'Englischen Originaltext ausblenden' : 'Englischen Originaltext anzeigen'}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="mt-4"><FullText a={a} /></div>}
    </div>
  );
};

const ArticleBody = ({ a }) => {
  if (a.body_de?.length) {
    return (
      <>
        <GermanSummary a={a} />
        {a.content_status === 'full' && <OriginalToggle a={a} />}
        {a.full_text_allowed === false && (
          <p className="mt-6 text-sm text-bank-text-muted" data-testid="article-copyright-note">
            Der vollständige Text darf aus urheberrechtlichen Gründen nur bei der Quelle gelesen werden.
          </p>
        )}
      </>
    );
  }
  return a.content_status === 'full' ? <FullText a={a} /> : <SummaryOnly a={a} />;
};

const FullText = ({ a }) => (
    <div data-testid="article-content"
      className="space-y-4 text-base leading-relaxed text-bank-text [&_a]:text-bank-petrol [&_a]:underline [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-6 [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_table]:w-full [&_table]:text-sm [&_td]:border [&_td]:border-bank-border [&_td]:p-2 [&_th]:border [&_th]:border-bank-border [&_th]:p-2 [&_ul]:list-disc [&_ul]:space-y-1"
      dangerouslySetInnerHTML={{ __html: a.content_html }} />
);

const SummaryOnly = ({ a }) => (
  <div data-testid="article-content-summary" className="space-y-3 text-base leading-relaxed text-bank-text">
    <p>{a.summary_de || a.summary || 'Für diese Meldung liegt derzeit nur die Überschrift vor.'}</p>
    <p className="text-sm text-bank-text-muted">
      {a.full_text_allowed === false
        ? 'Der vollständige Text darf aus urheberrechtlichen Gründen nur bei der Quelle gelesen werden.'
        : 'Der vollständige Text ist momentan nur bei der Quelle verfügbar.'}
    </p>
  </div>
);

const SourceBox = ({ a }) => (
  <aside data-testid="article-source-box" className="mt-10 rounded-xl border border-bank-border bg-bank-surface p-5 text-sm text-bank-text-muted">
    <p>{a.license || `Quelle: ${a.source}`}.</p>
    <p className="mt-1">
      {a.body_de?.length ? 'Deutsche Zusammenfassung: eigene Bearbeitung auf Grundlage der Originalmeldung. ' : ''}
      {a.content_status === 'full' ? 'Originaltext unverändert, ohne Kontakt- und Fußzeilen der Quellseite' : 'Volltext nur bei der Quelle'}
      {a.image_is_symbol ? '; Bilder und Grafiken der Quelle werden nicht übernommen, das Titelbild ist ein Symbolbild.' : '.'}
    </p>
    <a href={a.url} target="_blank" rel="noopener noreferrer" data-testid="article-original-link"
      className="mt-3 inline-flex items-center gap-1.5 font-medium text-bank-petrol hover:underline">
      Originalmeldung ansehen <ExternalLink className="h-3.5 w-3.5" />
    </a>
  </aside>
);

export default function MarketNewsArticlePage() {
  const { id } = useParams();
  const [a, setA] = useState(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let alive = true;
    setStatus('loading');
    fetch(apiUrl(`/api/market-news/article/${id}`))
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => { if (alive) { setA(d); setStatus('ready'); window.scrollTo(0, 0); } })
      .catch((e) => alive && setStatus(e === 404 ? 'notfound' : 'error'));
    return () => { alive = false; };
  }, [id]);

  if (status === 'loading') return <StateBox testId="article-loading"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></StateBox>;
  if (status !== 'ready') {
    return (
      <StateBox testId="article-error">
        <p className="font-display text-lg font-semibold text-bank-text">
          {status === 'notfound' ? 'Diese Meldung ist nicht mehr verfügbar.' : 'Die Meldung konnte gerade nicht geladen werden.'}
        </p>
        <div className="mt-4"><BackLink /></div>
      </StateBox>
    );
  }

  return (
    <div className="bg-gradient-to-b from-white to-bank-bg" data-testid="market-news-article-page">
      <PageMeta title={`${displayTitle(a)} — Finanznachrichten | Fröhlich Vermögensberatung`}
        description={(a.summary_de || a.summary || a.title).slice(0, 160)} path={`/news/finanznachrichten/${a.id}`} />
      <article className="mx-auto max-w-3xl px-5 py-10 sm:px-8 lg:py-14">
        <BackLink />
        <span className="mt-8 block text-[11px] font-semibold uppercase tracking-[0.14em] text-bank-petrol" data-testid="article-category">
          {categoryLabel(a.category)}
        </span>
        <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-bank-text sm:text-4xl" data-testid="article-title">{displayTitle(a)}</h1>
        {a.title_de && <p className="mt-2 text-sm italic text-bank-text-muted" data-testid="article-original-title">Original: {a.title}</p>}
        <div className="mt-3" data-testid="article-meta"><NewsMetaLine item={a} /></div>
        {a.image_url && (
          <figure className="mt-8" data-testid="article-image">
            <div className="relative overflow-hidden rounded-xl">
              <NewsImage src={a.image_url} alt={a.image_is_symbol ? '' : a.title} eager className="aspect-[16/9] w-full" />
              {a.image_is_symbol && <SymbolBadge />}
            </div>
            {a.image_credit && <figcaption className="mt-2 text-xs text-bank-text-soft" data-testid="article-image-credit">{a.image_credit}</figcaption>}
          </figure>
        )}
        <div className="mt-8"><ArticleBody a={a} /></div>
        <SourceBox a={a} />
        {a.related?.length > 0 && (
          <section className="mt-12" data-testid="article-related">
            <h2 className="font-display text-lg font-semibold text-bank-text">Weitere Meldungen: {categoryLabel(a.category)}</h2>
            <ul className="mt-3 divide-y divide-bank-border">
              {a.related.map((r, i) => <NewsHeadline key={r.id} item={r} testId={`article-related-${i}`} />)}
            </ul>
          </section>
        )}
      </article>
    </div>
  );
}
