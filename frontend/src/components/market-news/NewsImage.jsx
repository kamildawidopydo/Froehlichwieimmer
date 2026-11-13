import React, { useState } from 'react';
import { Landmark } from 'lucide-react';

export const NewsImage = ({ src, alt, className = '', eager = false, source, srcSet, sizes }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-bank-bg via-bank-surface to-bank-mint ${className}`}
        aria-hidden="true"
      >
        <Landmark className="h-8 w-8 text-bank-petrol/70" strokeWidth={1.5} />
        {source && (
          <span className="px-3 text-center text-xs font-semibold uppercase tracking-[0.14em] text-bank-text-muted">
            {source}
          </span>
        )}
      </div>
    );
  }
  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchpriority={eager ? 'high' : 'auto'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
};
