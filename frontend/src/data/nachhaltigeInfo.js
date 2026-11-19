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

export const COMPANIES = [
  { symbol: 'ENR.DE', themes: ['energie'], name: 'Siemens Energy AG', ticker: 'ENR', exchange: 'Xetra (Frankfurt)', sector: 'Erneuerbare Energien · Stromnetze',
    desc: 'Energietechnikkonzern mit Sitz in München.', focus: 'Netztechnik, Gas- und Dampfturbinen, Windenergieanlagen (Siemens Gamesa).',
    esg: 'Liefert Technik für Stromnetze und Windkraft; Teile des Geschäfts betreffen weiterhin fossile Kraftwerkstechnik.',
    risk: 'Qualitäts- und Kostenprobleme im Windgeschäft, Projektrisiken bei Großaufträgen, zyklische Nachfrage.' },
  { symbol: 'VWS.CO', themes: ['energie'], name: 'Vestas Wind Systems A/S', ticker: 'VWS', exchange: 'Nasdaq Kopenhagen', sector: 'Erneuerbare Energien · Windkraft',
    desc: 'Dänischer Hersteller von Windenergieanlagen.', focus: 'Entwicklung, Bau und Wartung von Onshore- und Offshore-Windturbinen.',
    esg: 'Kerngeschäft ist die Herstellung und Wartung von Windkraftanlagen.',
    risk: 'Margendruck durch Material- und Logistikkosten, Projektverzögerungen, Abhängigkeit von Ausschreibungen und Förderpolitik.' },
  { symbol: 'FSLR', themes: ['energie'], name: 'First Solar, Inc.', ticker: 'FSLR', exchange: 'Nasdaq (USA)', sector: 'Erneuerbare Energien · Solar',
    desc: 'US-Hersteller von Photovoltaikmodulen.', focus: 'Dünnschicht-Solarmodule auf Basis von Cadmiumtellurid, Fertigung u. a. in den USA.',
    esg: 'Kerngeschäft ist die Produktion von Solarmodulen; das Unternehmen betreibt ein Rücknahme- und Recyclingprogramm für Module.',
    risk: 'Hohe Abhängigkeit von US-Förder- und Handelspolitik, Preisdruck durch Wettbewerber, Technologierisiko.' },
  { symbol: 'SU.PA', themes: ['energie', 'technologie'], name: 'Schneider Electric SE', ticker: 'SU', exchange: 'Euronext Paris', sector: 'Energieeffizienz · Stromnetze',
    desc: 'Französischer Konzern für Energiemanagement und Automatisierung.', focus: 'Elektrische Verteilung, Gebäude- und Industrieautomation, Software für Energiemanagement.',
    esg: 'Produkte und Software zur Steuerung und Senkung des Energieverbrauchs in Gebäuden, Rechenzentren und Industrie.',
    risk: 'Konjunkturabhängigkeit von Bau und Industrie, hohe Bewertung, Wechselkurs- und Integrationsrisiken bei Zukäufen.' },
  { symbol: 'LYC.AX', themes: ['rohstoffe'], name: 'Lynas Rare Earths Ltd', ticker: 'LYC', exchange: 'ASX (Sydney)', sector: 'Seltene Erden',
    desc: 'Australischer Produzent seltener Erden.', focus: 'Abbau in der Mine Mount Weld (Australien), Verarbeitung in Malaysia und Australien, u. a. NdPr.',
    esg: 'Rohstoffunternehmen – nicht automatisch nachhaltig. Relevanz ergibt sich aus der Versorgung mit Magnetrohstoffen; Umweltauflagen bei der Verarbeitung sind ein Thema.',
    risk: 'Stark schwankende Preise für seltene Erden, Genehmigungs- und Standortrisiken, Wettbewerb mit chinesischen Anbietern.' },
  { symbol: 'MP', themes: ['rohstoffe'], name: 'MP Materials Corp.', ticker: 'MP', exchange: 'NYSE (USA)', sector: 'Seltene Erden · Magnete',
    desc: 'US-Produzent seltener Erden.', focus: 'Betrieb der Mine Mountain Pass (Kalifornien), Aufbau einer Magnetproduktion in Texas.',
    esg: 'Rohstoffunternehmen – nicht automatisch nachhaltig. Bergbau ist mit Umwelteingriffen verbunden.',
    risk: 'Konzentration auf einen Abbaustandort, Rohstoffpreisrisiken, Ausführungsrisiken beim Ausbau der Weiterverarbeitung.' },
  { symbol: 'ALB', themes: ['rohstoffe', 'batterien'], name: 'Albemarle Corporation', ticker: 'ALB', exchange: 'NYSE (USA)', sector: 'Lithium · Spezialchemie',
    desc: 'US-Spezialchemiekonzern und einer der großen Lithiumproduzenten.', focus: 'Lithiumgewinnung und -verarbeitung, Brom- und Katalysatorgeschäft.',
    esg: 'Rohstoffunternehmen – nicht automatisch nachhaltig. Lithium ist Grundstoff für Batterien; Wasserverbrauch und Abbaufolgen werden kritisch diskutiert.',
    risk: 'Starke Abhängigkeit vom Lithiumpreis, hohe Investitionen, politische Risiken in Förderländern.' },
  { symbol: 'FLNC', themes: ['batterien'], name: 'Fluence Energy, Inc.', ticker: 'FLNC', exchange: 'Nasdaq (USA)', sector: 'Batterien & Energiespeicher',
    desc: 'Anbieter von Batteriespeichersystemen, gegründet von Siemens und AES.', focus: 'Großbatteriespeicher für Netzbetreiber und Energieversorger, Steuerungssoftware.',
    esg: 'Speichersysteme dienen u. a. dem Ausgleich schwankender Wind- und Solarstromerzeugung.',
    risk: 'Schwankende Profitabilität, intensiver Wettbewerb, Abhängigkeit von Batteriezell-Lieferanten und Zöllen.' },
  { symbol: 'UMI.BR', themes: ['recycling'], name: 'Umicore SA', ticker: 'UMI', exchange: 'Euronext Brüssel', sector: 'Recycling · Batteriematerialien',
    desc: 'Belgischer Materialtechnologie- und Recyclingkonzern.', focus: 'Edelmetall-Recycling, Katalysatoren, Kathodenmaterialien für Batterien.',
    esg: 'Betreibt Recycling für Edelmetalle und Batteriematerialien.',
    risk: 'Abschreibungen und Unsicherheit im Batteriematerialgeschäft, Metallpreisrisiken, Abhängigkeit von der Autoindustrie.' },
  { symbol: 'VIE.PA', themes: ['recycling', 'wasser'], name: 'Veolia Environnement SA', ticker: 'VIE', exchange: 'Euronext Paris', sector: 'Wasser · Recycling',
    desc: 'Französischer Umweltdienstleister.', focus: 'Wasserversorgung und -aufbereitung, Abfallentsorgung und Recycling, Energiedienstleistungen.',
    esg: 'Dienstleistungen in Wasseraufbereitung, Abfallverwertung und Recycling.',
    risk: 'Hohe Verschuldung, regulierte und vertraglich gebundene Preise, Konjunktur- und Energiepreisrisiken.' },
  { symbol: 'XYL', themes: ['wasser'], name: 'Xylem Inc.', ticker: 'XYL', exchange: 'NYSE (USA)', sector: 'Wassertechnologie',
    desc: 'US-Spezialist für Wassertechnologie.', focus: 'Pumpen, Aufbereitungs- und Analysetechnik, intelligente Messsysteme für Versorger.',
    esg: 'Technik für Transport, Aufbereitung und effiziente Nutzung von Wasser.',
    risk: 'Abhängigkeit von öffentlichen Investitionsbudgets, Konjunktur, Integrationsrisiken bei Übernahmen.' },
  { symbol: 'IBE.MC', themes: ['energie'], name: 'Iberdrola, S.A.', ticker: 'IBE', exchange: 'Bolsa de Madrid', sector: 'Versorger · Erneuerbare Energien',
    desc: 'Spanischer Energieversorger.', focus: 'Stromerzeugung aus Wind, Sonne und Wasserkraft, Stromnetze in Europa und Amerika.',
    esg: 'Großer Anteil erneuerbarer Erzeugung und Netzgeschäft; betreibt daneben auch konventionelle Kraftwerke.',
    risk: 'Zins- und Regulierungsrisiken, hoher Investitionsbedarf, politische Eingriffe in Strompreise.' },
  { symbol: 'NVDA', themes: ['technologie'], cur: 'USD', name: 'NVIDIA Corporation', ticker: 'NVDA', exchange: 'Nasdaq (USA)', sector: 'Technologie · KI-Chips',
    desc: 'US-Entwickler von Grafikprozessoren und KI-Beschleunigern.', focus: 'GPUs und Recheninfrastruktur für Rechenzentren, KI-Software, Netzwerktechnik.',
    esg: 'Kein automatisch nachhaltiges Unternehmen. Bezug zur Ressourceneffizienz: Das Unternehmen stellt die Energieeffizienz seiner Chips je Rechenleistung in den Vordergrund; der Gesamtstrombedarf von KI-Rechenzentren steigt jedoch deutlich.',
    chance: 'Starke Nachfrage nach Recheninfrastruktur für künstliche Intelligenz.',
    risk: 'Sehr hohe Bewertung, Abhängigkeit von wenigen Großkunden und Auftragsfertigern, Exportbeschränkungen.' },
  { symbol: 'ASML.AS', themes: ['technologie'], cur: 'EUR', name: 'ASML Holding N.V.', ticker: 'ASML', exchange: 'Euronext Amsterdam', sector: 'Technologie · Halbleiterausrüstung',
    desc: 'Niederländischer Hersteller von Lithografiesystemen für die Chipproduktion.', focus: 'EUV- und DUV-Lithografieanlagen, Mess- und Inspektionssysteme, Service.',
    esg: 'Kein automatisch nachhaltiges Unternehmen. Bezug zur Ressourceneffizienz: Lithografie ermöglicht kleinere, sparsamere Chips; die Anlagen selbst haben einen hohen Energiebedarf.',
    chance: 'Schlüsselstellung in der Fertigung modernster Halbleiter.',
    risk: 'Zyklische Investitionen der Chipindustrie, Exportkontrollen, Abhängigkeit von wenigen Kunden.' },
  { symbol: 'IFX.DE', themes: ['technologie'], cur: 'EUR', name: 'Infineon Technologies AG', ticker: 'IFX', exchange: 'Xetra (Frankfurt)', sector: 'Technologie · Leistungshalbleiter',
    desc: 'Deutscher Halbleiterhersteller mit Sitz in Neubiberg.', focus: 'Leistungshalbleiter, Mikrocontroller und Sensoren für Automobil, Industrie und Energietechnik.',
    esg: 'Kein automatisch nachhaltiges Unternehmen. Bezug zur Ressourceneffizienz: Leistungshalbleiter werden u. a. in Elektrofahrzeugen, Solar- und Windanlagen zur effizienten Stromwandlung eingesetzt.',
    chance: 'Nachfrage aus Elektromobilität, erneuerbaren Energien und Rechenzentren.',
    risk: 'Zyklische Halbleiternachfrage, Abhängigkeit von der Autoindustrie, Lagerbestandszyklen.' },
  { symbol: 'SIE.DE', themes: ['technologie'], cur: 'EUR', name: 'Siemens AG', ticker: 'SIE', exchange: 'Xetra (Frankfurt)', sector: 'Technologie · Automatisierung',
    desc: 'Deutscher Technologiekonzern mit Sitz in München.', focus: 'Industrieautomatisierung und -software, intelligente Infrastruktur, Mobilität.',
    esg: 'Kein automatisch nachhaltiges Unternehmen. Bezug zur Ressourceneffizienz: Automatisierungs-, Gebäude- und Netztechnik kann den Energie- und Materialeinsatz in Industrie und Gebäuden senken.',
    chance: 'Digitalisierung und Automatisierung der Industrie.',
    risk: 'Konjunkturabhängigkeit, Wettbewerb im Softwaregeschäft, Integrationsrisiken bei Zukäufen.' },
  { symbol: 'ABBN.SW', themes: ['technologie'], cur: 'CHF', name: 'ABB Ltd', ticker: 'ABBN', exchange: 'SIX Swiss Exchange', sector: 'Technologie · Elektrifizierung & Robotik',
    desc: 'Schweizerisch-schwedischer Technologiekonzern.', focus: 'Elektrifizierung, Antriebstechnik, Prozessautomation und Robotik.',
    esg: 'Kein automatisch nachhaltiges Unternehmen. Bezug zur Ressourceneffizienz: Effiziente Motoren, Antriebe und Ladetechnik können den Stromverbrauch in Industrie und Verkehr verringern.',
    chance: 'Nachfrage nach Elektrifizierung und Automatisierung.',
    risk: 'Konjunktur- und Wechselkursrisiken, Wettbewerb, Veränderungen im Konzernportfolio.' },
  { symbol: 'AMD', themes: ['technologie'], cur: 'USD', name: 'Advanced Micro Devices, Inc.', ticker: 'AMD', exchange: 'Nasdaq (USA)', sector: 'Technologie · Prozessoren',
    desc: 'US-Entwickler von Prozessoren und Grafikchips.', focus: 'CPUs und GPUs für PCs, Rechenzentren und KI-Anwendungen, Embedded-Chips.',
    esg: 'Kein automatisch nachhaltiges Unternehmen. Bezug zur Ressourceneffizienz: Das Unternehmen veröffentlicht Ziele zur Energieeffizienz seiner Prozessoren; die Fertigung erfolgt bei Auftragsfertigern.',
    chance: 'Wachsende Nachfrage nach Rechenleistung für Rechenzentren und KI.',
    risk: 'Intensiver Wettbewerb, hohe Bewertung, Abhängigkeit von Auftragsfertigern, Exportbeschränkungen.' },
  { symbol: 'TSM', themes: ['technologie'], cur: 'USD', name: 'Taiwan Semiconductor Manufacturing Company Ltd.', ticker: 'TSM', exchange: 'NYSE (USA) · ADR, Heimatbörse Taipeh', sector: 'Technologie · Halbleiterfertigung',
    desc: 'Weltgrößter Auftragsfertiger von Halbleitern mit Sitz in Taiwan.', focus: 'Fertigung von Chips für Kunden aus Computer-, Smartphone-, Auto- und KI-Branche.',
    esg: 'Kein automatisch nachhaltiges Unternehmen. Die Chipfertigung benötigt viel Energie und Wasser; das Unternehmen berichtet über Maßnahmen zu Wasserrecycling und erneuerbarem Strom.',
    chance: 'Führende Fertigungstechnologie für modernste Chips.',
    risk: 'Geopolitische Risiken, hohe Investitionen, Kundenkonzentration. Kurs bezieht sich auf das US-Hinterlegungszertifikat (ADR).' },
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
