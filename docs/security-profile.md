# Sicherheitsprofil

Was in diesem Projekt schutzwürdig ist und welche Grundsatzentscheidungen
gelten. Ein Konzeptticket, das den Aufbau der App berührt, prüft und ergänzt
es. Bei jedem Code-Ticket prüfen Implementer und Reviewer den Diff dagegen
(Guard `security`, Bericht ist Pflicht).
Leere Abschnitte heißen „noch nicht entschieden“; „keine“ ist eine Entscheidung.

## Sensible Daten

- **Geburtsdatum** (_Einstellungen → Entnahme_, für die Seite „Entnahme“):
  eine personenbezogene Angabe. Es liegt mit den übrigen Einstellungen je
  Konto in der SQLite-Datenbank der Konto-API, erreicht über den Live-Abgleich
  nur Browser desselben Kontos und steht in jedem JSON-Backup. An StockInfo
  oder einen anderen Dienst geht es nicht; die Simulation rechnet im Browser.
- **Entnahmeplan** (Seite „Entnahme“): Depotwerte, Inflation und
  tatsächliche Entnahmen je Jahr. Er liegt in denselben Einstellungen und
  folgt denselben Regeln wie das Geburtsdatum.
- **Tageswerte des Depots** (Wertverlauf): Gesamtwert je Tag, bei Importen
  aus Portfolio Performance auch Zugänge minus Abgänge (T-224). Sie liegen je
  Depot in der SQLite-Datenbank der Konto-API und stehen im JSON-Backup. Die
  gewählte CSV-Datei liest nur der Browser; an den Server gehen die daraus
  gelesenen Tage, an StockInfo oder einen anderen Dienst nichts.

## Speicherorte

Beschlossen von Mike am 2026-12-31 (T-237).

- **Server:** Private Daten liegen nur in der SQLite-Datenbank unter `/data`.
  Sie ist nicht verschlüsselt, und wer den Ordner auf dem Server lesen darf,
  kann sie lesen (Dateirechte 644).
- **Browser:** Dort liegen der Zwischenspeicher für Kurse, Einstellungen der
  Anzeige und ein etwaiger Altbestand aus der Zeit vor den Konten.

## Geheimnisse

Beschlossen von Mike am 2026-12-31 (T-237).

- **Einrichtungscode:** Er steht im Startlog, bis es ein Admin-Konto gibt, und
  ändert sich mit jedem Start.
- **Umgebungsdateien:** Echte Umgebungsdateien sind nicht im Repository;
  `make security` prüft die Git-History auf Geheimnisse.

## Anmeldung

Angelegt mit T-98; beschreibt den Stand von `api/src/auth/service.ts` und den
Routen unter `api/src/routers/`: Sitzungscookie und Token-Tausch in
`session.ts`, Anmelderouten in `accounts.ts`, Origin- und JSON-Prüfung in
`api.ts` (Aufteilung T-134).

- **Konten:** Benutzername und Passwort, Passwörter als Argon2id-Hash in der
  SQLite-Datenbank der Konto-API. Das erste Admin-Konto entsteht über einen
  einmaligen Einrichtungscode aus dem Startlog.
- **Fehlversuche:** Nach fünf Fehlversuchen je Konto und Adresse ist die
  Anmeldung 15 Minuten gesperrt. Ein Versuch zählt schon vor der
  Passwortprüfung, damit gleichzeitige Versuche die Sperre nicht umgehen
  (T-227). Unbekannte und inaktive Konten durchlaufen
  dieselbe Argon2id-Prüfung.
- **Passwortwechsel (Mike, 2026-10-06, T-94):** Zwei getrennte Wege.
  - **Pflichtwechsel** (`POST /api/auth/change-password`): nur für ein Konto
    mit offenem Pflichtwechsel nach Einrichtung oder Zurücksetzen durch einen
    Admin; ohne bisheriges Passwort, weil die Person es vergessen haben kann.
  - **Freiwilliger Wechsel** (`POST /api/auth/password`): nur für Admins und
    nur mit dem bisherigen Passwort. Falsche bisherige Passwörter zählen als
    Fehlversuche je Konto und Adresse wie beim Login; nach fünf ist der
    Wechsel 15 Minuten gesperrt, die Sitzung bleibt gültig. Über das
    Zurücksetzen lässt sich das eigene Konto nicht ändern (T-227).
  - Normale Konten ändern ihr Passwort nicht selbst; der Admin setzt sie
    zurück.
- **Admin-Konten (Mike, 2026-12-31, T-236):** Ein weiteres Admin-Konto
  anlegen oder einen anderen Admin zurücksetzen geht nur mit dem eigenen
  Passwort. Eine offene Sitzung reicht nicht, um ein Admin-Konto zu
  übernehmen. Fehlversuche zählen gemeinsam mit denen des freiwilligen
  Wechsels.
- **Sitzung:** 32 zufällige Bytes als Token im Cookie
  `stockportfolio_session` (`HttpOnly`, `SameSite=Lax`, `Secure` bei
  `STOCKPORTFOLIO_SECURE_COOKIES=true`). Die Datenbank speichert nur den
  SHA-256-Hash des Tokens.
- **Gültigkeit (Mike, 2026-10-21, T-98):** gleitende Leerlauffrist aus
  `STOCKPORTFOLIO_SESSION_IDLE_DAYS`, ohne Angabe 7 Tage. Jede
  authentifizierte Anfrage startet die Frist neu, für Sitzung und Cookie
  gleichermaßen; eine feste Höchstdauer gibt es nicht. Die Prüfung einer
  offenen Ereignisverbindung (Live-Abgleich) verlängert nicht, weil sie kein
  Cookie mehr setzen kann; sonst liefe das Cookie vor der Sitzung ab.
- **Token-Tausch (Mike, 2026-10-21, T-98):** Ist das Token älter als einen
  Tag, bekommt die nächste authentifizierte Anfrage ein neues. Getauscht wird
  am Ende der Anfrage, direkt bevor die Antwort das Cookie setzt, auch bei der
  StockInfo-Weiterleitung; eine lange Anfrage verbraucht so die Übergangsfrist
  nicht. Das alte Token gilt danach noch 60 Sekunden, ohne selbst zu
  verlängern, zu tauschen oder ein Cookie zu setzen; so melden parallele
  Anfragen und andere Reiter desselben Browsers nicht ab. Hat eine andere
  Anfrage schon getauscht, setzt eine Antwort kein Cookie; eine langsamere
  ältere Antwort setzt so kein schon getauschtes Token zurück. Ersetzte
  Sitzungen löscht der nächste Tausch. Eine
  offene Ereignisverbindung tauscht nicht, weil sie kein Cookie mehr setzen
  kann; nach Ablauf ihres ersetzten Tokens verbindet der Browser neu. Ein
  kopiertes Token verliert damit seine Gültigkeit, sobald der rechtmäßige
  Browser nach einem Tausch wieder anfragt; nutzt ihn der Angreifer zuerst,
  wird der rechtmäßige Browser abgemeldet. Jede Anmeldung in einem weiteren
  Browser ist eine eigene Sitzung mit eigenem Tausch.
- **Widerruf:** Abmelden mit einem noch gültigen Token löscht die Sitzung
  samt Vorgänger und Nachfolger aus einem Token-Tausch, auch während der
  Übergangsfrist. Ein abgelaufenes Token widerruft nichts mehr. Passwortwechsel,
  Passwort-Reset durch einen Admin und Deaktivieren löschen alle Sitzungen
  des Kontos; der Passwortwechsel stellt danach eine neue aus.
- **Schreibende Anfragen** verlangen einen `Origin`, der zum Server oder zu
  `STOCKPORTFOLIO_PUBLIC_ORIGIN` passt, und JSON als Inhaltstyp.

## Zugriffe von außen

- **Betrieb (Mike, 2026-12-31, T-237):** nur im Heimnetz, von unterwegs per VPN.
- **StockInfo (Mike, 2026-12-31, T-237):** nur für Angemeldete und nur über
  freigegebene Pfade (`api/src/stockinfo/proxy.ts`). StockInfo-Abfragen nimmt
  der Server nur von der eigenen Oberfläche an; ein Link einer fremden Seite
  wird abgewiesen.
- **Größe einer Anfrage (T-227):** höchstens 64 KB, bei privaten Depotdaten
  nach geprüfter Sitzung 32 MB.
- **Regeln für den Browser (T-232):** Jede Antwort des Servers trägt
  `Content-Security-Policy`, `X-Frame-Options: DENY` und
  `X-Content-Type-Options: nosniff`, gesetzt in `api/src/app.ts`. Skripte und
  Verbindungen sind nur zum eigenen Server erlaubt, einbetten darf die Seite
  niemand, auch kein eigenes Dashboard. Eingebettete Stile bleiben erlaubt,
  weil Naive UI sie zur Laufzeit setzt.
- **Reverse Proxy:** Er muss diese Kopfzeilen unverändert durchreichen. Setzt
  er eine eigene `Content-Security-Policy` dazu, gelten beide; sie kann die
  Regeln der App nur verschärfen. Skripte, die er in die Seite einfügt,
  sperrt der Browser. Die Anmeldesperre zählt hinter ihm für alle Geräte
  gemeinsam, weil der Server nur die Adresse des Proxys sieht.

## Ausführung

Angelegt mit T-154; beschreibt das Makefile und die Skripte unter
`scripts/` und `docker/`.

- **Bash-Libs der Werkzeuge:** `make help`, `make info` und `make hints`
  laden über `BASH_ENV` in jeder Rezeptzeile `make.lib.sh` von CLITheme aus
  `CLI_LIBS`; die Version liest `help` mit `version.lib.sh` aus `BASH_LIBS`.
  `scripts/dev-stack.sh` und `scripts/check-files.sh` binden `cli.lib.sh`
  aus `CLI_LIBS` ein, `docker/build.sh` BashLib aus `BASH_LIBS`. Beide Orte
  kommen aus der Umgebung oder aus `.tools/` des Checkouts (`make setup`);
  wer sie setzen kann, führt damit Code aus.
- **Geerbte Werte:** `PATH`, `BASH_LIBS`, `CLI_LIBS` und `CLITHEME_EXPORT`
  übernimmt das Makefile unausgewertet (`$(value …)`), damit ein `$(…)` im
  Checkout-Pfad kein Make-Code wird.
