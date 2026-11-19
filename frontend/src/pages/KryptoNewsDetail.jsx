import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import PageMeta from '@/components/PageMeta';
import SectionWaves from '@/components/home/SectionWaves';
import { getApiBase } from '@/lib/apiBase';
import { NewsThumb, fmtNewsDate } from '@/components/nachhaltig/NewsThumb';
import { CRYPTO_FALLBACK } from '@/components/krypto/CryptoNewsItem';
import { Body } from '@/pages/NachhaltigeNewsDetail';

const Label = ({ children, testid }) => (
  <p className="mt-8 inline-block rounded-full bg-[#FF6500]/10 px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#FF6500]" data-testid={testid}>{children}</p>
);

const BackBtn = ({ testid }) => (
  <Link to="/#krypto" data-testid={testid}
    className="inline-flex items-center gap-1.5 rounded-full border border-[#0B2D59]/15 px-5 py-2.5 text-[14px] font-semibold text-[#0B2D59] transition-colors duration-200 hover:text-[#FF6500]">
    <ArrowLeft className="h-4 w-4" aria-hidden />Zurück zur Hauptseite
  </Link>
);

export default function KryptoNewsDetail() {
  const { slug } = useParams();
  const [state, setState] = useState({ loading: true, item: null });
  useEffect(() => {
    window.scrollTo(0, 0);
    setState({ loading: true, item: null });
    fetch(`${getApiBase()}/api/content/crypto-news/item/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((item) => setState({ loading: false, item }))
      .catch(() => setState({ loading: false, item: null }));
  }, [slug]);
  const n = state.item;
  return (
    <div className="relative overflow-x-hidden bg-[linear-gradient(180deg,#EFF9FF_0%,#FFFFFF_40%,#EFF9FF_100%)]" data-testid="crypto-news-detail-page">
      <PageMeta title={n ? n.title : 'Krypto-Nachricht'} description={n?.subtitle || 'Nachrichten rund um Kryptowährungen'} path={`/krypto/nachrichten/${slug}`} />
      <section className="relative overflow-hidden pb-16 pt-28 sm:pt-32">
        <SectionWaves />
        <div className="relative mx-auto max-w-[820px] px-5 sm:px-8">
          {state.loading ? <p className="py-20 text-center text-[14px] text-[#0B2D59]/55">Nachricht wird geladen …</p> : null}
          {!state.loading && !n ? <p className="py-20 text-center text-[15px] text-[#0B2D59]/70" data-testid="crypto-news-detail-missing">Diese Nachricht ist nicht verfügbar.</p> : null}
          {n ? (
            <article>
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#FF6500]" data-testid="crypto-news-detail-meta">
                {n.topic_label} <span className="font-medium normal-case tracking-normal text-[#0B2D59]/60">· {fmtNewsDate(n.published_at)}</span>
              </p>
              <h1 className="mt-3 font-display text-[2rem] leading-[1.15] text-[#0B2D59] sm:text-[2.6rem]" data-testid="crypto-news-detail-title">{n.title}</h1>
              <NewsThumb n={n} fallback={CRYPTO_FALLBACK} className="mt-8 aspect-[8/5] w-full rounded-2xl" />
              {n.subtitle ? (<><Label testid="crypto-news-detail-summary-label">Zusammenfassung</Label><p className="mt-4 text-[17px] leading-relaxed text-[#0B2D59]/85" data-testid="crypto-news-detail-summary">{n.subtitle}</p></>) : null}
              <Label testid="crypto-news-detail-background-label">Hintergrund</Label>
              <div className="mt-4"><Body text={n.content} /></div>
              <div className="mt-10 border-t border-[#0B2D59]/10 pt-6 text-[13px] text-[#0B2D59]/70" data-testid="crypto-news-detail-sources">
                <p>Eigenständig formulierte Zusammenfassung auf Basis folgender Originalquelle{n.sources.length > 1 ? 'n' : ''}, veröffentlicht am {fmtNewsDate(n.published_at)}:</p>
                <ul className="mt-2 space-y-1">
                  {n.sources.map((s) => (
                    <li key={s.url}>
                      {s.name} · <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#FF6500] hover:underline" data-testid="crypto-news-detail-source-link">Originalquelle ansehen <ExternalLink className="h-3 w-3" aria-hidden /></a>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-8 text-[11.5px] leading-relaxed text-[#0B2D59]/55">Kryptowährungen unterliegen erheblichen Kursschwankungen. Diese Zusammenfassung dient ausschließlich der allgemeinen Information und stellt keine individuelle Anlageempfehlung dar.</p>
            </article>
          ) : null}
          <div className="mt-10 flex flex-wrap gap-3"><BackBtn testid="crypto-news-detail-back" /></div>
        </div>
      </section>
    </div>
  );
}
