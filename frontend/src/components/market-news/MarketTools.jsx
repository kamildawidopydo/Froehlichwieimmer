import React from 'react';

// Registry für künftige Finanztools (z. B. DAX-, S&P-500-, Gold-, EUR/USD-Widgets).
// Eintrag: { id: 'dax', Component: DaxTicker } — wird automatisch neben den Nachrichten gerendert.
export const MARKET_TOOLS = [];

export const MarketToolsSlot = () => {
  if (!MARKET_TOOLS.length) return null;
  return (
    <div data-testid="market-tools-slot" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {MARKET_TOOLS.map(({ id, Component }) => (
        <Component key={id} />
      ))}
    </div>
  );
};
