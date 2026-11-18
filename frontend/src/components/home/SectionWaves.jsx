import React from 'react';

export default function SectionWaves() {
  return (
    <>
      <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-24 w-full" viewBox="0 0 1440 96" preserveAspectRatio="none">
        <path d="M0 40 C 240 90, 480 0, 720 36 S 1200 84, 1440 30 L1440 0 L0 0 Z" fill="#DCEFFC" fillOpacity="0.7" />
      </svg>
      <svg aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full" viewBox="0 0 1440 96" preserveAspectRatio="none">
        <path d="M0 60 C 260 10, 520 96, 760 56 S 1220 16, 1440 64 L1440 96 L0 96 Z" fill="#DCEFFC" fillOpacity="0.7" />
        <polyline points="0,80 180,70 360,74 540,58 720,64 900,48 1080,54 1260,40 1440,46" fill="none" stroke="#0B2D59" strokeOpacity="0.06" strokeWidth="2" />
      </svg>
    </>
  );
}
