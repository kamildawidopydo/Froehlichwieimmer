import React from 'react';
import { Globe, Mail, MapPin, Phone } from 'lucide-react';
import { LegalInfoCard, LegalNotice, LegalSection } from '@/components/legal/LegalBlocks';

const L = ({ items }) => (
  <ul className="list-disc space-y-1.5 pl-5">{items.map((t) => <li key={t}>{t}</li>)}</ul>
);
const Defs = ({ items }) => (
  <dl className="space-y-3">
    {items.map(([t, d]) => (
      <div key={t}><dt className="font-medium text-bank-text">{t}</dt><dd className="mt-0.5">{d}</dd></div>
    ))}
  </dl>
);
const Sub = ({ children }) => <h3 className="pt-2 font-medium text-bank-text">{children}</h3>;

export const hxImpressumToc = [
  { id: 'anbieter', label: '1. Angaben § 5 DDG' },
  { id: 'vertretung', label: '2. Geschäftsführung' },
  { id: 'handelsregister', label: '3. Handelsregister' },
  { id: 'gegenstand', label: '4. Unternehmensgegenstand' },
  { id: 'aufsicht', label: '5. Aufsicht' },
  { id: 'berufsrecht', label: '6. Regulatorische Grundlagen' },
  { id: 'streitbeilegung', label: '7. Streitbeilegung' },
  { id: 'haftung-inhalte', label: '8. Haftung Inhalte' },
  { id: 'haftung-links', label: '9. Externe Links' },
  { id: 'urheberrecht', label: '10. Urheberrecht' },
  { id: 'kapitalanlagen', label: '11. Kapitalanlagen' },
  { id: 'produkte-zinsen', label: '12. Konditionen' },
  { id: 'einlagensicherung', label: '13. Risiken & Einlagensicherung' },
  { id: 'datenschutz', label: '14. Datenschutz' },
  { id: 'redaktion', label: '15. Redaktion § 18 MStV' },
  { id: 'aenderungen', label: '16. Aktualität' },
];

export const hxImpressumBody = (
  <div className="space-y-12" data-testid="impressum-hx">
    <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-start">
      <div className="space-y-3 text-[15px] leading-relaxed text-bank-text-muted">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-bank-gold">HX Capital GmbH · Stand: November 2026</p>
        <p className="font-medium text-bank-text">Unternehmensinformationen und rechtliche Hinweise</p>
        <p>Hier finden Sie die gesetzlich vorgeschriebenen Angaben zur HX Capital GmbH sowie ergänzende Informationen zu den rechtlichen Rahmenbedingungen unserer Geschäftstätigkeit.</p>
      </div>
      <LegalNotice variant="info" title="Transparenz schafft Vertrauen.">
        <p>Verantwortung, Transparenz und nachvollziehbare Informationen bilden wesentliche Grundlagen einer professionellen Zusammenarbeit.</p>
        <p className="mt-2">Die HX Capital GmbH legt Wert auf eine klare Darstellung ihrer Unternehmensstruktur und der rechtlichen Rahmenbedingungen ihrer Geschäftstätigkeit.</p>
        <p className="mt-2">Mit den nachfolgenden Informationen möchten wir Kunden, Interessenten und Geschäftspartnern einen übersichtlichen Zugang zu unseren Unternehmensangaben und rechtlichen Hinweisen ermöglichen.</p>
      </LegalNotice>
    </div>

    <div className="grid gap-10 lg:grid-cols-2">
      <LegalSection id="anbieter" badge="1." title="Angaben gemäß § 5 Digitale-Dienste-Gesetz (DDG)">
        <LegalInfoCard title="HX Capital GmbH">
          <ul className="mt-1 space-y-3">
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-bank-primary" aria-hidden="true" />
              <span>Neuer Wall 54<br />20354 Hamburg<br />Bundesrepublik Deutschland</span>
            </li>
            <li className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-bank-primary" aria-hidden="true" />
              <span><span className="text-bank-text">Zentrale: </span><a className="font-medium whitespace-nowrap" href="tel:+494033460733">040 3346 0733</a></span>
            </li>
            <li className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-bank-primary" aria-hidden="true" />
              <span>E-Mail: [Geschäftliche E-Mail-Adresse ergänzen]</span>
            </li>
            <li className="flex items-start gap-3">
              <Globe className="mt-0.5 h-4 w-4 shrink-0 text-bank-primary" aria-hidden="true" />
              <span>Website: [Unternehmenswebsite ergänzen]</span>
            </li>
          </ul>
        </LegalInfoCard>
        <p>Die Angaben erfolgen gemäß § 5 Abs. 1 DDG.</p>
        <p>Die HX Capital GmbH ist eine Gesellschaft mit beschränkter Haftung nach deutschem Recht.</p>
      </LegalSection>

      <LegalSection id="vertretung" badge="2." title="Geschäftsführung und gesetzliche Vertretung">
        <p>Die Gesellschaft wird gemäß § 35 GmbHG durch ihre Geschäftsführung vertreten.</p>
        <LegalInfoCard title="Benjamin Tanaphop Goj"><p>Geschäftsführer und V.i.S.d.P.</p></LegalInfoCard>
        <p>Die Geschäftsführung ist für die gesetzliche Vertretung der Gesellschaft im Rahmen der geltenden gesetzlichen Bestimmungen und gesellschaftsrechtlichen Regelungen verantwortlich.</p>
        <Sub>Rechtliche Grundlagen:</Sub>
        <L items={['§ 35 GmbHG – Vertretung der Gesellschaft', '§ 43 GmbHG – Sorgfaltspflicht und Verantwortlichkeit der Geschäftsführer', '§ 5 Abs. 1 Nr. 1 DDG – Angaben zum Vertretungsberechtigten']} />
      </LegalSection>
    </div>

    <LegalSection id="handelsregister" badge="3." title="Handelsregister und Unternehmensidentifikation">
      <Defs items={[['Firma', 'HX Capital GmbH'], ['Registergericht', 'Amtsgericht Hamburg'], ['Handelsregisternummer', 'HRB [bitte prüfen: 19354 oder 193545]'], ['Sitz', 'Hamburg'], ['Wirtschaftszweig', 'Fondsmanagement (WZ-Code 66.30.0)'], ['Rechtsgrundlage', '§ 5 Abs. 1 Nr. 4 DDG']]} />
    </LegalSection>

    <LegalSection id="gegenstand" badge="4." title="Unternehmensgegenstand und Geschäftstätigkeit">
      <p>Der im Handelsregister veröffentlichte Unternehmensgegenstand der HX Capital GmbH umfasst insbesondere die Verwaltung von Investmentvermögen im Sinne des § 17 KAGB in Form von Spezial-AIF gemäß § 1 Abs. 6 KAGB im Rahmen der gesetzlichen Voraussetzungen einer Registrierung als Kapitalverwaltungsgesellschaft.</p>
      <p>Darüber hinaus umfasst der Unternehmensgegenstand bestimmte ergänzende Tätigkeiten im Zusammenhang mit der kollektiven Vermögensverwaltung sowie Beteiligungen an anderen Unternehmen innerhalb der gesetzlichen Grenzen.</p>
      <p>Die Gesellschaft befasst sich im Rahmen ihrer rechtlich zulässigen Geschäftstätigkeit mit Kapitalanlagen, Investmentstrukturen und vermögensbezogenen Dienstleistungen.</p>
      <p>Soweit darüber hinaus Leistungen im Bereich der Anlageberatung, Anlagevermittlung, Finanzanlagenvermittlung oder Darlehensvermittlung erbracht werden, erfolgt dies ausschließlich im Rahmen der jeweils anwendbaren gesetzlichen und aufsichtsrechtlichen Voraussetzungen.</p>
      <Sub>Rechtliche Grundlagen, soweit einschlägig:</Sub>
      <L items={['§ 1 Abs. 6 KAGB – Spezial-AIF', '§ 17 KAGB – Kapitalverwaltungsgesellschaften', '§ 2 Abs. 4 KAGB – Gesetzliche Sonderregelungen für bestimmte AIF-Kapitalverwaltungsgesellschaften', '§ 44 KAGB – Registrierung und Berichtspflichten', '§ 3 Abs. 2 WpIG – Vertraglich gebundene Vermittler', '§ 34f GewO – Finanzanlagenvermittler', '§ 34c GewO – Bestimmte gewerbliche Vermittlungstätigkeiten', '§ 34i GewO – Immobiliardarlehensvermittler']} />
      <p>Die Nennung dieser Rechtsvorschriften stellt keine Erklärung über das Vorliegen einer bestimmten Erlaubnis, Registrierung oder Zulassung dar.</p>
    </LegalSection>

    <LegalSection id="aufsicht" badge="5." title="Aufsichtsrechtliche Angaben">
      <p>Die Erbringung von Finanz- und Investmentdienstleistungen kann nach deutschem und europäischem Recht besonderen aufsichtsrechtlichen Anforderungen unterliegen.</p>
      <p>Für die Verwaltung bestimmter alternativer Investmentfonds gelten insbesondere die Vorschriften des Kapitalanlagegesetzbuchs.</p>
      <p>Die Registrierung bestimmter Kapitalverwaltungsgesellschaften richtet sich nach § 44 KAGB in Verbindung mit § 2 Abs. 4 KAGB.</p>
      <p>Für die Erbringung von Anlageberatung, Anlagevermittlung oder Platzierungsgeschäften können weitere aufsichtsrechtliche Anforderungen bestehen.</p>
      <Sub>Aufsichtsrechtlicher Status der HX Capital GmbH:</Sub>
      <p>[Hier sind die tatsächlich bestehenden Registrierungen, Erlaubnisse und gegebenenfalls die zuständigen Aufsichtsbehörden einzutragen.]</p>
      <Sub>Gegebenenfalls zuständige Aufsichtsbehörde:</Sub>
      <p>Bundesanstalt für Finanzdienstleistungsaufsicht (BaFin)</p>
      <p>[Die konkrete Zuständigkeit und gegebenenfalls weitere Erlaubnisbehörden müssen anhand der tatsächlichen Geschäftstätigkeit geprüft werden.]</p>
      <LegalNotice variant="warning" title="Wichtiger Hinweis:">
        <p>Eine Registrierung nach § 44 KAGB ist rechtlich von einer umfassenden Erlaubnis als Kapitalverwaltungsgesellschaft zu unterscheiden.</p>
        <p className="mt-2">Aus der bloßen Nennung einer gesetzlichen Vorschrift oder Aufsichtsbehörde kann nicht auf eine bestehende Zulassung geschlossen werden.</p>
      </LegalNotice>
    </LegalSection>

    <LegalSection id="berufsrecht" badge="6." title="Berufsrechtliche und regulatorische Grundlagen">
      <p>Die Geschäftstätigkeit der HX Capital GmbH richtet sich nach den jeweils anwendbaren gesetzlichen Vorschriften.</p>
      <p>Je nach tatsächlich ausgeübter Tätigkeit können insbesondere folgende Regelwerke einschlägig sein:</p>
      <Defs items={[
        ['Kapitalanlagegesetzbuch (KAGB)', 'Regelt unter anderem die Verwaltung von Investmentvermögen, Anforderungen an Kapitalverwaltungsgesellschaften sowie bestimmte Informations- und Berichtspflichten.'],
        ['Wertpapierinstitutsgesetz (WpIG)', 'Enthält Regelungen für Wertpapierinstitute und unter bestimmten Voraussetzungen für vertraglich gebundene Vermittler gemäß § 3 Abs. 2 WpIG.'],
        ['Wertpapierhandelsgesetz (WpHG)', 'Enthält insbesondere Verhaltens- und Informationspflichten bei bestimmten Wertpapierdienstleistungen.'],
        ['Gewerbeordnung (GewO)', 'Regelt unter anderem gewerberechtliche Erlaubnispflichten für bestimmte Vermittlungstätigkeiten.'],
        ['Finanzanlagenvermittlungsverordnung (FinVermV)', 'Enthält ergänzende Anforderungen für Finanzanlagenvermittler und Honorar-Finanzanlagenberater, soweit anwendbar.'],
        ['Delegierte Verordnung (EU) 2017/565', 'Enthält ergänzende organisatorische Anforderungen und Bedingungen für Wertpapierfirmen, soweit anwendbar.'],
      ]} />
      <p>Die jeweils einschlägigen Vorschriften sind in ihrer geltenden Fassung maßgeblich.</p>
    </LegalSection>

    <LegalSection id="streitbeilegung" badge="7." title="Verbraucherstreitbeilegung gemäß §§ 36 und 37 VSBG">
      <p>Die HX Capital GmbH legt Wert auf eine transparente, faire und sachgerechte Kommunikation mit ihren Kunden und Geschäftspartnern.</p>
      <p>Unser Anspruch ist es, mögliche Unstimmigkeiten im Rahmen einer vertrauensvollen Geschäftsbeziehung frühzeitig zu erkennen und nach Möglichkeit einvernehmlich zu klären.</p>
      <Sub>Außergerichtliche Streitbeilegung</Sub>
      <p>Die HX Capital GmbH ist zur Teilnahme an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle weder verpflichtet noch bereit.</p>
      <p>Ungeachtet dessen können Kunden ihre Anliegen und Beschwerden unmittelbar an die HX Capital GmbH richten.</p>
      <Sub>Gesetzliche Grundlagen</Sub>
      <p>Die allgemeinen Informationspflichten zur Verbraucherstreitbeilegung richten sich insbesondere nach:</p>
      <L items={['§ 36 VSBG – Allgemeine Informationspflichten', '§ 37 VSBG – Informationspflichten nach Entstehen einer Streitigkeit', '§ 14 Unterlassungsklagengesetz (UKlaG) – Besondere Verbraucherschlichtungsstellen']} />
      <p>Soweit für einzelne Finanzdienstleistungen besondere gesetzliche Schlichtungs- oder Beschwerdeverfahren vorgesehen sind, bleiben diese unberührt.</p>
    </LegalSection>

    <div className="grid gap-10 lg:grid-cols-2">
      <LegalSection id="haftung-inhalte" badge="8." title="Haftung für eigene Inhalte">
        <p>Die Inhalte dieser Website werden mit angemessener Sorgfalt erstellt und regelmäßig auf Aktualität überprüft.</p>
        <p>Die HX Capital GmbH bemüht sich um eine sachlich richtige, verständliche und vollständige Darstellung der bereitgestellten Informationen.</p>
        <p>Trotz sorgfältiger Erstellung können Änderungen rechtlicher, wirtschaftlicher oder tatsächlicher Umstände dazu führen, dass einzelne Informationen nicht mehr dem aktuellen Stand entsprechen.</p>
        <p>Eine uneingeschränkte Gewähr für die jederzeitige Aktualität und Vollständigkeit sämtlicher allgemeiner Informationen wird nicht übernommen.</p>
        <p>Gesetzlich zwingende Haftungsansprüche bleiben unberührt.</p>
        <p>Die Haftung für eigene Inhalte richtet sich nach den allgemeinen gesetzlichen Bestimmungen.</p>
      </LegalSection>

      <LegalSection id="haftung-links" badge="9." title="Externe Verlinkungen und Inhalte Dritter">
        <p>Diese Website kann Verweise auf externe Internetangebote Dritter enthalten.</p>
        <p>Auf die Gestaltung, Verfügbarkeit und fortlaufende inhaltliche Entwicklung solcher Internetangebote hat die HX Capital GmbH grundsätzlich keinen unmittelbaren Einfluss.</p>
        <p>Für die Inhalte verlinkter Internetseiten sind die jeweiligen Anbieter verantwortlich.</p>
        <p>Die HX Capital GmbH macht sich fremde Inhalte durch eine bloße Verlinkung nicht automatisch zu eigen.</p>
        <p>Soweit konkrete Kenntnis von rechtswidrigen Inhalten erlangt wird und rechtliche Handlungspflichten bestehen, werden die erforderlichen Maßnahmen ergriffen.</p>
        <p>Die gesetzlichen Haftungsregelungen bleiben unberührt.</p>
      </LegalSection>
    </div>

    <LegalSection id="urheberrecht" badge="10." title="Urheberrecht und geistiges Eigentum">
      <p>Die auf dieser Website veröffentlichten Inhalte, Texte, Grafiken, Gestaltungselemente und sonstigen Werke können urheberrechtlich geschützt sein.</p>
      <p>Es gelten insbesondere die Vorschriften der §§ 1 ff. Urheberrechtsgesetz (UrhG).</p>
      <p>Soweit Inhalte von der HX Capital GmbH erstellt wurden oder entsprechende Nutzungsrechte bestehen, dürfen diese außerhalb gesetzlicher Erlaubnistatbestände nur mit Zustimmung des jeweiligen Rechteinhabers verwendet werden.</p>
      <p>Dies gilt insbesondere für die Vervielfältigung, Bearbeitung, Verbreitung und öffentliche Zugänglichmachung.</p>
      <p>Rechte Dritter bleiben unberührt.</p>
    </LegalSection>

    <LegalSection id="kapitalanlagen" badge="11." title="Informationen zu Kapitalanlagen und Finanzprodukten">
      <p>Die auf dieser Website bereitgestellten Informationen zu Kapitalanlagen, Investmentstrategien, Finanzprodukten, Zinssätzen, Laufzeiten und wirtschaftlichen Entwicklungen dienen der allgemeinen Information.</p>
      <p>Soweit nicht ausdrücklich anders angegeben, stellen allgemeine Darstellungen keine individuelle Anlageberatung, persönliche Anlageempfehlung oder verbindliche Aufforderung zum Abschluss eines bestimmten Finanzgeschäfts dar.</p>
      <p>Eine individuelle Beratung setzt die Prüfung der jeweils geltenden rechtlichen Voraussetzungen und gegebenenfalls der persönlichen Umstände des Kunden voraus.</p>
      <p>Die rechtliche Einordnung einzelner Informationen richtet sich nach ihrem tatsächlichen Inhalt und ihrer konkreten Verwendung.</p>
      <Sub>Maßgebliche Rechtsgrundlagen können insbesondere sein:</Sub>
      <L items={['§ 63 WpHG – Allgemeine Verhaltensregeln', '§ 64 WpHG – Besondere Verhaltensregeln bei bestimmten Wertpapierdienstleistungen', 'Kapitalanlagegesetzbuch (KAGB)', 'Wertpapierprospektgesetz (WpPG)', 'Vermögensanlagengesetz (VermAnlG)']} />
      <p>Die jeweiligen Vorschriften gelten nur, soweit das betreffende Produkt oder die konkrete Tätigkeit in ihren Anwendungsbereich fällt.</p>
    </LegalSection>

    <LegalSection id="produkte-zinsen" badge="12." title="Produkt-, Konditions- und Zinsinformationen">
      <p>Angaben zu Finanzprodukten, Zinssätzen, Renditen, Laufzeiten, Kosten und sonstigen Konditionen können Änderungen unterliegen.</p>
      <p>Soweit nicht ausdrücklich anders vereinbart, begründen allgemeine Informationen auf dieser Website keinen Anspruch auf bestimmte Zinssätze, Renditen oder Vertragsbedingungen.</p>
      <p>Maßgeblich sind die jeweils gültigen Vertragsunterlagen, Produktinformationen und individuell vereinbarten Konditionen.</p>
      <p>Vergangene Wertentwicklungen sind kein verlässlicher Indikator für zukünftige Ergebnisse.</p>
      <p>Prognosen und wirtschaftliche Einschätzungen beruhen auf Annahmen, die sich als unzutreffend erweisen können.</p>
      <p>Die Darstellung von Finanzprodukten erfolgt unter Beachtung der jeweils einschlägigen gesetzlichen Informations- und Transparenzanforderungen.</p>
    </LegalSection>

    <LegalSection id="einlagensicherung" badge="13." title="Kapitalanlagerisiken und Einlagensicherung">
      <p>Kapitalanlagen können mit wirtschaftlichen Risiken verbunden sein.</p>
      <p>Hierzu zählen insbesondere:</p>
      <L items={['Markt- und Kursrisiken', 'Zinsänderungsrisiken', 'Liquiditätsrisiken', 'Emittenten- und Ausfallrisiken', 'Währungsrisiken', 'Risiken bis hin zum vollständigen Verlust des eingesetzten Kapitals']} />
      <p>Art und Umfang der Risiken hängen vom jeweiligen Finanzprodukt und dessen rechtlicher sowie wirtschaftlicher Ausgestaltung ab.</p>
      <Sub>Einlagensicherung</Sub>
      <p>Für bestimmte Bankeinlagen können gesetzliche oder freiwillige Einlagensicherungssysteme bestehen.</p>
      <p>Ob und in welchem Umfang ein Sicherungssystem Anwendung findet, richtet sich nach dem jeweiligen Kreditinstitut, der Einlagenart und den geltenden gesetzlichen Bestimmungen.</p>
      <p>Investmentfonds, Wertpapiere und sonstige Kapitalanlagen unterliegen nicht automatisch der gesetzlichen Einlagensicherung für Bankeinlagen.</p>
      <Sub>Rechtliche Grundlagen können insbesondere sein:</Sub>
      <L items={['Einlagensicherungsgesetz (EinSiG)', 'Kapitalanlagegesetzbuch (KAGB)', 'Wertpapierhandelsgesetz (WpHG)']} />
      <p>Eine allgemeine Garantie für den Erhalt des eingesetzten Kapitals oder die Erzielung bestimmter Renditen wird nicht ausgesprochen.</p>
    </LegalSection>

    <LegalSection id="datenschutz" badge="14." title="Datenschutz und Vertraulichkeit">
      <p>Der verantwortungsvolle Umgang mit personenbezogenen Daten ist Bestandteil unserer Unternehmensorganisation.</p>
      <p>Die Verarbeitung personenbezogener Daten erfolgt nach Maßgabe der jeweils anwendbaren datenschutzrechtlichen Vorschriften.</p>
      <p>Hierzu zählen insbesondere:</p>
      <Defs items={[
        ['Art. 5 DSGVO', 'Grundsätze für die Verarbeitung personenbezogener Daten.'],
        ['Art. 6 DSGVO', 'Rechtmäßigkeit der Verarbeitung.'],
        ['Art. 12 DSGVO', 'Transparente Information und Kommunikation.'],
        ['Art. 13 und 14 DSGVO', 'Informationspflichten bei der Erhebung personenbezogener Daten.'],
        ['Art. 15–22 DSGVO', 'Rechte betroffener Personen.'],
        ['Art. 32 DSGVO', 'Sicherheit der Verarbeitung.'],
      ]} />
      <p>Weitergehende Informationen zur Verarbeitung personenbezogener Daten, zu den eingesetzten technischen Diensten sowie zu den Rechten betroffener Personen werden in einer gesonderten <a href="/legal/privacy">Datenschutzerklärung</a> bereitgestellt.</p>
    </LegalSection>

    <LegalSection id="redaktion" badge="15." title="Redaktionelle Verantwortung gemäß § 18 Abs. 2 MStV">
      <p>Soweit auf dieser Website journalistisch-redaktionell gestaltete Angebote veröffentlicht werden, gelten die entsprechenden Anforderungen des Medienstaatsvertrags.</p>
      <Sub>Verantwortlich für journalistisch-redaktionelle Inhalte:</Sub>
      <p>Benjamin Tanaphop Goj, Neuer Wall 54, 20354 Hamburg</p>
      <p>Die Benennung einer verantwortlichen Person erfolgt nach Maßgabe der gesetzlichen Voraussetzungen.</p>
      <p>Die Geschäftsführung ist nicht automatisch mit der medienrechtlich verantwortlichen Person gleichzusetzen.</p>
    </LegalSection>

    <LegalSection id="aenderungen" badge="16." title="Aktualität und Änderung rechtlicher Informationen">
      <p>Die HX Capital GmbH überprüft ihre rechtlichen Informationen im Rahmen der betrieblichen Möglichkeiten und passt diese bei Bedarf an geänderte gesetzliche, regulatorische oder unternehmensbezogene Rahmenbedingungen an.</p>
      <p>Änderungen der Unternehmensanschrift, Geschäftsführung, Registerangaben oder aufsichtsrechtlichen Verhältnisse werden entsprechend den geltenden Informationspflichten berücksichtigt.</p>
      <p>Maßgeblich sind die jeweils anwendbaren gesetzlichen Vorschriften.</p>
      <p className="mt-4 text-[13px] uppercase tracking-[0.14em] text-bank-text-muted/90">Stand: November 2026</p>
      <p className="text-bank-text">HX Capital GmbH<br />Neuer Wall 54<br />20354 Hamburg<br />Deutschland</p>
    </LegalSection>
  </div>
);
