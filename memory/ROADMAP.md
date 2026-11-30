# ROADMAP (Stand 2026-11-30)

## P0
- Vorschau-Cron zeigt auf eine alte URL und läuft stündlich (Plattform). Nach der Veröffentlichung prüfen, ob die Live-Crons alle 15 Min laufen.
- Admin-Passwörter rotieren (Inhaber-Admin nur 9 Zeichen), Klartext-Passwörter aus Dateien entfernen (Entscheidung des Inhabers).

## P1
- Eigene Buchungstypen für Zinsen und Dividenden (interest/dividend), damit sie als Ertrag zählen. Braucht Freigabe, weil die Buchungslogik betroffen ist.
- 404-Seite statt Weiterleitung auf „/“.
- Doppelte API-Aufrufe auf der Startseite reduzieren.
- weasyprint 70 und soupsieve aktualisieren, python-jose ersetzen.

## P2
- CSRF/SameSite-Härtung, Avatar-Abfrage über die ID absichern, Schema-Prüfung für Markdown-Links.
- Kosmetik: Tabellenköpfe der Dividendentabelle sortierbar, deutsche Datumsauswahl, Promo-Hinweis nicht über den Filtern, IPO-Tabelle im Dashboard vollständig.
