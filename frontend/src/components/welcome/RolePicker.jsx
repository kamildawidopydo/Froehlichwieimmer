import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { VISITOR_ROLES } from '@/lib/visitorGate';
import { W } from './welcomeTheme';

export function RolePicker({ value, onChange, invalid }) {
  const [query, setQuery] = useState('');
  const roles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? VISITOR_ROLES.filter((r) => r.label.toLowerCase().includes(q)) : VISITOR_ROLES;
  }, [query]);

  return (
    <div
      className={cn('rounded-xl border bg-[#FFFFFF] transition-colors', invalid && 'border-[rgb(var(--bank-error))]')}
      style={invalid ? undefined : { borderColor: W.line }}
    >
      <label className="flex items-center gap-2.5 border-b px-3.5" style={{ borderColor: W.line }}>
        <Search className="h-4 w-4 shrink-0 opacity-40" strokeWidth={1.75} aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rolle suchen …"
          aria-label="Besucherrolle suchen"
          className="h-12 w-full bg-transparent text-[14px] outline-none placeholder:text-[#0B2D59]/45"
          style={{ color: W.text }}
          data-testid="visitor-role-search"
        />
      </label>
      <div
        role="radiogroup"
        aria-label="Ihre Besucherrolle"
        className="grid max-h-[13.5rem] gap-2 overflow-y-auto p-2 sm:grid-cols-2"
        data-testid="visitor-role"
      >
        {roles.map((r) => {
          const active = r.value === value;
          return (
            <motion.button
              key={r.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(r.value)}
              whileTap={{ scale: 0.985 }}
              className={cn(
                'flex min-h-[48px] items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-[13.5px] leading-snug transition-[background-color,border-color,box-shadow] duration-200',
                active
                  ? 'border-[#1688C7] bg-[#EAF7FF] shadow-[inset_0_0_0_1px_#1688C7]'
                  : 'border-[#CDE6F6] bg-[#FFFFFF] hover:border-[#1688C7]/60 hover:bg-[#EAF7FF]',
              )}
              style={{ color: W.text }}
              data-testid={`visitor-role-option-${r.value}`}
            >
              <span
                aria-hidden
                className={cn(
                  'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors',
                  active ? 'border-[#1688C7] bg-[#1688C7] text-white' : 'border-[#0B2D59]/25',
                )}
              >
                {active && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span className="min-w-0">{r.label}</span>
            </motion.button>
          );
        })}
        {roles.length === 0 && (
          <p className="col-span-full px-2 py-4 text-center text-[13px] opacity-60">Keine passende Rolle gefunden.</p>
        )}
      </div>
    </div>
  );
}
