import React from 'react';
import { motion } from 'framer-motion';

export const Eyebrow = ({ children }) => (
  <p className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#0B2D59]">
    <span aria-hidden className="h-[2px] w-8 rounded-full bg-[#FF6500]" />{children}
  </p>
);

export const SectionHead = ({ eyebrow, id, children }) => (
  <header className="mx-auto max-w-3xl text-center">
    <Eyebrow>{eyebrow}</Eyebrow>
    <h2 id={id} className="mt-4 font-display text-[2rem] leading-tight text-[#0B2D59] sm:text-[2.5rem]">{children}</h2>
  </header>
);

export const Reveal = ({ children, className, delay = 0 }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y: 18 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-60px' }}
    transition={{ duration: 0.5, delay, ease: 'easeOut' }}
  >
    {children}
  </motion.div>
);
