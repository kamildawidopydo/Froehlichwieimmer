import React from 'react';
import { cn } from '@/lib/utils';

/** Schlanker Laptop-Rahmen (16:10) mit dezenter Perspektive und weichem Schatten. */
const LaptopMockup = ({ children, className }) => (
  <div className={cn('relative w-full', className)} style={{ perspective: '1600px' }} data-testid="platform-laptop-mockup">
    <div className="relative lg:[transform:rotateY(-4deg)_rotateX(2deg)] lg:[transform-style:preserve-3d]">
      <div className="relative rounded-t-[14px] bg-gradient-to-b from-[#1b2028] to-[#0b0e13] p-[7px] pb-[9px] shadow-[0_30px_60px_-24px_rgba(15,45,86,0.45),0_12px_28px_-14px_rgba(0,0,0,0.35)] ring-1 ring-black/40 sm:p-[9px] sm:pb-[11px]">
        <span aria-hidden className="absolute left-1/2 top-[3px] h-[4px] w-[4px] -translate-x-1/2 rounded-full bg-[#2a3340]" />
        <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] bg-bank-bg">
          <div className="absolute inset-0">{children}</div>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 z-10"
            style={{ background: 'linear-gradient(115deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.04) 12%, transparent 28%)' }}
          />
        </div>
      </div>
      <div className="relative mx-[-4%] h-[10px] rounded-b-[12px] bg-gradient-to-b from-[#e3e7ee] via-[#c9d0da] to-[#9aa3b2] shadow-[0_18px_30px_-12px_rgba(15,45,86,0.45)] sm:h-[14px]">
        <span aria-hidden className="absolute left-1/2 top-0 h-[4px] w-[14%] -translate-x-1/2 rounded-b-[6px] bg-[#aab2bf]" />
      </div>
    </div>
  </div>
);

export default LaptopMockup;
