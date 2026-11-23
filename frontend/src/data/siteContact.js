/** Single source for HX Capital GmbH contact blocks (Kontaktseite, Spezial-AIF CTA, etc.). */

/** Zentrale Domain- und Kontakt-Konfiguration — Änderungen hier greifen projektweit. */
export const SITE_URL = 'https://essenceinvest.com/';
export const SITE_DOMAIN = 'essenceinvest.com';
export const CUSTOMER_SERVICE_EMAIL = 'kundenservice@essenceinvest.com';

const NBSP = '\u00A0';

/** Group national digits (without +49) for readable display, e.g. 74568549983 → 74 568 549 983 */
function formatNationalGroups(nationalDigits, groups) {
  let i = 0;
  return groups
    .map((len) => nationalDigits.slice(i, (i += len)))
    .filter(Boolean)
    .join(NBSP);
}

/** E.164 → +49 with rhythmic spacing (display only; tel: link stays compact). */
export function formatGermanPhoneDisplay(tel, nationalGroups) {
  const digits = String(tel).replace(/\D/g, '');
  if (!digits.startsWith('49')) return String(tel);
  const national = digits.slice(2);
  return `+49${NBSP}${formatNationalGroups(national, nationalGroups)}`;
}

// Zentrale der HX Capital GmbH (Hamburg) — projektweit verwendet.
const PRIMARY_PHONE_TEL = '+494033460733';
const PRIMARY_PHONE_DISPLAY = '040 3346 0733';

const siteContact = {
  email: CUSTOMER_SERVICE_EMAIL,
  /** Primary Kundenservice line — site-wide, emails, PDFs, support. */
  phoneTel: PRIMARY_PHONE_TEL,
  phoneDisplay: PRIMARY_PHONE_DISPLAY,
  phoneLabel: 'Kundenservice',
  phoneSecondaryTel: PRIMARY_PHONE_TEL,
  phoneSecondaryDisplay: PRIMARY_PHONE_DISPLAY,
  companyName: 'HX Capital GmbH',
  street: 'Neuer Wall 54',
  postalCity: '20354 Hamburg',
  /** Kundenbetreuung (Impressum) — same as Hauptsitz. */
  customerServiceStreet: 'Neuer Wall 54',
  customerServicePostalCity: '20354 Hamburg',
  /** Same postal line as legacy Contact copy (includes · DE). */
  postalCityDe: '20354 Hamburg · DE',
  businessHoursLine: 'Mo–Fr · 09:00 – 18:00',
  /** Öffentliche Marketing-Domain / Website. */
  websiteUrl: SITE_URL,
  websiteDomain: SITE_DOMAIN,
};

export default siteContact;
export { siteContact };
