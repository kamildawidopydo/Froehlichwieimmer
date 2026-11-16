import { BRAND_LOGO_PNG_SRC } from '@/lib/brand';
import { W } from './welcomeTheme';

const Lines = () => (
  <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
    <defs>
      <linearGradient id="wg-fade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={W.gold} stopOpacity="0" />
        <stop offset="0.5" stopColor={W.gold} stopOpacity="0.35" />
        <stop offset="1" stopColor={W.gold} stopOpacity="0" />
      </linearGradient>
    </defs>
    <line x1="18%" y1="0" x2="18%" y2="100%" stroke="url(#wg-fade)" strokeWidth="1" />
    <line x1="0" y1="78%" x2="100%" y2="62%" stroke={W.gold} strokeOpacity="0.12" strokeWidth="1" />
    <circle cx="105%" cy="8%" r="38%" fill="none" stroke={W.gold} strokeOpacity="0.14" strokeWidth="1" />
    <circle cx="105%" cy="8%" r="26%" fill="none" stroke={W.gold} strokeOpacity="0.09" strokeWidth="1" />
  </svg>
);

const Logo = ({ className }) => (
  <img
    src={BRAND_LOGO_PNG_SRC}
    alt="Fröhlich Vermögensberatung"
    className={`w-auto self-start object-contain object-left brightness-0 invert ${className}`}
    data-testid="welcome-brand-logo"
  />
);

export function WelcomeBrandPanel() {
  return (
    <aside
      className="relative hidden overflow-hidden px-10 py-11 text-white lg:flex lg:flex-col lg:px-12 lg:py-14"
      style={{ backgroundColor: W.navy }}
      data-testid="welcome-brand-panel"
    >
      <Lines />
      <Logo className="relative h-14" />
      <div className="relative mt-auto">
        <span aria-hidden className="block h-px w-12" style={{ backgroundColor: W.gold }} />
        <h2 className="mt-7 font-display text-[2.15rem] font-light leading-[1.12] tracking-[-0.015em] xl:text-[2.4rem]">
          Willkommen in Ihrer finanziellen{' '}
          <em className="not-italic" style={{ color: W.gold }}>
            Zukunft.
          </em>
        </h2>
        <p className="mt-6 max-w-[30ch] text-[15px] leading-relaxed text-white/65">
          Individuelle Vermögensberatung beginnt mit dem Verständnis Ihrer persönlichen Bedürfnisse.
        </p>
      </div>
      <p className="relative mt-12 text-[10px] font-semibold uppercase tracking-[0.32em]" style={{ color: W.gold }}>
        Vermögensberatung
      </p>
    </aside>
  );
}

export function WelcomeBrandMobile() {
  return (
    <div
      className="relative shrink-0 overflow-hidden px-5 pb-5 pt-6 text-white sm:px-8 lg:hidden"
      style={{ backgroundColor: W.navy }}
      data-testid="welcome-brand-mobile"
    >
      <Lines />
      <Logo className="relative h-10" />
      <p className="relative mt-4 font-display text-[1.35rem] font-light leading-tight">
        Willkommen in Ihrer finanziellen <span style={{ color: W.gold }}>Zukunft.</span>
      </p>
    </div>
  );
}
