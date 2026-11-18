import React, { useState } from 'react';
import { Building2 } from 'lucide-react';
import { getLocalLogoUrl } from '@/lib/localLogos';

export default function CompanyLogo({ symbol, name, size = 'md' }) {
  const [failed, setFailed] = useState(false);
  const src = getLocalLogoUrl(symbol);
  if (size === 'sm') {
    if (!src || failed) {
      return <Building2 aria-hidden className="h-6 w-6 shrink-0 p-0.5 text-[#0B2D59]/60" strokeWidth={1.6} data-testid={`company-logo-fallback-${symbol}`} />;
    }
    return (
      <img src={src} alt={`Logo ${name || symbol}`} width={24} height={24} onError={() => setFailed(true)} className="h-6 w-6 shrink-0 object-contain" data-testid={`company-logo-${symbol}`} />
    );
  }
  if (!src || failed) {
    return (
      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCEAF5] bg-[#EFF9FF] text-[#0B2D59]" data-testid={`company-logo-fallback-${symbol}`}>
        <Building2 className="h-[18px] w-[18px]" strokeWidth={1.6} />
      </span>
    );
  }
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCEAF5] bg-[#FFFFFF] shadow-[0_2px_6px_-3px_rgba(11,45,89,0.25)]">
      <img
        src={src}
        alt={`Logo ${name || symbol}`}
        width={28}
        height={28}
        onError={() => setFailed(true)}
        className="h-7 w-7 object-contain"
        data-testid={`company-logo-${symbol}`}
      />
    </span>
  );
}
