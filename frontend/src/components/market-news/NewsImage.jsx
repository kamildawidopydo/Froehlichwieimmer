import React, { useState } from 'react';
import { Newspaper } from 'lucide-react';

export const NewsImage = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-bank-bg to-bank-mint ${className}`}
        aria-hidden="true"
      >
        <Newspaper className="h-10 w-10 text-bank-petrol/60" strokeWidth={1.5} />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
};
