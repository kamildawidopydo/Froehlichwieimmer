export const INTRO = [
  'Nachhaltige Aktien ermöglichen Anlegern, sich an börsennotierten Unternehmen zu beteiligen, die bestimmte ökologische, soziale oder unternehmerische Nachhaltigkeitskriterien erfüllen.',
  'Dazu können Unternehmen aus den Bereichen erneuerbare Energien, Wassertechnologie, Ressourceneffizienz und Kreislaufwirtschaft gehören.',
  'Welche Unternehmen tatsächlich als nachhaltig eingestuft werden, hängt von den verwendeten Bewertungskriterien ab. Neben den Nachhaltigkeitsmerkmalen sollten Anleger auch die wirtschaftliche Entwicklung, Bewertung und Risiken berücksichtigen.',
];

export const OVERVIEW = [
  {
    id: 'energie', letter: 'A', title: 'Erneuerbare Energien', img: '/images/nachhaltig/energie.webp', alt: 'Windräder und Solarfelder',
    items: [
      ['Solarenergie', 'Hersteller von Modulen, Wechselrichtern und Montagesystemen sowie Betreiber von Solarparks.'],
      ['Windkraft', 'Turbinenhersteller, Zulieferer für Rotorblätter und Generatoren sowie Entwickler von Onshore- und Offshore-Projekten.'],
      ['Stromnetze', 'Netzbetreiber und Ausrüster für Übertragung, Umspannwerke und Kabeltechnik, die den Ausbau erneuerbarer Erzeugung begleiten.'],
      ['Energieeffizienz', 'Anbieter von Gebäude-, Steuerungs- und Automatisierungstechnik, die den Energieverbrauch senken helfen.'],
    ],
    how: 'Anleger können sich über Aktien von Herstellern, Projektentwicklern, Versorgern und Zulieferern beteiligen – oder breiter gestreut über Themen-ETFs und Fonds. Viele Konzerne sind nur mit einem Teil ihres Geschäfts in diesen Bereichen tätig.',
  },
  {
    id: 'rohstoffe', letter: 'B', title: 'Seltene Erden & strategische Rohstoffe', img: '/images/nachhaltig/rohstoffe.webp', alt: 'Luftaufnahme eines Tagebaus', isRaw: true,
  },
  {
    id: 'batterien', letter: 'C', title: 'Batterien & Energiespeicher', img: '/images/nachhaltig/emobilitaet.webp', alt: 'Ladekabel an einem Elektroauto',
    items: [
      ['Batteriespeicher', 'Stationäre Speichersysteme für Gewerbe, Haushalte und Kraftwerksbetreiber.'],
      ['Batterieproduktion', 'Zellhersteller und Produzenten von Kathoden-, Anoden- und Separatormaterialien.'],
      ['Netzspeicher', 'Großspeicher, die Schwankungen von Wind- und Solarstrom im Stromnetz ausgleichen.'],
      ['Ladeinfrastruktur', 'Hersteller von Ladesäulen sowie Betreiber öffentlicher und gewerblicher Ladenetze.'],
    ],
    how: 'Die Branche ist technologiegetrieben und von hohem Wettbewerb sowie Preisdruck geprägt. Neben spezialisierten Unternehmen sind auch Chemie-, Elektro- und Automobilkonzerne in diesem Feld aktiv.',
  },
  {
    id: 'recycling', letter: 'D', title: 'Recycling & Kreislaufwirtschaft', img: '/images/nachhaltig/recycling.webp', alt: 'Sortieranlage in einem Recyclingbetrieb',
    items: [
      ['Batterierecycling', 'Rückgewinnung von Lithium, Nickel, Kobalt und Kupfer aus Altbatterien und Produktionsabfällen.'],
      ['Rohstoffrückgewinnung', 'Aufbereitung von Metallen und Edelmetallen aus Elektronikschrott und Industrieabfällen.'],
      ['Industrielles Recycling', 'Entsorgungs- und Recyclingdienstleister für Kommunen und Industrie.'],
      ['Wiederverwendung von Materialien', 'Geschäftsmodelle rund um Aufbereitung, Wiederverwertung und langlebige Produkte.'],
    ],
    how: 'Die Erträge vieler Recyclingunternehmen hängen von Rohstoffpreisen, Sammelmengen und gesetzlichen Vorgaben – etwa Recyclingquoten – ab.',
  },
  {
    id: 'wasser', letter: 'E', title: 'Wasser & Infrastruktur', img: '/images/nachhaltig/wasser.webp', alt: 'Becken einer Wasseraufbereitungsanlage',
    items: [
      ['Wasseraufbereitung', 'Filter-, Membran- und Desinfektionstechnik für Trink- und Abwasser.'],
      ['Wassertechnologie', 'Pumpen, Ventile, Messtechnik und digitale Lösungen zur Leckage-Erkennung.'],
      ['Versorgungsinfrastruktur', 'Betreiber und Dienstleister von Wasser- und Abwassernetzen.'],
      ['Ressourcenschonende Technologien', 'Verfahren, die Wasser- und Chemikalienverbrauch in der Industrie reduzieren.'],
    ],
    how: 'Teile des Sektors sind reguliert und vergleichsweise konjunkturunabhängig, unterliegen aber Zins-, Regulierungs- und Bewertungsrisiken. Die Nachfrage hängt auch von öffentlichen Investitionsbudgets ab.',
  },
  {
    id: 'etf', letter: 'F', title: 'Nachhaltige ETFs & Fonds', img: '/images/nachhaltig/etf.webp', alt: 'Luftaufnahme eines grünen Waldes',
    items: [
      ['Einzelaktien vs. ETFs', 'Eine Einzelaktie bündelt das Risiko auf ein Unternehmen. Ein ETF bildet regelbasiert einen Index mit vielen Titeln ab.'],
      ['Diversifikation', 'Die Streuung über viele Unternehmen, Länder und Branchen kann unternehmensspezifische Risiken mindern, Marktrisiken aber nicht beseitigen.'],
      ['Nachhaltigkeitskriterien', 'Ansätze reichen von Ausschlusskriterien über Best-in-Class bis zu Themenstrategien. Maßgeblich sind Prospekt und vorvertragliche Informationen.'],
      ['Chancen und Risiken', 'ETFs sind meist kostengünstig, folgen aber dem Index auch nach unten. Aktive Fonds können abweichen – in beide Richtungen – und kosten in der Regel mehr.'],
    ],
    how: 'Themen-ETFs können stark auf wenige Branchen konzentriert sein. Ein Blick in die Zusammensetzung, die Kosten und die Methodik lohnt sich vor jeder Entscheidung.',
  },
  {
    id: 'technologie', letter: 'G', title: 'Technologie & Innovation – Die Zukunft der Wirtschaft', img: '/images/nachhaltig/technologie.webp', alt: 'Nahaufnahme einer blauen Leiterplatte mit Mikrochips',
    intro: [
      'Technologische Innovationen verändern Wirtschaft und Gesellschaft. Künstliche Intelligenz, Halbleiter, Robotik und intelligente Infrastruktur schaffen neue Anwendungsmöglichkeiten in zahlreichen Branchen.',
      'Börsennotierte Technologieunternehmen ermöglichen Anlegern, sich an diesen Entwicklungen zu beteiligen.',
      'Dabei sollten neben wirtschaftlichen Perspektiven auch Unternehmensbewertungen, Risiken und nachvollziehbare Nachhaltigkeitsmerkmale berücksichtigt werden.',
    ],
    items: [
      ['A. Künstliche Intelligenz', 'KI-Anwendungen · Energieeffiziente Rechenleistung · Industrielle KI · Automatisierte Datenanalyse'],
      ['B. Halbleiter & Mikrochips', 'Halbleiterproduktion · Leistungselektronik · Chips für Elektromobilität · Industrielle Steuerungstechnik'],
      ['C. Robotik & Automatisierung', 'Industrieroboter · Automatisierte Produktionsanlagen · Intelligente Fertigung · Effiziente Produktionsprozesse'],
      ['D. Energieeffiziente Technologien', 'Intelligente Stromsteuerung · Effiziente Rechenzentren · Energiemanagement · Optimierung industrieller Anlagen'],
      ['E. Digitalisierung & Infrastruktur', 'Industrielle Software · Intelligente Netzwerke · Digitale Infrastruktur · Vernetzte Produktionssysteme'],
    ],
    how: 'Investitionen in Technologieunternehmen können mit erheblichen Kursschwankungen verbunden sein. Technologische Entwicklungen, Wettbewerb, Bewertungen und regulatorische Veränderungen können die Geschäftsentwicklung beeinflussen. Ein Bezug zu Zukunftstechnologien bedeutet nicht automatisch, dass ein Unternehmen nachhaltig wirtschaftet.',
  },
];

export const ELEMENTS = [
  { sym: 'Nd', name: 'Neodym', rare: true, use: 'Hauptbestandteil von Hochleistungs-Permanentmagneten für Elektromotoren und Windkraftgeneratoren.' },
  { sym: 'Pr', name: 'Praseodym', rare: true, use: 'Wird gemeinsam mit Neodym (als NdPr) in Permanentmagneten eingesetzt.' },
  { sym: 'Dy', name: 'Dysprosium', rare: true, use: 'Verbessert die Hitzebeständigkeit von Magneten, etwa in Fahrzeugantrieben.' },
  { sym: 'Li', name: 'Lithium', rare: false, use: 'Zentraler Bestandteil von Lithium-Ionen-Batterien für Fahrzeuge und Speicher.' },
  { sym: 'Cu', name: 'Kupfer', rare: false, use: 'Leitermaterial für Stromnetze, Motoren, Ladeinfrastruktur und Elektronik.' },
  { sym: 'C', name: 'Graphit', rare: false, use: 'Wichtigstes Anodenmaterial in Lithium-Ionen-Batterien.' },
];

export const USES = ['Elektromotoren', 'Windkraftanlagen', 'Batterien', 'Industrieproduktion', 'Elektronik'];

export const RAW_CHAIN = [
  ['Gewinnung', 'Abbau in Bergwerken und Tagebauen – mit erheblichen Eingriffen in Landschaft, Wasserhaushalt und lokale Gemeinschaften.'],
  ['Verarbeitung', 'Trennung und Raffination sind technisch aufwendig und regional stark konzentriert, insbesondere bei seltenen Erden.'],
  ['Recycling', 'Die Rückgewinnung aus Magneten, Batterien und Elektronikschrott steht vielfach noch am Anfang, gewinnt aber an Bedeutung.'],
];

export const THEME_FILTERS = [
  ['all', 'Alle'], ['energie', 'Energie'], ['rohstoffe', 'Rohstoffe'], ['batterien', 'Batterien'], ['recycling', 'Recycling'], ['wasser', 'Wasser'], ['technologie', 'Technologie'],
];

export const THEME_INTEREST = {
  all: 'Nachhaltige Einzelaktien', energie: 'Erneuerbare Energien', rohstoffe: 'Seltene Erden & strategische Rohstoffe',
  batterien: 'Lithium & Batterietechnologie', recycling: 'Recycling & Kreislaufwirtschaft', wasser: 'Wasser & Infrastruktur', etf: 'Nachhaltige ETFs & Fonds', technologie: 'Technologie & Innovation',
};

export const CHANCES = [
  ['Beteiligung an technologischen Entwicklungen', 'Aktien ermöglichen die Teilhabe am wirtschaftlichen Erfolg von Unternehmen, die neue Technologien entwickeln oder einsetzen.'],
  ['Zugang zu Zukunftsbranchen', 'Energie, Speicher, Rohstoffe, Recycling und Wasser decken unterschiedliche Teile des strukturellen Wandels ab.'],
  ['Langfristige Investitionsthemen', 'Energiewende und Ressourceneffizienz sind auf viele Jahre angelegt – Kursentwicklungen bleiben dennoch ungewiss.'],
  ['Möglichkeiten zur Diversifikation', 'Als Baustein eines breit gestreuten Portfolios können Themeninvestments eine Ergänzung sein.'],
];

export const RISKS = [
  ['Kursschwankungen', 'Themenaktien können deutlich stärker schwanken als der Gesamtmarkt.'],
  ['Verlustrisiko bis zum Totalverlust', 'Im Extremfall kann das eingesetzte Kapital vollständig verloren gehen.'],
  ['Politische und regulatorische Veränderungen', 'Förderprogramme, Zölle und Gesetze können Geschäftsmodelle stark beeinflussen.'],
  ['Rohstoffpreisrisiken', 'Preise für Lithium, Kupfer oder seltene Erden unterliegen großen Schwankungen.'],
  ['Unternehmensspezifische Risiken', 'Management, Verschuldung, Technologie und Wettbewerb wirken sich auf jedes Unternehmen anders aus.'],
  ['Konzentrationsrisiken', 'Wer nur in eine Branche investiert, trägt deren Risiken gebündelt.'],
  ['Unterschiedliche Nachhaltigkeitsbewertungen', 'Ratingagenturen und Anbieter bewerten dasselbe Unternehmen oft sehr unterschiedlich.'],
];

export const STEPS = [
  ['Informieren', 'Sie entdecken die verschiedenen Investmentthemen auf dieser Seite.'],
  ['Interesse mitteilen', 'Sie wählen im Kontaktformular Ihre bevorzugten Investmentbereiche aus.'],
  ['Persönlicher Kontakt', 'Fröhlich Vermögensberatung nimmt Kontakt auf und bespricht Ihre individuellen Wünsche und Fragen.'],
  ['Möglichkeiten prüfen', 'Geeignete Investmentmöglichkeiten können im Rahmen der vorhandenen Erlaubnisse und unter Berücksichtigung Ihrer persönlichen Situation geprüft werden.'],
];
