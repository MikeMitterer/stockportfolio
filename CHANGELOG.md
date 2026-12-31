# Changelog

Generated from release tags and Conventional Commits.

## v0.15.0+261231.1145.6a825 — 2026-12-31

Admin-Konten anlegen und zurücksetzen nur mit dem eigenen Passwort; Anfragen an StockInfo tragen den Header X-StockInfo-Client, den StockInfo künftig für neue Assets verlangt; StockInfo-Abfragen nimmt der Server nur von der eigenen Oberfläche an, Links fremder Webseiten werden abgewiesen; Qualitäts- und Sicherheitsprofil ergänzt

### Features

- Anfragen an StockInfo tragen den Header X-StockInfo-Client (T-235) (`9814ad6`)
- Admin-Konten nur mit dem eigenen Passwort anlegen und zurücksetzen (T-236) (`11f8ae3`)

### Fixes

- StockInfo-Abfragen nur von der eigenen Oberfläche annehmen (T-235) (`502178d`)
- Vergleich der Börsenjahre verträgt Jahre nahe null (T-235) (`9696191`)

### Documentation

- Bilder nach T-236 geprüft, keines zeigt das neue Feld (T-236) (`2e10264`)
- Qualitäts- und Sicherheitsprofil um die beschlossenen Punkte ergänzt (T-237) (`9c97128`)
- Sicherheitsprofil nennt die Bestätigung bei Admin-Konten (T-237) (`296775d`)

## v0.14.0+261231.1055.c5fb7 — 2026-12-31

Lizenzwechsel von EUPL 1.2 auf AGPL 3.0; Entnahmeplan mit eigenen Werten, getrennt von der Simulation, samt Prognose bis zur Lebenserwartung; Simulation mit Ziel Depotverzehr oder Depoterhalt und möglicher Entnahmequote; Import der Depotentwicklung aus Portfolio Performance; Zahlenfelder nehmen Komma und Tausenderpunkt an; Löschen eines Depots mit Freigabeliste scheitert nicht mehr; Anmeldesperre, Kennwortwechsel und Anfragegröße abgesichert, Schutz gegen Einbetten und fremde Skripte; unbekannter StockInfo-Hostname nennt ALLOWED\_HOSTS

### Features

- Entnahme in „Dieses Jahr“ und „Durchspielen“ getrennt (T-188) (`fa65106`)
- Entnahmeplan kennt den Januarwert auch ohne Aufzeichnung (T-188) (`844551c`)
- Entnahmeplan hält die Januarwerte aller Jahre fest (T-188) (`52fc209`)
- Entnahmeplan gehört fest zu seinem Depot, Januarwert bleibt sonst offen (T-188) (`a0ad28e`)
- Entnahme rechnet mit einem Index, sobald StockInfo einen führt (T-189) (`138f913`)
- Bevorzugte Entnahmestrategie steht allein im Vordergrund (T-193) (`c351e55`)
- Seiten beginnen ohne Titel, der den Menüpunkt wiederholt (T-194) (`351fd1d`)
- Aktualisieren und Konto in jeder Breite nur als Symbol (T-196) (`f9d62d3`)
- eigener Info-Link je Entnahmestrategie (T-195) (`8993c20`)
- Inflation je Jahr, Startbetrag je Startjahr, Grenzen in der Simulation (T-200) (`b78dcd8`)
- Depotwert und tatsächliche Quote im einzelnen Verlauf (T-202) (`ca9c7c8`)
- Indexrenditen mit früheren Wechselkursen in die Depotwährung umrechnen (T-201) (`5655b9a`)
- Ergebnisblöcke als Karten, Karten und Fenstergruppen klappbar (T-203) (`be38f69`)
- Rückblick und Referenzindex mit früheren Wechselkursen umrechnen (T-204) (`202aa78`)
- Durchläufe auf Knopfdruck neu auslosen (T-205) (`311e358`)
- Fenster der Simulation heißt „Parameter“ (T-207) (`e11ebeb`)
- Depotwert über ein Symbol übernehmen (T-207) (`7bb7701`)
- Fenster „Parameter“ mit Symbol schließen (T-207) (`be9c0eb`)
- Neu auslosen als Symbol (T-207) (`ce3af8a`)
- Entnahmeplan mit eigenen Werten, getrennt von der Simulation (T-208) (`b9e2fc2`)
- Umrechnung der Renditebasis abschaltbar, Zeit vor dem Euro verständlich (T-209) (`f95db48`)
- Depotwert als Fläche mit Entnahme darüber, Diagramme erklärt (T-210) (`fb65e23`)
- Ergebnis sagt als Satz, wie oft das Geld reicht (T-211) (`5319e88`)
- Tooltip im einzelnen Verlauf beschriftet und begründet die Entnahme (T-214) (`fa61689`)
- Jahresentnahme im Schnitt statt Spanne, Texte am Median (T-215) (`1a4f13c`)
- Ziel der Simulation wählen, Depotverzehr oder Depoterhalt (T-217) (`6432de3`)
- Mögliche Entnahmequote für das gewählte Ziel berechnen (T-219) (`7e88263`)
- Prognose des Entnahmeplans bis zur Lebenserwartung (T-222) (`fe2d5cc`)
- Depotentwicklung aus Portfolio Performance importieren (T-224) (`818e8ad`)
- Fragezeichen erklärt den gerundeten Depotwert (T-220) (`7a14801`)
- Prognose an die Schwankung des eigenen Depots anpassen (T-223) (`1cdea4c`)
- Schutzregeln gegen Einbetten und fremde Skripte mitgeben (T-232) (`b207e02`)
- Abgebrochene Prüfschritte nennen ihre Stelle (T-231) (`71b2dbd`)
- StockPortfolio steht unter der AGPL 3.0 (T-233) (`072ab2b`)
- Unbekannter Hostname nennt ALLOWED\_HOSTS als nächsten Schritt (T-228) (`d16ed51`)

### Fixes

- Entnahme vor Assets, StockInfo als Herkunft der Assets verlinkt (T-187) (`b745ff8`)
- Name StockInfo der Assets-Seite aus dem Katalog (T-187) (`1fdfaa7`)
- Fenster der Annahmen mit Abstand zur Kopfzeile (T-188) (`75d75aa`)
- fehlender Kurs auf der Assets-Seite in der gewählten Sprache (T-190) (`d5fb0b2`)
- Entnahme höchstens so hoch wie das Depot, Januarwert benannt, Regler mit Namen (T-188) (`bf4e3ea`)
- Index aus StockInfo gelesen und aus dem Bestand gehalten (T-191) (`02e5765`)
- „Keine Antwort von …“ in der gewählten Sprache (T-192) (`c4e8b54`)
- Hinweise zum Entnahmeplan passen zur gezeigten Strategie (T-193) (`7d84bd8`)
- Abstand zwischen den Info-Link-Feldern, Prüfskript wartet auf den Wert (T-195) (`808d951`)
- Kontoname im Menü in jedem Theme lesbar (T-196) (`31edb55`)
- externe Links nur mit http oder https ausgeben (T-197) (`0e7178c`)
- make dev-up holt eine veraltete Einrichtung vor dem Start nach (T-198) (`5dc6e01`)
- „Aktualisieren“ mittig über icon-only aus ux-foundation 0.15.0 (T-199) (`a36fb97`)
- Angetipptes Jahr im einzelnen Verlauf bleibt stehen (T-202) (`3a45a30`)
- Hinweis zur Ersatzreihe nennt den Euro statt der Depotwährung (T-201) (`f872986`)
- Klappköpfe für Finger 44 px hoch (T-203) (`49bc12f`)
- Schließen-Symbol mit absoluten Punkten gezeichnet (T-207) (`e73a904`)
- Knopf der Planwerte bleibt im Kartenrand (T-208) (`c2991a0`)
- D-Mark ausgeschrieben auch in Chrome (T-209) (`a97ae65`)
- Reglerfelder nehmen Zahlen mit Komma an (T-208) (`5e6a15f`)
- Text am Umrechnungsschalter gilt auch ohne Wechselkurse (T-209) (`0936025`)
- Verlauf am Telefon mit schmalen Achsen (T-210) (`c241232`)
- Hinweis auf sinkende Entnahme schließt an (T-211) (`ac054f1`)
- Einzelner Verlauf behält seine Börsenjahre (T-213) (`9df6761`)
- Nachladen überschreibt keine gerade gemachte Eingabe (T-212) (`ad04fd4`)
- Unvollständigen Depotwert nennen statt still damit zu rechnen (T-216) (`41e8082`)
- Dividendenzuschlag gilt nur für den Index, bei dem er eingetragen wurde (T-218) (`b1f7b80`)
- Höchste Entnahmequote auch bei Dynamic Spending mit weiten Grenzen finden (T-219) (`642f2e0`)
- Zahlenfelder nehmen Eingaben mit Komma an (T-221) (`19a0a6a`)
- Prognose endet im Jahr der Lebenserwartung (T-222) (`300c796`)
- Entnahmeplan nennt den Import als Quelle der Tageswerte (T-224) (`db8c556`)
- Betragsfelder verstehen den Tausenderpunkt (T-225) (`cd21936`)
- überholte Abrufe halten Prognose und Schätzung nicht mehr auf (T-223) (`9e20dbb`)
- Löschen eines Depots mit Freigabeliste scheitert nicht mehr; toten Code entfernt (T-226) (`4aa4a70`)
- Anmeldesperre, Kennwortwechsel und Anfragegröße lassen sich nicht mehr umgehen (T-227) (`4d5ed15`)
- große Anfragen erst nach geprüfter Sitzung annehmen (T-227) (`be05efc`)
- Anmeldung und Verlaufslinien ohne Wettlauf abwarten (T-231) (`3077958`)
- Prüfschritt zum Hostnamen wechselt die Sprache ohne Neuladen (T-228) (`f36e078`)

### Performance

- Umrechnung mit Wechselkursen ohne Vues Reaktivität (T-204) (`af9e341`)

### Other changes

- einzelnen Verlauf der Entnahme in eigene Komponente gelegt (T-188) (`bde0bf7`)
- ux-foundation 0.16.0 (T-206) (`9a70ad2`)
- Legende des Verlaufs als eigene Komponente (T-210) (`ab725cc`)
- Jahrestabelle und Altersberechnung je an einer Stelle (T-222) (`aa6d3c6`)
- Kopien und Verzweigungen aus dem Qualitätslauf beseitigt (T-226) (`01f3831`)
- letzten ungenutzten Export entfernt, Hinweis im Prüfbild lesbar (T-226) (`861d33e`)
- Entnahmeplan in Karten und benannte Rechenschritte geteilt (T-229) (`054eb46`)
- Rechnung nach Bändern, Zeilen und Liquidität aufgeteilt (T-230) (`fdfd551`)
- Prüfskripte teilen Browserstart und Abschluss, Entnahme-Prüfung nach Themen (T-231) (`f22225e`)
- Kopfzeilen für StockInfo in eigener Funktion (T-228) (`d263287`)

### Documentation

- login.png nach Neuaufnahme quittiert, unverändert (T-187) (`e1b56c0`)
- Bilder quittiert, sichtbarer Text unverändert (T-187) (`b5e32d4`)
- Bilder quittiert, geänderter Text nur auf der Assets-Seite (T-190) (`502a33a`)
- Einstellungsreiter „Entnahme“ im Sicherheitsprofil nachgezogen (T-193) (`a8804b3`)
- Einstellungsbild zeigt den Reiter „Entnahme“ (T-193) (`899e14b`)
- Anleitungsbilder mit der neuen Kopfzeile (T-196) (`24caa11`)
- Bilder quittiert, nur das Symbol in der Kopfzeile rückt um 6 px (T-199) (`fb8c4ad`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-200) (`cbeafa6`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-202) (`2626c78`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-201) (`4bf2c2a`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-202) (`aa2548e`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-201) (`255af5a`)
- Bilder nach dem Merge quittiert (T-201) (`86c67d2`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-203) (`41ef6c1`)
- Bilder quittiert, der neue Hinweis erscheint nur ohne Wechselkurse (T-204) (`639ba21`)
- Schätzung des Januarwerts braucht auch Wechselkurse (T-204) (`c193dbb`)
- Schätzung gilt auch für Papiere in Fremdwährung (T-204) (`9a05df8`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-203) (`81513a6`)
- Bilder nach dem Merge quittiert (T-204) (`d17ff2a`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-205) (`642aa86`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-207) (`13a8d06`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-208) (`5c65ff7`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-209) (`16fe082`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-209) (`dc3735a`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-208) (`be3c5e0`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-209) (`5ec9191`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-209) (`e97027d`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-210) (`0f2f990`)
- Bilder quittiert, geändert haben sich nur Entnahmeseite und Lebensdaten (T-211) (`d628d86`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-213) (`0d0fd39`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-214) (`c0e3f28`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-215) (`fa90b89`)
- Bilder quittiert, sichtbar geändert hat sich nur die Entnahmeseite (T-216) (`70811ec`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-218) (`01aae75`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-218) (`fed5d1e`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-217) (`d2b3798`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-219) (`c88c021`)
- Bilder quittiert, englische Zahlenfelder sehen gleich aus (T-221) (`474da04`)
- Bilder quittiert, geändert hat sich nur die Entnahmeseite (T-222) (`2c9d484`)
- Bilder und Docker-Anleitung nach T-224 geprüft (T-224) (`7cfd897`)
- Bilder nach T-222 geprüft, keines zeigt die Entnahme (T-222) (`f900f78`)
- Bilder nach Textänderung geprüft (T-224) (`c7a7b92`)
- Bilder nach T-220 geprüft, keines zeigt die Entnahme (T-220) (`0b3ed73`)
- Bilder nach T-225 geprüft, keines zeigt die Entnahme (T-225) (`07cd57b`)
- Bilder nach dem Merge geprüft (T-225) (`ca13fea`)
- Bilder und Docker-Anleitung nach dem Merge geprüft (T-224) (`186139e`)
- Bilder nach der Änderung geprüft (T-223) (`2de291f`)
- Bilder nach dem Aufräumen geprüft, Oberfläche unverändert (T-226) (`539bafd`)
- Dialogprüfung nennt das Löschen mit Freigabeliste (T-226) (`1e69019`)
- Bilder nach Kommentaränderung im Katalog quittiert (T-226) (`b259828`)
- Schutzregeln der Seite und ihre Prüfung beschrieben (T-232) (`9160433`)
- Bilder nach dem Umbau des Entnahmeplans quittiert, Oberfläche unverändert (T-229) (`eddd045`)
- Bilder nach der Aufteilung der Rebalancing-Rechnung quittiert (T-230) (`bd114c9`)
- Bilder nach dem Einmergen von T-229 quittiert (T-230) (`6bc6f54`)
- Vorlagen-Repo mit Apache 2.0 angeben (T-234) (`66894a4`)
- Bildhinweise quittiert, die Bilder zeigen keine Fehlermeldung (T-228) (`40829f1`)
- EUPL erst ab 0.4.0, frühere Versionen ohne Lizenz (T-233) (`3c89b69`)
- Hinweise quittiert, Bilder und Lizenzseite nennen die alten Versionen nicht (T-233) (`fe9e291`)

## v0.13.0+261226.1829.156fd — 2026-12-26

Seite „Entnahme“ mit x%-Strategie, Vanguard Dynamic Spending, Monte-Carlo-Simulation und Strategievergleich; Kopfzeile ohne Überdeckung, Konto-Knopf in jedem Theme lesbar; Diagramme, Einstellungen, Statusleiste und Rückfragen mit Bausteinen aus ux-foundation 0.14.1; Einstellungs-Reiter mit der Tastatur und Hinweise am Handy bedienbar; „Kurse fehlen“ nennt gleichen Grund nur einmal; StockInfo-Ausfall als stehende Meldung; Node 26 (LTS) und behobene npm-Schwachstellen

### Features

- Seite „Entnahme“ mit x%-Strategie und Monte-Carlo-Simulation (T-177) (`5f083a8`)
- Vanguard Dynamic Spending und Vergleich der Strategien (T-178) (`c5022ed`)
- ✕ an Meldungen in der Sprache der App benennen (T-176) (`d2d06a6`)
- Statusleiste über single-line aus ux-foundation 0.14.0 (T-183) (`2b48428`)

### Fixes

- Zwölf-Monats-Zeiträume nach Kalendermonaten statt nach vorhandenen Kursen (T-177) (`6838db0`)
- Achsen des Kursdiagramms unterscheidbar beschriften (T-170) (`c1d6e75`)
- weiteres überschriebenes Depot vor dem Einspielen nennen (T-173) (`0252ec5`)
- späte Antwort nach Zeitlimit ignorieren, Kursalter richtig verorten (T-175) (`f103536`)
- Konto-Knopf in jedem Theme lesbar, nichts überdeckt sich (T-182) (`0db19bd`)
- Prozentachse nur bei gemeinsamem Anfangswert zeigen (T-171) (`ab030ff`)
- check:mobile-details auch beim zweiten Lauf stabil (T-183) (`8701ce4`)
- „Kurse fehlen“ nennt gleichen Grund nur einmal (T-184) (`b9dc0f8`)
- ux-foundation 0.14.1, Reiter und Hinweise geprüft (T-185) (`638f22d`)

### Other changes

- gemeinsame Teile von Wert- und Banddiagramm (T-177) (`e50a69a`)
- ux-foundation 0.13.0 (T-180) (`110c402`)
- Einstellungsrahmen, Theme, Statuszeile und Fortschrittsleiste aus ux-foundation (T-168) (`2e76a06`)
- Theme-Auswahl über UxThemePicker (T-169) (`e2828ca`)
- Kursdiagramm über UxLineChart aus ux-foundation (T-170) (`5b1ebf1`)
- Aktualisieren-Knopf über UxRefreshButton (T-172) (`e73c8fd`)
- Rückfragen über UxConfirmDialog (T-173) (`d558c62`)
- Sprachwahl über UxLanguagePicker (T-174) (`28b8743`)
- About-Reiter über UxAboutPanel (T-174) (`901c255`)
- StockInfo-Ausfall als stehende Meldung, Prüfung über useBackendHealth (T-175) (`71f4ec9`)
- Wertverlauf über UxLineChart und UxRangeSelector (T-171) (`7039a11`)
- Node 26 (LTS) in engines, Typen und Docker-Image (T-186) (`7d77248`)

### Documentation

- Anleitungsbilder mit Menüpunkt „Entnahme“ neu aufgenommen (T-177) (`ec7ef5b`)
- Anleitungsbilder nach dem Diagramm-Umbau geprüft, unverändert (T-177) (`f80c4fc`)
- Anleitungsbilder nach T-178 geprüft, unverändert (`53b95ae`)
- Anmeldebild mit eckigem Kästchen aus ux-foundation 0.13.0 (T-180) (`27db1d8`)
- Anleitungsbilder mit der Statusleiste aus ux-foundation (T-168) (`12d49ae`)
- veraltete Zahl der Themes entfernt (T-169) (`4782dff`)
- Anleitung und Bild zum neuen Kursdiagramm (T-170) (`befd514`)
- unveränderte Anleitungsbilder quittiert (T-170) (`6cedc54`)

## v0.12.0+261216.1612.24d0e — 2026-12-16

Statusbadge mit eigenen Wörtern statt Punkt; Balken „Ziel-Verteilung“ unter 100 % rot; Schalter „Rebalancing“ je Position, bei Cash und Geldmarkt aus, dann ↔ statt ↓/↑; Positionsdialog mit Schalter vor dem Text und Hilfstext je Stellung; Statusseite verlinkt das StockInfo-Dashboard (STOCKINFO\_DASHBOARD\_URL); Login-Hinweis mit eigenem Absatz zur Datenqualität

### Features

- eigene Wörter im Statusbadge statt des Punkts (T-161) (`965e01c`)
- Ausgleichspositionen ohne ↓/↑ für Cash und Geldmarkt (T-163) (`805c7a2`)
- Link zum StockInfo-Dashboard auf der Statusseite (T-166) (`bb5d4dc`)

### Fixes

- Badge-Wörter messen und begrenzen, Statusleiste bei 320 px einzeilig (T-161) (`de4848d`)
- nur Wörter speichern, die ungekürzt in den Badge passen (T-161) (`3d6d415`)
- Ziel-Verteilung unter 100 % rot statt blau (T-162) (`6c3b719`)
- Ausgleichspositionen auch in Bewertung und Bandkursen neutral (T-163) (`539c713`)
- Schalter „Rebalancing“ statt „Ausgleichsposition“ (T-164) (`363b5e6`)
- eigener Absatz vor dem Satz zur Datenqualität (T-165) (`8dcdfcd`)
- eigene Dashboard-Adresse auch mit DEV\_STOCKINFO=remote (T-166) (`9d647fa`)
- Schalter vor dem Text, Rebalancing-Hilfstext je Stellung (T-167) (`1fbe2dd`)
- Klick auf die Bezeichnung schaltet „Aktiv“ und „Rebalancing“ (T-167) (`c946807`)

### Documentation

- Anleitungsbilder nach T-161 geprüft, unverändert (`66e0fc0`)
- Anleitungsbilder nach T-161 Runde 2 geprüft, unverändert (`456b06e`)
- Anleitungsbilder nach T-161 Runde 3 geprüft, unverändert (`6fb5a5a`)
- Anleitungsbilder nach T-162 geprüft, unverändert (`2a10b88`)
- Anleitungsbilder nach T-162 und Merge von develop geprüft, unverändert (`0f60e37`)
- Anleitungsbilder mit Ausgleichsposition Cash neu aufgenommen (T-163) (`b735e69`)
- Anleitungsbilder nach Merge von T-162 geprüft, unverändert (`8cfbf5d`)
- Anleitungsbilder nach T-163 Runde 2 geprüft, unverändert (`ba869a7`)
- Anleitungsbilder nach T-164 geprüft, unverändert (`2bac7b7`)
- übrige Anleitungsbilder nach T-165 geprüft, unverändert (`bf10217`)
- Anleitungsbilder nach T-166 geprüft, unverändert (`730f251`)
- Anleitungsbilder nach Merge mit T-165 geprüft, unverändert (`e93ff8e`)
- Anleitungsbilder nach T-167 geprüft, unverändert (`2fa4131`)
- Anleitungsbilder nach T-167 Runde 2 geprüft, unverändert (`aeda699`)

## v0.11.0+261129.2234.577229 — 2026-11-29

Admin ändert sein eigenes Kennwort in der Benutzerverwaltung; Rückblick im Dashboard bleibt nach dem Live-Abgleich stehen; Teststack startet StockInfos Testinstanz für Konsumenten, Demo-Detailwerte überstehen „Aktualisieren“; Speicher-Wächter aus ux-foundation 0.10.0; Vitest 5; Anleitungsbilder über ProjectTools screenshots

### Features

- Admin ändert sein eigenes Passwort in der Benutzerverwaltung (T-94) (`44d6c85`)
- Anleitungsbilder mit ProjectTools screenshots v0.19.0 aufgenommen (T-95) (`441a2bf`)

### Fixes

- Demo-Detailwerte überstehen „Aktualisieren“ (T-84) (`9ecc01c`)
- Rückblick bleibt nach Live-Abgleich der Tageswerte stehen (T-160) (`aa94d5d`)

### Other changes

- Vitest 5 in Frontend und Konto-API (T-157) (`a3cd337`)
- Speicher-Wächter aus ux-foundation statt eigenem Regex-Test (T-36) (`10aee91`)
- StockInfo über dessen Testinstanz für Konsumenten starten (T-158) (`1792693`)
- ux-foundation 0.10.0 sperrt Speicherzugriff im Template über jedes Objekt (T-159) (`0202a9d`)
- Anleitungsbilder über ProjectTools screenshots (T-95, Zwischenstand) (`47476f8`)

### Documentation

- Screenshot-Hinweise nach T-156 quittiert (`8276524`)
- Screenshot-Hinweise nach T-94 quittiert (`eacbde7`)
- Screenshot-Hinweise nach Merge von develop (T-156) quittiert (`6ea02c2`)

## v0.10.0+261128.1707.601ab — 2026-11-28

make dev-up startet auch StockInfo, wahlweise gegen das StockInfo auf Unraid; Teststack mit eigenen Ports neben dem Dev-Stack; make setup baut eine tote .venv nach einem Python-Wechsel neu; help, info und hints über CLITheme, Version im Kopf von make help, version und tags entfallen

### Fixes

- dev-stack.sh nimmt zitierte Werte auch aus der Umgebung (T-148) (`2b74c86`)
- Teststack-Status bleibt nach „Aktualisieren“ bereit (T-151) (`8c3a321`)
- check-files.sh nennt ein passendes Beispiel je Sprache (T-152) (`51825e8`)
- make setup baut eine tote .venv neu, auch im Worktree (T-153) (`d2266a0`)
- CLITHEME\_EXPORT nur mit Inhalt exportieren (T-155, R1-F1) (`3d50587`)

### Other changes

- dev-up startet auch das StockInfo-Backend (T-147) (`1838015`)
- hints nennt die Adressen aller Dienste des Dev-Stacks (T-147) (`87c9b8c`)
- Dev- und Teststack klar benannt, dev-up wahlweise gegen Unraid (T-148) (`d9acb46`)
- Teststack-Hilfsmodule ins Paket scripts/teststack (T-149) (`d3d8b56`)
- Teststack mit eigenen Ports neben make dev-up (T-150) (`1db01a7`)
- check-files.sh nach den Hauskonventionen (T-152) (`3f98249`)
- Theme-Ausgabe aus CLITheme statt aus BashLib (T-154) (`f41a40c`)

## v0.9.1+261125.1338.18333 — 2026-11-25

Referenzindex als normierte Vergleichslinie im Gesamtwert-Diagramm; make setup hängt an den Abhängigkeiten statt an der Version, ein frischer Klon richtet sich bei make check selbst ein

### Features

- Referenzindex als Vergleichslinie im Gesamtwert-Diagramm (`24b2ae0`)

### Fixes

- falsches BASH\_LIBS und Hilfe ohne BashLib klar melden (T-146 R1) (`88cb70f`)

### Other changes

- Tooltip des Referenzindex über lastOnOrBefore (R1-F1) (`e763645`)
- npm-Stempel an den Abhängigkeiten statt an der Version (`a224a01`)
- frischer Klon richtet sich selbst ein (T-146) (`26e0ad1`)

### Documentation

- Screenshot-Hinweise nach T-143 quittiert (`8d5e29e`)
- Hinweise nach T-143 Runde 1 quittiert (`60eeb38`)

## v0.9.0+261123.1340.3d334 — 2026-11-23

StockPortfolio kennt alle Fehlerkennungen von StockInfo in DE und EN; Ports des Dev-Stacks nur noch in Procfile.dev und Vite-Konfiguration, dev-ports nennt sie

### Features

- alle StockInfo-Fehlerkennungen im Katalog (`e971f7c`)

### Other changes

- Ports des Dev-Stacks nur dort, wo sie wirken; dev-ports nennt sie (`ebd6ed2`)

### Documentation

- Screenshot-Hinweise nach T-138 quittiert (`0390fae`)

## v0.8.1+261123.1208.06237 — 2026-11-23

make push wieder lauffähig: Python-Mindestversion nur aus pyproject.toml (3.14, wie StockInfo), ProjectTools wählt sein Python selbst; Docker-Build ohne npm-Hinweis; Verweise auf StockInfo-Vertrag 5.0.0

### Fixes

- Python 3.14 für .venv und ProjectTools, npm-Hinweis im Build aus (`657c296`)
- ruff prüft weiter gegen py311 wegen des StockInfo-Kindprozesses (`6112ef3`)
- eine Python-Version durchgehend, ruff gegen py314 (`8ef9a45`)
- Python-Mindestversion nur in pyproject.toml (`40c38d5`)
- .venv mit ins Leere zeigendem Interpreter neu anlegen (`aa9b9bf`)

### Documentation

- Vertragsverweise auf Core 5.0.0 nachziehen (`e13cb6d`)
- Vertragsänderungen den richtigen Core-Versionen zuordnen (`80d05db`)
- Vertragsstände den StockInfo-Releases zuordnen (`00c1b11`)

## v0.8.0+261121.1021.9972d — 2026-11-21

Handelstabelle mit Bandkursen und Zielsumme, Rebalancing-Plan übersteht Depot- und Seitenwechsel; StockInfo-Fehler übersetzt; Sitzung gleitet mit täglichem Token-Tausch; Abhängigkeiten ohne bekannte Lücken; make check, security und quality, Code nach fachlichen Teilen aufgeteilt

### Features

- Sitzung gleitet mit konfigurierbarer Leerlauffrist (`dff99d8`)
- Sitzungstoken nach einem Tag tauschen, mit 60 s Übergang (`0ddde18`)
- Zielsumme in der Fußzeile unter „Ziel %“ (`7b31e69`)
- check, lint, typecheck, format, security, audit und quality (`c3f6c36`)
- Push nur mit veröffentlichtem Release-Tag (`4138cb5`)
- Fehlerkennungen von StockInfo selbst übersetzen (`5e8a687`)
- Bandkurse je Position in der Handelstabelle (`e1679db`)

### Fixes

- Abmelden beendet getauschte Tokens, Live-Abgleich verlängert nicht (`bfd4813`)
- vue 3.5.44, nanoid und source-map-js ohne bekannte Lücken (`35304eb`)
- Prüfwerkzeuge getrennt von ProjectTools installieren (`b7fef7d`)
- Docker-Ziele finden BashLib schon im ersten Aufruf (`a394705`)
- Starter-Hinweis auf die lokale DevTools-Arbeitskopie (`4d80e77`)
- Push prüft das beim Build gespeicherte Tag-Objekt (`f29b5eb`)
- Unbekannte Kennung im detail eines 503 nicht roh zeigen (`200baf5`)
- Bandkurs rot nur bei verlassener Grenze, Hinweis im Spaltenkopf (`a77905d`)
- Typ der Push-Fälle in dockerBuild.spec.ts (`f97ac56`)
- Plan übersteht den Abstecher auf die Methodenseite (`8cc595d`)
- Plan folgt Depotwechsel und Bestandsänderungen (`e9727fe`)
- vue-i18n 11.4.23 ohne bekannte Lücken (`bc20849`)
- Prüfziele nach dem Umbau aus T-116 und T-112 (`0579c60`)
- Zielsumme mit der Genauigkeit der Eingabe (`c0cae00`)
- vereinbarte Toleranz der Zielsumme beibehalten (`36df9ca`)
- Sitzungscookie am Ende der Anfrage und nur mit aktuellem Token (`9438bf6`)
- Token-Tausch am Ende der Anfrage, Abmelden nur mit gültigem Token (`56deea8`)
- Dateinamen als Argumente, audit vollständig, Prettier und Vue-Lint einig (`bd721db`)
- Dateilisten über scripts/check-files.sh, Fehler von git bricht ab (`d9faab2`)
- hono 4.13.18 und @hono/node-server 2.1.8 (`ca28c67`)
- Zustandsdatei nur bei gleicher Inode und gleichem Inhalt löschen (`415a793`)

### Other changes

- Makefile nach makefile-conventions, Werkzeuge aus .tools/ (`87f9657`)
- Teststack-CLI über CLITheme statt projecttools.ui.colors (`72c10df`)
- Install-Skripte freigeben, ESLint 10 (`37bbc6f`)
- Node 22.13 und npm 11.18 vor npm ci prüfen, Manifest im Stempel (`36b2daa`)
- Node ^22.13 oder \>=24, keine Vorabversionen, npm 11 im Image (`7979283`)
- npm 11 auch im Laufzeitbild (`446d7ed`)
- pip ohne bekannte Lücken in der Entwicklungs-.venv (`194e896`)
- doppelten Code zusammenführen, Testnachbau entfernen (`c09a068`)
- Ansicht und Berechnung nach fachlichen Teilen aufteilen (`db359fa`)
- Ansicht und Positionstabelle nach fachlichen Teilen aufteilen (`e854830`)
- Einstellungen, Anmeldung und Backup-Prüfung aufteilen (`5e46cc8`)
- verzweigte Funktionen in Stores und StockInfo-Client zerlegen (`e13e44b`)
- Router und Repository nach fachlichen Bereichen aufteilen (`c65899f`)
- Teststack-Skripte in benannte Schritte zerlegen (`0b4ef99`)

### Documentation

- Lizenzpflichten verständlicher formulieren (`b30d5b4`)
- EUPL-Pflichten an Weitergabe knüpfen (`0229c8b`)
- Lizenzabschnitt der Vorlage auf den Skill-Baustein stützen (`486d760`)
- README-Verweise in AGENTS.md, Vorlage und docs-check bereinigen (`d1aa7af`)
- Lizenzabschnitt nach dem EUPL-Baustein ausrichten (`ad3458b`)
- Lizenzabschnitt auf Kurzform mit Verweis aufs README kürzen (`330f00d`)
- Lizenz nur als Kurzform mit Verweis aufs README (`0f25732`)
- TRANSLATIONS und Vorlagen-Hinweis in docs-check beschreiben (`82dd028`)
- Kommandozeilen-Themes entfernen (`12b26bd`)
- Werkzeug-Erklärungen bei Voraussetzungen kürzen (`10e57d6`)
- Verweise auf den Skill docs-conventions umstellen (`e2d6e72`)
- Skills code-conventions und ux-conventions nennen (`d690e5f`)
- unveränderte Screenshots nach T-97 quittieren (`084a7ce`)
- Verweise nach der Board-Umstellung auf agent-lessons (`59c83e9`)
- Prüf-Targets in AGENTS.md und Entwicklerdoku (`de4be49`)
- Screenshot-Hinweise nach den neuen Fehlersätzen quittiert (`badd634`)
- Hinweise nach den Bandkursen quittiert (`e03b8c1`)
- Bandkurse im Nutzerhandbuch, Bild und Quittungen nach develop (`cef0486`)
- Bildhinweise nach dem Plan-Store quittiert (`305b1ce`)
- Bildhinweise nach der Plan-Verdrahtung quittiert (`84bcaca`)
- Rebalancing-Bild mit Bandkursen und Zielsumme (`c12d423`)
- Bildhinweise nach der Zielsumme quittiert (`592485a`)
- Bildhinweise nach der Genauigkeit der Zielsumme quittiert (`593bc73`)
- Bildhinweise nach der Toleranz der Zielsumme quittiert (`1b19b7f`)
- Bildhinweise nach dem Format-Commit quittiert (`0699740`)
- Qualitätsprofil aus der agent-lessons-Vorlage (`bf93818`)
- Aufbau so beschreiben, wie er ist (`60d8865`)
- Depotdaten-Zugriff nach beiden Importrichtungen (`d11c022`)
- Screenshot-Hinweise nach T-128 quittiert (`71cbc08`)
- Screenshot-Hinweise nach T-130 quittiert (`8dd672f`)
- Screenshot-Hinweise nach dem Abgleich mit develop quittiert (`93ef428`)
- Screenshot-Hinweise nach T-131 quittiert (`fee2106`)
- Screenshot-Hinweise nach dem Abgleich mit develop quittiert (`7a51467`)
- Screenshot-Hinweise nach T-132 quittiert (`1acd5e8`)
- Screenshot-Hinweise nach dem Abgleich mit develop quittiert (`c475341`)
- Qualitätsprofil nach dem Lauf vom 2026-11-21 nachgezogen (`263de2e`)
- db/ vollständig beschreiben, direkte Zugriffe nennen (`be12718`)
- Screenshot-Hinweise nach T-137 quittiert (`7e39a70`)

## v0.7.2+261015.1724.c0abc — 2026-10-15

Verbrauchererklärung in Deutsch und Englisch, deutsches README, Doku-Prüfung vor jedem Commit

### Features

- Nutzerdoku bei make test gegen das Projekt prüfen (`216ba56`)

### Documentation

- README nach Vorlage neu fassen, User Guide und Entwicklerdoku anlegen (`7395d49`)
- Verbrauchererklärung auf EUPL-Ausschlüsse mit Vorbehalt umstellen (`f6b728c`)
- deutsches README und versionierte Docker-Hub-Vorschau ergänzen (`eb9ca53`)
- abhängige Dateien mit docs-check überwachen (`a7ece9f`)
- Screenshots am UI-Code messen, Quittung mit --ack beschreiben (`3d19a3a`)
- docs-check-Config thematisch gliedern, Screenshots quittiert (`5c281d2`)
- Hinweis README.md → docker/README.md quittiert (`e3fb97b`)
- READMEs kürzen, Pre-Commit-Hook prüft den vorgemerkten Stand (`5e8aa60`)
- Hinweis README.md → docker/README.md quittiert (`0ec1ef1`)
- Design-Dokumente nicht mehr als Pflichtdateien prüfen (`1e51333`)

## v0.7.1+261003.2156.10fae — 2026-10-03

Public origin: trailing slash accepted, invalid values stop the start without logging the value. Setup code help points to Unraid and Docker logs. Dashboard opens without delay on long price histories.

### Fixes

- Public Origin beim Start normalisieren und prüfen (`2cecd6a`)
- Hinweis zum Einrichtungscode für Unraid und Docker (`c2dc9b1`)
- Punktsegmente ablehnen, Zugangsdaten nicht loggen (`ac40853`)
- ungültigen Public Origin nie im Log ausgeben (`243f5d2`)

### Performance

- Rückblick in linearer Zeit rechnen (`fac7055`)

### Documentation

- Screenshots für 0.7.0 neu aufnehmen (`94f2f43`)

## v0.7.0+261003.1927.b8011 — 2026-10-03

StockInfo über den eigenen Server abfragen: kein CORS mehr, Adresse nur vom Container aus erreichbar, STOCKINFO\_API\_URL ersetzt die Vite-Variable; REST-Clients gebündelt, sichtbare Prüfung aller StockInfo-Routen

### Features

- lesbarer Demomodus und Fondsgröße in Mio. (T-78) (`b399a1d`)
- Fondsgröße wie StockInfo, TER und Gattungen in der Übersicht (T-79) (`38e3888`)
- Ersatzabruf nur ohne SSE-Verbindung (T-85) (`2984a96`)
- Entwicklungsstack im Hintergrund steuern (`dcd274d`)
- make dev-down räumt Reste auf und gibt die Ports frei (T-86) (`d6c0ef1`)
- StockInfo-Abfragen über den eigenen Server weiterleiten (T-82) (`c45b287`)
- Frontend fragt StockInfo über den eigenen Server ab (T-82) (`58ffc23`)

### Fixes

- Hinweistexte ohne Markt- oder Empfehlungsklang (T-81) (`471eefd`)
- Bänder-Satz nennt den Grund ohne doppelten Doppelpunkt (T-81 R2) (`d0b0d07`)
- Gattung der Demodaten aus einer Quelle (T-78 R2) (`efd4645`)
- gewählter Reiter übersteht die Aktualisierung (T-83) (`717e43b`)
- dev-up-Abschnitte aus dem T-85-Commit herausnehmen (T-85 R2) (`8316c15`)
- Ersatzabruf folgt dem SSE-Strom, nicht der Warnung (T-85 R2) (`67706f2`)
- Warnung erst nach erfolgreichem Gesamtabgleich aufheben (T-85 R3) (`e1a948f`)
- ungenutzte Intraday-Historie nicht weiterleiten (T-82) (`50092ac`)
- StockInfo-Antworten ohne Rumpf weiterleiten (T-82) (`724f0ba`)

### Other changes

- REST- und SSE-Clients unter src/api/ je Gegenstelle (T-88) (`e761812`)

### Documentation

- Screenshots für 0.6.0 neu aufnehmen (`b05d37c`)
- StockPortfolio und StockInfo nur im Heimnetz oder per VPN (`c2f2cf2`)
- Support-Erwartung in README und Docker-Anleitung (T-81) (`2521894`)
- dev-up und dev-down in README und AGENTS.md (`50f5c4d`)
- StockInfo läuft über den eigenen Server (T-82) (`0cf50c2`)
- sichtbare Prüfung der StockInfo-Routen (T-82) (`5b25590`)
- Sicherheitshinweis zur StockInfo-Adresse an die Weiterleitung angepasst (T-82) (`12055db`)
- eigener Abschnitt zu StockInfo in den Anleitungen (T-89) (`13ae8db`)
- PUID/PGID nicht mehr in den Anleitungen (T-90) (`62be315`)

## v0.6.0+261001.2129.d0eba — 2026-10-01

Konten mit eigener API, Depotdaten auf dem Server und Live-Abgleich einführen; Container läuft nach Unraid-Vorgabe als 99:100

### Features

- add account API and administration (T-60) (`7b4cbbe`)
- start isolated local StockPortfolio stack (`493c35c`)
- lokale Entwicklung beider Dienste vereinfachen (`4c847b5`)
- Setup-Konto für Altbestand markieren (`fb93ee0`)
- Private REST-Daten mit Besitzerprüfung und Revisionen speichern (`e8942f3`)
- Depots und Einstellungen über Konto-API laden (`5383570`)
- Backup atomar wiederherstellen und Altbestand trennen (`508c1af`)
- Konto-Ereignisse nach REST-Commits senden (`0bbf80b`)
- Live-Abgleich offener Browser fertigstellen (`625e22d`)
- Hinweis zu Anlageentscheidungen beim Login bestätigen (`1eab2fd`)
- Hinweis auf dem Desktop neben den Eingabefeldern (`6d6dbfd`)
- Login-Hinweis beschreibt die Funktion statt eines Ausschlusses (`fd9d8f4`)
- Status-Badges zeigen Below / Above / OK (`079c923`)
- deutsche Badges „Unter Ziel“ / „Über Ziel“, kein Umbruch (`5a077ef`)
- Status als Symbole, erklärt mit den eingestellten Bändern (`6b8a6ee`)
- Wrapper startet den Teststack mit der Projekt-.venv (`b1e58cb`)

### Fixes

- equalize login verification for unknown users (T-60) (`942c211`)
- Review-Hinweise vor Abnahme beheben (`a8c7402`)
- Kontenoberfläche und Passwortregeln korrigieren (`157fc12`)
- Statusseite und Entwicklungsziele ordnen (`8aa9818`)
- Kontoansichten und Nutzerpfad klären (`350fbd8`)
- Anmeldedialog höher positionieren (`d27030f`)
- Teststack und CLI-Meldungen an Kontoregeln anpassen (`1d534ce`)
- Kontonavigation auf Telefonen bedienbar halten (`7eb4224`)
- Statuskarte mit gemeinsamem Stil darstellen (`91b84da`)
- Kontonavigation bei allen Breiten bedienbar halten (`aa242e8`)
- Testserver-Einstieg vom Serverstart trennen (`26b59ed`)
- Beispiele der Testserver-Hilfe untereinander zeigen (`1c7f37c`)
- Depot-IDs pro Konto statt global prüfen (`0542048`)
- privaten Datenclient im Produktbetrieb erzwingen (`cfe395b`)
- IndexedDB-Rueckfall aus Produktcode entfernen (`18ab5e1`)
- entferne lokalen Backup-Rückfall und prüfe Stores (`c40dd40`)
- optionales ProjectTools-Theme im Testserver nutzen (`0a8bb4d`)
- eigene Python-Umgebung für Teststack einrichten (`ca9c74b`)
- Python-Setup wiederholbar und dauerhaft halten (`d7e1607`)
- StockInfo-Kindzustand nach SIGTERM aufräumen (`44f61a6`)
- Portprüfung für sofortigen Neustart korrigieren (`05ccd7b`)
- frühes SIGTERM beim Testserver aufräumen (`4d5e81f`)
- Testserver-Zustand atomar schreiben und aufräumen (`637da2f`)
- Start und Zustandsablage im Teststack absichern (`18c60f4`)
- abgebrochenen Stack-Start als Fehler melden (`f28417c`)
- Kurs-Hinweis gegen Löschen und Revisionsrückfall absichern (`299852a`)
- Near-Schwellen im Status-Hinweis auch unter 1 % richtig (`c1b6c57`)
- Dashboard beim Ansichtswechsel ohne erneutes Laden zeigen (`f8bbe20`)
- Schonfrist nach Teilabruf über erneutes Hydrieren halten (`2bdf21b`)
- Vollabruf-Zeitpunkt im selben Tab auch ohne localStorage halten (`9d28d56`)
- keine Standard-Platzhalter in Eingabefeldern (`509881e`)
- Container startet als root und läuft als PUID/PGID 99:100 (`eaf6db6`)
- vorhandene Dateien in /data vor dem Start auf Schreibrecht prüfen (`aa67e82`)
- Startprüfung auf die von SQLite benötigten Pfade begrenzen (`f7de26c`)

### Other changes

- Backup und Altbestand durch Stores führen (`cffcf5d`)
- Backup und Altbestand durch Stores führen (`ec6a783`)
- entferne verwaiste Restore-Wege (`b2235b8`)

### Documentation

- Serverarchitektur und Prüfschritte festhalten (`671522c`)
- Grenzen der Folgetickets verbindlich entscheiden (`9e843bc`)
- Mehradmin-Regel und Umsetzungsplan festhalten (`1e5cb95`)
- Serverdaten und Altimport dokumentieren (`bf490a7`)
- belege Restore-Nacharbeit und Datenweg (`238723a`)
- Theme-Bezugsweg und Abnahmebelege festhalten (`bd4faec`)
- Installationsweg an StockInfo T-82 belassen (`e4db84b`)
- Geschützten Fernzugriff für Depots erklären (`50a6924`)
- aktuelle Screenshots mit Login und Benutzerverwaltung (`5821721`)
- Rebalancing-Simulation aufnehmen, Bildgrößen richtig nennen (`efc290f`)
- PUID/PGID 99/100 in allen Anleitungen, Rauchtest räumt per Label auf (`e7cda36`)
- Startbedingung bei fehlendem chown genau beschreiben (`7aea00f`)
- Einzelserver-Hilfe nutzt das gemeinsame CLI-Theme (`8b6358d`)

## v0.5.0+260928.1401.98d5d — 2026-09-28

About mit Anbieterangaben und Datenhinweisen ergänzen; Startmeldung im dunklen Theme lesbar machen

### Features

- add About and trade notices (`c69b0a4`)
- Anbieterbereich und mobile Bereichswahl ergänzen (`0a2c190`)

### Fixes

- Hinweise und Lizenzzugang richtig platzieren (`2450abf`)
- Links farblich vom Text abheben (`d8e8e57`)
- Fehlseite im gewählten Theme lesbar machen (`c8e0ea3`)

### Documentation

- Verfügbarkeit in Community Applications nennen (`5c619eb`)

## v0.4.0+260927.2137.6687a — 2026-09-27

StockPortfolio auf EUPL 1.2 umstellen und Lizenzdateien mit Docker ausliefern

### Features

- Changelog direkt in Release-Targets einbinden (`602d706`)
- gemeinsame Themes und Python-Werkzeuge integrieren (`11a6302`)
- AGPL und kommerzielle Alternative anbieten (`ccbb03d`)

### Other changes

- Theme-Helfer teilen und Changelog direkt veröffentlichen (`5be5acb`)

### Documentation

- transparente Python-Starts und Symlinks dokumentieren (`4abaa5f`)
- define own-use terms and MangoLila licensing (`e3d068e`)

## v0.3.0+260927.1152.7bcff — 2026-09-27

Rebalancing-Anzeige und Backup-Einstieg verbessern

### Features

- Ausschnitt „Echt" zeigt nur die festgehaltenen Tageswerte (`ea9cd51`)
- Ladeanzeige beim Aktualisieren — global und je Position (`c1a8e8d`)
- Aktualisieren holt frische Kurse, Fortschritt wird sichtbar (`ed030df`)
- Aktualisieren lässt sich einstellen (`ec3ab83`)
- Fehlermeldungen sagen, wo die Adresse steht — und der Ausfall wird gemeldet (`4616cf0`)
- Identitäten und Kurse vor der Depotaufnahme prüfen (`2cbfbf0`)
- show catalog-defined instrument information (`71a4ff8`)
- support base currencies and exchange rates (`674b370`)
- Basiswährung auch bei bestehenden Depots wechseln (`983b33b`)
- Positionsdetails nach Aufgaben gliedern (`85af4c9`)
- Aktien und ETFs als getrennte Gruppen führen (`d38a8f5`)
- simplify navigation and show position notes (`9aa040f`)
- merge information and toggle history from sparklines (`ffc39f3`)
- show asset types and portfolio base currency (`52b6716`)
- distinguish asset types with subtle SVG icons (`1124b4b`)
- Typkatalog aus StockInfo gemeinsam verwenden (`2aac1e9`)
- prepare verified image and Docker Hub overview (`f70516e`)
- Plan leeren mit Mülleimer-Symbol ergänzen (`5e983a0`)
- Einstieg im leeren Depot ergänzen und Begriff vereinheitlichen (`ae64b14`)

### Fixes

- Spaltenkopf verschwindet nicht mehr beim Einklappen der obersten Gruppe (`b1e2cf0`)
- Aufklapp-Pfeile drehen sich wieder, statt zu springen (`6bcf2e0`)
- Achsenbeschriftungen im Wertverlauf kleben nicht mehr am Rand (`f7552d9`)
- Ladeanzeige bleibt 200 statt 400 ms stehen (`aae0203`)
- Ladezustand und Zeitstempel halten Fehlschläge und Überlappung aus (`ba3a286`)
- Doppelten Health-Check beim Start verhindern (`8940d13`)
- Zielanteil vor Istanteil anzeigen (`264696c`)
- Zielanteil in Gruppenköpfen zuerst zeigen (`1f75154`)
- Gruppenaktionen und mobiles Delta verdichten (`3855bb7`)
- Mobile Positionen als einzelne Karten zeigen (`9a92abe`)
- keep amount unit selection open (`8ae20a6`)
- restore deleted cash accounts from add dialog (`4c51480`)
- compact link settings and prioritize ETFs (`fd52010`)
- translate newly added link labels (`c48f212`)
- space link confirmation and hide empty group summaries (`0a26ed0`)
- contain target markers and keep valuation labels readable (`4367acf`)
- Deutsche Link-Beschriftungen vereinheitlichen (`3b63788`)
- invalidate stale build markers before validation (`bbcb9e0`)
- Einheitlichen README-Vorschaupfad verwenden (`27705b1`)
- GitHub aus der Statuszeile erreichbar machen (`75cac67`)
- GitHub-Symbol wie in StockInfo vor dem Depot anzeigen (`d7244d9`)
- Relative Bandabweichung als Zahl anzeigen (`375550b`)
- Prozentanzeige und Vorzeichenfarben verfeinern (`ae8e83c`)
- Header kürzen und mit Erklärungen ergänzen (`45f532d`)
- relative Zahl von ausblendbarem Balken trennen (`179b5dc`)
- Simulationshinweis unter 1160 Pixeln ausblenden (`ba61838`)
- Kopf und Tabelle mit Mindestbreite gemeinsam scrollen (`8bc54ae`)
- originales Lucide-Mülleimer-Symbol verwenden (`7e07224`)
- API-Link direkt zum Status-Tab führen (`031d0e0`)

### Other changes

- use compact navigation on mobile (`573d15b`)
- kurze Versionierungs-Targets verwenden (`adc36a1`)

### Documentation

- Währungsanfrage durch Ticket T-38 ablösen (`987894c`)
- Integrationsvertrag und Depotwährung konkretisieren (`6a14a5c`)
- Dynamische Detailanzeige zur Prüfung konkretisieren (`2e4c378`)
- Gemeinsame Vertragsprüfung zur Umsetzung planen (`23580b2`)
- Geprüfte Produktfassung an Claude übergeben (`4cb4dd0`)
- Umsetzung der dynamischen Detailanzeige planen (`9b6f7b3`)
- publish a dedicated Docker Hub guide (`8a8e77a`)
- keep template only in central repository (`9c1d6d1`)
- Git-Integration und offenen Image-Push festhalten (`b058682`)
- Dashboard-Screenshot in Hub-Anleitung einbinden (`7aef019`)
- Aktuellen Dashboard-Screenshot zeigen (`6ea0305`)
- Englische Anleitung mit wget-Installation ergänzen (`2d0ce6a`)
- Anleitung zentral pflegen (`9a1e122`)
- Apps als Standardinstallation beschreiben (`7e3c5af`)

## v0.2.0+260818.1954.3cf6a — 2026-08-18

Sicherung als eigener Reiter, kompakteres Dashboard

### Features

- Sichern und Wiederherstellen des Depots (`04d791f`)
- Freigabeliste der Assets mitsichern (`2a2c4ed`)
- Verwaltung mehrerer Depots (`18cb2ac`)
- Fremdwährungen ausschließen statt still falsch summieren (`84cc208`)
- Kursverlauf in Zeile und Detailansicht, Unraid-Template (`a0ab0dc`)
- Kursdiagramm mit Achsen und Zeiger (`c956458`)
- Sprachumschaltung DE/EN — und 150 feste Texte aufgeräumt (`ef2ce87`)
- Erklärung am Begriff und eine Seite zur Methode (`da79cfe`)
- Zeitraum der Verlaufslinie wählbar (`401bba0`)
- Mindest-Handelsvolumen und Kalender-Rebalancing (`d59a745`)
- Symbol und Name öffnen die Detailansicht, schmale Breiten geglättet (`db8c043`)
- Wertverlauf des Depots — Rückblick und Tageswerte (`f42c0c2`)
- drei Themes mit eigener Behandlung der Leisten, Verlauf im Backup (`56483de`)
- eigene Schriften — Inter für die Oberfläche, Space Grotesk für Titel (`bc398dd`)
- carbon und meadow — elf Themes, vier Behandlungen der Leisten (`767a2a8`)
- eigenes Zeichen und FavIcon — Wortmarke zweifarbig (`413d35a`)
- mangolila neu gefasst, amber und petrol dazu (`7117e23`)
- macOS-Theme in der Auswahl benennen (`ef10dae`)
- Sichern und Wiederherstellen als eigener Reiter (`2dc16a0`)

### Fixes

- Whitelist gehört zum Depot, nicht zur App (`d6086d6`)
- Meldungen erst nach dem Aufbau der Komponente auswerten (`8d1817a`)
- feste Texte außerhalb der Templates, Sprache als eigener Tab (`6cec925`)
- „Mehr dazu" ist jetzt ein Verweis, und Delta wird erklärt (`c208c0a`)
- API-Adresse ist Pflicht, keine eingebaute Rückfallebene (`f135652`)
- Inhaltsbreite an einer Stelle, Statuszeile entschlackt, Reiter-Balken (`33b3783`)
- Kennzahl „Datenlage" statt „Datenprobleme" (`a7958a6`)
- leise Textfarben in neun Themes auf 4,5:1 gebracht (`fafb043`)
- leere Ansicht im privaten Modus, Sprachwahl und Alter der Kurse (`60bb847`)
- Restzeit-Beschriftung nachziehen, Rebalancing über useAppNotification (`ff7ab1c`)
- Spaltenkopf steht wieder nur einmal, Ansicht wird kompakter (`bd56004`)

### Other changes

- tote Spalten-Flags entfernt (`8c30793`)
- Grundlage für scoped SCSS, erste neun Komponenten umgestellt (`7c53624`)
- sieben weitere Komponenten auf scoped SCSS, Marken-Token (`895b9b5`)
- geteilte SCSS-Mixins, sieben weitere Komponenten umgestellt (`fd8671e`)
- Umstellung auf scoped SCSS abgeschlossen, Tailwind entfernt (`88870e6`)
- Fundament aus @mikemitterer/ux-foundation beziehen (`3b5858f`)
- Komponenten aus dem Fundament statt eigener Kopien (`9bc1fda`)
- Menüpunkt aus dem Fundament statt eigener Kopie (`ea7e57b`)
- InfoHint kommt aus dem Fundament (`ddf344b`)
- Inline-Zahlen nehmen „nicht gesetzt" entgegen (`6f03e63`)
- Pfeile kommen aus dem Fundament statt dreimal von Hand (T-16) (`60316f0`)

### Documentation

- README auf Englisch, mit Screenshots und Docker-Anleitung (`2ea5e62`)
- T-26 abgeschlossen, README auf den Stand gebracht (`4171627`)
- Zählungen im Token-Kommentar auf dreizehn Themes (`0e81864`)

## v0.1.0+260810.2018.e0a6d — 2026-08-10

Release 0.1.0 — Tolerance-Band-Rebalancing als Web-App

### Features

- Makefile mit Standard-Header + Setup-Script anlegen (`5422133`)
- Preview-Dashboard mit Mock-Portfolio, Delta-Balken und Drilldown (`28b3053`)
- StockInfo-Client anbinden — echte Kurse statt Mock-Preise (`ffba971`)
- Positionen editierbar und dauerhaft speichern (`1e8348f`)
- Positionen nach Assetklasse gruppieren + Feinschliff (`21cb7ff`)
- leeres Depot beim Erststart statt fremder Bestände (`79a18e6`)
- Katalog, Whitelist und Position hinzufügen (`9384267`)
- Ziel und Bestand in der Zeile ändern, Ziel-Summe absichern (`5de2ccb`)
- Aktien und ETFs unterscheiden, Verweise konfigurierbar (`f7cde55`)
- Assetklassen farblich kennzeichnen, Delta-Spalte halbieren (`c68d46c`)
- sechs wählbare Themes über ein Token-System (`df0bacc`)
- Leseansicht mit Karten unter 768 px (`ac92292`)
- Geldmarkt als eigene Assetklasse, Reserve neu berechnet (`9e9aa0a`)
- eigener Tab zum Planen von Käufen und Verkäufen (`dbb2352`)
- Delta bis zum Ziel statt Budget-Vorschlag (`5904e74`)
- Sicherheitspuffer wahlweise als Anteil oder Betrag (`1d6ad5d`)
- Deckungsvorschlag für Cash und Geldmarkt (`5281ee5`)
- Meldungen blenden sich nach einem Zähler aus (`70cf712`)
- Tabs, Theme-Auswahl, Assets statt Instrumente (`6e4a9b4`)
- Status-Seite für die StockInfo-API (`f59bf18`)
- Statuszeile am unteren Rand (`59476cd`)
- Multi-Stage-Image, nginx-Drop-in und build.sh (`1e395fd`)

### Fixes

- heller Streifen hinter den Gruppen-Kopfzeilen (`a06bdaa`)
- grauer Button-Hintergrund auf nackten \<button\>-Elementen (`79adecb`)
- Gattung bestehender Positionen nachtragen, Links in der Zeile (`fe5cf51`)
- Delta-Balken entwirren — Zahl neben den Balken (`28b3b41`)
- deaktivierte Positionen bleiben sichtbar (`a417452`)
- Tailwind-Preflight aktivieren statt Symptome einzeln zu flicken (`4fb1073`)
- dreifache Linie in der Mitte des Delta-Balkens (`cb6a8b5`)
- Rebalancing bedienbar machen, Trade-Simulator entfernen (`50ea5c8`)
- leeres Feld löscht den Trade, Deckung in den Kopf (`a427888`)

### Other changes

- Plan rechnet nur, bucht nicht (`9ae6a36`)
- Hash-Router, Debian-Basis, Konfiguration nur fürs Caching (`41177c9`)

### Documentation

- add rebalancing webapp design spec (`e193d16`)
- finale README, Roadmap-Stand und Spec-Status für 0.1.0 (`e45e35d`)
