import React, { useEffect, useState } from 'react';
import SectionWaves from '@/components/home/SectionWaves';
import { SectionHead } from '@/components/nachhaltig/Eyebrow';
import { getApiBase } from '@/lib/apiBase';
import { CryptoNewsItem } from '@/components/krypto/CryptoNewsItem';
import { CryptoCharts } from '@/components/krypto/CryptoCharts';
import { CryptoTable } from '@/components/krypto/CryptoTable';

const NewsCol = ({ items, testid }) => (
  <div className="min-w-0" data-testid={testid}>{items.map((n) => <CryptoNewsItem key={n.id} n={n} />)}</div>
);

export default function CryptoSection() {
  const [news, setNews] = useState({ items: [], loading: true });
  useEffect(() => {
    const load = () => fetch(`${getApiBase()}/api/content/crypto-news?limit=10`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setNews({ items: d.items || [], loading: false }))
      .catch(() => setNews((s) => ({ ...s, loading: false })));
    load();
    const id = setInterval(load, 15 * 60000);
    const t = window.location.hash === '#krypto' ? setTimeout(() => document.getElementById('krypto')?.scrollIntoView({ block: 'start' }), 600) : null;
    return () => { clearInterval(id); clearTimeout(t); };
  }, []);
  const half = Math.ceil(Math.min(news.items.length, 10) / 2);
  const left = news.items.slice(0, half);
  const mid = news.items.slice(half, 10);
  return (
    <section id="krypto" className="relative scroll-mt-20 overflow-hidden py-16 sm:py-20" aria-labelledby="krypto-heading" data-testid="crypto-section">
      <SectionWaves />
      <div className="relative mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12">
        <SectionHead eyebrow="Digitale Vermögenswerte" id="krypto-heading">Kryptowährungen <span className="text-[#FF6500]">im Überblick</span></SectionHead>
        <p className="mx-auto mt-4 max-w-[44rem] text-center text-[14.5px] leading-relaxed text-[#0B2D59]/75">
          Aktuelle Nachrichten, Kursentwicklungen und Marktinformationen rund um Bitcoin, Ethereum und weitere digitale Vermögenswerte.
        </p>
        <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_380px] xl:gap-8">
          <div className="min-w-0 md:col-span-2 xl:col-span-2" data-testid="crypto-news">
            <h3 className="font-display text-[1.2rem] text-[#0B2D59]">Aktuelle <span className="text-[#FF6500]">Krypto-Nachrichten</span></h3>
            <div className="mt-4 grid grid-cols-1 gap-x-8 md:grid-cols-2">
              <NewsCol items={left} testid="crypto-news-col-1" />
              <NewsCol items={mid} testid="crypto-news-col-2" />
            </div>
            {news.loading && !news.items.length ? <p className="py-6 text-[13px] text-[#0B2D59]/50">Nachrichten werden geladen …</p> : null}
            {!news.loading && !news.items.length ? <p className="py-6 text-[13px] text-[#0B2D59]/60" data-testid="crypto-news-empty">Aktuell sind keine Krypto-Nachrichten verfügbar.</p> : null}
            <p className="mt-4 text-[11px] leading-relaxed text-[#0B2D59]/50" data-testid="crypto-news-note">
              Eigene redaktionelle Zusammenfassungen auf Basis der genannten Originalquellen, Prüfung auf neue Meldungen alle 15 Minuten. Bilder: Symbolbilder.
            </p>
          </div>
          <aside className="min-w-0 space-y-8 md:col-span-2 xl:col-span-1 xl:border-l xl:border-[#0B2D59]/10 xl:pl-8" data-testid="crypto-market">
            <CryptoCharts />
            <CryptoTable />
            <p className="text-[11px] leading-relaxed text-[#0B2D59]/55" data-testid="crypto-risk-notice">
              Kryptowährungen unterliegen erheblichen Kursschwankungen. Investitionen können bis zum vollständigen Verlust des eingesetzten Kapitals führen. Die dargestellten Informationen dienen ausschließlich der allgemeinen Information und stellen keine individuelle Anlageempfehlung dar.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
