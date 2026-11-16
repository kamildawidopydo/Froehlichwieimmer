import { cn } from '@/lib/utils';
import { W } from './welcomeTheme';

export function CookieCategory({ id, title, badge, description, checked, onChange, locked }) {
  return (
    <div
      className="flex items-start gap-4 rounded-xl border bg-white/75 p-4 sm:p-5"
      style={{ borderColor: checked ? `${W.gold}99` : W.line }}
      data-testid={`cookie-category-${id}`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-[15px] font-semibold" style={{ color: W.text }}>
            {title}
          </h4>
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{ backgroundColor: `${W.gold}1f`, color: '#8a6f3a' }}
          >
            {badge}
          </span>
        </div>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#172B4D]/65">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={locked}
        onClick={() => onChange?.(!checked)}
        className={cn(
          'relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#C6A76A]/25',
          locked && 'cursor-not-allowed opacity-70',
        )}
        style={{ backgroundColor: checked ? W.gold : '#D5D9E0' }}
        data-testid={`cookie-toggle-${id}`}
      >
        <span
          aria-hidden
          className={cn(
            'absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 motion-reduce:transition-none',
            checked && 'translate-x-5',
          )}
        />
      </button>
    </div>
  );
}
