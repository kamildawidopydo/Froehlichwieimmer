import { BRAND_LOGO_PNG_SRC } from '@/lib/brand';
import { W } from './welcomeTheme';

const BG = { background: `linear-gradient(165deg, ${W.warm} 0%, ${W.sky} 100%)` };

const Waves = () => (
  <svg
    aria-hidden
    className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] w-full"
    viewBox="0 0 400 200"
    preserveAspectRatio="none"
  >
    <path d="M0 120 C 90 80, 170 160, 260 118 S 360 70, 400 96 L 400 200 L 0 200 Z" fill="#FFFFFF" fillOpacity="0.45" />
    <path d="M0 150 C 100 115, 190 190, 290 150 S 370 120, 400 135 L 400 200 L 0 200 Z" fill="#BFE5FB" fillOpacity="0.45" />
    <path d="M0 178 C 110 150, 210 205, 300 178 S 375 160, 400 168 L 400 200 L 0 200 Z" fill="#FFFFFF" fillOpacity="0.6" />
  </svg>
);

const Logo = ({ className }) => (
  <img
    src={BRAND_LOGO_PNG_SRC}
    alt="HX.FM – HX Fondsmanagement"
    className={`w-auto self-start object-contain object-left opacity-90 ${className}`}
    data-testid="welcome-brand-logo"
  />
);

const Zukunft = () => <span style={{ color: W.orange }}>Zukunft.</span>;

export function WelcomeBrandPanel() {
  return (
    <aside
      className="relative hidden overflow-hidden px-10 py-11 lg:flex lg:flex-col lg:px-12 lg:py-14"
      style={{ ...BG, color: W.text }}
      data-testid="welcome-brand-panel"
    >
      <Waves />
      <Logo className="relative h-8" />
      <div className="relative mt-16">
        <span aria-hidden className="block h-[2px] w-12 rounded-full" style={{ backgroundColor: W.gold }} />
        <h2 className="mt-7 font-display text-[2.15rem] font-light leading-[1.12] tracking-[-0.015em] xl:text-[2.4rem]">
          Willkommen in Ihrer finanziellen <Zukunft />
        </h2>
        <p className="mt-6 max-w-[30ch] text-[15px] leading-relaxed" style={{ color: `${W.text}b3` }}>
          Individuelle Vermögensberatung beginnt mit dem Verständnis Ihrer persönlichen Bedürfnisse.
        </p>
      </div>
      <p className="relative mt-auto pt-12 text-[10px] font-semibold uppercase tracking-[0.32em]" style={{ color: W.gold }}>
        Vermögensberatung
      </p>
    </aside>
  );
}

export function WelcomeBrandMobile() {
  return (
    <div
      className="relative shrink-0 overflow-hidden px-5 pb-7 pt-6 sm:px-8 lg:hidden"
      style={{ ...BG, color: W.text }}
      data-testid="welcome-brand-mobile"
    >
      <Waves />
      <Logo className="relative h-7" />
      <p className="relative mt-4 font-display text-[1.35rem] font-light leading-tight">
        Willkommen in Ihrer finanziellen <Zukunft />
      </p>
    </div>
  );
}
