export const MARKET_NEWS_CATEGORIES = [
  { slug: 'alle', label: 'Alle Nachrichten' },
  { slug: 'boerse', label: 'Börse' },
  { slug: 'wirtschaft', label: 'Wirtschaft' },
  { slug: 'unternehmen', label: 'Unternehmen' },
  { slug: 'zinsen', label: 'Zinsen' },
  { slug: 'immobilien', label: 'Immobilien' },
  { slug: 'rohstoffe', label: 'Rohstoffe' },
  { slug: 'etfs', label: 'ETFs & Fonds' },
  { slug: 'anleihen', label: 'Anleihen' },
  { slug: 'inflation', label: 'Inflation' },
  { slug: 'krypto', label: 'Kryptowährungen' },
];

export const categoryLabel = (slug) =>
  MARKET_NEWS_CATEGORIES.find((c) => c.slug === slug)?.label || 'Nachrichten';

const dtf = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin',
});

export const formatNewsTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins >= 0 && mins < 60) return `vor ${Math.max(mins, 1)} Min.`;
  return `${dtf.format(d)} Uhr`;
};
