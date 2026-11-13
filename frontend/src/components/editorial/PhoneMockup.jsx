import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const VIEW_W = 390;
const VIEW_H = 844;

/** Smartphone-Rahmen mit eingebetteter, echter mobiler Depot-Vorschau — wird erst geladen, wenn sichtbar. */
const PhoneMockup = ({ src, title, className }) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [scale, setScale] = useState(0.4);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible(true), { rootMargin: '200px' });
    io.observe(el);
    const ro = new ResizeObserver(() => el.clientWidth && setScale(el.clientWidth / VIEW_W));
    ro.observe(el);
    return () => { io.disconnect(); ro.disconnect(); };
  }, []);

  return (
    <div className={cn('rounded-[28px] bg-gradient-to-b from-[#1b2028] to-[#07090d] p-[6px] shadow-[0_26px_50px_-18px_rgba(15,45,86,0.55),0_10px_22px_-10px_rgba(0,0,0,0.45)] ring-1 ring-black/50', className)}
      data-testid="platform-phone-mockup">
      <div ref={ref} className="relative aspect-[390/844] overflow-hidden rounded-[22px] bg-bank-bg">
        <span aria-hidden className="absolute left-1/2 top-[6px] z-20 h-[14px] w-[30%] -translate-x-1/2 rounded-full bg-black" />
        {visible && (
          <iframe
            src={src}
            title={title}
            loading="lazy"
            tabIndex={-1}
            aria-hidden="true"
            scrolling="no"
            data-testid="platform-phone-iframe"
            className="pointer-events-none absolute left-0 top-0 border-0"
            style={{ width: VIEW_W, height: VIEW_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}
          />
        )}
      </div>
    </div>
  );
};

export default PhoneMockup;
