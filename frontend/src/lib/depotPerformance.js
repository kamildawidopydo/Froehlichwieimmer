// Zeitraum-Performance ohne Ein-/Auszahlungen (identisch zu backend services/portfolio_state.period_change).
export const snapshotRow = (s) => ({
  date: s.snapshot_date,
  total: Number(s.total_value || 0),
  flows: Number(s.net_flows_cum || 0),
});

export const periodChange = (first, last) => {
  if (!first || !last) return { absolute: 0, pct: null };
  const flow = Number(last.flows || 0) - Number(first.flows || 0);
  const absolute = last.total - first.total - flow;
  const denom = first.total + 0.5 * flow;
  return { absolute, pct: denom > 0 ? (absolute / denom) * 100 : null };
};

// Heute-Punkt mit Live-Gesamtwert und aktuellem Stand der externen Geldflüsse.
export const todayRow = (total, netFlowsNow, lastRow) => ({
  date: new Date().toISOString().slice(0, 10),
  total,
  flows: netFlowsNow != null ? Number(netFlowsNow) : Number(lastRow?.flows || 0),
});
