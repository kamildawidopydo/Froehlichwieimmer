import React, { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import SectionWaves from '@/components/home/SectionWaves';
import { SectionHead } from '@/components/nachhaltig/Eyebrow';
import { getApiBase } from '@/lib/apiBase';

const FILTERS = [['all', 'Alle'], ['aktien', 'Aktien'], ['energie', 'Energie'], ['rohstoffe', 'Rohstoffe'], ['technologie', 'Technologie'], ['recycling', 'Recycling'], ['wasser', 'Wasser']];
const PAGE = 6;
const fmtDate = (iso) => new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: 'long', year: 'numeric' });
const TOPIC_IMG = { aktien: 'etf', energie: 'energie', rohstoffe: 'rohstoffe', technologie: 'technologie', recycling: 'recycling', wasser: 'wasser' };

function NewsItem({ n }) {
  return (
    <article className="flex gap-4 border-t border-[#0B2D59]/10 py-5" data-testid={`news-item-${n.id}`}>
      <img src={`/images/nachhaltig/${TOPIC_IMG[n.topic]}.webp`} alt="" loading="lazy" className="h-20 w-24 shrink-0 rounded-xl object-cover sm:h-24 sm:w-32" data-testid="news-thumb" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FF6500]">
          {n.topic_label} <span className="font-medium normal-case tracking-normal text-[#0B2D59]/55">· {fmtDate(n.published_at)}</span>
        </p>
        <h3 className="mt-1 font-display text-[1.1rem] leading-snug text-[#0B2D59] sm:text-[1.2rem]">{n.title}</h3>
        {n.summary ? <p className="mt-1 line-clamp-2 text-[13.5px] leading-relaxed text-[#0B2D59]/75">{n.summary}</p> : null}
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="text-[12px] text-[#0B2D59]/55" data-testid="news-source">Quelle: {n.source_name || 'Originalquelle'}</span>
          <a href={n.source_url} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-1 text-[13px] font-semibold text-[#FF6500] hover:text-[#E85400]" data-testid="news-read-link" aria-label={`Artikel lesen bei ${n.source_name || 'der Quelle'} (externer Link, neues Fenster)`}>
            Artikel lesen <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden /><ExternalLink className="h-3 w-3 opacity-60" aria-hidden />
          </a>
        </div>
      </div>
    </article>
  );
}

export default function NewsSection() {
  const [topic, setTopic] = useState('all');
  const [state, setState] = useState({ items: [], hasMore: false, loading: true, error: false });

  const load = (t, offset, append) => {
    setState((s) => ({ ...s, loading: true }));
    fetch(`${getApiBase()}/api/content/sustainable-news?topic=${t}&limit=${PAGE}&offset=${offset}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setState((s) => ({ items: append ? [...s.items, ...d.items] : d.items, hasMore: d.has_more, loading: false, error: false })))
      .catch(() => setState((s) => ({ ...s, items: append ? s.items : [], hasMore: false, loading: false, error: !append })));
  };

  useEffect(() => { load(topic, 0, false); }, [topic]);

  const empty = !state.loading && state.items.length === 0;
  return (
    <section className="relative overflow-hidden py-16" aria-labelledby="news-heading" data-testid="sustainable-news">
      <SectionWaves />
      <div className="relative mx-auto max-w-[1000px] px-5 sm:px-8">
        <SectionHead eyebrow="Nachrichten" id="news-heading">Aktuelles aus der <span className="text-[#FF6500]">nachhaltigen Wirtschaft</span></SectionHead>
        <p className="mx-auto mt-4 max-w-[44rem] text-center text-[14.5px] leading-relaxed text-[#0B2D59]/75">
          Entdecken Sie aktuelle Entwicklungen rund um nachhaltige Aktien, erneuerbare Energien, strategische Rohstoffe und innovative Zukunftstechnologien.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Nachrichten filtern" data-testid="news-filter-bar">
          {FILTERS.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={topic === k} onClick={() => setTopic(k)}
              className={`rounded-full px-4 py-1.5 text-[13.5px] font-semibold transition-[background-color,color] duration-200 ${topic === k ? 'bg-[#0B2D59] text-[#FFFFFF]' : 'bg-[#FFFFFF] text-[#0B2D59] ring-1 ring-[#0B2D59]/12 hover:text-[#FF6500]'}`}
              data-testid={`news-filter-${k}`}>{l}</button>
          ))}
        </div>
        <div className="mt-8" data-testid="news-list">
          {state.items.map((n) => <NewsItem key={n.id} n={n} />)}
          {empty ? <p className="border-t border-[#0B2D59]/10 py-8 text-center text-[14px] text-[#0B2D59]/60" data-testid="news-empty">Aktuell sind keine Nachrichten verfügbar.</p> : null}
          {state.loading && state.items.length === 0 ? <p className="py-8 text-center text-[13px] text-[#0B2D59]/50">Nachrichten werden geladen …</p> : null}
        </div>
        {state.hasMore ? (
          <div className="mt-4 flex justify-center">
            <button type="button" disabled={state.loading} onClick={() => load(topic, state.items.length, true)}
              className="group inline-flex items-center gap-1.5 rounded-full border border-[#FF6500]/35 px-5 py-2 text-[13.5px] font-semibold text-[#FF6500] transition-[background-color,color] duration-200 hover:bg-[#FF6500] hover:text-[#FFFFFF] disabled:opacity-60"
              data-testid="news-more-btn">
              {state.loading ? 'Wird geladen …' : 'Weitere Nachrichten anzeigen'}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </button>
          </div>
        ) : null}
        <p className="mt-8 text-center text-[11.5px] leading-relaxed text-[#0B2D59]/55" data-testid="news-disclaimer">
          Kurzfassungen der Redaktion auf Basis der genannten Originalquellen; „Artikel lesen“ öffnet die externe Website der Quelle in einem neuen Fenster. Symbolbilder je Themenbereich. Die dargestellten Nachrichten dienen ausschließlich der allgemeinen Information und stellen keine individuelle Anlageempfehlung dar.
        </p>
      </div>
    </section>
  );
}
