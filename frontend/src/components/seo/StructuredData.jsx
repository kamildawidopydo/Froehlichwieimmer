/**
 * Session 94 · Site-weite Organization-JSON-LD (schema.org).
 * Wird im App-Root via <StructuredData /> einmal gemountet und via Helmet in
 * den <head> injiziert. React verwaltet die Nodes → kein removeChild-Konflikt
 * mit statischen index.html-Scripts.
 *
 * Zweck: eindeutige Google-Zuordnung essenceinvest.com ↔
 * HX Capital GmbH (Anbieterkennung, Adresse, Logo).
 */
import React from 'react';
import { Helmet } from 'react-helmet-async';

const ORGANIZATION = {
  '@context': 'https://schema.org',
  '@type': 'FinancialService',
  '@id': 'https://essenceinvest.com/#organization',
  name: 'HX Capital GmbH',
  legalName: 'HX Capital GmbH',
  url: 'https://essenceinvest.com/',
  logo: 'https://essenceinvest.com/assets/logo/hx-capital-logo.png?v=1',
  image: 'https://essenceinvest.com/assets/logo/hx-capital-logo.png?v=1',
  email: 'kundenservice@essenceinvest.com',
  telephone: '+494033460733',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Neuer Wall 54',
    postalCode: '20354',
    addressLocality: 'Hamburg',
    addressCountry: 'DE',
  },
  identifier: [
    { '@type': 'PropertyValue', propertyID: 'Registergericht', value: 'Amtsgericht Hamburg' },
    { '@type': 'PropertyValue', propertyID: 'WZ-Code', value: '66.30.0' },
  ],
  employee: { '@type': 'Person', name: 'Benjamin Tanaphop Goj', jobTitle: 'Geschäftsführer' },
  areaServed: 'DE',
  sameAs: ['https://essenceinvest.com/legal/impressum'],
};

const WEBSITE = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': 'https://essenceinvest.com/#website',
  url: 'https://essenceinvest.com/',
  name: 'HX Capital GmbH',
  publisher: { '@id': 'https://essenceinvest.com/#organization' },
  inLanguage: 'de-DE',
};

const StructuredData = () => (
  <Helmet>
    <script type="application/ld+json">{JSON.stringify(ORGANIZATION)}</script>
    <script type="application/ld+json">{JSON.stringify(WEBSITE)}</script>
  </Helmet>
);

export default StructuredData;
