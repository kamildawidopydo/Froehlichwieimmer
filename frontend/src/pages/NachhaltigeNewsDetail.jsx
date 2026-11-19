import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import PageMeta from '@/components/PageMeta';
import SectionWaves from '@/components/home/SectionWaves';
import { getApiBase } from '@/lib/apiBase';
import { NewsThumb, fmtNewsDate } from '@/components/nachhaltig/NewsThumb';

function Body({ text }) {
  const clean = (s) => s.replace(/\*\*/g, '');
  const blocks = [];
  text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean).forEach((b) => {
    let rest = b;
    if (rest.startsWith('#')) {
      const [head, ...tail] = rest.split('\n');
      blocks.push({ type: 'h', text: head.replace(/^#+\s*/, '') });
      rest = tail.join('\n').trim();
    }
    if (!rest) return;
    const lines = rest.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.every((l) => /^[-*•]\s+/.test(l))) blocks.push({ type: 'ul', items: lines.map((l) => l.replace(/^[-*•]\s+/, '')) });
    else blocks.push({ type: 'p', text: lines.join(' ') });
  });
  return (
    <div className="space-y-4 text-[16px] leading-[1.75] text-[#0B2D59]/85" data-testid="news-detail-body">
      {blocks.map((b, i) => {
        if (b.type === 'h') return <h2 key={i} className="pt-4 font-display text-[1.45rem] leading-tight text-[#0B2D59]">{clean(b.text)}</h2>;
        if (b.type === 'ul') return <ul key={i} className="list-disc space-y-1 pl-5">{b.items.map((t, j) => <li key={j}>{clean(t)}</li>)}</ul>;
        return <p key={i}>{clean(b.text)}</p>;
      })}
    </div>
  );
}

const Btn = ({ to, children, testid, primary }) => (
  <Link to={to} data-testid={testid}
    className={`group inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[14px] font-semibold transition-[background-color,color] duration-200 ${primary ? 'bg-[#FF6500] text-[#FFFFFF] hover:bg-[#E85400]' : 'border border-[#0B2D59]/15 text-[#0B2D59] hover:text-[#FF6500]'}`}>
    {children}
  </Link>
);

export default function NachhaltigeNewsDetail() {
  const { slug } = useParams();
  const [state, setState] = useState({ loading: true, item: null });
  useEffect(() => {
    window.scrollTo(0, 0);
    setState({ loading: true, item: null });
    fetch(`${getApiBase()}/api/content/sustainable-news/item/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((item) => setState({ loading: false, item }))
      .catch(() => setState({ loading: false, item: null }));
  }, [slug]);

  const n = state.item;
  return (
    <div className="relative overflow-x-hidden bg-[linear-gradient(180deg,#EFF9FF_0%,#FFFFFF_40%,#EFF9FF_100%)]" data-testid="news-detail-page">
      <PageMeta title={n ? n.title : 'Nachricht'} description={n?.subtitle || 'Nachrichten aus der nachhaltigen Wirtschaft'} path={`/nachhaltige-aktien/nachrichten/${slug}`} />
      <section className="relative overflow-hidden pb-16 pt-28 sm:pt-32">
        <SectionWaves />
        <div className="relative mx-auto max-w-[820px] px-5 sm:px-8">
          <Link to="/nachhaltige-aktien#nachrichten" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0B2D59]/70 hover:text-[#FF6500]" data-testid="news-detail-back-top">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Nachhaltige Aktien · Nachrichten
          </Link>
          {state.loading ? <p className="py-20 text-center text-[14px] text-[#0B2D59]/55">Nachricht wird geladen …</p> : null}
          {!state.loading && !n ? <p className="py-20 text-center text-[15px] text-[#0B2D59]/70" data-testid="news-detail-missing">Diese Nachricht ist nicht verfügbar.</p> : null}
          {n ? (
            <article className="mt-6">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#FF6500]" data-testid="news-detail-meta">
                {n.topic_label} <span className="font-medium normal-case tracking-normal text-[#0B2D59]/60">· {fmtNewsDate(n.published_at)}</span>
              </p>
              <h1 className="mt-3 font-display text-[2rem] leading-[1.15] text-[#0B2D59] sm:text-[2.6rem]" data-testid="news-detail-title">{n.title}</h1>
              {n.subtitle ? <p className="mt-4 text-[17px] leading-relaxed text-[#0B2D59]/80">{n.subtitle}</p> : null}
              <NewsThumb n={n} className="mt-8 aspect-[8/5] w-full rounded-2xl" />
              <p className="mt-8 inline-block rounded-full bg-[#FF6500]/10 px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#FF6500]" data-testid="news-detail-summary-label">Zusammenfassung</p>
              <div className="mt-4"><Body text={n.content} /></div>
              <div className="mt-10 border-t border-[#0B2D59]/10 pt-6 text-[13px] text-[#0B2D59]/70" data-testid="news-detail-sources">
                <p>Eigenständig formulierte Zusammenfassung auf Basis folgender Originalquelle{n.sources.length > 1 ? 'n' : ''}, veröffentlicht am {fmtNewsDate(n.published_at)}:</p>
                <ul className="mt-2 space-y-1">
                  {n.sources.map((s) => (
                    <li key={s.url}>
                      {s.name} · <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#FF6500] hover:underline" data-testid="news-detail-source-link">Originalquelle ansehen <ExternalLink className="h-3 w-3" aria-hidden /></a>
                    </li>
                  ))}
                </ul>
              </div>
              {n.related.length ? (
                <div className="mt-8 border-t border-[#0B2D59]/10 pt-6" data-testid="news-detail-related">
                  <p className="font-display text-[1.2rem] text-[#0B2D59]">Passende Aktie entdecken</p>
                  <ul className="mt-3 space-y-2">
                    {n.related.map((r) => (
                      <li key={r.symbol}>
                        <Link to={`/aktien/${encodeURIComponent(r.symbol)}`} className="group inline-flex items-center gap-1 text-[14px] font-semibold text-[#FF6500] hover:text-[#E85400]" data-testid={`news-related-${r.symbol}`}>
                          {r.name} – Unternehmensprofil ansehen <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[11.5px] text-[#0B2D59]/55">Die thematische Zuordnung ist keine Anlageempfehlung.</p>
                </div>
              ) : null}
              <p className="mt-8 text-[11.5px] leading-relaxed text-[#0B2D59]/55">Diese Zusammenfassung dient ausschließlich der allgemeinen Information und stellt keine individuelle Anlageempfehlung dar.</p>
            </article>
          ) : null}
          <div className="mt-10 flex flex-wrap gap-3" data-testid="news-detail-actions">
            <Btn to="/nachhaltige-aktien#nachrichten" testid="news-detail-back"><ArrowLeft className="h-4 w-4" aria-hidden />Zurück zu den Nachrichten</Btn>
            <Btn to="/nachhaltige-aktien#nachrichten" testid="news-detail-more">Weitere Nachrichten entdecken<ArrowRight className="h-4 w-4" aria-hidden /></Btn>
            <Btn to="/nachhaltige-aktien#nachhaltig-kontakt" testid="news-detail-contact" primary>Persönliche Beratung anfragen<ArrowRight className="h-4 w-4" aria-hidden /></Btn>
          </div>
        </div>
      </section>
    </div>
  );
}
