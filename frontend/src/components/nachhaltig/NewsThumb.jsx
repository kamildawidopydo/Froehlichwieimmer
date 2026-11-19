import React from 'react';
import { getApiBase } from '@/lib/apiBase';

const TOPIC_IMG = { aktien: 'etf', energie: 'energie', rohstoffe: 'rohstoffe', technologie: 'technologie', recycling: 'recycling', wasser: 'wasser', batterien: 'emobilitaet' };

export const fmtNewsDate = (iso) => new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: 'long', year: 'numeric' });

export function NewsThumb({ n, className = '' }) {
  const src = n.image ? `${getApiBase()}${n.image}` : `/images/nachhaltig/${TOPIC_IMG[n.topic]}.webp`;
  return (
    <span className={`relative block overflow-hidden rounded-xl bg-[#DCEAF5] ${className}`}>
      <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" data-testid={n.image ? 'news-thumb-ai' : 'news-thumb-fallback'} />
      <span className="absolute bottom-1 left-1 rounded bg-[#0B2D59]/70 px-1.5 py-[1px] text-[9px] font-medium text-[#FFFFFF]">
        {n.image ? 'Symbolbild / KI-generiert' : 'Symbolbild'}
      </span>
    </span>
  );
}
