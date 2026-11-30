# Hinweis (2026-11-30): Neue Einträge stehen in memory/CHANGELOG.md, das Backlog in memory/ROADMAP.md, der Prüfbericht in memory/PRUEFBERICHT_2026-11-30.md.


## Update 2026-10-30 – Phase 1 Schritt 1–4: Professionelle Depotübersicht (NUR Vorschau)
- Neu auf /dashboard/mein-depot (unter KPI-Rail, bestehende Sektionen unverändert): components/mein-depot/DepotProSection.jsx (6 KPIs, Filter Alle/Aktien/IPO/Anleihen/Gewinner/Verlierer, Suche, Sortierung, Desktop-Tabelle + Mobile-Karten), DepotPositionRow.jsx (Sparkline 30T, Kaufen/Verkaufen → /dashboard/aktien/SYM?side=buy|sell), DepotAnalyseDialog.jsx (Aufteilung, Top 5, Gewinner/Verlierer, IPO getrennt, Gewichtung), lib/depotRows.js, hooks/useDepotSparklines.js.
- Backend: GET /api/stocks/sparklines (gebündelt, EUR, nutzt History-Cache); create_order blockt Verkauf/Kauf nicht börsennotierter IPO-Beteiligungen (409) vor allen anderen Prüfungen.
- Context: isIpoStake (auch IPO ohne Bewertung). StockDetail: ?side=sell setzt Seite vor.
- Tests iteration_101 (Backend 10/10, Frontend alles ok nach Fix PRVNV/Reihenfolge 409). Offen: alte KPI-Rail oben zeigt G/V ohne IPO-Schätzung & „Heute —“ (abweichend). Admin-Verbesserungen (Punkt 7) erst nach Freigabe.


## Update 2026-10-29 – ANT (Anthropic) Chart-Hinweis (NUR Vorschau)
- Ursache: Anthropic ist nicht börsennotiert (Katalogstatus „filed“); „ANT“ hat bei Yahoo/Twelve Data keine Kurse → History unavailable, kein Kurs. Kein Zusammenhang mit StockDetail-Änderungen.
- StockDetail.js: ipoPhase (IPO-Bewertung vorhanden, kein Marktkurs, keine Chartdaten) → Hinweis „Diese Aktie befindet sich noch in der IPO-Phase …“ + „IPO-Bewertung der Emissionsbank: x € je Aktie (kein Börsenkurs)“. Charts ALV/AAPL/MSFT/NVDA geprüft.


## Update 2026-10-29 – Depot-Unruhe behoben (NUR Vorschau)
- Ursache: DashboardDataContext pollte alle 5 s fetchStockData (4 Requests) und setzte jedes Mal stocksLoading → KPI-Kacheln/Tabellen verschwanden kurz (Springen), alle Arrays neu.
- Fix: Kurse still alle 5 s (idle 30 s) per refreshQuotesSilently, Positionen/Watchlist/Orders still alle 30 s, updateIfChanged (nur geänderte Werte), manueller Refresh ohne Ladezustand; StockDetail setPrice ignoriert reine as_of-Änderungen.
- Test iteration_100: 100 %, 0 DOM-Neuaufbau, Scroll/Tabs/Eingaben/Chart stabil, Kurse aktualisieren weiter. Offen: Detailseite + Kontext fragen Kurse doppelt ab (geringe Last).


## Update 2026-10-29 – Automatisches Karriere-Popup entfernt (NUR Vorschau)
- App.js: <CareerPopup /> entfernt; components/career/ (CareerPopup, CareerIntro, CareerForm – nur vom Popup genutzt) gelöscht. Karriere-Navigation, Karriere-Banner und /karriere (components/careers) unverändert.


## Update 2026-10-29 – Einheitliche G/V-Farben + „Gewinn %“ entfernt (NUR Vorschau)
- lib/dashboardFormatters.js: pnlTone/pnlToneKey/pnlBadgeTone (grün > 0, rot < 0, neutral bei 0,00); formatEURSigned ohne „+“ bei 0. Angewendet in Aktien-, Depot-, Anleihen-, Übersicht-, Handeln-, StockDetail-, Watchlist-, Markt-, Vertrags- und IPO-Ansichten. Gemeinsame StatTile hat neuen Ton 'gain' (Tagesgeld/Festgeld unverändert).
- AdminIpoRequests: „Gewinn %“ aus Freigeben/Manuelle Zuweisung entfernt, wirkungslose Checkbox „Betrag abbuchen“ entfernt; manuelle Zuweisung speichert Kaufpreis/Wert per PATCH + Notiz/Volumen; Quelle-Badge korrekt (Admin/Kunde); Tabelle passt ohne Querscrollen.
- Live-Prüfung: Letzter Deploy 2026-10-29 10:42 UTC (Euro-Umstellung live, IPO-Bewertung NICHT live). Keine Migration, Kundendaten unverändert (Deployer-Bericht).
- Tests iteration_98/99 bestanden; Testdaten bereinigt.


## Update 2026-10-29 – IPO-Bewertung: Kaufpreis, geschätzter Wert, automatische Gewinnberechnung (NUR Vorschau)
- Backend routes/ipo_requests.py: compute_ipo_valuation (Decimal, ROUND_HALF_UP) → `valuation` in allen Request-Antworten (admin + /requests/me). Anzahl = allocated_shares bei Status allocated, sonst shares_requested (als „angefragt“ markiert). Fehlende Werte → null, kein Gewinn.
- PATCH /api/admin/ipo/requests/{id}/valuation: pending/approved: Kaufpreis + geschätzter Wert; allocated: nur geschätzter Wert (Kaufpreis gesperrt, 409); Werte > 0, Decimal128, valuation_set_at + valuation_history; keine Cash-/Positionsänderung. use_admin_valuation speicherbar.
- „Bewertung bearbeiten“ war vorher wirkungslos (sendete nur decision_note) → jetzt echte Speicherung. Admin-Liste zeigte jede Anfrage doppelt (Endpoint 2× geladen) → behoben.
- Frontend: lib/ipoEstimate.js (Cent-Arithmetik), components/admin/IpoEstimateSummary.jsx, AdminIpoRequests (neue Spalten, aufklappbare Details, Aktionen-Spalte sticky), IpoPositionsTable (Name, Kaufdatum, Hinweistext, grün/rot/neutral), OrdersPage IPO-Tabelle aus Backend-Werten, Depot zeigt „–“ statt +0 % ohne Bewertung.
- Tests iteration_97 (Backend 13/13, Teilzuteilung 6/10 einmalige Abbuchung 240 €, Kundendepot +100/−100/0). Testdaten bereinigt.


## Update 2026-10-29 – Euro-Umstellung Kundendepot abgeschlossen (NUR Vorschau, nicht veröffentlicht)
- Zentrale Umrechnung: backend/services/fx_service.py (Yahoo EUR{ccy}=X, Spot + Vortagesschluss, 5-min-Cache). stock_price_service._quote_to_eur: Preis, Vortag (mit Vortages-FX), Veränderung & % in EUR; Originalwerte native_* bleiben erhalten. Unbekannte Währung → kein Preis (price_status currency_unknown), kein EUR-Default mehr.
- Behoben: Market-Quotes lieferten EUR-Preis aber USD-Veränderung (gemischt) → jetzt native Werte aus original_price, Umrechnung nur einmal.
- Fundamentals ?display=EUR (Marktkap. Mio./Mrd./Bio. €, EPS, 52W), Katalog with_quotes in EUR, IPO-Katalog *_eur + fx (Originale bleiben), Orders speichern original_currency, fx_rate, fx_pair, fx_source, fx_as_of, native_limit_price, reference_price_eur/native.
- Frontend: StockDetail/Handeln nur €, Tagesveränderung aus denselben Quote-Feldern wie Marktübersicht; Dashboard-PriceMap aus /api/portfolio/quotes (Tag/Heute/Watchlist); IPO-Positionen & IPO-Aufträge in €, IPO-Ticker-Zuordnung; IPO-Detail mit Euro-Gegenwert + Originalangabe; Kaufkraft-Warnung nur €; deutsche %-Formatierung.
- Tests iteration_95 (Backend 14/14) + iteration_96 (alle Fixes ok). Testdaten über backend/tests/seed_eur_test.py seed|clean, danach bereinigt.
- Offen: Handeln Tages-Hoch/Tief aus 6-h-Kennzahlen-Cache (inkonsistente Werte ausgeblendet); Dividendenkarte nutzt alte Feldnamen (wird nicht angezeigt); öffentliche News-Seite hat eigenen EUR/USD-Umschalter (außerhalb Depot); zwei Kursalarm-Systeme (price_alerts sichtbar, stock_alerts nicht).


## Update 2026-10-26 – Admin-Konto petrowski616@outlook.com
- Auf Kundenwunsch Admin mit eigenem Passwort (aus Secret LOVABLE_ADMIN_PASSWORD, kein Passwort im Code). Vorschau: Login, /admin und Depot geprüft.
- Produktion: lovable_import_loader._set_admin_password setzt beim Start einmalig (Flag admin_password_from_env) das Passwort aus LOVABLE_ADMIN_EMAIL/LOVABLE_ADMIN_PASSWORD (live-Slots vorhanden). Greift erst nach dem nächsten Veröffentlichen.

## Update 2026-10-26 – Startseiten-Fehler auf essenceinvest.com + Kunden-Abläufe geprüft
- Ursache: Produktion ruft API über finance-platform-v2.emergent.host auf (Cross-Origin von essenceinvest.com) -> CORS blockiert alles. Fix: frontend/src/lib/apiBase.js nutzt Same-Origin, wenn Hostname abweicht; 11 Dateien auf getApiBase() umgestellt. Getestet (iteration_64/67). LIVE erst nach Redeploy.
- Sicherheitslücke behoben: /api/auth/forgot-password gab Reset-Token im JSON zurück (Kontoübernahme möglich). Jetzt nur {status:'ok'} + Reset-Mail (vom Kunden selbst ausgelöst, Link 1 h gültig, Hintergrund-Task).
- Dokument-Upload: Codes aus Admin > Dokument-Uploads funktionierten nie (falsche Collection) -> behoben, Einmal-Code wird als „verwendet“ mit Name markiert; Admin-Mail bei Upload; Klartext-Code bleibt nach Aktualisieren sichtbar; Upload-Rate-Limit greift wieder.
- Rate-Limits nutzen rechten X-Forwarded-For-Eintrag (nicht mehr spoofbar); Formular-Code-Sperre pro echter Kunden-IP statt global.
- Karriere-Popup nicht mehr auf /dokument-upload, /apply, /onboarding.
- E-Mail-Vorschauen (8 Vorlagen) gerendert unter /root/mailvorschau (*.png).

## Update 2026-10-24 – Depotauszug-Analyse (aus Lovable nachgebaut)
- Admin-Seite /admin/depot-statement-analysis (Sidebar „Vermögen & Depot“), Upload PDF/Bild ≤10 MB, CSV/TXT oder Text; KI (Gemini gemini-3.1-pro-preview, Emergent LLM Key) liefert Inhaber, Stichtag, Gesamtwert, Positionen, Aufteilung, Zusammenfassung, Hinweise. Nichts wird gespeichert. Nur Admins (401/403).
- Dateien: backend/routes/admin_depot_analysis.py, frontend/src/pages/admin/AdminDepotStatementAnalysis.jsx. Getestet iteration_63: 100 %.
- Noch nicht live (Redeploy nötig).

## Update 2026-10-24 – Lovable-Kunden importiert (Vorschau) + Seitenleiste
- Lovable Cloud (Supabase aspdfftfjtajmyuctaau) per Admin-Login gelesen (nur lesend). Inhalt: 8 Profile (7 E-Mails, Kurt Del Missier doppelt -> zusammengeführt), 1 Newsletter, 1 bunq-Antrag (Testdaten), sonst alle Tabellen leer.
- backend/data/lovable_import/import.json + lovable_import_loader.py (Startup, idempotent): legt Konten (imported_from=lovable, Zufallspasswort, must_change_password), Newsletter, Vertragsantrag an. KEINE E-Mails an Kunden (ausdrücklicher Kundenwunsch 2026-10-24: Kunden nur kontaktieren, wenn er es sagt). petrowski616@outlook.com = admin (wie in Lovable).
- In Vorschau importiert.
- Seitenleiste: doppelter Eintrag „Markt & Handel“ entfernt; /dashboard/markt -> /dashboard/handeln.
- Noch nicht live: Redeploy nötig (verschickt KEINE E-Mails).

## Update 2026-10-23 – Lovable-Abgleich geprüft
- 33 Lovable-Seiten auf Produktion (essenceinvest.com) + Vorschau durchgeklickt: 29 ok, 4 fehlten (landeten auf Startseite): /sparangebote, /datenschutz, /aktien, /inflation-und-vermoegensaufbau -> jetzt Weiterleitungen (comparison, legal/privacy, news/aktien, finanzwissen/was-anleger-ueber-inflation-wissen-sollten). Nur Vorschau, Redeploy nötig.
- Produktion enthält bereits: Vertrags-E-Mail-Endpoints, Depot-Routing-Fixes. Fehlt in Produktion: Karriere-Popup, die 4 Weiterleitungen.
- Bewusst nicht übernommen (siehe lovable_migration/07_AUDIT_REPORT.md): Lovable-DashboardDataContext, Münchner Telefonnummer, lokale JSON-Daten, PageMeta-Stub.
- Lovable-Kundendaten (Supabase) nicht migriert.

## Update 2026-10-23 – Karriere-Popup „Finanzberater Hamburg“
- Popup neu gestaltet exakt nach Mockup Modell 1 (weiße Kopfleiste mit X, Hafen-Panorama mit Elbphilharmonie, „Karriere in Hamburg“, „Finanzberater gesucht“, ein Satz, Buttons „Jetzt bewerben“/„Später“). Bild lokal: /assets/career/hamburg-hafen.jpg (Pexels).
- Popup (ursprünglich Entwurf 1: Hamburg-Foto + Navy/Gold) auf allen öffentlichen Seiten, einmal pro Browser-Sitzung; nicht auf /dashboard, /admin, /login. Erscheint erst nach dem Besucher-Willkommensfenster.
- „Jetzt bewerben“ -> Formular (Name, E-Mail, Telefon, Nachricht, Lebenslauf PDF/Word ≤ 8 MB, Einwilligung) -> POST /api/career/apply -> Mongo `career_applications` + E-Mail an Admin-Adresse (mit Anhang) + Bestätigung an Bewerber.
- Dateien: backend/routes/career.py, frontend/src/components/career/*. Getestet (iteration_62): Backend 100 %, Frontend ok; Mobile-Überlauf behoben.
- Noch nicht live auf Produktion (Redeploy nötig).

## Update 2026-10-23 – Domain essenceinvest.com: LIVE (HTTP 200, apex + www, 4 A-Records DNS only nach Support-Vorgabe; Domain in Emergent manuell neu verknüpft)
## Historie Domain-Debugging
- Kunde hat CLOUDFLARE_API_TOKEN (Zone-DNS) hinterlegt; Zone-ID d8c7e9e7b2e2e4ec8de12071906fed78.
- Getestet: A-Records (grau/orange) -> 1034; CNAME -> finance-platform-v2.emergent.host (grau/orange) -> 1014.
- Aktuell eingetragen (seit Folgetest 2026-10-23): CNAME @ und www -> finance-platform-v2.emergent.host, orange (proxied) = Zielkonfiguration nach O2O-Freigabe; ergibt bis dahin 1014. Mail/SPF/DKIM unverändert.
- Deployer-RCA: Emergent muss O2O / Custom-Hostnames 939187fd-727d-41c4-8a5e-120219ab555f und 64c7b588-3804-42a8-b49c-6122bfc3a14d neu validieren. Danach laut Deployer: CNAME @ und www -> finance-platform-v2.emergent.host, orange (proxied).
- Korrigiert: mail./autoconfig./autodiscover. jetzt CNAME -> privateemail.com (grau), SRV _autodiscover._tcp ergänzt; Always-HTTPS an, Min-TLS 1.2. Kein privateemail-DKIM vorhanden (nur resend._domainkey).
- Lovable-Daten (Supabase zvzbszdlnbbcxdemwhze) NICHT migriert: Kunde hat Service-Role-Key übersprungen; Alternative: Export aus Lovable.

## Update 2026-10-21 – ING Belgien PDFs
- Erstellt aus den Kunden-Vorlagen (ING NL Flexgeldvertrag, ING DE Produktinformationsblatt Flexgeld): ING_Belgien_Flexgeldvertrag.pdf und ING_Belgien_Produktinformationsblatt_Flexgeld.pdf.
- Ablage: /app/memory/ing_belgien/ (Quelle + build.py in src/) und öffentlich unter /assets/documents/ing-belgien/.
- Bankdaten (vom Kunden bestätigt): ING Belgien SA/NV, Avenue Marnix 24, 1000 Brüssel, Unternehmensnr. 0403.200.393; belgischer Garantiefonds bis 100.000 EUR. Steuer-Text wie Vorlage (deutsche Abgeltungsteuer). Konditionen unverändert.
- Unverändert aus Vorlage: Ref-Nummern/Barcodes, Datum 11.06.2026.

## Update 2026-10-20 – Dashboard-Routing
- FIXED: Fehlende Routen /dashboard/mein-depot, /dashboard/markt, /dashboard/verifizierung in App.js ergänzt (vorher Redirect auf Übersicht). Mein-Depot-Positionen verlinken im Dashboard auf /dashboard/aktien/:symbol.
- Getestet (Desktop): alle 20 Sidebar-Links, Topbar und Deep-Link-Reload bleiben im Dashboard. Mobile (390px) NICHT getestet, weil die Credits aufgebraucht sind.
- FIXED: Service-Karten -> /dashboard/support; "Neu eröffnen" (Festgeld/Tagesgeld/Flexgeld) und Favoriten-Vergleichsbuttons öffnen den Vergleich in neuem Tab; News "Auf der Website ansehen" in neuem Tab. Geprüft per Screenshot (Desktop + Mobil 390px).
- Bewusst unverändert: Favoriten "Bewerben" -> /apply (Antragsstrecke), Logo -> Startseite.
- OFFEN (P2): "Markt & Handel" und "Markt" in der Sidebar führen auf dieselbe Seite.


# Essence Invest / Fröhlich Vermögensberatung — Product Requirements Document

**Letzte Aktualisierung**: Februar 2026 (Session: Prod-DB-Sync via idempotenten Startup-Seeder + Redeploy)

## 1. Original Problem Statement

User betreibt eine Pan-European Savings/Credit-Comparison-Plattform „essenceinvest.com" (vormals Kapital-Direkt24, operiert durch die **Fröhlich Vermögensberatung GmbH**, Bad Kreuznach). Die Plattform umfasst:

- **Zinsvergleich** (Tages-/Fest-/Flexgeld) für EU-Raum
- **Kredit-Vergleich** für Deutschland
- **Mein-Depot** für Kunden (Verträge, Positionen, Fälligkeiten, Steuer)
- **Admin-Dashboard** (38 Admin-Pages — Banken, Angebote, Leads, KYC, etc.)
- **News & Märkte** mit täglicher Pipeline + Euronews-Videos
- **Dokumente** (Vertragsvorlagen, Produktinfos, Risiken, Kundendokumente)
- Marketing-Seiten (About, Leistungen, Philosophie, Sicherheit, Spezial-AIF, Kundenstimmen)

**Technologie-Stack**: FastAPI + MongoDB (Backend), React 19 + Tailwind + shadcn/ui (Frontend), Emergent-Platform (Hosting).

## 2. Aktuelle Status (Oktober 2026)

- **Preview-URL**: https://invest-portal-180--8qn7tg8i.preview.emergentagent.com
- **Production-URL**: https://finance-platform-v2.emergent.host (Deployment läuft)
- **Custom-Domain**: `essenceinvest.com` zeigt aktuell noch auf Lovable (DNS-Umzug steht an)

## 3. Was in dieser Session gemacht wurde

### Session (Feb 2026, Part 2): Vertrags-E-Mail-Endpoints wiederhergestellt
Beim Lovable→Emergent Umzug waren **13 Vercel-Edge-Functions nicht mitmigriert worden**
(alle `send-*-email`-Endpoints für BBVA/bunq-NL/bunq-DE/ING/Postbank/Knab × Flex+Fest + Contact).
Konsequenz: Kunde füllt Vertragsformular aus → Erfolgs-Screen zeigt sich, aber **weder
Admin noch Kunde erhielten E-Mail**, und der Vertrag landete **nicht** in `contract_form_submissions`.

Umgesetzt:
1. ✅ Neuer Router `/app/backend/routes/contract_submissions.py`
   - 12 Vertrags-Endpoints + `/api/send-email` (Contact)
   - Pattern: Config-Tabelle + One-Function-Handler + Loop-Registration
   - Persistenz in `contract_form_submissions` (vor Mail-Versand → Idempotenz-sicher)
   - Admin-Mail an `kundenservice@essenceinvest.com` mit Vertrags-PDF + Signatur-Attachments
   - **NEU**: Kunden-Bestätigungsmail mit Vertrag im Anhang (Lovable hatte das nicht)
   - Rate-Limit (5/min/IP), Validierung via Pydantic
2. ✅ `templates/bestandskunden_bestaetigung.html`: „Kapitalmitte"→"Fröhlich" (Header + Signatur)
3. ✅ `routes/customer_confirmations.py`: Betreff + Signatur-Zeile aktualisiert
4. ✅ End-to-End-Test: alle 13 Endpoints HTTP 200, Submissions in DB

### Session (Feb 2026, Part 1): Prod-DB-Sync via Startup-Seeder + Redeploy
1. ✅ Preview-DB-Snapshots exportiert nach `backend/data/seed_production/`:
   - `banks.json` (75), `savings_offers.json` (298), `credit_offers.json` (5)
2. ✅ Idempotenter Startup-Loader `backend/production_seed_loader.py` erstellt:
   - Match-Logik: banks→slug · savings→source_id/composite · credit→source_id/(bank_id+product_name)
   - Keine Overwrites bestehender Datensätze
   - Kill-Switch: ENV `PRODUCTION_SEED_ENABLED=false`
3. ✅ In `backend/server.py` → `on_startup()` nach `seed_reviews_from_snapshot` verdrahtet
4. ✅ Smoke-Test gegen temporäre leere Test-DB bestanden: 75+298+5 inserted; zweiter Lauf 100% skipped_existing
5. ✅ Preview-Logs zeigen bei jedem Boot: `production_seed: done — ... skipped_existing=75/298/5`
6. ✅ Redeploy via `deployer_agent` angestoßen (job_id `4cb1a3eb-...`)

### Vorsession (Okt 2026): Lovable → Emergent Komplett-Migration
1. ✅ Lovable-Code via ZIP-Export analysiert (1254 Dateien, 47 MB)
2. ✅ 90 %-Übereinstimmung mit Emergent-Code festgestellt
3. ✅ Lovable-DB über Public-REST-API ausgelesen (75 Banken + 298 Angebote + 15 Länder)
4. ✅ ContractCard-Upgrade mit Länderflagge + Einlagensicherung-Badge + Chevron
5. ✅ 8 neue Komponenten übernommen (LegacyApp, LegacyShell, SitePrivacyNotice, SecurityPositionCard, Steuerübersicht, sidebar.tsx, chart.tsx, use-mobile.tsx)
6. ✅ 10 Dashboard-Komponenten mit Lovable-Version überschrieben (siehe `/app/memory/lovable_migration/06_SESSION_STATUS.md`)
7. ✅ `legalPages.jsx` auf Lovable-Volltext aktualisiert (Dr. Susanne Müller als V.i.S.d.P., EUID, Crefo-Nr., Redaktion, Zentrale-Telefon)
8. ✅ Backend-Daten-Backfill für Norisbank (country_code=DE, deposit_protection=100.000 €)
9. ✅ Problem „Nur 9 Angebote in API" war Cache-Artefakt — API gibt tatsächlich 297/298 Angebote aus
10. ✅ Alle Phase-A+B PDFs vorher sauber umgebrandet (keine „kapital-direkt24.de"-Reste mehr)

## 4. Daten-Konsolidierung

**Lovable (via Public REST API) → vollständig lokal gespeichert**:
- `/app/memory/lovable_migration/data/banks.json` (75)
- `/app/memory/lovable_migration/data/savings_offers.json` (298)
- `/app/memory/lovable_migration/data/countries.json` (15)
- `/app/memory/lovable_migration/data/credit_offers_fixture.json` (1)

**Emergent Preview-DB** (identisch):
- banks: 75 · savings_offers: 298 · countries: 15 · credit_offers: 5

**Lovable-Tabellen ohne Daten** (also keine User-/Vertragsdaten zu migrieren!):
customers, profiles, portfolios, portfolio_positions, transactions, kyc_documents, kyc_reviews, formular_sessions, audit_logs, user_watchlist, user_roles, products, product_assignments, price_alerts, price_history, discount_codes, formular_access_codes, formular_access_logs, form_submissions, app_settings, staff_permissions.

## 5. Backlog (für Folge-Sessions)

### P0 — Nach Prod-Deployment zu verifizieren
- ✅ Prod-MongoDB wird beim Backend-Boot automatisch mit 75 Banken + 298 Sparangeboten + 5 Kreditangeboten befüllt (via `production_seed_loader`)
- Nach Deployment: Prod-Startup-Logs auf `production_seed: done` prüfen
- ✅ Vertragsformulare schreiben wieder in `contract_form_submissions` und senden Admin+Kunden-Mail (via `contract_submissions`-Router)
- Nach Deployment: 1 Testantrag live absenden → beide Mails und Admin-UI-Eintrag prüfen
- `/legal/impressum` lädt mit vollem Dr. Susanne Müller / EUID / Crefo-Text
- `/dashboard/flexgeld` zeigt Flaggen + Einlagensicherung-Badges auf Verträgen (login erforderlich)
- `/comparison` zeigt alle 297 Angebote inkl. „unverifiziert"-Hinweis

### P1 — DNS-Umzug
- Registrar klären (User: „brauchen wir jetzt noch nicht")
- CNAME/A-Record Instructions bei Emergent anfragen
- Erst nach Prod-Validierung durch User umschalten

### P2 — Weitere Qualitätssprünge
- Angebotsverifizierungs-Workflow im Admin (Button „Als verifiziert markieren")
- „Was ist neu?"-Widget auf Startseite
- Sparalarm per E-Mail bei Zinsänderungen
- Automatisierte Scraping-Pipeline für Konditionen (nach rechtlicher Prüfung)
- Rate-Limit-Mocks für Backend-Tests (429-Flakyness)

## 6. Credentials & Zugänge

Siehe `/app/memory/test_credentials.md`

## 7. Session-Dokumente (Referenz)

- `/app/memory/lovable_migration/01_SITEMAP_AND_PLAN.md`
- `/app/memory/lovable_migration/02_IMPRESSUM.md` (Lovable-Volltext)
- `/app/memory/lovable_migration/03_ABOUT.md`
- `/app/memory/lovable_migration/04_LEISTUNGEN_HOWITWORKS.md`
- `/app/memory/lovable_migration/05_FULL_ANALYSIS.md`
- `/app/memory/lovable_migration/06_SESSION_STATUS.md`
- `/app/memory/lovable_migration/data/*.json` (DB-Snapshots)
- `/app/memory/lovable_migration/overwrite_backup/1792445481/` (Rollback-Punkt)

## 8. Changelog 2026-10-26
- Admin-Sidebar: alle Plattform-Links zeigen auf echte Seiten (vorher Startseite).
- Admin legt Kunden an → Willkommens-Mail mit vorläufigem Passwort (must_change_password). Kunden löschen (nicht Admins).
- Onboarding: Land bis 80 Zeichen.
- Test-Kunde tester@mester.de via TEST_CUSTOMER_EMAIL/PASSWORD (Startup-Seed).
- Marktübersicht-Charts unter eigener Domain repariert (marketSparklineService/stockHistoryService).
- NEU routes/admin_customer_assets.py: Admin trägt pro Kunde Festgeld/Tagesgeld (depot_contracts), Aktien, Anleihen, Dokumente ein; Profil-PATCH; Sparangebote CRUD (/api/admin/offers). Kunde: /api/portfolio/depot-contracts, /api/portfolio/documents.
- Frontend: AdminCustomerAssetsPanel auf /admin/users/:id; Kunden-Dokumente-Seite zeigt persönliche Dokumente; Angebot-Modal speichert wirklich.
- Offen: Zoho-MX-Einträge (wartet auf „Ja“ vom Kunden); KI-Guthaben (Universal Key) leer.

## 24. Changelog 2026-10-27 (Arbeitgebervorstellung + Mobil-Check)
- Neu `components/careers/EmployerProfile.jsx` („Dein Arbeitgeber: Fröhlich Vermögensberatung GmbH“) auf Karriere-Startseite (kompakt) und Über uns (vollständig). Nur bestätigte Angaben aus dem Impressum (Name, Sitz, GF Manfred Franz Fröhlich, AG Bad Kreuznach HRB 23436, § 3 Abs. 2 WpIG, § 34c GewO). Hero-Zeile nennt beide Namen; Über-uns-Überschrift auf Fröhlich umgestellt.
- Mobil geprüft: Begrüßungsfenster + Hamburg-Popup geschlossen → grüner „Jetzt bewerben“ (308×48 px) → /karriere/stellen.


## 23. Changelog 2026-10-27 (Karriere in Hauptwebsite integriert – Vorschau, nicht veröffentlicht)
- /karriere/* jetzt innerhalb des Haupt-`Layout` (gleiche Navigation, Kopfzeile, Footer). Eigene Karriere-Kopfleiste/Footer entfernt; stattdessen Brotkrumen (Startseite › Karriere › …) und Link-Leiste „Karriere bei Essence Invest“ am Seitenende (alle Unterseiten erreichbar).
- Hauptmenü: neuer Punkt „Startseite“ (Desktop + Mobil) neben „News & Märkte“ und „Karriere“.
- Navigation getestet (Desktop + Mobil, Vorschau): Startseite → Jetzt bewerben → Stellen → Karriere → Startseite. Alle Links relativ (keine Preview-Domain). Wartet auf Freigabe zum Veröffentlichen.


## 22. Changelog 2026-10-27 (Original-Logo auf Karriereseiten)
- CareerLayout + RecruitingLayout nutzen BrandLogo (/assets/logo/frohlich-logo-clear.png, identisch zur Hauptseite) statt Text-Wortmarke. Live auf essenceinvest.com/karriere geprüft (Desktop + Mobil); Startseite-Karrierebalken öffentlich sichtbar.


## 21. Changelog 2026-10-27 (Karriere dauerhaft öffentlich)
- Auf Kundenwunsch: `_settings()` liefert site_public immer True (Einschränkung entfernt), Schalter im Dashboard durch Info „Aktiv“ ersetzt. Entwürfe bleiben unsichtbar, Bewerbungen aus. Deploy angestoßen; Prod-Check (https://essenceinvest.com/api/careers/status) nach ~10 Min noch site_public=false → Deploy noch nicht live.


## 20. Changelog 2026-10-27 (Karriere öffentlich – Vorbereitung)
- Balken-Text „Karriere bei Essence Invest – Wir suchen Verstärkung“; leere Jobbörse zeigt „Unsere Stellenangebote erscheinen in Kürze“.
- Vorschau: site_public=true gesetzt (applications_enabled=false, 10 Entwürfe). Produktion: Schalter muss in der Produktions-DB über essenceinvest.com/recruiting/einstellungen aktiviert werden (Agent hat keinen Schreibzugriff auf Prod-DB). Deploy angestoßen.


## 20. Changelog 2026-10-27 (Karriere: Sie-Ansprache, Arbeitgeber, Leerzustand – nur Vorschau)
- Karriere-Startseite: neue H1/Unterzeile/Einleitung („Unser Anspruch“), EmployerProfile „Fröhlich Vermögensberatung GmbH – Lernen Sie uns kennen“ (nur Impressum-Fakten + Marke Essence Invest), Karrierewege mit „Mehr erfahren“ (#karrierewege).
- `JobsEmptyState`: „Ihre Karriere beginnt mit einer Perspektive.“ ersetzt „0 Stellen gefunden“, wenn keine veröffentlichten Stellen und keine Filter; mit Stellen normale Liste.
- Gesamter Karrierebereich + Home-Karrierebalken auf „Sie“; SEED_VERSION=4 (10 Entwürfe auf Sie, bleiben Entwurf). Platzhalter auf „Über uns“ nur für Staff sichtbar.
- NICHT veröffentlicht – Produktion wartet auf Freigabe. Test: iteration_83 (100%).
- Abschluss-Bereich Karriere-Startseite abhängig von `applications_enabled`: aus → „Entdecken Sie Ihre beruflichen Perspektiven“ + „Mehr über uns erfahren“ (/karriere/ueber-uns); an → „Nicht die passende Stelle dabei?“ + „Initiativ bewerben“.

## 21. Changelog 2026-10-27 (Unternehmensbezeichnung – nur Vorschau)
- Karrierebereich: Arbeitgeber = Fröhlich Vermögensberatung GmbH, www.essenceinvest.com = Internetauftritt; „Essence Invest“ als Name aus allen Karriereseiten, Home-Karrierebalken, Bewerber-Mails (careers.py) und 3 Stellenentwürfen entfernt (SEED_VERSION=5).
- Neue Abschnitte: Hero/Intro nach Kundentext, EmployerProfile „Ihr möglicher zukünftiger Arbeitgeber“, ValuesSection (4 Karten, ersetzt Kultur-Karten mit unbestätigten Leistungen), WebsiteSection, Karrierewege-Texte neutral (keine Zusagen).
- Test iteration_84: 100 %. Nicht veröffentlicht.

## 22. Changelog 2026-10-27 (10 Stellen für Veröffentlichung vorbereitet – nur Vorschau)
- Neues Feld `area` (Tätigkeitsbereich, AREAS in careers.py/careersContent.js) + Filter (API `area`, Sidebar, Suchleiste). Filtergruppen ohne Daten werden ausgeblendet.
- SEED_VERSION=6: Tätigkeitsbereich je Stelle, „Das erwartet Sie bei uns“ nur bestätigte Fakten (Sitz, Beratungsansatz, Regulierung), Karriereweg-Texte (unbestätigte Zusagen) entfernt. Arbeitsort/Beschäftigungsart fehlen bei allen 10 → markiert, Veröffentlichung serverseitig blockiert bis ergänzt.
- Stellenkarten: Titel, Arbeitsort, Beschäftigungsart, Bereich, Button „Stelle ansehen“. Detailseite: Aufgabenbereich / Das bringen Sie mit / Das erwartet Sie / Arbeitsort und Beschäftigungsmodell / Bewerbungsprozess; Bewerben-Buttons bei deaktivierten Bewerbungen „Bewerbung in Kürze möglich“ (inaktiv). Bewerbungs-API liefert 403 solange deaktiviert.
- Test iteration_85: Backend 15/15, Frontend 100 %. Alle 10 Entwurf, Bewerbungen aus, nicht deployt.
- 2026-10-27: SEED_VERSION=8 – Beschäftigungsart nach Kundenfreigabe: Nr. 2+3 „Festanstellung oder selbstständige Tätigkeit“, Nr. 4 „Selbstständige Tätigkeit“, übrige „Festanstellung“; Auswahl im Editor ergänzt. Alle 10 vollständig, weiterhin Entwurf, Bewerbungen aus, nicht deployt.
- 2026-10-27 (nach Deploy): SEED_VERSION=9 – 6 neue Entwürfe (Berater: Hamburg, Berlin, Frankfurt am Main, Bad Kreuznach; Finanzberater: Frankfurt am Main, Bad Kreuznach), Bereich Finanzberatung, Beschäftigungsart leer (unbestätigt → Veröffentlichung blockiert). Level vorläufig: Berater=Quereinsteiger, Finanzberater=Berufserfahrene. Insgesamt 16 Entwürfe; Arbeitsort-Filter: Bad Kreuznach, Berlin, Frankfurt am Main, Hamburg. Nur Vorschau.
- 2026-10-27: SEED_VERSION=10 – Mehrfach-Karrierelevel (`levels`-Liste, API-Filter level matcht level oder levels; Editor mit Checkboxen). 6 neue Stellen: Quereinsteiger + Berufserfahrene, „Festanstellung oder selbstständige Tätigkeit“ mit Hinweis „endgültige Vertragsform wird im Bewerbungsprozess festgelegt“. Texte fachlich geschärft (Partnerbanken, regulatorische Dokumentation, Anforderungen auch für Quereinsteiger passend). 16 Entwürfe, Bewerbungen aus, nicht deployt.
- 2026-10-27: Arbeitsort-Filter-Fix – Ursache: Standorte wurden nur aus veröffentlichten Stellen geladen (alle Entwürfe → leere Liste). Jetzt `locations`/`areas` aus Entwürfen + veröffentlichten Stellen (Stellen selbst bleiben privat). Stellenübersicht hat jetzt ein immer sichtbares Arbeitsort-Dropdown neben der Suche. In Vorschau getestet (PC + Smartphone), nicht veröffentlicht.
- 2026-10-27 ~14:50: Filter-Fix auf essenceinvest.com veröffentlicht (Bundle main.9e5793b6.js). Live geprüft ohne Anmeldung: Dropdown mit Bad Kreuznach, Berlin, Frankfurt am Main, Hamburg auf /karriere/stellen und /karriere, PC + Smartphone. 16 Entwürfe privat, Bewerbungen aus.
- 2026-10-27: Stellenbörse ohne veröffentlichte Stellen → `JobsPerspectives` („Entdecken Sie Ihre beruflichen Perspektiven“, 4 Karten, Standort-Chips „zur Orientierung“, mit Dropdown synchronisiert). API liefert `published_total`; bei 0 erscheint der Bereich auch mit Filtern, sonst reguläre Liste. Nur Vorschau.
- 2026-10-27 ~15:10: Stellenbörse (JobsPerspectives) auf essenceinvest.com veröffentlicht (main.4de9ddc0.js). Live geprüft PC + Smartphone ohne Anmeldung. 16 Entwürfe privat, Bewerbungen aus.
- 2026-10-27: Stellenkarten mit „Stelle ansehen“ + grünem „Jetzt bewerben“ (inaktiv solange applications_enabled=false). Bewerbungsformular: Telefon optional, neues Pflichtfeld „Gewünschter Arbeitsort“ (preferred_location, aus Stelle vorausgewählt), Stelle per ?stelle= vorausgewählt, Berufserfahrung/Eintritt aus Formular entfernt. Backend + Recruiting-Detail zeigen Arbeitsort. Test iteration_86: 100 %. Nur Vorschau.
- 2026-10-27: Mitarbeiter (Staff) dürfen in der Vorschau Testbewerbungen auch für Entwurfsstellen absenden (Bewerbungen müssen trotzdem aktiviert sein). E2E-Test Vorschau: Bewerbungen kurz aktiviert → Testbewerbung (Berater Hamburg, PDF) 201, im Dashboard sichtbar, Stelle/Arbeitsort korrekt, PDF-Download ok (anonym 401), Mails ohne Fehler versendet → wieder deaktiviert, Testbewerbung endgültig gelöscht (0 Bewerbungen, 0 Datei-Chunks), Löschprotokoll-Eintrag.
- 2026-10-27 ~15:35: Stellenbörse + Bewerbungsformular auf essenceinvest.com veröffentlicht (main.3adb90e9.js). Live geprüft PC + Smartphone: 4 Standorte wählbar, keine Stellen öffentlich, Formular gesperrt, API-Bewerbung 403. 16 Entwürfe, Bewerbungen aus.
- 2026-10-27: Echte Stellenbörse vorbereitet (nur Vorschau): neue Stelle „Sekretärin / Sekretär (m/w/d)“ Frankfurt (SEED_VERSION 11, Festanstellung – vom Kunden zu bestätigen). In der VORSCHAU-DB veröffentlicht: berater-hamburg, berater-berlin, finanzberater-frankfurt-am-main, sekretaer-frankfurt-am-main, finanzberater-bad-kreuznach, berater-bad-kreuznach (11 übrige Entwürfe). „Jetzt bewerben“ immer Link → Formular mit ?stelle=&ort= (Formular bleibt gesperrt solange applications_enabled=false). Areas für Besucher nur aus veröffentlichten Stellen. Test iteration_87: 100 %. PRODUKTION: noch 0 veröffentlicht – Go-Live = Deploy + diese 6 in Prod veröffentlichen + Bewerbungen aktivieren.
- 2026-10-27: Vor-Freigabe-Prüfung: 6 Stellen korrekt (Sekretär = Festanstellung bestätigt), keine Risiko-Begriffe. E2E-Testbewerbungen für alle 6 (Vorschau, kurz aktiviert): 201, Stelle/Ort/PDF korrekt, danach gelöscht + deaktiviert. Rate-Limit 3 Bewerbungen/10 Min pro IP greift. Mail-Retry bei 429 auf 5 Versuche mit Backoff erhöht (customer_mails.send_later) – danach Mails ohne Fehler.
- 2026-10-28 GO-LIVE: Deploy (main.bdf31c9d.js), dann über Prod-Admin-API die 6 Stellen veröffentlicht (berater-hamburg, berater-berlin, finanzberater-frankfurt-am-main, sekretaer-frankfurt-am-main, finanzberater-bad-kreuznach, berater-bad-kreuznach) und Bewerbungen aktiviert, notify_email=kundenservice@essenceinvest.com. 11 Entwürfe privat. Live geprüft PC + Smartphone: Filter je Stadt korrekt, Formular vorausgefüllt und absendbar, Hamburg-Popup auf Startseite. Live-Testbewerbung (TEST, Sekretär FFM) → Dashboard ok, dann gelöscht (0 Bewerbungen).
- 2026-10-28 IPO-Erweiterung (nur Vorschau): neue Status `planned` („Börsengang geplant“) und `unavailable` („Noch nicht verfügbar“) – sichtbar, nicht zeichenbar (Backend ipo_requests + Frontend). 8 Einträge per scripts/seed_ipo_additions_2026_10.py (idempotent, external_key manual:*): Anthropic (filed, Nasdaq ANT), Aspen Neuroscience (filed, Nasdaq ASPE, 15–17 USD), Bambusa Therapeutics (upcoming, Nasdaq BBTX, voraussichtl. 30.10.2026) = Investitionsanfrage möglich; Syngenta, Oura = planned; Dangote Refinery, OPay, OpenAI = unavailable. Quellen: Web-Recherche (Anthropic S-1/CNBC, Reuters, IPOScoop, FierceBiotech). Für Prod: Deploy + Script/Admin-API ausführen.
- 2026-10-28 IPO-Prüfung: Angaben gegen SEC-Unterlagen/Unternehmensmeldungen korrigiert – Anthropic filed (S-1 26.10., Nasdaq GS, ANT, keine Spanne/Termin); Aspen + Bambusa upcoming (S-1/A 26.10., Nasdaq GS, 15–17 USD, Termin unbestätigt, kein ipo_date); Dangote unavailable (Zeichnung 27.10. beendet); Syngenta, Oura → unavailable (kein offizielles IPO); OPay, OpenAI unavailable. Button „Investieren“ → „Investitionsanfrage stellen“ (gesamter IPO-Bereich) + Hinweis „unverbindlich … weder Aktienkauf noch IPO-Zeichnung …“ im Formular und Seitenhinweis. Status `planned` bleibt verfügbar, derzeit ungenutzt.
- 2026-10-28 SEC-Quellenprüfung (nur Vorschau): EDGAR-Originaldokumente geprüft – Anthropic CIK 2130357, S-1 26.10.2026, Reg.-Nr. 333-299633, Nasdaq GS „ANT“, Spanne leer; Aspen CIK 2124080, S-1/A 26.10.2026, Reg.-Nr. 333-299393, „ASPE“, 15–17 USD; Bambusa CIK 2044950, S-1/A 26.10.2026, Reg.-Nr. 333-299405, „BBTX“, 15–17 USD, Form 8-A12B 27.10.2026 (001-43521). Keine Wirksamkeit/kein 424B4. Unbestätigter Termin 30.10. entfernt, prospectus_url = SEC-Link. Hinweis „keine Aktienzeichnung und keine Kauforder“ auf jeder IPO-Karte und im Dialog nicht verfügbarer IPOs. Fix: Kartenklick (SurfaceCard reicht onClick nicht durch) lokal in IpoPage über inneres role=button-Element. Test-Einträge No-Ticker AG/Preview Test1–3 AG ausgeblendet (is_visible=false). Test: iteration_88.json.
- 2026-10-28 Abschlusstest IPO-Bereich (iteration_89.json, Backend 100 %, Frontend 100 %): 8 Einträge, Kartenklick/Enter, Suche/Filter, SEC-Links (HTTP 200), Angaben exakt gegen S-1/S-1/A geprüft (Aktienzahl jetzt exakt 9.375.000), Test-Einträge unsichtbar, Regression Übersicht/Vermögen/Aufträge ok. Danach: SEC-Siegel nicht mehr als Firmenlogo (ipoLogo.js überspringt sec.gov, manual:anthropic/openai Logos), Duplikat-Meldung „offene Investitionsanfrage“. Status: bereit zur Veröffentlichung, nicht veröffentlicht.
- 2026-10-28 Beratungskasten (IpoContactBlock.jsx) neuer Text: „Sie interessieren sich für einen Börsengang oder möchten eine unverbindliche Investitionsanfrage stellen? Unser Team steht Ihnen gerne für Fragen zur Verfügung.“ Nachprüfung Logos (keine SEC-Siegel), 9.375.000 Aktien, 409-Meldung „offene Investitionsanfrage“ ok; Testanfrage gelöscht. Bereit zur Veröffentlichung, nicht veröffentlicht.
- 2026-10-28 Deploy be34bd9 fehlgeschlagen (Ursache vom Deployer noch ausstehend; lokal: yarn build ok, Backend-Start ok, Deployment-Check pass). IPO-Einträge kommen jetzt per Startup-Seed in die Produktion: backend/ipo_additions_seed.py (nur Einfügen fehlender Einträge per external_key, bestehende Daten unberührt, blendet Testeinträge aus), Daten in backend/scripts/ipo_additions_items.py (ehem. seed_ipo_additions_2026_10.py). Neue Veröffentlichung angestoßen.
- 2026-10-28 RCA Deployer: be34bd9 scheiterte im ersten Schritt wakeup_environment mit Plattformfehler „ensure-environment unexpected status: 500“ (nicht Code). Folge-Deploys ea82e69c (10:03) und 953227a1 (10:20) erfolgreich; Live-Log „ipo_additions seed: 8 inserted“. Live-Prüfung (Testkunde): 9 IPO-Karten (8 neue + Altbestand „OpenAI Group PBC“), Detailansichten, Suche, Filter, Mobile ok. Offen: Altbestand „OpenAI Group PBC“ (OPAI, „Bevorstehend“, mit Anfrageknopf) widerspricht dem neuen Eintrag „OpenAI – nicht angekündigt“; Entscheidung des Inhabers ausstehend.
- 2026-10-28 Admin-Preis- und Renditeverwaltung (nur Vorschau): ipo_catalog Felder entry_price_eur, estimated_value_eur, value_updated_at (nur Admin, ≥0, ISO-Datum); API liefert value_change_eur/value_change_pct (serverseitig, 2 Nachkommastellen). Admin-Formular: components/admin/IpoValuationFields.jsx (Live-Vorschau, Datum vorbelegt heute, wird bei Preisänderung auf heute gesetzt). Kunde: components/dashboard/IpoValuationBlock.jsx nur in IPO-Detailansicht, nur wenn beide Werte gesetzt; Labels „Geschätzter Wert (manuelle Angabe)“, „Rechnerische Wertentwicklung“, Hinweis kein Börsenkurs/kein Gewinn/keine Garantie. Farben: grün (+, keep-raw), rot (−), neutral. Helper lib/ipoManualValue.js. Test iteration_90 (Backend 100 %, Farbe danach korrigiert). Nicht veröffentlicht.
- 2026-10-28 Gesamt-Audit (nur Prüfung, keine Änderungen; Testagent iteration 91, Bericht unvollständig wegen Zeitlimit). Kritisch: Live-Login admin@kapitalmitte.com/admin123 funktioniert (Produktions-ADMIN_PASSWORD schwach/Legacy-Hash). Hoch: Kontaktformular (Contact.js Z.27–31) zeigt Erfolg ohne Prüfung von /api/send-email, keine Speicherung, ungeprüftes HTML. Mittel: /kontakt,/impressum,/agb ohne Route (fallen auf Startseite), Ladezeiten Live 4–8 s, Handels-/Gewinn-Wortlaut in Aufträge/Dashboard („GEWINN“, „UNREALISIERTER G/V“, „Handeln“, „Neuer Aktien-Auftrag“, „Zeichnungsanfrage senden“, „IPO-Zeichnungsanfragen“), Dangote-Hinweis „Zeichnungsfrist beendet“ vs. Status, Altbestand „OpenAI Group PBC“ live, 100 Demo-Sparangebote in Vorschau. Preisverwaltung: Backend-Felder live vorhanden (letzte Veröffentlichung durch Nutzer gestartet), Oberfläche live ungeprüft. Testdaten bereinigt, Vorschau-Bewerbungen wieder deaktiviert.
- 2026-10-28 Aktien-Audit (nur Prüfung): Ursache „Keine Chartdaten verfügbar“ = Frontend-Bug. /api/stocks/{sym}/history liefert Punkte (yfinance, alle 7 Zeiträume 200), StockDetail.js loadHistory (Z.564) mappt t: p.timestamp als ISO-String; TradingChart.jsx normalizeOhlc (Z.24) verwirft alle Punkte mit typeof t !== 'number' → betrifft ALLE Aktien. Fix: t = Math.floor(Date.parse(ts)/1000). Weitere Befunde: Tages-Hoch/-Tief/Volumen „–“ (Quotes liefern kein day_high/volume), History-Währung USD vs. Quotes EUR bei US-Aktien, Volatilität 1J mit Wochenwerten × √252 annualisiert (falsch), Market-Orders gesperrt; Limit-Kauf wird alle 15 Min intern gegen yfinance-Kurs „ausgeführt“ (cron portfolio-matcher) → interne Buchung ohne Broker; UI-Hinweis „Aufträge werden manuell geprüft und ausgeführt“ widerspricht Auto-Matching.
- 2026-10-28 Fehlerbehebung Aktien (nur Vorschau, iteration_92): Auto-Matching deaktiviert (order_matching_service.run_pending_limit_buy_matching gibt disabled:true zurück, Cron + Admin-Match); Admin-Einzelbuchung bleibt, Mail/Benachrichtigung jetzt „Interne Depotbuchung … keine Börsenausführung“. Chart-Fix t=Date.parse/1000 (StockDetail.js); Volatilität je Intervall (252/52/12); 1T-Stats day_high/day_low/day_volume/open_of_day (erster Bar); Kacheln aus 1T-Daten; Chart/52W in Handelswährung + Hinweis „Umgerechnet in EUR“; Volumen-Label ohne Währung; Quellen-Tooltip „Kurse können verzögert sein“; Auftragshinweis „keine Anbindung an Börse/Broker“. Bericht Vorschau-DB: 22 frühere interne Ausführungen (16 Admin, 5 Auto-Matcher Sept. 2026 bei 1 Kunden, 1 Kompensation), alle mit Kursquelle „fallback“; Live-DB nicht einsehbar. Offen: Vortag-Kachel leer, 1T-Achse in UTC, Timeline „Cancelled“ englisch.
- 2026-10-28 Manuelle Aktienausführung gesperrt: execute_order() wirft ExecutionError EXECUTION_DISABLED (423) für alle Pfade; Admin-Button „Ausführen“ in AdminStockOrders.js deaktiviert (title „Gesperrt: keine Broker-Anbindung“). Aufträge bleiben einsehbar, neue Kundenaufträge werden als pending gespeichert. Vorschau verifiziert: Executions/Positionen unverändert (22/7). Veröffentlichung vom Inhaber freigegeben und angestoßen.
- 2026-10-28 Live-Test nach Veröffentlichung (13:23): Live-Backend neu (day_high in Stats). Admin execute live → 423 EXECUTION_DISABLED, match → disabled:true, Live-Aufträge: 1 pending, 0 ausgeführt (unverändert). Admin-Button „Ausführen“ live deaktiviert. Charts im Live-Depot alle 7 Zeiträume für DBK und AAPL ok, Eröffnung/Hoch/Volumen gefüllt, USD-Hinweis bei AAPL, Mobile 390 ok. IPO live 9 Karten; Admin-Preisformular live vorhanden, Vorschau +80/+16, −50/−10, 0/0 (nicht gespeichert). Vorfall: Testklick schaltete Aspen live kurz auf unsichtbar (Sichtbarkeits-Button in Tabellenzeile) – sofort per Admin-API wiederhergestellt (is_visible true, keine Werte geändert).
- 2026-10-28 Sicherheit LIVE (veröffentlicht 14:37): Standardpasswörter für Admin/Recruiting beim Start gesperrt (disable_weak_privileged_passwords), seed_admin überschreibt keine bestehenden Passwörter mehr, Admin-Passwörter ≥12 Zeichen/kein Standard (reset/change/force). Live admin@kapitalmitte.com/admin123 → 401 bestätigt. Vorschau (nicht veröffentlicht, Freigabe nötig): /api/contact-message (speichert in contact_messages, Erfolg nur bei Provider-ID, HTML escaped) + Contact.js; Legacy „OpenAI Group PBC“ wird beim Start ausgeblendet/unavailable; Vortag-Kachel aus 5T-Daten (prev_close); Chartachse Europe/Berlin (toBerlinChartTime); deutsche Statuswörter in Aufträge-Timeline; Sperre nach Ablauf zurückgesetzt; erweiterte Standardpasswort-Liste. Test iteration_93 (Backend 100 %, Frontend 92 % → Labels nachgebessert).
- 2026-10-28 Tagesveränderung konsistent: Kopfzeile rechnet (Kurs − Vortagsschluss)/Vortagsschluss aus 5T-Daten (prev_close, last_close); bei US-Aktien in Handelswährung USD mit Hinweis „Tagesveränderung in USD (Handelswährung) gegenüber Vortagsschluss“. Veröffentlichung P2–P4 + Sperrlogik freigegeben und angestoßen.
- 2026-10-28 15:17 LIVE veröffentlicht (P2–P4 + Sperrlogik). Live geprüft: admin123 → 401, Kunde 200, IPO 8 Karten (OpenAI Group PBC ausgeblendet), Kontaktformular live 200 accepted/handed_to_provider (Zustellung ins Postfach nicht prüfbar; Testnachricht „TEST Live-Kontaktformular“ liegt in Live-contact_messages), Tester 0 Aufträge. Charts: AAPL alle 7 ok; DBK 1T/5T direkt nach Start leer (yfinance-Aussetzer wurde 5/15 Min. als leer gecacht), DBK 1T um 15:23 selbst erholt, 5T erholt nach Cache-Ablauf 15:33. Fix in Vorschau (noch nicht veröffentlicht): leere Ergebnisse nur 60 s cachen (stock_public.py).
- 2026-10-28 Kurs-Cache stabilisiert: leere Provider-Antworten max. 60 s gecacht; vorhandene gültige Punkte bleiben erhalten und werden als data_status „stale“ mit data_as_of geliefert; Frontend-Hinweise für stale/unavailable (StockDetail.js, history-stale-note). /kontakt → /contact (App.js). Admin-Reset in Vorschau mit QA-Admin geprüft (schwach 400, stark 200, Token einmalig, altes Passwort 401). Veröffentlichung freigegeben und angestoßen.
- 2026-10-28 15:47 LIVE veröffentlicht (Cache-Fix + /kontakt). Live geprüft: DBK/SAP/AAPL/RHM alle 7 Zeiträume (SAP 1T einmal „stale“ = Fallback auf letzte gültige Daten mit Hinweis), Kopf DBK +0,88 € (+3,02 %) vs Vortag 28,95 € konsistent, /kontakt → /contact, Kontaktfehler (simuliert 502) zeigt Fehlermeldung ohne Erfolg und behält Eingaben, admin123 401, forgot-password ok, ungültiger Token abgelehnt, Kunde 200, IPO 8, Mobile ok. Aktienausführungssperre live unverändert (zuletzt 13:23 per Admin-API verifiziert; erneute Live-Prüfung braucht gültiges Admin-Passwort).
- 2026-10-29 EUR-Umstellung (nur Vorschau, nicht veröffentlicht): History je Bar mit historischem FX (Yahoo EUR{ccy}=X, Suffix-Map .ST SEK, .L GBp, .SW CHF …; native_close/fx_rate je Punkt; Cache-Key eur2:), Quotes-Fallbacks (TD/yfinance) per Spot-FX in EUR (native_price/native_currency/fx_rate; ohne FX → price None, fx_unavailable), StockDetail: Kennzahlen 52W aus EUR-Stats, EPS/Buchwert per latest_rate, Kaufkraft/Verfügbar + InsufficientBuyingPowerAlert immer EUR, FX-Hinweis; IPO-Preisspannen per Spot-EUR/USD mit Hinweis; Defaults 'USD'→'EUR' in Watchlist/Alarme/Positionen. Prüfbericht 29.10.: offen Marktkapitalisierung ohne Einheit (USD-Rohwert), IpoPositionsTable USD, IPO-Beschreibungstexte „15–17 USD“, Aufträge/Transaktionen nur Leerzustand geprüft, keine Gebührenlogik, Markt-Liste nutzt Quote-change_pct. Hinweis: Dateien in dieser Runde teils per sed geändert (Defaults).



















## 19. Changelog 2026-10-27 (Karriere-Einstieg auf der Hauptseite)
- Startseite: `HomeCareerCta` (oben im BankingHero, über den News) mit „Jetzt bewerben“ → /karriere/stellen. Hauptmenü (Desktop + Mobil): „Karriere“ → /karriere.
- Beides nur sichtbar, wenn Karriereseite öffentlich ist ODER Admin/Recruiting angemeldet ist (`lib/useCareerVisible.js`, /api/careers/status) — Besucher sehen bis zur Freigabe nichts.
- Stellen unverändert (10 Entwürfe); jede Stelle hat bereits „Jetzt bewerben“ → /karriere/bewerben?stelle=slug.


## 18. Changelog 2026-10-27 (Stellen 4–7 nach Kundenvorgabe)
- SEED_VERSION=3: Aufgaben/Anforderungen für Vertriebsmitarbeiter, Kundenbetreuer, Recruiting Manager, Social Media & Marketing Manager wortgetreu übernommen; nur unbearbeitete Seed-Entwürfe werden aktualisiert; weiterhin 10 Stellen, alle Entwurf.


## 17. Changelog 2026-10-27 (Stellentexte überarbeitet)
- careers_seed.py SEED_VERSION=2: Stellen 1–3 wortgetreu nach Kundenvorgabe, 4–10 im gleichen Stil formuliert (Kundennachricht brach bei Stelle 4 ab). Seed aktualisiert Inhalte nur bei unbearbeiteten Seed-Entwürfen (is_seed_draft & status draft); manuelles Bearbeiten setzt is_seed_draft=False. Alle weiterhin Entwurf.


## 16. Changelog 2026-10-27 (Karriere: echte Löschung, Design, Bewerbung)
- Bewerbungsdateien: Fernet-verschlüsselt je Datei (Schlüssel mit CAREER_FILES_KEY in backend/.env umhüllt), GridFS-Bucket `career_files`, Schlüssel in `career_file_keys`; Löschung entfernt Datensatz, Chunks und Schlüssel physisch; Löschprotokoll `career_deletion_log` (ohne Personendaten) wird beim Serverstart erneut angewendet (Backup-Wiederherstellung). Automatische Fristlöschung bei Nutzung (max. alle 6 h) — Cron nicht möglich, da bereits 8 Crons (Limit 5). Dokumentation: /app/memory/LOESCHKONZEPT_BEWERBER.md.
- Portal-Bewerbungen in eigener Collection `career_portal_applications` (alte Popup-Route /api/career/apply nutzt weiter `career_applications`, unverändert).
- Design: Hero mit Schnellzugriff-Chips, Jobbörse mit Filter-Seitenleiste (mobil Bottom-Sheet), Listen-Karten, Detailseite mit Bildkopf, Faktenleiste, Teilen-Knopf.
- Bewerbung: Inline-Fehlermeldungen je Pflichtfeld, Datei-Fehler inline, Scroll zum ersten Fehler.
- Getestet: iteration_82_109 (Backend 29/29 + 5/5 Löschung, UI komplett); danach Suchfeld-Überlagerung und Collection-Kollision behoben.


## 15. Changelog 2026-10-27 (Karriereplattform Essence Invest)
- Auftrag (Kunde): Karriere- & Recruiting-Plattform unter /karriere, Aufbau angelehnt an Sparkassen-Jobbörse, Essence Invest als Hauptmarke, Fröhlich Vermögensberatung in Rechtlichem; Bewerbungsformular fertig aber AUS (Admin-Schalter); Rolle „Recruiting“ ohne Kundendaten; Mails an Bewerber + Admin; 10 Stellen nur als Entwürfe; Veröffentlichung erst nach Freigabe.
- Backend `routes/careers.py` (+ `careers_seed.py`): /api/careers/* (status, jobs, jobs/{slug}, applications multipart mit PDF-CV & Anhängen, Honeypot, Zeitcheck, 3/10min Rate-Limit, Frist-Check); Admin: jobs CRUD/Status, applications Filter/Status/Notizen/Löschen/Download, stats, settings (site_public, applications_enabled, retention_days, notify_email), retention run, team (nur Admin).
- Frontend: `components/careers/*`, `pages/careers/*` (Home, Stellen, Detail, 3 Karrierewege, Über uns, Bewerben, Datenschutz-Entwurf), `pages/recruiting/*` (Übersicht, Stellen, Bewerbungen, Detail, Einstellungen). Admin-Nav „Recruiting & Karriere“.
- Schalter standardmäßig AUS: Besucher sehen „in Vorbereitung“, Staff Vorschau inkl. Entwürfe.
- Getestet: iteration_82_108 (29/29 Backend, UI desktop+mobil). Danach behoben: erzwungener Passwortwechsel für Recruiting, Unicode-Dateinamen beim Download, form_started_at Pflicht, Nav-Aktivzustand.
- Bekannt: Dateispeicher hat kein Lösch-API → Dateien werden beim Löschen gesperrt (soft-delete), nicht physisch entfernt.
- Offen/Platzhalter: Standorte, Beschäftigungsarten, Über-uns-Fakten, Datenschutz-Kontakt & Aufbewahrungsfrist.


## 14. Changelog 2026-10-27 (Flexgeld-Festbindung)
- Flexgeld: Festbindung 3 Monate ab Start (backend `lock_until` = active_from + 3 Monate, auch für Altverträge berechnet; active_until aus Laufzeit).
- Neue Monats-Zeitachse `FlexgeldMonthTimeline` (Monat 1–3 gebunden grau, ab Monat 4 flexibel grün); „Aktuell verfügbar“ = 0 € während Bindung; „Lock-Ende“ → „Festbindung bis“/„Frei ab“.


## 13. Changelog 2026-10-27 (/apply Dokument-Upload)
- /apply lud Dateien über Cloudinary ohne Konfiguration → Fehler. Neu: POST /api/applications/documents (eigener Storage, PDF/JPG/PNG, 10 MB, 5/min/IP); Admin-Download über bestehende Admin-Route.
- /api/applications akzeptiert documents jetzt als Liste (vorher Dict → 422); Antrags-Mails nutzten nicht existierendes `_send_email` → auf `_send_email_via_emergent` umgestellt.
- Getestet: iteration_76 (Upload UI + Backend ok; finaler UI-Submit wegen Kamera-Identifizierung nur per Backend geprüft).


## 12. Changelog 2026-10-27 (Kunden-Mails Stil B)
- services/customer_mails.py (render Stil B „Modern hell“, send_later im Hintergrund mit 429-Retry). Trigger: Registrierung (Willkommen), Dokument-Upload mit E-Mail, Auszahlung beantragt/freigegeben/abgelehnt, Admin legt Dokument/Vertrag an, Order ausgeführt (order_execution_service.execute_order).
- Festgeld-Zusammenfassung vollständig (aus formSummaryHtml geparst), abgelaufene Formular-Sitzung → Weiterleitung /formular?abgelaufen=1, Chat-Knopf mobil im Kundenbereich über der Navigationsleiste.
- iteration_75: 100 %. Test-Mails an Owner: 1. kam an, weitere vom Mail-Dienst als „undeliverable recipient“ blockiert (Outlook-Adresse). Testskript: memory/scripts/send_test_mails.py <adresse>.
- Offen: Zoho-MX-Einträge (essenceinvest.com-Postfächer empfangen nichts).

## 11. Changelog 2026-10-27 (Regression + Mail-Entwürfe)
- Register speichert Vorname/Nachname/Land/Telefon. Dokument-Upload: nur Upload-Codes gültig, neues E-Mail-Feld (validiert, im Admin sichtbar + in Admin-Mail). IBAN-Prüfsumme in allen 12 Vertragsformularen (lib/iban.js).
- Sanitizer Admin-Mail (Whitelist + Escape von Resten), Kunden löschen entfernt alle Kundendaten, Rate-Limit-IP = XFF[-3] (echter Client hinter Cloudflare+Ingress; geprüft: Spoofing → 429 nach 10), Besucher-Gate nicht im /admin.
- Mail-Entwürfe 10–15 (je A Klassisch / B Modern hell / C Premium dunkel): /mail-entwuerfe/*.jpg, Generator memory/scripts/mail_drafts.py. Wartet auf Auswahl des Kunden.
- Offen: Festgeld-Formulare senden unvollständige Zusammenfassung; 401-Weiterleitung in Vertragsformularen; Chat-Button überdeckt mobil Tab „Übersicht“.

- Audit Formular / Dokument hochladen / Konto eröffnen (iteration_71/72). Behoben: Absturz bei kurzem Code, Vertrags-PDF + Unterschriften werden gespeichert (storage_files scope contract_submission, Admin-Download), Vertrags-Endpoints nur mit gültiger Formular-Sitzung (Header X-Formular-Session), HTML-Escaping/Whitelist für Admin-Mail, 429-Retry, Rate-Limit pro Client-IP, Scroll nach oben nach Absenden, Register-Texte korrigiert.
- Offen (bekannt): IBAN-Prüfung in Vertragsformularen, Land/Telefon aus Registrierung nicht gespeichert, Formular-Codes auch für Upload gültig, keine MIME-Prüfung per Dateiinhalt.
- Nächster Schritt mit Kunde: E-Mail-Bereiche festlegen, je Bereich Template-Entwürfe zur Auswahl, dann gemeinsame Testläufe.

- Auszahlungen NUR per Kundenantrag (POST /api/portfolio/payout-requests, IBAN mod-97, Betrag reserviert als pending withdrawal) → Admin-Freigabe /admin/payout-requests (approve settles / reject cancels). Admin-Belastungen gesperrt (403), Kontoguthaben-Seite nur Gutschriften.
- Alle 75 Banken mit echtem Logo (frontend/public/assets/bank-logos, Mapping backend/data/seed_production/bank_logos.json, Prod-Sync im production_seed_loader). Logos in Admin-Angeboten, Kundendetail, Depotverträge, Mein Depot.
- Admin-Angebotslisten zeigen alle ~298 (limit=500).
- Audit (iteration_69/70) behoben: Admin-Orderliste GET /api/admin/portfolio/orders, Anleihe-Felder (kaufkurs/kupon_rate/faelligkeitsdatum), Kontoauszug (Verträge, Vorzeichen, Saldo, deutsche Typen), Aktien-Livekurse im Kundendepot, Festgeld-Enddatum aus Laufzeit, Admin-Verlauf mit Historie.
- Bekannt/offen: Gesamtvermögen-Definition (mit/ohne aufgelaufene Zinsen) unterscheidet sich leicht zwischen Kontoauszug und Übersicht; Prozentangaben teils mit Punkt statt Komma; Payout-Lock nur pro Prozess.


## 2026-10-30 · Phase 1 Abschluss (nur Vorschau, NICHT veröffentlicht)
- Einheitliche Kennzahlen: `computeDepotTotals` (lib/depotRows.js) ist einzige Quelle für alte KPI-Leiste (DepotKpiRail) und Depotübersicht: Gesamtgewinn inkl. IPO, Gewinn börsennotiert (Aktien+Anleihen, ohne IPO), Tagesentwicklung nur aus Börsenkursen. Server-Summary wird in der Leiste nicht mehr verwendet.
- Depotanalyse: nur aktive Verträge/Anleihen, aktueller Wert je Vertragsart (`contractValues` im Context), Liquidität ergänzt; Summe = Gesamtvermögen (Hero). Unbewertete Positionen ausgewiesen.
- MeinePositionen zeigt nur aktive Anleihen. IPO-Orderperre serverseitig, Ticker-Vergleich case-/whitespace-unabhängig.
- Tests: iteration_102 (Backend 27/27) + iteration_103 (Frontend 7/7). Kundendaten-Hash vor/nach identisch. Testdaten gelöscht.
- Veröffentlichungsstatus: Live = Deploy-Run e2e665d2 (2026-10-29 15:55 UTC). 5 Redeploys am 29.10. wurden vom Agenten ausgelöst (trigger=agentic), kein Auto-Deploy. Custom Domains: SSL/DNS-Verifizierung noch „initializing“.
- Offen: Admin-Erweiterung (wartet auf Freigabe), Veröffentlichung nur nach ausdrücklicher Freigabe.


## 2026-10-30 · Nachgang Phase 1 + Analyse Phase 2 (nur Vorschau)
- Live-Stand ermittelt: Live-Bundle (finance-platform-v2.emergent.host, main.864a2194.js) enthält ANT-IPO-Hinweis (Commit fb068ab, 29.10. 15:41 UTC), aber keine Phase-1-Strings; /api/stocks/sparklines live = 404. Live ≈ fb068ab. Diff fb068ab..HEAD = nur Phase 1 (15 Dateien, additive Änderungen).
- „Heute (Börsenkurse)“ ohne Diagramm; Snapshot-Verlauf als eigener Block „Verlauf Depotwert inkl. Liquidität (Tagesstände)“ mit Berechnungsgrundlage.
- Ersatzbewertung: Positionen ohne Marktwert (Aktie/IPO ohne Kurs bzw. Schätzung, Anleihe ohne aktueller_kurs → neues Feld `kurs_is_fallback`) zeigen „Ersatzbewertung auf Basis des Einstandswerts – kein aktueller Marktwert“, G/V „–“. Gilt für Depotübersicht, MeinePositionen, Analyse, KPIs.
- Phase-2-Admin-Plan an Kunden geliefert; Umsetzung wartet auf Auswahl.



## 2026-10-30 · Phase 2 Schritte 1–3 (nur Vorschau, NICHT veröffentlicht)
- Neue read-only Routen `backend/routes/admin_customer_overview.py`: GET /api/admin/customers/overview, /{id}/details, /{id}/ipo-requests, /{id}/change-log. Keine Schreibzugriffe, keine Migration.
- Kundennummer = „KD-“ + letzte 8 Hex-Zeichen der ID (bei Kollision 12/24), nicht gespeichert. Status: Inaktiv nur bei status inactive/deactivated/disabled, Gesperrt bei blocked/locked/suspended, Badge „Anmeldung gesperrt“ bei aktiver Login-Sperre. Filter „Keine Aktivität seit 90 Tagen“ (ohne Anmeldungen – werden nicht protokolliert).
- /admin/users: neue Kundentabelle (CustomerOverview/CustomerRow, lib/adminCustomers.js) mit Suche/Filter/Sortierung, Karten mobil; Anlegen/Löschen unverändert.
- /admin/users/:id: Tabs Übersicht/Depot/IPO/Zinsanlagen/Aufträge/Aktivitäten/Änderungsprotokoll; Watchlist/Orders/Aktivität/Kurse jetzt echt geladen (vorher leer).
- Tests iteration_104/105 (Backend 21/21). Kundendaten-Hash unverändert.
- Offen: vollständiges Admin-Protokoll (admin_audit_log, Freigabe nötig); Übersicht lädt 6–9 s wegen Kursabfragen für nicht notierte IPO-Symbole.

## 2026-10-30 · Phase 2 Optimierung (nur Vorschau)
- Übersicht: keine Kursabfragen mehr für Symbole, die per IPO-Schätzung bewertet werden, und für IPO-Kürzel ohne jemals vorhandenen Kurs (kein Eintrag in stock_prices_cache). Ein gebündelter Kursaufruf. Ladezeit vorher 3,5–4,7 s (mit Testdaten; zuvor 6–9 s), nachher 0,09–0,29 s warm, UI 1,2 s.
- Zinsanlagen in Admin-Übersicht/Detail jetzt wie Kundenansicht: Nennbetrag + aufgelaufene Bruttozinsen (computeContractMetrics-Regel, Berliner Datum). Abgleich iteration_106: Kunde 7.305,07 € = Admin 7.305,07 € auf den Cent.
- Zinsanlagen-Tab zeigt „aktuell … inkl. Zinsen“ je Vertrag.
- Offen: Admin-Änderungsprotokoll (Plan vorgelegt, Freigabe Datenbankerweiterung ausstehend); Kunden-Depot fragt Kurse für nicht notierte IPO-Symbole weiterhin ab.


## 2026-10-30 · Live-Freigabeprüfung (nur Vorschau, NICHT veröffentlicht)
- Kursdienst: Symbole ohne je vorhandenen Kurs (nicht notierte IPOs, unbekannte Ticker) fragen den Anbieter max. alle 15 min ab (`_skip_unlisted_ipo` in stock_price_service.py) – gilt für Kunde und Admin.
- Backup-Download-Route (/api/backup/*) deaktiviert (Security-Audit SEC-001); Dateien in backend/exports unangetastet.
- StockDetail: bei nicht notierter IPO statt Kauf/Verkauf-Formular Hinweis „kein regulärer Börsenhandel“.
- Tests iteration_107: Backend 21/21, Frontend alle Flows; Abgleich Kunde=Admin 7.305,75 € auf den Cent.
- Security-Audit: CONDITIONAL PASS; offen SEC-002 (Admin-Positionsänderungen ohne Protokoll, Hard-Delete), CSRF/SameSite=None, Login-Rate-Limit pro IP, CORS-Default '*'.

## 2026-10-30 · Härtung vor Echtbetrieb (nur Vorschau)
- Kursabfragen: `fetchQuotesShared` (DashboardDataContext) bündelt gleichzeitige/3-s-nahe Abrufe → 1 Abruf beim Laden.
- CSRF: Middleware `csrf_origin_check` (server.py) blockiert POST/PUT/PATCH/DELETE /api/* mit Session-Cookie von fremder Origin/Referer (403); gleiche Host-Origin oder CORS_ORIGINS/FRONTEND_URL erlaubt.
- Login: zusätzlich 20 Fehlversuche / 15 min pro öffentlicher IP (login_attempts „ip:…“); interne IPs ausgenommen; Zähler verfallen 15 min nach letztem Fehlversuch.
- CORS: nie Wildcard mit Credentials; Fallback FRONTEND_URL. Contact.js nutzt apiUrl.
- Tests iteration_108: Backend 14/14, Frontend 100 %. Kundendaten-Hash unverändert.
- Vor Live prüfen: Prod-Proxy überschreibt X-Real-IP/CF-Connecting-IP/XFF; CORS_ORIGINS/FRONTEND_URL in Produktion korrekt.

## 2026-10-30 · Fehlerprüfung Depot + Admin (nur Vorschau)
- qty_int (order_execution_service.py) liest int/float/str/Decimal128 – behebt 500 beim Verkauf admin-angelegter Positionen. Admin „Bestand eintragen“ Aktien: nur ganze Stückzahlen, Symbol-Regex, Speicherung als int.
- create_order/peek: Stückzahl max. 10.000.000, Limit max. 1.000.000 €. /api/portfolio/quotes max. 100 Symbole + Symbolprüfung.
- Sicherheitsheader (HSTS, nosniff, X-Frame-Options DENY, CSP frame-ancestors, Referrer-Policy) auf API.
- Deutsche 422-Meldungen (eigene Validator-Texte bleiben erhalten, keine Eingabe-Echos).
- ADMIN_EXTRAS befördert bestehende Konten nicht mehr automatisch zum Admin.
- StockDetail: Limit 2 Nachkommastellen, Stückzahl step=1, Schätzung = Reservierung auf den Cent.
- Tests iteration_109/110. Offen: 1 Altposition mit Decimal128-Menge (lesbar, Migration nur nach Freigabe); SPA-Header im Hosting; doppelte cash/orders-Abrufe; Admin-Shell lädt Kunden-Endpunkte.


- Domains: apex+www HTTPS 200, Zertifikat Google Trust Services gültig bis 24.01.2027 (eigene Prüfung); Deployer-Tool meldet noch „initializing“. Live = Run e2e665d2 (29.10. 15:55 UTC). DB-Backup nicht verifizierbar; Rollback nur Code; keine Veröffentlichungssperre verfügbar.


## 2026-11-05 · Rabobank-Anleihe + erweiterte Anleihenverwaltung (nur Vorschau)
- Kundenwunsch: Rabobank-Anleihe 6,500 % (XS1002121454, WKN A1ZCS8) in „Neue Anleihe kaufen“ und vollständige Pflege im bestehenden Admin. Entscheidungen: Unbefristet + „Laufende Verzinsung“ (Kupon / (Kurs/100)), Emittent Kunde „Coöperatieve Rabobank U.A.“, rechtl. Herausgeber „Stichting AK Rabobank Certificaten“, Risikohinweis auf Karte, Stückelung 25 €, Mindestanlage 1.000 €.
- Prospekt-Prüfung (27.01.2014): Rabobank Certificates, 25 € Nennwert, 6,5 % quartalsweise 29.03/06/09/12, unbefristet, tief nachrangig, Ausschüttung nach Ermessen, Verlustbeteiligung, Euronext Amsterdam. Referenzkurs 108,75 % = Kunden-Screenshot, als Referenzkurs gekennzeichnet.
- Backend: `bond_catalog` erweitert (WKN, legal_issuer, Verkaufskurs, Kursdatum/-quelle/-art/-hinweis, Kursveränderung, Rendite manuell, is_perpetual, Zinstermine, Beschreibung, Risiken, requests_enabled, price_updated_at). Kurshistorie `bond_price_history`, Audit in `audit_log` (services/bond_audit.py). Admin-Änderungen setzen is_manual_override (Börsen-Sync überschreibt nicht). Kaufanfrage speichert Kunden-ID, Namen, Referenzkurs + Zeitstempel; neue Admin-Endpunkte cancel/notes/offer/audit. Keine automatische Buchung.
- Seed: `backend/scripts/seed_rabobank_bond.py` (idempotent) – in Vorschau ausgeführt; muss nach Veröffentlichung einmalig in Produktion laufen oder die Anleihe per Admin angelegt werden.
- Frontend: BondOfferCard, bondDisplay (Suche inkl. WKN/Kupon), BondFormModal, BondHistoryDialog, BondRequestActionDialog.
- Getestet: iteration_111 (Backend 11/12 → Fix für doppelte ISIN, Frontend alle Abläufe bestanden).
- Offen/Backlog: Kundenansicht für individuelle Angebote; deutsche Zahlenformate in Admin-Tabellen; Kalender-Auswahl statt nativer Datumsfelder.


## 2026-11-05 · Angebote im Kundenbereich, Kursverlauf, Formate, Live-Seed (nur Vorschau)
- Individuelle Angebote: Admin erstellt Angebot (Kurs, Nominal, Stückzinsen, Gebühren, Gesamtkosten, gültig bis); Kunde sieht es unter Aufträge → Anleihen-Kaufanfragen → „Individuelle Angebote“ mit „Angebot annehmen/ablehnen“. Annahme = keine Buchung. Admin-Info: Benachrichtigung `bond_offer_responses`, Badge, Banner, „· NEU“; Details markieren als gelesen. Entschiedene Angebote können nicht überschrieben werden (409); Gültigkeitsdatum ≥ heute.
- Kursverlauf: öffentlicher Endpunkt `/api/bonds/catalog/{id}/prices` (nur gespeicherte Kurse), Diagramm „Historischer Kursverlauf – Referenzkurse“; bei < 2 Punkten Hinweis statt Diagramm. Test-Kurszeilen entfernt.
- Deutsche Formate in Anleihen-Admin und Kundenkarten (pctDe/eurDe/dateDe/dateTimeDe/parseDeNumber).
- Live-Seed: `services/bond_seed.py` beim Backend-Start ($setOnInsert per ISIN, eindeutiger Index, nie überschreibend, Kaufanfragen gesperrt). Vorschau-Datensatz bleibt freigegeben.
- Prüfung Herausgeber (rabobank.com, Prospekt 25.06.2025): seit 26.06.2025 direkt Coöperatieve Rabobank U.A. (verified). Ausschüttungshöhe/-termine nach Ermessen laut Ausschüttungspolitik 26.06.2025 → terms_status „Verifizierung ausstehend“.
- Tests: iteration_112 (21/21 Backend), iteration_113 (24/24 Backend, 1 Skip bewusst). Danach selbst geprüft: Zahlen-Parser „1.000“, Badge-Zählung, Angebots-Button ausgeblendet.


## 2026-11-05 · Direktkauf von Anleihen aus dem Guthaben (nur Vorschau)
- Entscheidungen: Ausführung nur durch Team nach Bankbestätigung (Referenz + Datum Pflicht); „Jetzt kaufen“ nur bei verbindlichem Kaufkurs (kaufkurs_art=verbindlich, Quelle, Zeitpunkt, gültig bis in Zukunft), sonst „Kaufangebot anfordern“; Stückzinsen/Gebühren je Anleihe im Admin (buy_fee_pct/min/fixed, accrued_interest_pct, accrued_note). Referenzkurs nie ausführbar.
- Backend: services/bond_order_service.py (Kurs-Prüfung, Kosten, Deckel Gesamtkosten ≤ Betrag, gleiche Rundung wie Saga, Beratungsanfrage in insufficient_buying_power_events asset_type=bond, Name aus users). Endpunkte POST /api/bonds/orders/check, POST /api/bonds/orders (Lock je Kunde, Reservierung reserved_cash, Transaktionsnr. AO-…, Status awaiting_bank). Admin: /bank-submit, /execute mit Stückzinsen/Gebühren/Bankreferenz (Saga bucht Gesamtbetrag einmal), Ablehnen/Stornieren hebt Reservierung auf. cash_service zieht offene Anleihe-Reservierungen vom verfügbaren Guthaben ab.
- Frontend: BondBuyDialog (Kostenübersicht / Fehlbetrag), BondOrdersPanel (Status, Erfolgsmeldung nur bei executed), Admin-Anfragen mit Order-Aktionen, Kaufkraft-Warnungen mit Tab „Kaufanfragen – Guthaben nicht ausreichend (Anleihen)“ und Status „In Bearbeitung“, BondFormModal mit Kursstellung und Kosten.
- Tests: iteration_114–116 (Backend 50 bestanden / 1 Skip, Frontend alle Prüfungen bestanden).
- Backlog: Abschnittsüberschrift bei nur Direktorders, Status-Labels für Direktorders in Zeitleiste/Export, Live-Datenbank: Rabobank startet mit gesperrten Anfragen.


## 2026-11-05 · Übergabepaket essenceinvest.com → Aqona Capital GmbH (nur Vorschau)
- Skripte: `/app/scripts/handoff/crawl.py` (Playwright-Crawl der Live-Website ohne Login, 3 Breiten, Zustände, Abfragen) und `build.py` (Quellcode ohne Geheimnisse/Kundendaten, Doku, Schema, öffentliche Angebote, Fundstellen Firmenidentität, ZIP). Doku-Vorlagen in `/app/scripts/handoff/docs/`.
- Ergebnis: `/app/exports/packages/Uebergabepaket_essenceinvest_2026-11-05.zip` (143,8 MB), Download nur für Admins über `/admin/exports` bzw. `/api/admin/exports/{name}` (routes/admin_exports.py). Liegt nur in der Vorschau-Umgebung.
- Erfasst: 109 feste Seiten + 12 Vorlagen-Beispiele (je 1440/810/390), 229 Zustände, 76 Abfrage-Zustände, 183 dynamische URLs, 22 Weiterleitungen, 102 DB-Sammlungen (nur Struktur), 6 Angebots-CSVs.
- Offen: 8 Vorlagen ohne öffentlichen Link (kein Beispiel), keine Kunden-/Admin-Screenshots (Datenschutz), Formulare nicht abgesendet.


## 2026-11-05 · Fix Rabobank-Kaufanfrage (XS1002121454)
- Ursache: Seed legte Datensatz mit `requests_enabled=False` an (Live-DB); die ältere Live-Oberfläche zeigte trotzdem einen aktiven Button „Kaufanfrage senden“, das Backend blockierte mit „keine Kaufanfragen möglich“.
- Fix: getrennter Schalter `orders_enabled` (Kaufaufträge) neben `requests_enabled` (Angebotsanfragen); `executable_buy_price` nutzt `orders_enabled`; einmalige Migration `requests_release_migrated` gibt Angebotsanfragen für Rabobank frei (spätere Admin-Sperren bleiben); verständliche Meldungen; Katalog lädt nach 400/409 und Tab-Wechsel neu; Admin-Katalog zeigt Badges + Toggle für Kaufaufträge und „Ausführbarer Kurs vorhanden/nicht vorhanden“; Admin-Zähler zählen awaiting_bank-Aufträge und Kaufkraft-Warnungen.
- Getestet: iteration_117 (Backend 10/10, UI 100 %), Testdaten entfernt. Nicht veröffentlicht.


## 2026-11-05 · Rabobank-Kauf: Folgeverbesserungen
- Kaufkraft-Warnung nur bei ausdrücklicher Bestätigung (POST /api/bonds/orders); /orders/check erzeugt keine mehr.
- Doppelte Aufträge: identischer offener Auftrag (gleicher Nennwert, awaiting_bank/bank_submitted) → 409 DUPLICATE_ORDER; anderer Nennwert nur mit `confirm_additional` (Checkbox). Nach Ausführung/Stornierung wieder frei. Sperre per In-Process-Lock (1 Worker).
- Kursüberwachung: GET /api/admin/bonds/price-alerts (abgelaufen / läuft in 24 Std. ab), Banner im Anleihen-Katalog, Badge + Toast `bond_price_alerts`. Abgelaufene Kurse nie ausführbar.
- Mindestanlage je Anleihe mit `min_order_basis` (purchase|nominal), automatische Mindeststückzahl (109,10 % · 25 € · 1.000 € → 37 Stk / 925 € / 1.009,18 €). Dialog zeigt Stückzahl, Nennwert, Kurs, Kaufbetrag, Gebühren, Gesamt, Mindestanlage.
- Kaufkurs-Änderungen setzen `price_updated_at` (Referenzkurs-Stempel) nicht mehr neu.
- Getestet: iteration_118 (Backend 12/12, UI 100 %, inkl. Bankbestätigung + Depotbuchung). Nicht veröffentlicht.


## 2026-11-05 · Anleihekarte ohne gelben Risiko-Badge
- `risk_note`-Badge auf der Kundenkarte entfernt (nur Rabobank hatte ihn). Risiken weiter unter „Produktdetails & Risiken“.
- Kaufdialog (BondBuyDialog) zeigt vor der verbindlichen Bestätigung Kurzhinweis + ausführliche Risiken; Bestätigung erst nach Häkchen `bond-buy-risk-ack`. Nicht veröffentlicht.


## 2026-11-11 — Neues Farbschema (nur Farben)
- Palette: Dunkelblau #0F2D56 (Text), Petrol #0E8B8D (Akzente/Icons), Hellblau #E6F3F7 (Seiten-BG), Cremeweiß #FFF8F5 (Karten), Koralle #FF7A59 (Buttons/aktiv), Pfirsich #FFC7A8 (Flächen), Grün #22C55E (Gewinne), Hellgrau #E5E7EB (Rahmen)
- Umgesetzt über zentrale Tokens in frontend/src/index.css (:root, .dark, .dashboard-theme) + Ersatz alter Hex-Werte (Karriere, Recruiting, Kredit-SVG, DokumentHochladen, WelcomeGate). Partnerbank-Dokumentseiten (Postbank/ING/bunq/BBVA/Knab) behalten Bankfarben.
- Getestet: iteration_119 (32 öffentliche + 19 Dashboard-Routen)

## 2026-11-12 — Finanznachrichten-Bereich (Startseite, oberhalb Hero)
- Backend: routes/market_news.py → GET /api/market-news (category, q, offset, limit), /api/market-news/categories. Collection market_news (+market_news_meta). Echte RSS-Originalmeldungen (tagesschau, FAZ, Handelsblatt, WiWo, manager magazin, SPIEGEL, ZEIT, n-tv, DW, EZB). Refresh: stale-while-revalidate 15 Min (keine neue Cron, da 5-Cron-Limit erreicht) + Frontend-Polling 15 Min. Dubletten: URL-Hash + Story-Matching (duplicate_of, soft).
- Frontend: components/market-news/* (MarketNewsSection, NewsCards, NewsControls, NewsImage, useMarketNews, newsMeta, MarketTools-Registry für künftige Kurs-Widgets). Home.js: <MarketNewsSection/> vor <BankingHero/>.
- Getestet: iteration_120 (Backend 100%, Frontend 95% → Fixes: Dubletten, Kategorien, doppeltes X in Suche).
- Offen: Referenzbild vom Nutzer noch nicht hochgeladen; Finanztools (DAX, Gold, EUR/USD) noch nicht ergänzt.

## 2026-11-12 — QA & Rechtsprüfung Finanznachrichten
- Presse-Feeds (tagesschau, SPIEGEL, FAZ, Handelsblatt, ZEIT, n-tv, WiWo, manager magazin, DW) deaktiviert: nur private/nicht-kommerzielle Nutzung bzw. Genehmigung nötig. Aktiv: Bundesbank, Destatis (dl-de/by-2-0), EU-Kommission (de), EZB, Federal Reserve. Quellen-/Lizenzzeile im Bereich.
- Performance: nicht-blockierender Refresh, 60s-Antwortcache, Warm-up beim Start, Feed-Timeout 6s, Feature-Bilder eager.
- Qualität: Dubletten (soft duplicate_of, gleiche Quelle/Ereignis), hidden-Flag für Ausschlüsse, Wortgrenzen-Kategorisierung, Bundesbank-Titel gekürzt, URL-Doppelslash fix.
- Tests: iteration_121 (Backend 16/16, Frontend 100%), Nachkorrekturen per pytest 16/16 verifiziert.
- Offen: lizenzierte Börsen-/Marktnachrichten (z. B. dpa-AFX, Reuters, Refinitiv – kostenpflichtig, Zustimmung nötig) oder DW nach Anfrage.

## 2026-11-12 — Rohstoff-Tool: ON HOLD
- TradingView-Widgets: gewerbliche Nutzung nicht ausdrücklich erlaubt (ToS §3), CFD-Preise teils abgeleitet (§11). Nutzer hat Anfrage an TradingView gewählt → Entwurf /app/memory/tradingview_anfrage.md. KEINE Widgets einbauen bis zur Zusage.
- Kostenlose Alternativen mit kommerzieller Erlaubnis: EIA (Energie, täglich, gemeinfrei), Weltbank Pink Sheet (monatlich, CC BY 4.0), Metals.dev Free (100 Abrufe/Monat, Metalle), goldprice.dev Free (Gold/Silber/Kupfer, 15 Min verzögert, Credit-Link). Bestehende Yahoo-Anbindung unverändert.

## 2026-11-12 — Rohstoff-Datenquellen geprüft (nichts implementiert)
- Metals.dev: Free 100 Req/Monat, ≤60s Verzug; gewerbliche Anzeige erlaubt "as long as you maintain an active subscription" (Free = Plan, Wortlaut nicht eindeutig → bei Support bestätigen); keine Quellenangabe nötig. Spot: gold, silver, platinum, palladium, aluminum, copper, nickel, lead, zinc (+change vs Vortag). Timeseries nur 4 Edelmetalle, max 30 Tage/Request.
- goldprice.dev Free: 5.000 Req/Monat, 15 Min Verzug, nur Gold/Silber/Kupfer, 30 Tage Historie, gewerblich erlaubt mit sichtbarem Link zu goldprice.dev.
- EIA: gemeinfrei, Quellenangabe "Source: U.S. Energy Information Administration (Datum)", kostenloser API-Key; Tages-Spot WTI, Brent, Henry Hub u.a., Jahrzehnte Historie, wenige Tage Verzug.
- Weltbank Pink Sheet: CC BY 4.0, Monatsdurchschnitte seit 1960, 71 Reihen inkl. Palmöl, Rapsöl, Weizen, Mais, Kakao, Kaffee, Zucker, Rind, Erdgas Europa (TTF), Zinn, Aluminium, Kupfer, Gold, Silber, Platin; Update monatlich (nächstes 2.12.2026). Alle in USD.
- Warten auf Entscheidung des Nutzers.

## 2026-11-12 — Interne Artikelseiten Finanznachrichten
- GET /api/market-news/article/{id}: Volltext von Quellseite (bs4-Whitelist-Sanitizer, keine Bilder/Skripte, Kontakt-/Zum-Thema-Blöcke entfernt), Cache 12h in market_news.content_html, Fallback Vorspann, related (3, gleiche Kategorie).
- Frontend: /news/finanznachrichten/:id (pages/news/MarketNewsArticlePage.jsx); Karten/Schlagzeilen nutzen interne Links; Zurück → /#finanznachrichten (Section-id). Getestet iteration_122 (Backend 23/23, Frontend 95% → Fixes umgesetzt).

## 2026-11-12 — Finanznachrichten v3 (Kategorien, Deutsch, Rechte)
- Neue Quellen: U.S. EIA Today in Energy (Rohstoffe, gemeinfrei), U.S. SEC Pressemitteilungen (Börse/Unternehmen, gemeinfrei). Feed-Regeln: fixed/allowed/rules. URL-Hash behält Query (EIA ?id=). Einträge ohne Datum werden übersprungen.
- Englische Meldungen: deutsche KI-Zusammenfassung (claude-sonnet-5-5, EMERGENT_LLM_KEY) mit Zahlenabgleich (Ziffern ⊆ Original), Felder title_de/teaser_de/body_de; Vorab-Warmup (Volltext + Übersetzung) nach jedem Refresh und beim Start.
- EZB-Dokumente mit Autorennamen (/press/key|inter|blog/, /pub/) nur Zusammenfassung, kein Volltext (EZB-Copyright-Ausnahme).
- Bereinigung: WhatsApp/+++, Kontakt, Media-Inquiries, leere Schlussüberschriften.
- Migrationsskript: backend/scripts/market_news_migrate.py
- Nutzungsrechte (Stand 11/2026): Bundesbank „Nachdruck nur mit Quellenangabe gestattet“ (keine separate Website-Lizenz); Destatis dl-de/by-2-0 (gewerblich + Bearbeitung mit Kennzeichnung); EZB Copyright: freie Nutzung mit Quellenangabe, Änderungen kennzeichnen, Ausnahme Dokumente mit Autorennamen (nur mit Genehmigung → nur Zusammenfassung); Fed/SEC/EIA gemeinfrei (17 U.S.C. §105); EU-Kommission CC BY 4.0 (derzeit alle gefiltert).
- Tests: iteration_123/124, pytest 44/44.

## 2026-11-12 — Finanznachrichten v4 (Quellenvermerke, Faktenprüfung, Kosten)
- Sanitizer behält Autoren-, Lizenz- und Datenquellenvermerke (EIA „Data source/Note/Principal contributors“ werden in <p> gefasst); entfernt nur Kontakt/Navigation/Werbung/Tags.
- Übersetzung: Ziffernabgleich + 2. LLM-Faktenprüfung (Zinsen, Beträge, Währungen, Daten, Namen, Richtung, ZB-Entscheidungen). Nur translation_status=verified wird angezeigt; bei Fehler 1 Neuversuch mit Fehlerliste, danach rejected (keine Wiederholung). Tageslimit 100 LLM-Aufrufe (market_news_meta.llm_usage, mit Zählern); Limit → zurückgestellt, nicht verworfen.
- Stand: 41/41 englische Meldungen geprüft. Verbrauch einmalig 163 Aufrufe (~350k Input-/75k Output-Tokens ≈ 2 USD); laufend ~40 Meldungen/Monat × ~3 Aufrufe ≈ 2 USD/Monat.
- Fixes iteration_125/126: atomarer Übersetzungs-Claim (Status translating + Lease 15 Min + claim-Token), bedingte Schreibvorgänge, atomares Tageslimit, Badge nur mit title_de, EIA-Tags restlos entfernt (Autoren bleiben). pytest 66/66.

## 2026-11-13 — Symbolbilder Finanznachrichten
- 20 eigene KI-generierte Motive (Gemini Image, ohne Personen/Logos/Text) als WebP 1200×675 + 480×270 in frontend/public/news-images/ (2,2 MB gesamt).
- Backend: _IMAGE_RULES (Thema→Motiv), _IMAGE_DEFAULTS je Kategorie, _assign_images() persistiert image_key (keine gleichen Motive bei zeitlich benachbarten Meldungen), läuft nach jedem Refresh. API: image_url/image_thumb/image_is_symbol/image_credit. Originalbilder würden Vorrang haben (derzeit liefern die Quellen keine).
- Frontend: Badge „Symbolbild“, srcSet, Thumbs in Schlagzeilen, Bildnachweis auf Artikelseite.
- 2026-11-13: +8 Motiv-Varianten (Öl ×3, Gas ×2, Energie ×3, Zentralbank ×2, Anleihen ×2, Aufsicht ×2) → 28 Motive. Zuordnung nie themenfremd (Abwechslung nur innerhalb passender Varianten), Originalbilder nur für _IMAGE_ALLOWED_SOURCES (leer). Tests iteration_127/128, pytest 89/89.

## 2026-11-13 — Startseite: Marktbereiche umpositioniert (Variante A)
- Neue Reihenfolge: MarketNewsSection → MarktMonitor („Märkte im Überblick“) → BankingHero → HomeNewsMarketShell (inkl. MarketSidebar) → StockResearchSection („Aktien mit Potenzial“) → DeutschlandFokus (Aktienübersicht) → TrustLine … SpecialAif → DividendenBlick → ProductWizard → HomeFinanceNews → Newsletter. Nur Reihenfolge in pages/Home.js geändert.

## ⚠️ VERBINDLICHE ARBEITSREGEL DES NUTZERS (ab 2026-11-13)
- Wenn der Nutzer eine Freigabe verlangt: NIEMALS eigenständig umsetzen – auch nicht, wenn eine Rückfrage übersprungen/automatisch beantwortet wird.
- Ablauf für jede Änderung: 1) Anweisung analysieren, 2) geplante Änderungen genau beschreiben, 3) ausdrückliche Zustimmung abwarten, 4) erst dann umsetzen.
- Alle bestehenden Designs, Inhalte, Datenquellen und Funktionen bleiben unverändert.
- Aktuelle Positionierung der vier Marktbereiche (Variante A) bleibt vorerst bestehen; Nutzer prüft und meldet sich.

## 2026-11-13 — HomePlatformShowcase modernisiert (Freigabe erteilt, Variante A)
- Neue Texte (H2 „Ihr Vermögen. Ein Überblick. Alle Möglichkeiten.“ + Koralle „Persönlich beraten. Digital bestens aufgestellt.“, Einleitung, 3 Absätze, Kapitel 01/02, Abschluss). CTA /contact unverändert.
- Tablet → LaptopMockup (16:10, DashboardShowcase canvas 1280×800) + PhoneMockup (iframe /vorschau/depot-mobil, lazy via IntersectionObserver, 390×844 skaliert). Label „Demoansicht mit Beispielwerten“.
- Neue Seite pages/DepotMobilePreview.jsx (noindex, robots.txt Disallow /vorschau/, keine Overlays/Tracking via HideOnDemoPreview in App.js, nur Showcase-Mockdaten). ShowcaseDashboardFrame exportiert, mobile-Prop (ohne Sidebar, mit DashboardMobileNav).
- TabletMockup bleibt (Login nutzt DashboardShowcase weiterhin mit Default-Canvas).

## 2026-11-13 — Produktüberblick & Spezial-AIF modernisiert
- Rückfragen vom Nutzer übersprungen → Standardoptionen: Texte wie vorgeschlagen, Paar-Bild bleibt, nur neutrale/gesetzlich gebotene AIF-Aussagen.
- HomePostHero.jsx: 3 gleich breite Karten (Desktop 3 / Tablet 2+1 / Mobil gestapelt), Koralle-Akzent, Lucide-Symbole, Pill-Button „Mehr erfahren“ (Links unverändert).
- siteCopy.js: neue Texte für Produktüberblick (keine Echtzeit-/Bewilligungs-/Renditeaussagen).
- SpecialAifOverview.jsx: 2×2-Merkmale (Struktur, Anlegerkreis prof./semiprof., Strategie → Dossier, Zugang), Risikohinweis, Button „Zum Fonds-Dossier“ (/spezial-aif).
- Offen: Bestätigung belegter Fondsdaten (Rechtsform, KVG, Verwahrstelle, Renditeziel 3–6 %, Ausschüttungen, Mindestbeteiligung) in spezialAifContent.js; Bildtausch nur nach Zustimmung.
- Test: iteration_132 – 100 % Frontend.

## 2026-11-16 — Kurzfragebogen-Schwebekarte entfernt
- ProductInquiryStickyCta.jsx + components/home/stickyCta/ gelöscht, Einbindung in pages/Home.js entfernt (war schwebend, keine Layout-Lücke). Fragebogen-Assistent (ProductInquiryWizard) und übrige Einstiege bleiben.


## 2026-11-16 — Willkommensfenster neu gestaltet
- VisitorWelcomeGate.jsx: neues Design in den Farben #102B4E, #FAF8F6, #FF765E und #E5E9EF, max. 850px breit, 20px Radius, Auswahlfelder 52px hoch, eigene Checkbox, Datenschutz-Karte mit Schloss-Symbol.
- Buttons: Alle akzeptieren (alle Cookies), Nur notwendige Cookies (nur notwendige), Einstellungen anpassen (öffnet das bestehende Cookie-Panel; danach erscheint „Auswahl bestätigen“, die eigene Auswahl bleibt erhalten).
- Rechtliche Links öffnen in einem neuen Tab. Speicherung (visitorGate.js) und CookieConsent.js wurden nicht verändert. Test: iteration_133.



## 2026-11-16 — Willkommensfenster komplett neu (Exclusive Private Banking)
- Zweistufiges Fenster in VisitorWelcomeGate.jsx mit den Bausteinen in components/welcome/ (welcomeTheme, WelcomeBrandPanel, CountryPicker, RolePicker, CookieCategory).
- Desktop (ab 1024px): Raster 40/60, 1000px breit, linkes Branding-Feld in Navy mit Gold-Akzenten. Tablet: Karte mit 680px Breite und kompaktem Branding oben. Mobil: Vollbild mit fester Fußleiste.
- Schritt 1: Wohnsitz, Rollenkarten mit Suche, US-Abfrage. Schritt 2: Cookie-Kategorien Notwendig, Analyse (= statistics, wird von VisitorTracker genutzt) und Marketing (derzeit keine Technik im Einsatz). „preferences“ wird nur bei „Alle akzeptieren“ auf true gesetzt.
- Cookie-Einwilligung ist unabhängig von Rolle und US-Abfrage möglich (Tab 02 bzw. „Direkt zur Cookie-Auswahl“).
- Offen/Hinweis: Die Datenschutzerklärung sagt, es würden keine Statistik-Cookies oder Analysetools eingesetzt. VisitorTracker erfasst aber nach Zustimmung Statistikdaten. Das muss der Nutzer klären.
- Bestehendes Verhalten: Wohnsitz USA setzt die US-Abfrage auf an, man kann sie aber wieder abwählen.
- Test: iteration_134; die Tablet-Probleme danach behoben.

## 2026-11-16 — Spezial-AIF-Bild auf der Startseite ersetzt
- Neues KI-generiertes Motiv (Gemini): Paar auf Villenterrasse mit See und Bergen. Liegt in /frontend/public/images/spezial-aif/ (aif-terrasse-see-hoch.webp ab 1024px, aif-terrasse-see-quer.webp darunter; 78/106 KB, lazy geladen).
- Nur in SpecialAifOverview.jsx ersetzt. Das alte Foto spezialAifFundPhoto wird auf /spezial-aif und in FondsGrundlagenInfographic weiterhin genutzt und blieb unverändert.


## 2026-11-16 — Produktkarten ohne Umrandung
- HomePostHero.jsx: Rahmen entfernt (border-0, outline-none), Radius 16px, Schatten 0 6px 24px rgba(15,35,65,0.06), gleiche Höhe (h-full). Korallfarbene Linie oben ebenfalls entfernt (galt als farbige Konturlinie). Hover-Schatten bleibt.

## 2026-11-16 — Startseite: Nachrichtenmagazin „Aktuelle Nachrichten“
- Neue Komponente HomeMarketNewsMagazine.jsx ersetzt NewsMain in HomeNewsMarketShell.jsx. Die Marktspalte rechts bleibt unverändert.
- Daten kommen von /api/market-news?offset=8&limit=40 (die ersten 8 zeigt der Abschnitt Finanznachrichten, dadurch keine doppelten Meldungen). Nur deutsche oder geprüft übersetzte Meldungen; Quelle und Lizenz verlinkt.
- Filter Alle, Börse, Wirtschaft (inkl. Unternehmen und Immobilien), Zinsen, Gold (Rohstoffe), Vermögensaufbau (Stichwortsuche). Lädt alle 10 Minuten neu; letzter Stand wird im Browser gespeichert (Offline-Hinweis), Hinweis „Älter als 7 Tage“.
- Glasdesign (rgba 255,255,255,0.75 + 14px Blur + Schatten 0 8px 32px) für Nachrichtenkarten, Filter-Buttons und den Button „Weitere Meldungen anzeigen“.
- Test: iteration_135 bestanden. Offen: Die Artikelseite zeigt die Uhrzeit in der Zeitzone des Browsers, die Startseite in Berliner Zeit.




## 2026-11-16 — Glasdesign einheitlich
- Gemeinsame Klasse GLASS in frontend/src/lib/glass.js. Genutzt für Produktkarten (HomePostHero), Spezial-AIF-Merkmale, Markt-Sidebar (jetzt eine Glas-Fläche, self-start) und die Nachrichtenkarten.
- Willkommensfenster: rechte Seite #FAF9F7 mit 75 % Deckkraft und 14px Blur, Fußleiste weiß mit 60 % Deckkraft, innere Kästen weiß mit 75 % Deckkraft. Die Länderliste im Dropdown bleibt deckend weiß.
- Test: iteration_136 zu 100 % bestanden.


## 2026-11-16 — Navigation: Sticky-Header mit Glas und Kompaktmodus
- Navigation.js: Hintergrund bank-bg mit 75 % Deckkraft und 14px Blur, untere Rahmenlinie entfernt. Beim Scrollen erscheint ein Schatten von 0 8px 32px.
- Beim Scrollen wird die Leiste kompakter: wird ab 48px kompakt und erst unter 8px wieder groß, damit sie nicht flackert. Die Service-Leiste oben klappt weich ein, die Leiste wird niedriger (Desktop 133 → 68px, Smartphone 125 → 60px) und das Logo verkleinert sich auf 80 %.
- Sticky war vorher schon aktiv. Das mobile Menü ist unverändert.



## 2026-11-17 — Footer neu gestaltet (nur Footer.js)
- Neuer Kontaktbereich (FooterContactBand): Logo und Slogan; Telefon (siteContact.phoneDisplay + businessHoursLine); E-Mail (ohne „24 h“, weil nicht belegt); Beratungstermin mit Button „Kontakt aufnehmen →“ (/contact). Die 3 bestehenden Siegel stehen rechts oben, ab xl in einer eigenen Zeile über den Kontakten.
- Hintergrund: hellblauer Verlauf; dekorative Blätter /assets/footer/deco/footer-leaves.webp (KI-generiert, lazy). Vertikale Trennlinien ab xl.
- Alle Footer-Links, FooterBenefitsBand und die Fußzeile sind unverändert. Der längere Absatz footerCopy.lede wird im Footer nicht mehr angezeigt.

## 2026-11-17 — Footer-Kontaktbereiche symmetrisch
- Footer.js: Telefon, E-Mail und Beratungstermin stehen ab lg in einem eigenen Raster repeat(3, minmax(0,1fr)), alle mit gleicher Breite und Höhe. Icons und Überschriften stehen auf einer Linie. Die Trennlinien gehen über die volle Höhe und haben gleiche Abstände (px-8).
- Die Logo-Spalte ist ab xl fest 15rem breit. Bei der E-Mail-Adresse ist ein Umbruch nach dem @ erlaubt (wbr). Siegel, Texte und Farben sind unverändert.

## 2026-11-17 — Footer: Sicherheitsleiste unter den Kontakten
- Siegel (FooterTrustBadges) und TLS-1.3-Hinweis stehen jetzt in einer eigenen, zentrierten Leiste mit einer Linie darüber, direkt unter den Kontaktbereichen. Ab lg steht eine senkrechte Trennlinie vor dem TLS-Hinweis. Auf Tablet und Smartphone steht der Hinweis darunter und kann bei Bedarf umbrechen.
- Die Kontaktbereiche rücken dadurch nach oben in die erste Zeile neben das Logo. Ihre Gestaltung ist unverändert.


## 2026-11-17 — Willkommensfenster in hellblauem Design
- welcomeTheme.js: Farben neu gesetzt, Navy #0B2D59, Akzent #1688C7 (unter dem alten Namen „gold“), Orange #FF5722, #EAF7FF/#D8F0FF.
- WelcomeBrandPanel: hellblauer Verlauf mit SVG-Wellen; Logo nicht mehr invertiert; nur „Zukunft.“ in Orange.
- Rollenkarten, Länderauswahl, Schalter und Fortschritt in Blau. Überschrift der US-Abfrage in Orange. „Weiter“ als dunkelblaue Pille mit Schatten. „Alle akzeptieren“ blau mit weißer Schrift. Die rechte Seite ist weiß mit 95 % Deckkraft.
- Keine Änderungen an Logik oder Speicherung.



## 2026-11-18 — Navigation Variante 3 (Icons + Mega-Menü)
- Navigation.js: Über jedem Hauptpunkt steht ein Icon (GROUP_ICON); beim kompakten Scrollen werden die Icons auf Höhe 0 ausgeblendet. Der aktive Punkt bekommt einen orangefarbenen Hintergrund mit 10 % Deckkraft, orange Schrift und eine orange Linie (ActiveBar).
- MegaPanel: weiße Karte mit Info-Spalte links und Spalten aus MEGA_SECTIONS (nur bestehende Links, Rest unter „Weitere“). Pro Link ein Icon (LINK_ICON). Öffnet bei Hover mit der Maus, per Tastaturfokus oder per Klick/Tippen (openedAt verhindert, dass Hover und Klick sich gegenseitig schließen). Schließt mit Escape, Klick außerhalb oder 180 ms nach dem Verlassen. Das Panel steht linksbündig unter seinem Menüpunkt.
- „Konto eröffnen“ als orange Pille mit Pfeil. Mobile-Drawer in hellblau mit Icons und weißen Listenkarten, dazu dark:-Varianten.
- Breakpoint unverändert: Desktop-Menü ab 1600px, darunter Hamburger-Menü.
- Test: iteration_137. Die gemeldeten Fehler (erster Klick/Tap, Hover-Lücke, Dark Mode) sind behoben. Klick und Hover habe ich danach selbst geprüft, den Dark Mode nicht erneut.

## 2026-11-18 — „Aktien mit Potenzial“ als Dashboard
- Neu StockResearchDashboard.jsx: Tabellenkopf mit Verlauf #17466D→#07365C und Icons, Zeilen abwechselnd weiß und #F5FBFF, Badges für den Abstand (grün #137333 / rot #C62828 mit Pfeil), neutrales Gebäude-Symbol statt Logos, mobile Kartenansicht.
- StockResearchSection.jsx: Hintergrund mit Verlauf und SVG-Wellen; „Potenzial“ in Orange #FF6500, Eyebrow mit oranger Linie; Button „Aktien vergleichen“ als orange Pille (/comparison). Datenabruf und Upside-Berechnung sind unverändert; die alte ResearchTable wurde entfernt.
- Logos: keine offiziellen Logos eingebaut (Markenrecht ungeklärt).



## 2026-11-18 — „Deutschland im Fokus" im Design von „Aktien mit Potenzial"
- DeutschlandFokus.jsx (Datenlogik unverändert) + neu DeutschlandFokusTable.jsx: blau-weißer Wellen-Hintergrund, „Fokus" orange, dunkelblauer Tabellenkopf mit Icons, neutrales Firmensymbol, 52W-Plaketten grün/rot mit Pfeil, orange Buttons „Analyse öffnen →", mobile Einzelkarten, Highlight-Karten gerundet/Schatten, Vergleichs-CTA als orange Pille.
- CompanyMark aus StockResearchDashboard exportiert (keine optische Änderung). 21 Zeilen, Links /aktien/{symbol} und /comparison per Screenshot geprüft.


## 2026-11-18 — Firmenlogos „Deutschland im Fokus"
- 21 Logos (SVG) aus Wikimedia Commons/Wikipedia lokal unter /frontend/public/logos/{symbol}.svg; LogoMark in DeutschlandFokusTable.jsx (28×28, object-contain, weißer runder Container, Fallback Gebäude-Symbol bei Ladefehler). Alle 21 auf Desktop geladen geprüft.
- Markenhinweis: Logos sind Marken der Unternehmen; Munich-Re-Datei stammt aus en.wikipedia (Non-free).

## 2026-11-18 — Gemeinsame Logo-Komponente für alle Aktienlisten
- Neu: lib/localLogos.js (26 Symbole inkl. NVDA, AAPL, MSFT, GOOGL, AMZN) + components/CompanyLogo.jsx (28×28, contain, Fallback Gebäude nur ohne Logo/bei Ladefehler). Genutzt in StockResearchDashboard + DeutschlandFokusTable; lib/stockLogo.js nimmt lokale Logos als erste Quelle (Dashboard-StockLogo).
- Geprüft Desktop + 390px: 32 Logos geladen, 0 Fallbacks.


## 2026-11-18 — „Dividenden im Blick" modernisiert
- DividendenBlick.jsx (Filter-/Sortier-/Regionslogik unverändert) + neu DividendenTable.jsx (Desktop-Tabelle mit dunkelblauem Kopf+Icons, CompanyLogo, YieldBadge mit zentralen Schwellen YIELD_BADGE_THRESHOLDS {high:4, mid:2}, Sparkline grün/rot nach Trend, mobile Karten mit „Aktie analysieren →") + SectionWaves.jsx (gemeinsame Wellen, auch in DeutschlandFokus).
- Spalten unverändert inkl. „5J-CAGR" und „5J-Verlauf" (Daten = 5-Jahres-Dividendenhistorie). Kommende-Termine-Karten mit Logos, Kalender-CTA orange Pille.
- Geprüft Desktop/Tablet 768/Mobil 390: alle Logos geladen, 0 Fallbacks, Filter/Sortierung/Ex-Monat/Tabs funktionieren, kein Overflow.

## 2026-11-18 — „Märkte im Überblick" modernisiert
- MarktMonitor.jsx (Datenquelle/Tabs/Filter/Reihenfolge unverändert) + neu MarktMonitorParts.jsx (MarketCard, ChangeBadge, MarktTicker, TopMovers). Karten 1/2/3/4 Spalten, absolute Veränderung aus `change` (Rohstoffe in Originalwährung USD), MiniSparkline um optionale Props strokeWidth/fill + viewBox erweitert (Default-Darstellung anderer Nutzer unverändert).
- Geprüft Desktop/Tablet/Mobil: alle 4 Tabs filtern korrekt, einheitliche Kartenhöhe, kein Overflow.


## 2026-11-18 — Markt-Logos „Märkte im Überblick"
- Eigene SVGs unter /public/logos/markets/ (dax, spx, ndx, dji = typografische Marken, keine offiziellen Indexlogos wegen Lizenzpflicht; gold, silver, oil, eurusd = eigene Illustrationen). Icon-Container entfernt, 36×36 object-contain. Kontextzeilen/Datenstand entfernt, Highlights ohne Icons/Karten.


## 2026-11-18 — Sidebar Gewinner/Verlierer erweitert
- Backend: MARKET_STOCK_SYMBOLS_EXTRA (15 DE-Werte) + `?universe=extended` auf /api/news-markte/market/stocks (Standardantwort unverändert 11 Werte).
- Frontend: fetchSidebarStockGroups(ccy, {limit, universe}); neue SidebarStockLists.jsx (Logos 24px via CompanyLogo size="sm", Gewinner/Verlierer bis 15, „Nahe dem Jahreshoch/-tief" aus /api/stocks/bundle). Volumen nicht in Datenquelle → kein Volumen-Ranking.


## 2026-11-18 — Premium-3D-Kontakticons im Footer
- KI-generierte 3D-Icons (Telefon, Briefumschlag, Kalender mit Häkchen; Navy-Glas + Orange), Hintergrund freigestellt, 192px WebP unter /public/icons/contact/{phone,mail,calendar}.webp. Footer.js ContactItem: 48×48 img, Hover −3px + orange drop-shadow 250ms nur bei hover:hover, motion-safe. Weiße Icon-Kreise entfernt. Gerechnet/geprüft Desktop/Tablet/Mobil.


## 2026-11-18 — „Auszeichnungen & Anerkennungen"
- Inhaber hat Zuordnung/Nutzungsrecht bestätigt. 4 Siegel unverändert aus Referenzbild ausgeschnitten → /public/awards/*.webp (Originalauflösung ~300px Höhe). AwardsSection.jsx, nur auf "/" im Footer zwischen FooterBenefitsBand und Kontaktbereich. 4/2/2 Spalten, max 3 % Hover-Zoom (hover:hover, motion-safe).
- Hinweis: GfQ- und F.A.Z.-Siegel nennen „Fisher Investments GmbH" (bleibt sichtbar, auf Wunsch).


## 2026-11-18 — Login-Seite /formular („Sicherer Zugang") modernisiert
- PasswordPage.js nur optisch: Verlauf Weiß→Eisblau mit Wellen, Logo mittig (mix-blend-multiply), Glas-Container 500px/32px Radius mit Navy-Welle + Orange-Linie unten, großes Schloss/Ring entfernt, Felder mit User/Key-Icons, oranger Verlaufsbutton „Weiter →", 256-bit-Hinweis mit kleinem Schloss (TLS 1.3 / AES-256-GCM geprüft). Login-Logik/Endpoint unverändert; falscher Code → Fehlermeldung geprüft.



## 2026-11-19 — Footer-Anpassungen + WWF-Bereich
- Awards: GfQ/F.A.Z. gelöscht; FOCUS MONEY + kununu in FooterTrustBadges-Reihe (alle Seiten), AwardsSection nicht mehr eingebunden; TLS-1.3-Pill entfernt.
- WWF: footer/WwfSection.jsx nur auf "/" am Ende von footer-main direkt über rechtlicher Leiste. Kein offizielles WWF-Logo (keine Freigabe) → Text „WWF Deutschland". Panda-Foto Unsplash lokal /images/csr/wwf-panda.webp. Button → https://www.wwf.de/ (neuer Tab). Hinweis „Unabhängige Vorstellung · Keine bezahlte Kooperation".


## 2026-11-19 — Kompakte Projektleiste statt großem WWF-Bereich
- footer/WwfSection.jsx ersetzt durch schmale Leiste (Desktop ~157px): „Projekte, die wir schätzen" (statt „unterstützen", da keine Förderung) + WWF / UNICEF / Ärzte ohne Grenzen mit 110×75-Bildern (Unsplash, lokal /images/csr/*.webp), Text statt Logos, externe Links neuer Tab, Hinweis „Unabhängige Vorstellung · Keine bezahlte Kooperation". Nur auf "/".


## 2026-11-19 — Neue Seite „Nachhaltige Aktien" (/nachhaltige-aktien)
- Nav-Eintrag (Desktop + mobil, Leaf-Icon) vor „Karriere". Seite pages/NachhaltigeAktien.jsx + data/nachhaltigeAktien.js + components/nachhaltig/{TopicGrid,InquiryForm}.jsx. 6 Themen mit Unsplash-Bildern (lokal /images/nachhaltig/), „Mehr erfahren" klappt Details auf, 6 Grundlagen-Fragen, Risiko-Hinweis.
- Backend POST /api/sustainable-inquiry (contract_submissions.py): Pflichtfelder, EmailStr, Honeypot `website`, Rate-Limit 3/min, Consent-Pflicht, Interessen-Whitelist, speichert in contact_messages (source=nachhaltige-aktien), Mail an _admin_target() via Emergent-Mail; Erfolg nur bei Provider-ID, sonst 502. Real getestet (handed_to_provider), Testdatensatz gelöscht.



## 2026-11-19 — Projektleiste auf /nachhaltige-aktien
- Bestehende WwfSection (WWF/UNICEF/Ärzte ohne Grenzen) zusätzlich am Seitenende von NachhaltigeAktien.jsx (hellblau #EAF3FC, testid nachhaltig-csr-strip). Startseite/Footer/Nav unverändert. Desktop-Höhe 181px, mobil untereinander.

## 2026-11-19 — Nachhaltige Aktien inhaltlich erweitert
- Neue Sektionen (components/nachhaltig/*, data/nachhaltigeInfo.js): Intro, Investmentmöglichkeiten A–F (inkl. Rohstoffe Nd/Pr/Dy/Li/Cu/Graphit), 12 Beispielunternehmen mit echten Schlusskursen + 1M-Sparkline via /api/stocks/sparklines und Link /aktien/{symbol}, Chancen/Risiken, 4-Schritte-Ablauf. Formular-Interessen auf 8 neue Labels (Backend akzeptiert alte+neue). Getestet iteration_138 (100%), Testdatensatz gelöscht.

## 2026-11-19 — Themen mit Aktien verknüpft
- PickButton „Passende Aktien entdecken“ in TopicGrid + Overview → setzt Filter und scrollt zu #unternehmen. FilterBar (Alle/Energie/Rohstoffe/Batterien/Recycling/Wasser), ETF → Info-Hinweis. Button „Interesse an diesem Investmentbereich? Beratung anfragen“ scrollt zum Formular und hakt passendes Interesse vor (InquiryForm prop preselect; Versand unverändert). Selbst getestet (Screenshot-Skript).

## 2026-11-19 — Technologie & Innovation
- 7. Zukunftsfeld (TopicGrid + Overview G), 7 neue Tech-Aktien (NVDA, ASML.AS, IFX.DE, SIE.DE, ABBN.SW, AMD, TSM) mit cur-Hinweis + Chancen; Schneider wiederverwendet (themes energie+technologie). Filter Technologie, Interesse „Technologie & Innovation“ (Backend max 9), Button „Interesse an dieser Aktie“ ergänzt Nachricht. iteration_139 100%.

## 2026-11-19 — 19 Aktienprofile vereinheitlicht
- Neue Datei data/nachhaltigeProfile.js (alle 19 inkl. cur, logo, brand, chances[], risks[], note) + components/nachhaltig/CompanyCard.jsx. Logos lokal /logos/nachhaltig/*.svg (Wikimedia Commons) + vorhandene enr/ifx/sie/nvda; MP & FLNC ohne Logo (Textname). Währungs-Hinweis + Datenabruf-Zeit, „Interesse an dieser Aktie“ für alle 19 (Thema = aktiver Filter oder erstes Thema). iteration_140 99% (Doppelpunkt behoben).

## 2026-11-19 — Bereiche gelöscht
- Entfernt: Hero-Bild + Hero-Button, IntroSection, OverviewSection (A–G inkl. Rohstoffe/Technologie-Detail), ProcessSteps. Titel + Untertitel bleiben zentriert. Topic-Grid-Buttons, Filter, Aktien, Formular unverändert.

## 2026-11-19 — Nachrichtenbereich
- GET /api/content/sustainable-news (routes/news_sustainable.py): filtert bestehende news_articles (eigener RSS-Synthesizer, laufend aktualisiert) per Titel-Keywords in 6 Themen, max 90 Tage, neueste zuerst, Duplikat-Filter, Ausschlussliste. NewsSection.jsx nach Zukunftsfeldern: 6 Items, Filter, „Weitere Nachrichten“, Fallback-Text, Hinweis; Thumbnails = lokale Themen-Symbolbilder. iteration_141 (Backend 100%), danach Relevanz verschärft.

## 2026-11-19 — Nachrichten-Magazin
- Interne Detailseite /nachhaltige-aktien/nachrichten/:slug (NachhaltigeNewsDetail.jsx) zeigt eigene Zusammenfassung (news_articles.content), Quellen, „Passende Aktie entdecken“ (BRANDS in news_sustainable.py), 3 Buttons. KI-Bilder pro Nachricht: news_images.py (gemini-3.1-flash-image-preview, EMERGENT_LLM_KEY), gespeichert in Mongo sustainable_news_images, Endpoint /api/content/sustainable-news/image/{id}; Fallback Themenbild. Filter/Anzahl via sessionStorage bei Rückkehr. iteration_142 100%.

## 2026-11-19 — News-Aktualisierung 15 Min
- crons.yml: news-fetch-feeds */15, news-synthesize 5,20,35,50 (vorher stündlich :00/:10). Synth-Überlappungsschutz (_NEWS_SYNTH_RUNNING). Status in news_update_status, GET /api/content/sustainable-news/status; last_success_at nur wenn Fetch (fetched>0) und Synth erfolgreich. Hinweis unter Überschrift. Hinweis: crons.yml hat 8 Einträge, Plattform plant nur die ersten 5.

## 2026-11-19 — Titelbereich + Zukunftsfelder gelöscht
- Hero (H1/Untertitel) und „Sieben Zukunftsfelder“ (TopicGrid.jsx gelöscht) entfernt; Seite beginnt mit Nachrichtenbereich. Aktien, Filter, Formular unverändert.

## 2026-11-19 — 12 Nachrichten + Börsenüberblick
- News: erste Seite 12, ausgewogen über 7 Themen (_balanced), neues Thema batterien, Filter „Batterien“, related-Link „Passende Aktie ansehen“ in Liste/Detail.
- Neu: routes/sustainable_market.py GET /api/content/sustainable-market?range=1d|1w|1mo|1y (nutzt stock_history; Tagesveränderung in Kurswährung aus native_close) + MarketOverview.jsx unter News (eigener Filter, Zeiträume, Kursstand, Beratungsbutton).
- Fixes in stock_public.py: AX→AUD (Lynas vorher fälschlich USD), FX-Zuordnung nächster Kurs ±4 Tage (1J-Charts VWS/LYC/ABBN), NEWS_ALIASES für 18 Symbole (vorher 500 auf /aktien/*). iteration_143.

## 2026-11-19 — Bild-Label
- Overlay auf News-Bildern nur noch „Symbolbild“ (ohne „KI-generiert“). Hinweis „Bilder: Symbolbilder, KI-generiert“ im Fußtext des Nachrichtenbereichs bleibt.

- 2026-11-19: Footer-Vorteilsleiste (Individuelle Betreuung / Unverbindlicher Vergleich / TÜV / Digitale Abwicklung) nur auf /nachhaltige-aktien ausgeblendet (Footer.js, pathname-Check). Andere Seiten unverändert.
- 2026-11-19: Footer-Vorteilsleiste auf Kundenwunsch komplett von allen Seiten entfernt (FooterBenefitsBand nicht mehr in Footer.js eingebunden).
- 2026-11-19: Projektleiste (WWF/UNICEF/Ärzte ohne Grenzen) aus dem Footer der Startseite entfernt; nur noch auf /nachhaltige-aktien sichtbar.
- 2026-11-19: Krypto-Bereich „Kryptowährungen im Überblick“ auf der Startseite (nach DividendenBlick). Backend: routes/crypto_market.py (/api/content/crypto/quotes, /charts?range=1d|1w|1mo|3mo|6mo|1y; yfinance EUR, 60s-Cache, 1T = rollierende 24h), routes/news_crypto.py (/api/content/crypto-news, /item/{slug}, /image/{aid}; Filter auf news_articles, Dedupe, KI-Symbolbilder). Neue Feeds BTC-ECHO + CoinDesk und Krypto-Keywords im news_synthesizer. Frontend: components/krypto/*, Seite /krypto/nachrichten/:slug (KryptoNewsDetail), Rücksprung /#krypto. Test: iteration_144.
- Backlog: Krypto-Nachrichten füllen sich über die 15-Min-Crons; Synthese priorisiert Mehrquellen-Meldungen (Einzelquellen-Krypto evtl. langsamer).
- 2026-11-19: Login-Seite (/login): Tablet-Vorschau im linken Bereich durch Laptop + Smartphone-Vorschau (wie HomePlatformShowcase) inkl. „Demoansicht mit Beispielwerten“ ersetzt. Formular unverändert.
- 2026-11-19: Hinweiszeile unter Krypto-Nachrichten (Startseite) entfernt.
- 2026-11-19: Bildzeile „Symbolbild: KI-generierte Illustration, Fröhlich Vermögensberatung GmbH“ in Startseiten-Marktnachrichten und Artikelseite ausgeblendet (Frontend; Backend-Feld bleibt).
- 2026-11-19: „Aktien mit Potenzial“ (Startseite) um Nachrichtenspalte rechts erweitert (65/35 ab xl, darunter auf kleineren Breiten). Backend routes/news_potenzial.py (/api/content/potenzial-news[?symbol], /item/{slug} mit LLM-Einordnung „Bedeutung/Branche“ gecacht in potenzial_news_analysis, /image/{aid}); Titel-Matching auf 11 Unternehmen, Filter gegen Schnäppchen-/Marktberichte, Dedupe (Titel + gleicher Tag/Unternehmen). Frontend components/home/PotenzialNews.jsx (Unternehmensfilter, „Weitere Aktien-Nachrichten“), Seite /aktien-nachrichten/:slug. Tabellen-Klick unverändert. Test: iteration_145.
- 2026-11-20: Bewertungs-Import für echte Kundenbewertungen: POST /api/reviews/admin/import (Admin, CSV-Zeilen name/sterne/datum/text/thema/antwort/antwort_datum; Dedupe per Text-Hash; content_origin "import"), Dialog „Bewertungen importieren“ in /admin/reviews. Keine echten Zusatzbewertungen gefunden → nichts importiert. Hinweis: vorhandene öffentliche Bewertungen haben content_origin template_generated (115) und preview_test_v1–v5 (125) – Kunde informiert, Entscheidung offen.
- 2026-11-20: 100 Musterkommentare (review_demo_preview.py) in separater Kollektion `reviews_demo_preview` (display_name/Badge „Demo – nicht veröffentlicht“, Text-Präfix [Musterkommentar], Antworten [Demo-Antwort]). Nur sichtbar für eingeloggte Admins über /kundenstimmen?admin_preview=1 (include_demo jetzt serverseitig admin-gated – vorher konnte jeder Besucher Demo-Daten per URL sehen). Statistik (Gesamtzahl/Durchschnitt) bleibt ohne Demo. Admin-Endpunkte: POST /api/reviews/admin/demo-preview/seed, DELETE /api/reviews/admin/demo-preview.
- 2026-11-20: +200 Musterkommentare (Batch preview_200, 20 je Thema) in reviews_demo_preview → 518 Demo-Einträge nur für Admins. Alle 262 bisher öffentlichen Bewertungen waren Vorlagen/Testdaten (example.com-Mails, content_origin template_generated/preview_test_*) → per POST /api/reviews/admin/hold-unverified auf status pending + held_for_review gesetzt (nicht gelöscht). Audit-Liste: /app/memory/reviews_herkunft_audit.csv. Öffentlich aktuell 0 Bewertungen. Kundenstimmen-Nachladen lädt jetzt serverseitig über 200 hinaus. Offen: /api/reviews/stats wird von routes/reviews.py (offer_reviews) überdeckt (vorbestehend); Vorschau-Banner auch für Nicht-Admins sichtbar (nur Text).
- 2026-11-20: Admin-Vorschau (/kundenstimmen?admin_preview=1, nur Admins) zeigt wieder alle 262 zurückgehaltenen Einträge mit Badge „Testdaten – zurückgehalten“ (+218 Demo +300 Muster = 780). DB-Status unverändert (262 pending/held_for_review). Kunde: Statusänderungen nur nach ausdrücklicher Freigabe mit Liste der betroffenen Einträge.
- 2026-11-20: Auf Kundenwunsch (Option B) öffentliche Demonstrationsansicht: /kundenstimmen lädt mit `examples=true` zusätzlich die 262 held_for_review-Einträge (DB-Status unverändert pending). Karte: Badge „Beispiel – keine echte Kundenbewertung“, „Beispielwerte“ neben Sternen, kein „Verifiziert“. Nur Kundenstimmen-Seite (Bewertungen.jsx/Startseite unverändert). Keine Statistik zählt Beispiele. Regel: Status-/Sichtbarkeitsänderungen nur nach ausdrücklicher Freigabe.
- 2026-11-20: Startseite: FAQ-Bereich „Die wichtigsten Antworten – kompakt & klar“ (HomeSavingsFaqSection) nach unten verschoben – jetzt nach Newsletter, direkt vor dem Bonus-CTA. Inhalt unverändert.
- 2026-11-20: Kundenstimmen: Karten-Badge „Beispiel – keine echte Kundenbewertung“ und „Beispielwerte“ entfernt; stattdessen einmaliger Hinweis über der Liste (data-testid kundenstimmen-examples-notice), sichtbar sobald Beispiel-Einträge geladen sind. „Verifiziert“ bleibt bei Beispielen ausgeblendet.
- 2026-11-20: Startseite „Produktüberblick“ (HomePostHero): die drei Produktkarten transparent – GLASS-Hintergrund, Rahmen, Schatten und Hover-Schatten entfernt; Inhalte/Buttons unverändert.
- 2026-11-20: Produktüberblick: die drei orangefarbenen Symbol-Kästchen über den Kartenüberschriften entfernt.
- 2026-11-20: /groessere-vermoegen Hero: Sekundär-Button „Vermögen strukturieren“ entfernt; „Vermögensgespräch vereinbaren“ bleibt.
- 2026-11-20: /groessere-vermoegen Hero: blaue Fläche mit Familienfoto (Pexels 19510865, lokal /images/groessere-vermoegen/hero-familie.webp) + dunkelblauer Verlauf für Lesbarkeit.
- 2026-11-20: Kreditvergleich-Seite Hero-Bild ersetzt: KI-generiertes Foto Familie + 2 Kinder + Hund vor Haus (/images/kredit/familie-haus-hund.webp, siteImages.credit.hero).
- 2026-11-20: Header (Desktop) ohne Formular / Dokument hochladen / Anmelden / Konto eröffnen; diese vier jetzt im Footer (components/footer/FooterActions.jsx) zwischen Kontaktzeile und Trennlinie. Anmelden/Konto nur für Gäste (wie vorher). Mobile-Menü (Hamburger) unverändert.
- 2026-11-23: Impressum (/legal/impressum) auf Kundenwunsch vollständig durch HX Capital GmbH-Text ersetzt (data/impressumHx.jsx, 16 Abschnitte, Platzhalter [E-Mail], [Website], [Aufsichtsstatus], [§ 18 MStV verantwortliche Person] unverändert übernommen). Altes Fröhlich-Impressum als legacyImpressumBody erhalten. Sidebar/Footer/Datenschutz/AGB nennen weiterhin Fröhlich Vermögensberatung GmbH.
- 2026-11-23: Unternehmensumstellung auf HX Capital GmbH (Neuer Wall 54, 20354 Hamburg, AG Hamburg, GF + V.i.S.d.P. Benjamin Tanaphop Goj, WZ 66.30.0, Tel. 040 3346 0733): siteContact.js, legalPages COMPANY + AGB/Datenschutz/Haftung (replace), neuer Datenschutz-Abschnitt § 4a (Dienste/Cookies/Auftragsverarbeitung, Platzhalter Hosting + E-Mail-Dienst), Impressum (HRB-Platzhalter „19354 oder 193545“, EUID weggelassen da Format nicht zu AG Hamburg passt), Footer-Betreiberzeile + Datenschutz-Link, Copyright, PageMeta/index.html Titel/og:site_name, StructuredData, Compliance, Sicherheit & Regulierung (KVG-Registrierungsclaim neutralisiert), About, Philosophie, Spezial-AIF-Daten, Karriere-Kernseiten, Backend-E-Mails (EMAIL_FROM_NAME, auth, contract confirmation, invite, alerts, bestandskunden-Template). Offen: Karriere-Unterseiten, Social-Profile-Daten, Logo/Markenname „Fröhlich“, Domain/E-Mail essenceinvest.com, Vertrags-PDFs/Formulare, FAQ, bankBonusTexts, locales.
























## 2026-11-23 — HX Capital Fondsmanagement Logo
- New logo: navy square with white "H" + gold "X" monogram, wordmark "HX CAPITAL" + "FONDSMANAGEMENT" (SVG + PNG in /assets/logo/hx-capital-*.{svg,png}, incl. on-dark variant).
- BrandLogo now swaps light/dark PNG (no invert filter); brand.js, favicons (v=12), social mockups, SEO/OG image, PDF report logo updated.
- Open: legacy frohlich-logo files remain on disk (unused); HRB/EUID clarification still pending.

## 2026-11-23 — Startseite entschlackt
- Removed from Home only: HomeTestimonials ("Was unsere Kunden über uns sagen") and HomePostHero ("Produktüberblick"). Component files kept; subpages/nav unchanged.
- Next: course/education area on home (not yet started, per user).


## 2026-11-23 — Kunden-Logo „HX Fondsmanagement“
- User-supplied wordmark (black "HX ondsmanagement", blue "F") made transparent: /assets/logo/hx-fondsmanagement-logo.png (+ -on-dark white variant, + -mark.png square "HX"). Favicons regenerated (v=13). brand.js points to new files; old hx-capital-*.png overwritten with new logo for hardcoded refs.
- Compliance label "Information der Fröhlich Vermögensberatung" → "Information der HX Capital GmbH" (frontend, backend seed, 5 DB docs).


## 2026-11-23 — Logo „HX.FM“
- User-supplied "HX.FM" wordmark (black, blue "F") is now the site logo: /assets/logo/hx-fm-logo.png (+ -on-dark). brand.js + PasswordPage updated; hx-capital-logo*.png overwritten for hardcoded refs (social, SEO, PDF). Favicon unchanged (HX mark).

- Logo downsized & softened (opacity-90): header 24→32px, footer h-7/h-8, welcome panel h-8/h-7.
- 2026-11-23: Logo swapped to user's grey "HX.FM" (grey #505050, blue F): /assets/logo/hx-fm-logo-grey.png (+ -on-dark). opacity-90 removed (grey already subtle).

## 2026-11-23 — Anleihen-Fragebogen Redesign
- ProductInquiryWizard: `anl` (Anleihen question steps) / `anlTheme` (Anleihen incl. contact) conditional classes — white bg, #071D49 headings, #2563EB accent, #EFF6FF boxes, slim progress, rounded option cards w/ hover lift, big blue Weiter. Mobile: sidebar stacked below.
- AnleihenInquiryPromo rewritten: 6 benefits card with blue icons, light-blue price box (no red/orange stamps), header info box. Logic/questions/submit unchanged; other products unaffected (tested iteration_147).



## 2026-11-23 — Startseite weiter bereinigt
- Home.js: removed HomePlatformShowcase ("Ihre Ziele im Mittelpunkt…"), HomeGroessereVermoegenBand ("Größere Vermögen…"), SpecialAifOverview ("Unser Spezial-AIF im Überblick") in addition to HomeTestimonials/HomePostHero. Component files kept; subpages /groessere-vermoegen, /spezial-aif etc. untouched.
- Live essenceinvest.com still old build → user must Re-publish via UI deploy panel (agent deploy returned replace_via_ui_only).


## 2026-11-23 — Finanznachrichten erweitert
- useMarketNews: 20 on first load, +10 per "Weitere Nachrichten laden". Categories +etfs, anleihen, inflation, krypto (backend CATEGORIES/keywords/weights + frontend newsMeta). Retention 60 days.
- New licensed feeds: BMF, Bundesbank Aufsätze, EZB Blog, EZB Statistik, BIZ, EIA Press, CFTC, SEC Statements. One-time recategorize/image reset via CAT_VERSION. New symbol images krypto_coins, etfs_fonds. Licenses deduped in attribution.
- Refresh: stale-while-revalidate every 15 min on request + frontend polling 15 min. Press feeds (tagesschau, FAZ etc.) stay disabled (non-commercial license). Thin categories: ETFs ~1, Inflation ~2, Anleihen ~4, Krypto ~5.


## 2026-11-23 — Hauptnavigation umbenannt
- Labels: Investmentlösungen, Anlagestrategien, Finanzakademie, Über HX.FM, Home, Finanzwelt, Nachhaltig investieren, Karriere & Chancen (siteCopy.nav + Navigation.js). Links/order/dropdowns unchanged; tested iteration_149.


## 2026-11-23 — Navigations-Icons entfernt
- Navigation.js: TopIcon component and its 8 usages removed; topItemCls now single-row (items-center, py-2). Chevrons on dropdowns, mega-panel and mobile-menu icons unchanged.


## 2026-11-23 — Finanznachrichten: 15-Min-Cron + 24h-Übersicht
- Server-side refresh: existing platform cron `news-fetch-feeds` (*/15, crons.yml #1) now also runs refresh_market_news as separate background task (works without visitors). Request-triggered refresh remains as fallback.
- /api/market-news `scope=current|archive|all` (current = last 24h, archive = 24h–60d). Payload adds window_hours, unavailable_sources (per-feed ok/last_success in market_news_meta.refresh).
- Frontend: current block (2 leads + cards) + separate "Archiv" block filling up to 20; load more pages current then archive; silent 15-min poll keeps loaded archive length; times formatted Europe/Berlin. HomeMarketNewsMagazine uses scope=all (unchanged behaviour). Tested iteration_150.
- NOTE: crons.yml has 8 entries; platform schedules only first 5 → portfolio-matcher, monthly-statements, stock-research-analyst-sync are NOT scheduled (pre-existing; user informed).


## 2026-11-24 — News-Aktualisierung untersucht
- Findings: preview pod crontab stale (applied Nov 11): news-fetch-feeds "0 * * * *" pointing to old preview host 8225ae6f… → every dispatch 404 (webhook-cron.log). Reconcile via watcher not converging (platform side). Live essenceinvest.com is old build: /api/market-news = 404.
- Fix: in-process watchdog (routes/market_news._watchdog_loop, started on startup) checks every 5 min, refreshes when last refresh >15 min → independent of cron/visitors. Verified refresh at startup without request.
- Recommendation for more news: licensed provider (dpa-AFX / Refinitiv / EODHD / Marketaux paid w/ written commercial approval).



## 2026-11-24 — Unternehmensnachrichten neben „Deutschland im Fokus“
- New backend routes/company_news.py: official company press feeds mapped by ticker+ISIN (SAP News Center DE+global, Siemens Press). Collection company_news (dedupe by link, symbol+title, symbol+published_at). /api/company-news?symbols=&scope=current|archive|all. Refresh 15 min via watchdog + news-fetch-feeds cron.
- Frontend CompanyNewsPanel.jsx (select, current/Archiv, load more, logo, time, source, external link). DeutschlandFokus: grid with 330px panel at ≥1600px (container 1600), below otherwise; table company cell now selects row (highlight), Analyse öffnen unchanged. Tested iteration_151.
- Only SAP & Siemens covered (no free licensed feeds found for others) → others show honest empty message. Paid option: EODHD/Marketaux (needs user approval + key).


## 2026-11-24 — Unternehmensnachrichten erweitert
- company_news.py: +Deutsche Bank (en), Volkswagen Group, Deutsche Telekom, Henkel feeds (6 companies). Fields sector/topics/lang (heuristic detection)/title_de+summary_de (LLM translation via market_news._llm, 10 per refresh, tag "Übersetzt"), is_archive, image_url (sector symbol images, no consecutive repeats). Params category (alle|dax|unternehmen|quartalszahlen|dividenden|technologie|automobil|banken|energie|industrie), per_company (balanced head then chronological tail → stable pagination).
- Panel: 20 balanced items, same height as table at ≥1600 (h-0 min-h-full + internal scroll), max-h 680 below. New MarketDevelopments.jsx below "Aktien vergleichen": chips + company select, 3-col cards, 18 + 12. New images branche_automobil/technologie/banken. Tested iteration_152 (pagination/per_company bugs fixed afterwards).
- No free licensed feeds found for the other 15 companies (Allianz/E.ON 403, others JS-only); no licensed analyst ratings; Energie & Dividenden categories currently empty.


## 2026-11-24 — Dividenden-Nachrichten
- company_news: +US feeds NVIDIA, Apple, Microsoft Source, About Amazon, Google Blog (region us); region field; topics dividendenerhoehung/-kuerzung/sonderdividende/hauptversammlung/rueckkauf; quartalszahlen keywords tightened; focus=dividende param; categories deutschland/usa.
- DividendenBlick: container 1600 at ≥1600, grid table + CompanyNewsPanel (tid div-news, focus dividende, region-linked, min-h 560) + MarketDevelopments (tid div-dev, DIV_CATS) after "Kommende Dividendentermine". CompanyNewsPanel/MarketDevelopments now configurable (tid, heading, extra, cats, title). Tested iteration_153.
- Only ~10 dividend-relevant items (all quarterly results); no dividend/AGM/buyback announcements in current free feeds.



## Ab 2026-11-30
Neue Einträge stehen in CHANGELOG.md, der Backlog in ROADMAP.md, die Prüfberichte in PRUEFBERICHT_2026-11-30.md und PRUEFBERICHT_RUNDE2_2026-11-30.md.

