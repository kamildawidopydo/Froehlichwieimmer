import {
  BadgeCheck,
  Calendar,
  Coins,
  Gem,
  Landmark,
  Percent,
  Tag,
  TrendingDown,
  TrendingUp,
  User,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { LUCIDE_STROKE } from '@/lib/lucideStroke';

const BENEFITS = [
  {
    Icon: BadgeCheck,
    title: 'Attraktive Konditionen',
    description: 'Reduzierte Erwerbskosten und professionelle Betreuung beim Anleihenhandel.',
  },
  {
    Icon: Tag,
    title: 'Exklusive Abschläge',
    description: 'Erwerben Sie Anleihen zu Konditionen unter dem Marktpreis.',
    chip: 'bis 1,50 % günstiger',
  },
  {
    Icon: TrendingDown,
    title: 'Bessere Einstiegskonditionen',
    description: 'Je nach Emission zahlen Sie weniger Emissions- & Beratungsgebühren.',
    chip: '0,80 % Ersparnis',
  },
  {
    Icon: Landmark,
    title: 'Professioneller Zugang',
    description: 'Zugang zu attraktiven Privatplacements und exklusiven Emissionen.',
    chip: 'Exklusiv',
  },
  {
    Icon: Calendar,
    title: 'Planbare Erträge',
    description: 'Regelmäßige Zinszahlungen und klare Laufzeitstruktur.',
    chip: 'Planbar',
  },
  {
    Icon: User,
    title: 'Persönliche Betreuung',
    description: 'Individuelle Beratung durch unsere erfahrenen Spezialisten.',
    chip: 'Persönlich',
  },
];

const BlueIcon = ({ Icon, className }) => (
  <span
    aria-hidden
    className={cn(
      'flex shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] ring-1 ring-[#2563EB]/10',
      className,
    )}
  >
    <Icon className="h-[1.05rem] w-[1.05rem]" strokeWidth={LUCIDE_STROKE} />
  </span>
);

const BenefitItem = ({ Icon, title, description, chip }) => (
  <li className="group flex items-start gap-3 rounded-xl p-2 transition-colors duration-200 hover:bg-[#EFF6FF]/60">
    <BlueIcon Icon={Icon} className="h-9 w-9 transition-transform duration-200 group-hover:scale-105" />
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <p className="text-[13px] font-semibold leading-snug text-[#071D49]">{title}</p>
        {chip ? (
          <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#2563EB]">
            {chip}
          </span>
        ) : null}
      </div>
      <p className="mt-0.5 text-[12px] leading-relaxed text-slate-600">{description}</p>
    </div>
  </li>
);

/** Price advantage info box — light blue, no discount stickers. */
export const AnleihenPriceBox = ({ className }) => (
  <div
    data-testid="anleihen-price-box"
    className={cn('flex items-start gap-3 rounded-2xl border border-[#2563EB]/15 bg-[#EFF6FF] p-4', className)}
  >
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-[0_8px_18px_-10px_rgb(37_99_235/0.8)]">
      <Coins className="h-4 w-4" strokeWidth={LUCIDE_STROKE} aria-hidden />
    </span>
    <div className="min-w-0">
      <p className="text-[13px] font-semibold leading-snug text-[#071D49]">
        Preisvorteil vs. normaler Handel: <span className="text-[#2563EB]">bis zu 1,50&nbsp;% günstiger*</span>
      </p>
      <p className="mt-1 text-[11.5px] leading-relaxed text-slate-600">
        Gegenüber dem normalen Handel — abhängig von Emission und Konditionen.
      </p>
    </div>
  </div>
);

/** Sidebar — Ihre Vorteile bei Anleihen. */
export const AnleihenBenefitsSidebar = () => (
  <div className="flex min-h-0 flex-col gap-3" data-testid="anleihen-benefits">
    <div className="rounded-3xl border border-slate-200 bg-[#FFFFFF] p-4 shadow-[0_20px_50px_-34px_rgb(7_29_73/0.35)] sm:p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#071D49] text-white">
          <Percent className="h-4 w-4" strokeWidth={LUCIDE_STROKE} aria-hidden />
        </span>
        <p className="font-display text-[16px] font-semibold leading-tight tracking-tight text-[#071D49]">
          Ihre Vorteile bei Anleihen
        </p>
      </div>
      <ul className="mt-4 space-y-1 border-t border-slate-100 pt-3">
        {BENEFITS.map((b) => (
          <BenefitItem key={b.title} {...b} />
        ))}
      </ul>
    </div>
    <AnleihenPriceBox />
    <p className="px-1 text-[10.5px] leading-snug text-slate-500">
      * Beispielhafte Ersparnis je nach Anleihe und Konditionen.
    </p>
  </div>
);

/** Header info box — top right. */
export const AnleihenHeaderPromo = () => (
  <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#2563EB]/15 bg-[#EFF6FF] px-4 py-3">
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFFFFF] text-[#2563EB] ring-1 ring-[#2563EB]/15">
      <Percent className="h-4 w-4" strokeWidth={LUCIDE_STROKE} aria-hidden />
    </span>
    <div className="min-w-0">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">Preisvorteil</p>
      <p className="text-[13px] font-semibold leading-tight text-[#071D49]">
        Anleihen unter Marktpreis — bis zu 1,50&nbsp;% günstiger*
      </p>
    </div>
  </div>
);

/** Banner inside question card. */
export const AnleihenPremiumBanner = () => <AnleihenPriceBox className="mt-6" />;

/** Icons für Antwort-Optionen (Volumen-Frage). */
export const ANLEIHEN_VOLUME_ICONS = {
  lt10k: Coins,
  '10k50k': Coins,
  '50k100k': TrendingUp,
  gt100k: Gem,
};
