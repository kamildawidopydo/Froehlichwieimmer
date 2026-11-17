import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RESIDENCE_COUNTRIES } from '@/lib/visitorGate';
import { W } from './welcomeTheme';

const CodeBadge = ({ code }) => (
  <span
    className="flex h-7 w-9 shrink-0 items-center justify-center rounded-md border text-[10px] font-semibold tracking-[0.12em]"
    style={{ borderColor: `${W.gold}66`, color: W.navy, backgroundColor: `${W.gold}14` }}
  >
    {code === 'OTHER' ? '··' : code}
  </span>
);

export function CountryPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const current = RESIDENCE_COUNTRIES.find((c) => c.value === value);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-14 w-full items-center gap-3 rounded-xl border bg-[#FFFFFF] px-3.5 text-left text-[15px] transition-[border-color,box-shadow] duration-200 hover:border-[#1688C7] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1688C7]/20"
        style={{ borderColor: open ? W.gold : W.line, color: W.text }}
        data-testid="visitor-residence"
      >
        <CodeBadge code={current?.value} />
        <span className="flex-1 truncate">{current?.label}</span>
        <ChevronDown className={cn('h-4 w-4 opacity-50 transition-transform', open && 'rotate-180')} strokeWidth={1.75} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="absolute left-0 right-0 z-20 mt-2 max-h-64 overflow-y-auto rounded-xl border bg-white p-1.5 shadow-[0_24px_48px_-20px_rgba(11,31,58,0.35)]"
            style={{ borderColor: W.line }}
            data-testid="visitor-residence-list"
          >
            {RESIDENCE_COUNTRIES.map((c) => (
              <li key={c.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={c.value === value}
                  onClick={() => {
                    onChange(c.value);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-[14px] transition-colors hover:bg-[#EAF7FF]"
                  style={{ color: W.text }}
                  data-testid={`visitor-residence-option-${c.value}`}
                >
                  <CodeBadge code={c.value} />
                  <span className="flex-1">{c.label}</span>
                  {c.value === value && <Check className="h-4 w-4" style={{ color: W.gold }} strokeWidth={2.25} />}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
