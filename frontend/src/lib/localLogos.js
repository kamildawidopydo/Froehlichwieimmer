import { normalizeStockSymbolForLogo } from '@/lib/logoShared';

const LOCAL_LOGO_SYMBOLS = new Set([
  'SAP', 'SIE', 'ALV', 'DBK', 'IFX', 'RHM', 'DTE', 'MUV2', 'BAS', 'MBG', 'BMW', 'VOW3',
  'EOAN', 'RWE', 'HEN3', 'BEI', 'ENR', 'DHL', 'VNA', 'CBK', 'ADS',
  'NVDA', 'AAPL', 'MSFT', 'GOOGL', 'AMZN',
]);

export function getLocalLogoUrl(symbol) {
  const key = normalizeStockSymbolForLogo(symbol);
  return LOCAL_LOGO_SYMBOLS.has(key) ? `/logos/${key.toLowerCase()}.svg` : null;
}
