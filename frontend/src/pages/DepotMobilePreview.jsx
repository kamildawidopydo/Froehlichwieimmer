import React from 'react';
import PageMeta from '@/components/PageMeta';
import { DashboardShowcaseProviders } from '@/components/editorial/showcase/DashboardShowcaseProviders';
import { ShowcaseDashboardFrame } from '@/components/editorial/DashboardShowcase';

/** Nicht verlinkte, nicht indexierte Demo-Seite: mobile Depotansicht mit Beispielwerten (für das Smartphone auf der Startseite). */
export default function DepotMobilePreview() {
  return (
    <div className="pointer-events-none h-screen w-screen select-none overflow-hidden" data-testid="depot-mobile-preview" aria-hidden>
      <PageMeta title="Demoansicht" description="Demoansicht mit Beispielwerten" path="/vorschau/depot-mobil" noIndex />
      <DashboardShowcaseProviders>
        <ShowcaseDashboardFrame mobile />
      </DashboardShowcaseProviders>
    </div>
  );
}
