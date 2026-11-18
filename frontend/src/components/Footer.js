import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import AwardsSection from '@/components/home/AwardsSection';
import {
  ArrowRight,
  BookOpen,
  CandlestickChart,
  GitCompareArrows,
  Landmark,
  Banknote,
  PieChart,
  ShieldCheck,
  Newspaper,
} from 'lucide-react';
import { siteContact } from '@/data/siteContact';
import { cn } from '@/lib/utils';
import { SAVINGS_PRODUCT_GUIDES, SAVINGS_PRODUCT_SLUGS } from '@/data/savingsProductGuides';
import siteCopy from '@/data/siteCopy';
import SocialFooterIcons from '@/components/social/SocialFooterIcons';
import FooterTrustBadges from '@/components/footer/FooterTrustBadges';
import FooterBenefitsBand from '@/components/footer/FooterBenefitsBand';
import BrandLogo from '@/components/BrandLogo';
import { openCookieSettings } from '@/lib/visitorGate';

const { footer: footerCopy, footerNav } = siteCopy;

const footerLink =
  'inline-flex cursor-pointer items-center gap-2.5 text-[13px] text-bank-text-strong transition-colors duration-200 hover:text-bank-primary-strong';

const productIcons = {
  '/comparison': GitCompareArrows,
  '/partner-banks': Landmark,
  '/kredit': Banknote,
  '/handeln': CandlestickChart,
  '/spezial-aif': PieChart,
  '/fonds-grundlagen': BookOpen,
};

const productNav = footerNav.products.map((item) => ({
  ...item,
  Icon: productIcons[item.to],
}));

const savingsNav = SAVINGS_PRODUCT_SLUGS.map((slug) => ({
  to: `/produkte/${slug}`,
  label: SAVINGS_PRODUCT_GUIDES[slug].title,
}));

const colHead =
  'mb-5 text-[10px] font-semibold uppercase tracking-[0.24em] text-bank-primary-strong';

const ContactItem = ({ icon, title, children, testId }) => (
  <div className="group/contact flex min-w-0 items-start gap-4 lg:border-l lg:border-bank-ink/10 lg:px-8 lg:first:border-l-0 lg:first:pl-0 xl:first:border-l xl:first:pl-8" data-testid={testId}>
    <img
      src={`/icons/contact/${icon}.webp`}
      alt=""
      aria-hidden
      width={48}
      height={48}
      className="h-12 w-12 shrink-0 object-contain transition-[transform,filter] duration-[250ms] ease-out motion-safe:[@media(hover:hover)]:group-hover/contact:-translate-y-[3px] [@media(hover:hover)]:group-hover/contact:drop-shadow-[0_6px_14px_rgba(255,101,0,0.45)]"
      data-testid={`${testId}-icon`}
    />
    <div className="min-w-0">
      <p className="text-[15px] font-semibold text-bank-ink">{title}</p>
      <div className="mt-1 space-y-0.5 text-[13.5px] leading-snug text-bank-text-muted">{children}</div>
    </div>
  </div>
);

const FooterContactBand = () => (
  <div className="grid gap-10 border-b border-bank-ink/10 pb-12 xl:grid-cols-[15rem_minmax(0,1fr)] xl:items-start xl:gap-y-8 xl:gap-x-0">
    <div className="xl:pr-8">
      <Link to="/" className="inline-block max-w-full" data-testid="footer-logo">
        <BrandLogo imgClassName="h-11 w-auto max-w-[min(100%,20rem)] object-contain object-left sm:h-12" />
      </Link>
      <p className="mt-5 max-w-xs text-[15px] font-medium leading-snug text-bank-ink">
        {footerCopy.sloganMain} <span className="text-bank-primary-strong">{footerCopy.sloganAccent}</span>
      </p>
      <SocialFooterIcons className="mt-5" />
    </div>

    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[repeat(3,minmax(0,1fr))] lg:gap-0 xl:col-start-2 xl:row-start-1" data-testid="footer-contact-grid">
    <ContactItem icon="phone" title="Telefon" testId="footer-contact-phone">
      <a href={`tel:${siteContact.phoneTel}`} className="block font-medium tabular-nums text-bank-ink transition-colors hover:text-bank-primary-strong">
        {siteContact.phoneDisplay}
      </a>
      <p>{siteContact.businessHoursLine}</p>
    </ContactItem>

    <ContactItem icon="mail" title="E-Mail" testId="footer-contact-email">
      <a href={`mailto:${siteContact.email}`} className="block font-medium text-bank-ink [overflow-wrap:anywhere] transition-colors hover:text-bank-primary-strong">
        {siteContact.email.split('@')[0]}@<wbr />{siteContact.email.split('@')[1]}
      </a>
    </ContactItem>

    <ContactItem icon="calendar" title="Beratungstermin" testId="footer-contact-appointment">
      <p>Online oder in der Filiale</p>
      <Link
        to="/contact"
        className="group mt-3 inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-bank-ink px-5 text-[14px] font-medium text-white shadow-[0_8px_20px_-10px_rgba(15,35,65,0.6)] transition-[background-color,box-shadow] duration-200 hover:bg-bank-ink/90 hover:shadow-[0_12px_26px_-10px_rgba(15,35,65,0.7)]"
        data-testid="footer-contact-cta"
      >
        Kontakt aufnehmen
        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.8} aria-hidden />
      </Link>
    </ContactItem>
    </div>

    <div className="flex flex-col items-center justify-center gap-5 border-t border-bank-ink/10 pt-10 sm:flex-row sm:flex-wrap sm:gap-x-8 xl:col-span-2 xl:mt-4" data-testid="footer-trust-area">
      <FooterTrustBadges className="justify-center" />
      <span aria-hidden className="hidden h-12 w-px bg-bank-ink/15 lg:block" />
      <div className="inline-flex w-fit max-w-full items-center gap-2.5 rounded-full bg-white/70 px-4 py-2 shadow-[0_4px_14px_rgba(15,35,65,0.06)]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-bank-primary" strokeWidth={1.5} />
        <span className="min-w-0 text-center text-[10.5px] font-medium uppercase tracking-[0.16em] text-bank-primary-strong">
          {footerCopy.securityBadge}
        </span>
      </div>
    </div>
  </div>
);

const Footer = () => {
  const year = new Date().getFullYear();
  const { pathname } = useLocation();

  return (
    <footer id="footer" data-hide-sticky-cta className="relative isolate">
      <FooterBenefitsBand />
      {pathname === '/' ? <AwardsSection /> : null}

      <div className="relative isolate overflow-hidden bg-[linear-gradient(180deg,#F3F9FD_0%,#E6F2FA_55%,#DCEDF8_100%)] text-bank-text" data-testid="footer-main">
        <img
          src="/assets/footer/deco/footer-leaves.webp"
          alt=""
          aria-hidden
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute -right-16 -top-10 -z-10 w-[min(70vw,560px)] select-none opacity-70 blur-[1.5px]"
        />

        <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 lg:px-12 lg:py-16">
          <FooterContactBand />

          {/* Link grid */}
          <div className="grid gap-10 py-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-3">
              <p className={colHead}>Produkte</p>
              <ul className="space-y-3">
                {productNav.map(({ to, label, Icon }) => (
                  <li key={to}>
                    <Link to={to} className={footerLink}>
                      {Icon && (
                        <Icon
                          className="h-4 w-4 shrink-0 text-bank-primary/80"
                          strokeWidth={1.5}
                          aria-hidden
                        />
                      )}
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-2">
              <p className={colHead}>Sparen</p>
              <ul className="space-y-3">
                {savingsNav.map(({ to, label }) => (
                  <li key={to}>
                    <Link to={to} className={footerLink}>
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3">
              <p className={colHead}>Unternehmen</p>
              <ul className="space-y-3">
                {footerNav.company.map((item) => (
                  <li key={item.to}>
                    {item.accent ? (
                      <Link
                        to={item.to}
                        className="group flex cursor-pointer flex-col gap-0.5 transition-colors hover:opacity-95"
                      >
                        <span className="text-[14px] font-medium text-bank-text">{item.label}</span>
                        {item.desc && (
                          <span className="text-[12px] text-bank-text-muted">{item.desc}</span>
                        )}
                      </Link>
                    ) : item.to === '/news' ? (
                      <Link to={item.to} className={footerLink}>
                        <Newspaper
                          className="h-4 w-4 shrink-0 text-bank-primary/80"
                          strokeWidth={1.5}
                          aria-hidden
                        />
                        {item.label}
                      </Link>
                    ) : (
                      <Link to={item.to} className={footerLink}>
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-2">
              <p className={colHead}>Rechtliches</p>
              <ul className="space-y-3">
                {footerNav.legal.map(({ to, label }) => (
                  <li key={to}>
                    <Link to={to} className={footerLink}>
                      {label}
                    </Link>
                  </li>
                ))}
                <li>
                  <button type="button" onClick={openCookieSettings} className={footerLink}>
                    Cookie-Einstellungen
                  </button>
                </li>
              </ul>
            </div>

            <div className="min-w-0 lg:col-span-2">
              <h3
                className={cn(
                  'mb-4 w-fit border-b border-bank-border pb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-bank-primary-strong',
                )}
              >
                {footerCopy.regulatedHeading}
              </h3>
              <Link
                to="/sicherheit-regulierung"
                className={footerLink}
                title="Sicherheit & Regulierung"
              >
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-bank-primary/80"
                  strokeWidth={1.5}
                  aria-hidden
                />
                Sicherheit & Regulierung
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-bank-border bg-white text-bank-text-muted">
        <div className="mx-auto max-w-[1440px] px-5 py-4 sm:px-8 lg:px-12">
          <p className="text-center text-[12px] text-bank-text-soft" data-testid="footer-operator-line">
            EssenceInvest ist ein Angebot der{' '}
            <Link
              to="/legal/impressum"
              className="text-bank-text-strong underline-offset-2 hover:text-bank-primary-strong hover:underline"
            >
              Fröhlich Vermögensberatung GmbH
            </Link>
            {' '}· Bösgrunder Weg 62, 55543 Bad Kreuznach · Amtsgericht Bad Kreuznach HRB 23436.
          </p>
          <p className="mt-2 text-center text-[12px] text-bank-text-soft">
            {footerCopy.copyright(year)}
          </p>
          <p className="mx-auto mt-4 max-w-5xl text-center text-[11px] leading-relaxed text-bank-text-soft sm:mt-5 sm:text-[12px]">
            Gewisse Dienstleistungen und Produkte der Fröhlich Vermögensberatung GmbH sind Personen mit
            Wohnsitz in oder Staatsangehörigen von bestimmten Ländern nicht zugänglich. Der Website-Benutzer wird
            deshalb ersucht, die für diese Website geltenden{' '}
            <Link to="/legal/terms" className="text-bank-text-strong underline-offset-2 hover:text-bank-primary-strong hover:underline">
              Nutzungsbedingungen
            </Link>{' '}
            zu konsultieren und für Informationen über Produkte und Dienstleistungen in seinem Land Kontakt mit uns
            (
            <Link to="/contact" className="text-bank-text-strong underline-offset-2 hover:text-bank-primary-strong hover:underline">
              Kontakt
            </Link>
            ) aufzunehmen oder den{' '}
            <Link to="/newsletter" className="text-bank-text-strong underline-offset-2 hover:text-bank-primary-strong hover:underline" data-testid="footer-newsletter-link">
              wöchentlichen Finanznachrichten-Digest
            </Link>{' '}
            zu abonnieren. Überdies werden die Nutzer gebeten, sich bei Fragen zur Interpretation der
            Nutzungsbedingungen an ihren Rechts-/Steuerberater zu wenden.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
