import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import PageMeta from '@/components/PageMeta';
import SectionWaves from '@/components/home/SectionWaves';
import { getApiBase } from '@/lib/apiBase';
import { NewsThumb, fmtNewsDate } from '@/components/nachhaltig/NewsThumb';
import { POT_FALLBACK } from '@/components/home/PotenzialNews';
import { Body } from '@/pages/NachhaltigeNewsDetail';

const Label = ({ children }) => (
  <p className="mt-8 inline-block rounded-full bg-[#FF6500]/10 px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#FF6500]">{children}</p>
);

function Analysis({ a }) {
  if (!a) {
    return <p className="mt-8 text-[13px] text-[#0B2D59]/55" data-testid="potenzial-detail-analysis-pending">Die Einordnung wird gerade erstellt …</p>;
  }
  return (
    <div data-testid="potenzial-detail-analysis">
      <Label>Bedeutung für das Unternehmen</Label>
      <p className="mt-4 text-[16px] leading-relaxed text-[#0B2D59]/85">{a.bedeutung}</p>
      <Label>Mögliche Auswirkungen auf die Branche</Label>
      <p className="mt-4 text-[16px] leading-relaxed text-[#0B2D59]/85">{a.branche}</p>
    </div>
  );
}

function useItem(slug) {
  const [state, setState] = useState({ loading: true, item: null });
  useEffect(() => {
    let alive = true;
    let tries = 0;
    const get = () => fetch(`${getApiBase()}/api/content/potenzial-news/item/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((item) => {
        if (!alive) { return; }
        setState({ loading: false, item });
        if (item && (!item.analysis || !item.image) && tries < 6) { tries += 1; setTimeout(get, 6000); }
      })
      .catch(() => alive && setState({ loading: false, item: null }));
    window.scrollTo(0, 0);
    setState({ loading: true, item: null });
    get();
    return () => { alive = false; };
  }, [slug]);
  return state;
}

export default function PotenzialNewsDetail() {
  const { slug } = useParams();
  const { loading, item: n } = useItem(slug);
  return (
    <div className="relative overflow-x-hidden bg-[linear-gradient(180deg,#EFF9FF_0%,#FFFFFF_40%,#EFF9FF_100%)]" data-testid="potenzial-news-detail-page">
      <PageMeta title={n ? n.title : 'Aktien-Nachricht'} description={n?.subtitle || 'Aktien-Nachrichten'} path={`/aktien-nachrichten/${slug}`} />
      <section className="relative overflow-hidden pb-16 pt-28 sm:pt-32">
        <SectionWaves />
        <div className="relative mx-auto max-w-[820px] px-5 sm:px-8">
          {loading ? <p className="py-20 text-center text-[14px] text-[#0B2D59]/55">Nachricht wird geladen …</p> : null}
          {!loading && !n ? <p className="py-20 text-center text-[15px] text-[#0B2D59]/70" data-testid="potenzial-detail-missing">Diese Nachricht ist nicht verfügbar.</p> : null}
          {n ? (
            <article>
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#FF6500]" data-testid="potenzial-detail-meta">
                {n.company} <span className="font-medium normal-case tracking-normal text-[#0B2D59]/60">· {fmtNewsDate(n.published_at)} · Quelle: {n.sources[0]?.name || 'Originalquelle'}</span>
              </p>
              <h1 className="mt-3 font-display text-[2rem] leading-[1.15] text-[#0B2D59] sm:text-[2.6rem]" data-testid="potenzial-detail-title">{n.title}</h1>
              <NewsThumb n={n} fallback={POT_FALLBACK} className="mt-8 aspect-[8/5] w-full rounded-2xl" />
              {n.subtitle ? (<><Label>Zusammenfassung</Label><p className="mt-4 text-[17px] leading-relaxed text-[#0B2D59]/85" data-testid="potenzial-detail-summary">{n.subtitle}</p></>) : null}
              <Label>Hintergrund</Label>
              <div className="mt-4"><Body text={n.content} /></div>
              <Analysis a={n.analysis} />
              <Link to={`/aktien/${encodeURIComponent(n.symbol)}`} data-testid="potenzial-detail-stock-link"
                className="group mt-8 inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#FF6500] hover:text-[#E85C00]">
                {n.company} – Kursdetails ansehen <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
              <div className="mt-10 border-t border-[#0B2D59]/10 pt-6 text-[13px] text-[#0B2D59]/70" data-testid="potenzial-detail-sources">
                <p>Eigenständig formulierte Zusammenfassung auf Basis folgender Originalquelle{n.sources.length > 1 ? 'n' : ''}, veröffentlicht am {fmtNewsDate(n.published_at)}:</p>
                <ul className="mt-2 space-y-1">
                  {n.sources.map((s) => (
                    <li key={s.url}>{s.name} · <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#FF6500] hover:underline" data-testid="potenzial-detail-source-link">Originalquelle ansehen <ExternalLink className="h-3 w-3" aria-hidden /></a></li>
                  ))}
                </ul>
              </div>
              <p className="mt-8 text-[11.5px] leading-relaxed text-[#0B2D59]/55">Die dargestellten Nachrichten und Marktinformationen dienen ausschließlich der allgemeinen Information und stellen keine individuelle Anlageempfehlung dar. Aktieninvestitionen sind mit Risiken verbunden.</p>
            </article>
          ) : null}
          <Link to="/#home-stock-research" data-testid="potenzial-detail-back"
            className="mt-10 inline-flex items-center gap-1.5 rounded-full border border-[#0B2D59]/15 px-5 py-2.5 text-[14px] font-semibold text-[#0B2D59] transition-colors duration-200 hover:text-[#FF6500]">
            <ArrowLeft className="h-4 w-4" aria-hidden />Zurück zu Aktien mit Potenzial
          </Link>
        </div>
      </section>
    </div>
  );
}
