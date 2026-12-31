# StockPortfolio — Projektregeln

**Diese Datei ist die einzige Regelquelle des Projekts.** Sie gilt für jede
Instanz und jede Laufzeit. `AGENTS.md` ist der übliche projektweite Einstieg;
`CLAUDE.md` verweist nur hierher und enthält keine eigenen Regeln. Eine zweite
Regelkopie liefe beim ersten Nachtrag auseinander.

StockPortfolio besteht aus der Vue-3-App unter `frontend/` und der eigenen
Konto-API unter `api/`. Kurse, Instrumente und Historie kommen weiterhin
vollständig aus StockInfo. Die eigene API verwaltet Konten, Sitzungen und
private Depotdaten je Konto. Wer diese Zuständigkeiten vermischt, sucht
Fehler im falschen Repository.

## Übersicht

- [StockPortfolio hängt an StockInfo](#stockportfolio-hängt-an-stockinfo)
- [Vor Arbeitsbeginn](#vor-arbeitsbeginn)
- [Arbeitsort und Integration folgen dem Board](#arbeitsort-und-integration-folgen-dem-board)
- [Bezeichner sind englisch. Ausnahmslos.](#bezeichner-sind-englisch-ausnahmslos)
- [Wächter-Tests prüfen das Muster, nicht die Fundstelle](#wächter-tests-prüfen-das-muster-nicht-die-fundstelle)
- [Bauen und prüfen](#bauen-und-prüfen)
- [Browserprüfung](#browserprüfung)
- [Oberfläche und Theme kommen aus ux-foundation](#oberfläche-und-theme-kommen-aus-ux-foundation)
- [Tatsächlicher Entwicklungsstand](#tatsächlicher-entwicklungsstand)
- [Dokumentation gehört zur Änderung](#dokumentation-gehört-zur-änderung)

## StockPortfolio hängt an StockInfo

**Der Dienst liegt in einem eigenen Repository:**
`/Volumes/DevLocal/DevWeb/Production/StockInfo`. Eigener Commit-Baum, eigenes
Ticket-Board, eigene Agenteninstanzen.

Alle Markt- und Instrumentdaten stammen von dort: `/instruments`,
`/quote/{isin}`, `/quote/.../daily`, `/refresh/...` und `/health`. Ohne
erreichbaren Dienst bleibt die Oberfläche leer. Eine leere Kurstabelle ist
deshalb zuerst ein Verdacht gegen Adresse oder Dienst, nicht gegen die Rechnung.

**Braucht die App etwas vom Dienst, entsteht ein Ticket im StockInfo-Board.**
Es beschreibt Problem und Auswirkung aus Konsumentensicht, keinen fertigen
Bauauftrag — über die Lösung entscheidet, wer den Dienst kennt. Auch ein großer
Zusammenhang beginnt als ein Ticket; aufgeteilt wird er dort, wo der Zuschnitt
bekannt ist.

**Von sich aus ändert hier niemand Code in StockInfo.** Beauftragt Mike die
Änderung dort ausdrücklich, ist sie zulässig — dann gelten drüben die Regeln
von StockInfo: dessen `AGENTS.md`, dessen Board und die Rollen aus dessen
`STATUS.md`, mit eigenen Commits im dortigen Repository. Die beiden Repos
bleiben getrennt; eine Änderung am Dienst gehört nicht in einen Commit dieses
Projekts.

- **Alle ausgehenden Aufrufe des Frontends liegen unter `frontend/src/api/`**
  (T-88), je Gegenstelle ein Unterordner: `stockinfo/` (StockInfo über
  `/api/stockinfo`), `account/` (Setup, Anmeldung, Benutzer) und `data/`
  (private Depotdaten und der Ereignisstrom `/api/data/events`). Außerhalb
  davon gibt es kein `fetch`, keine Verbindung und keinen `/api/`-Pfad; das
  hält der Wächter `networkAccess.spec.ts` fest.

- **`frontend/src/api/stockinfo/client.ts` bündelt alle StockInfo-Aufrufe.**
  Neue StockInfo-Endpunkte kommen dort dazu, mit Typ in
  `frontend/src/api/stockinfo/types.ts` und Mapper in
  `frontend/src/api/stockinfo/mappers.ts`, dazu ein Muster in der
  Freigabeliste `api/src/stockinfo/proxy.ts` und ein sichtbarer Schritt, der
  die Route aufruft. Der Client bekommt `fetch` injiziert; kein Test ruft den
  echten Dienst. Die eigene Konto-API verwendet getrennt davon
  `frontend/src/api/account/client.ts` und `frontend/src/api/data/`; ihre
  eingehenden Routen liegen unter `api/src/routers/`.

- **Der Browser fragt StockInfo nur über den eigenen Server ab** (T-82).
  Der Client ruft `/api/stockinfo/*`; `api/src/stockinfo/proxy.ts` leitet
  freigegebene Pfade für angemeldete Konten an `STOCKINFO_API_URL` weiter,
  ohne Cookies und mit 60 s Zeitlimit. StockInfo braucht deshalb kein CORS für
  StockPortfolio, und die Adresse muss nur vom Server aus auflösen. Neue
  StockInfo-Pfade brauchen einen Eintrag in der Freigabeliste.

- **Die Basisadresse hat keine Rückfallebene.**
  Sie steht in `STOCKINFO_API_URL` der Konto-API — im Container als
  Umgebungsvariable, in der Entwicklung in der lokalen `.env` (Vorlage:
  `.env.example`). Fehlt sie, laufen Setup und Anmeldung weiter, die App
  meldet die fehlende Adresse. Eine fest eingebaute Adresse wäre für jeden
  außer ihrem Besitzer ein Name, der nicht auflöst.

- **Unbekannte Felder werden ignoriert, nicht als Fehler behandelt.**
  Sonst bricht die nächste additive Erweiterung des Dienstes den Konsumenten.

- **StockInfo-Fehler sind Kennungen, die Sätze bildet StockPortfolio** (T-117).
  `readErrorDetail` in `frontend/src/api/stockinfo/client.ts` übersetzt
  `{code, params}` über `errors.reason` im Katalog; die Liste der Kennungen
  steht in der [Entwicklerdoku](docs/development.md#sprache-und-texte).

- **Den Vertrag liefert StockInfo maschinenlesbar mit.**
  `contract/core-contract.json` und ein OpenAPI-Schnappschuss
  (`contract/openapi-core-snapshot.json`); zur Laufzeit beantwortet
  `GET /fields` dasselbe. Aufgezeichnete HTTP-Antworten liefert StockInfo
  nicht mehr mit. StockPortfolio prüft Quote-, Refresh- und
  Katalogantworten gemeinsam in `frontend/src/api/stockinfo/normalizers.ts`
  gegen Core 5.0.0. Seine eigenen versionierten HTTP-Fixtures samt Status und
  Headern liegen unter `frontend/tests/fixtures/stockinfo/`; damit lassen
  sich Mapper prüfen, ohne StockInfo zu starten. Die Bewertung steht in
  T-37,
  Generation und Währung in
  T-35.
  T-37 ist als Bewertung abgeschlossen. T-39 normalisiert Identität und prüft
  Kurs-Pflichtfelder einschließlich Währung; eine neue Depotposition setzt
  einen erfolgreichen eindeutigen Kursabruf voraus. T-40 ergänzt `/fields`,
  persistierte Detailwerte und die dynamische Detailanzeige. Sichtbare Spalten
  liefern ihre Feldschlüssel für den Dublettenabgleich. Der
  Generationsauftrag aus T-35 bleibt im Backlog.

Lokal gegen den Dienst entwickeln: `make dev-up` startet hier Vite, Konto-API
und über StockInfos eigenes `make dev-up` auch StockInfo (T-147); ein schon
laufendes StockInfo wird mitbenutzt. Die Konto-API spricht dann das lokale
StockInfo an, Adressen mit `make hints`. Mit `DEV_STOCKINFO=remote` in `.env`
startet `make dev-up` kein StockInfo und verwendet das installierte unter
`STOCKINFO_API_URL` (T-148). Den Ablauf übernimmt `scripts/dev-stack.sh`.
Details in der [Entwicklerdoku](docs/development.md#stockinfo-im-dev-stack).

Die gehostete Instanz steht unter `https://stockinfo.int.mikemitterer.at`; sie
ist die Vorgabe aus `.env.example` für Starts ohne `make dev-up` und für
`make dev-up` mit `DEV_STOCKINFO=remote`.

[↑ Übersicht](#übersicht)

## Vor Arbeitsbeginn

**Gemeinsame Regeln kommen aus dem installierten Paket**
`${XDG_DATA_HOME:-$HOME/.local/share}/agent-workflow/current/`. Vor jedem
fachlichen Durchlauf `VERSION` prüfen; beim ersten Einstieg und nach einer
Änderung `PACKAGE.md` und `PROJECT-RULES.md` (Arbeitsfreigabe, sensible
Dateien, Ticketabschluss) lesen. Die Abschnitte dieser Datei und Mikes
Entscheidungen haben Vorrang. Fehlt das Paket, das melden; keine alte
Regelkopie fortschreiben.

**Board, Rollen und Ablauf verwaltet agent-lessons** (seit 2026-10-21).
Das Board liegt auf dem Branch `board` und ist lokal unter `_tickets/`
ausgecheckt; es gehört nicht zum Code-Baum von `master`, Links aus diesem
Repository zeigen deshalb nie hinein — Tickets werden mit ihrer Kennung
(etwa T-37) genannt. Welche Laufzeit `implementer` (Coder), `reviewer`
(unabhängiger Verifier) oder `observer` ist, und alle Board-Einstellungen
stehen in `_tickets/.board/project.yaml`. Stand, Tickets, Fragen,
Tätigkeitsmeldungen und Lessons liefern die MCP-Werkzeuge von agent-lessons
(`next`, `get_status`, `get_ticket`, `get_questions`, `get_lessons`); für
Mike zeigen `agent-lessons status`, `agent-lessons ticket ls` und
`agent-lessons activity` dasselbe.

Nur der zuständige Coder implementiert. Wer nicht am Zug ist, verändert keinen
Produktcode. Arbeit beginnt nur an dem Ticket, das `next` nennt und das mit
`start_ticket` in Doing steht; Backlog, Done, Iced und Rejected erzeugen
keinen Auftrag. Lessons und Erkenntnisse liefert `start_ticket` beziehungsweise
`next` passend zum Ticket; der Coder nennt bei der Übergabe, welche ihn
gelenkt haben.

**Das Board hier ist der neuere Stand, nicht die Kopie aus StockInfo.**
Die Struktur wurde am 2026-09-10 von dort übernommen und seither
weiterentwickelt. Weichen die Fassungen ab, gilt die hiesige. Die Board-Regeln
von hier nicht ungefragt nach StockInfo kopieren und von dort keine Rollen,
Phasen oder Übergabefassungen übernehmen — die beiden Boards laufen getrennt.

Dateinamen und Produktnamen sind keine Rollenverteilung. Der Autor kann seine
eigene Fassung nicht unabhängig abnehmen, und eine technische Freigabe ist noch
kein Ticketabschluss.

Wie freigegebene und abgenommene Tickets integriert werden, regelt der
Board-Workflow ([Arbeitsort und Integration folgen dem
Board](#arbeitsort-und-integration-folgen-dem-board)).

[↑ Übersicht](#übersicht)

## Arbeitsort und Integration folgen dem Board

**Wo gearbeitet wird, auf welchem Branch und welcher Stand geprüft wird,
legt der Board-Workflow von agent-lessons fest** (Mike, 2026-11-20, q-5:
„Variante A“). Die wirksamen Einstellungen liefert `get_config`; diese Datei
wiederholt keine Werte daraus.

- **Arbeitsort und Branch je Rolle:** Der Coder (`implementer`) arbeitet in
  dem Workspace, den `start_ticket` nennt, auf dem Ticketbranch, den es dort
  auscheckt. Für den Reviewer stellt `next` Arbeitsort und Prüfstand her,
  etwa den Übergabe-Commit in seinem Workspace. Ein eigenes
  `git worktree add`, Kopien an anderer Stelle oder ein Branchwechsel von Hand
  gehören nicht dazu.
- **Abnahme:** Einen Prüf-Worktree richtet der Workflow bei Bedarf mit dem
  Befehl aus `worktree_setup` ein; ob er einen schon grün geprüften Stand
  übernimmt, entscheidet der Workflow.
- **Integration und Push:** Wie gemergt, abgenommen und gepusht wird, folgt
  aus den Stufen in `git.stages`; `get_config` zeigt die daraus abgeleiteten
  wirksamen Werte `merge_after` und `push_after`. Darüber hinaus gibt es keine
  dauerhafte Freigabe zum Push.
- **Board:** `_tickets/` ist der Worktree des Branches `board`;
  Board-Änderungen laufen über die Werkzeuge von agent-lessons.
- **Hilfsinstanzen** wie den Teststack mit den dokumentierten Ports starten
  und nach dem Lauf beenden ([Bauen und prüfen](#bauen-und-prüfen)).

[↑ Übersicht](#übersicht)

## Bezeichner sind englisch. Ausnahmslos.

Funktionen, Klassen, Felder, Parameter und **auch lokale Variablen** — in
Produktivcode **wie in Tests**, in TypeScript, Vue, Bash, SCSS und
YAML-Schlüsseln. Das Namensschema je Sprache bleibt unberührt: TypeScript
`camelCase`, Bash-Variablen GROSS (`local -r _RETRY_DELAY`) — nur eben englisch.

Deutsch bleibt die Sprache der **Erklärung**: Kommentare, JSDoc, Testnamen,
`describe`/`it`-Texte und Commit-Bodies. `README.md` richtet sich an fremde
Leser und ist englisch; daneben gibt es die deutsche Fassung `README.de.md`.
Tickets, `docs/` und Kommentare sind deutsch.

Steht in einer Datei beides, ist das keine gewachsene Konvention, sondern
Altlast: **Was ohnehin angefasst wird, zieht mit.**

**Die Gegenprobe ist ein Inventar, keine Textsuche.** `grep` findet nur, was man
vorher erraten hat, und `vue-tsc` prüft Typen — einen deutschen Namen sieht es
nie. Für TypeScript und Vue leistet das ein Lauf über die TS-Compiler-API, für
Bash die Liste aller Zuweisungen und Funktionsköpfe.

Vollständige Konventionen samt Namensschema je Sprache: Skill `code-conventions`.

[↑ Übersicht](#übersicht)

## Wächter-Tests prüfen das Muster, nicht die Fundstelle

Sechs Tests unter `frontend/tests/` durchsuchen den gesamten `frontend/src/`-Baum statisch:

| Test | Riegel |
|---|---|
| `componentStyles.spec.ts` | Kein eigenes CSS auf Naive-Komponenten — Größe über `size`, Bedeutung über `type` |
| `utilityClasses.spec.ts` | Keine Utility-Klassen im Markup und keine Utility-Selektoren im Stil; Tailwind ist ausgebaut |
| `caretUsage.spec.ts` | Kein handgezeichneter Pfeil; die gemeinsame Komponente verwenden |
| `designTokens.spec.ts` | Jede verwendete CSS-Variable ist im Fundament oder in `src/` definiert |
| `networkAccess.spec.ts` | Kein `fetch`, `sendBeacon`, `EventSource`, `XMLHttpRequest`, `WebSocket` und kein `/api/`-Pfad außerhalb von `src/api/`; Suche über die TS-Compiler-API |
| `numberFields.spec.ts` | Jedes `NInputNumber` bekommt `v-bind="numberInput(…)"` oder `:precision="0"`; Naive UI verwirft Eingaben mit Komma sonst ohne Meldung (T-221). Ein Betrag in ganzen Zahlen (ohne `:max`) braucht `numberInput(0, { grouped: true })`, sonst wird `250.000` zu 250 (T-225) |

Den Speicherzugriff hält ESLint fest (T-36): `frontend/eslint.config.mjs`
verbietet in `src/` den direkten `localStorage`-Zugriff mit der Mechanik aus
`@mmit/ux-foundation/eslint`; `safeStorage` aus dem Fundament ist der Weg. Im
Template sperrt sie jeden Zugriff auf eine Eigenschaft `localStorage`, gleich über
welches Objekt, also auch über ein Ereignisobjekt (`$event.view['localStorage']`,
ab ux-foundation 0.10.0, T-159). Tests bleiben ausgenommen, weil sie Browserzustand
absichtlich direkt vorbereiten. `make lint` prüft das.

Sie fangen die Sorte Fehler, die nichts wirft: eine tote Klasse, eine Regel, die
still ausfällt, die vierte Kopie desselben SVG-Pfads. Einen Riegel für eine
einzelne Stelle abzuschalten oder um eine Ausnahme zu erweitern hebt genau
seinen Zweck auf — korrigiert wird die Fundstelle, nicht der Test.

Dasselbe gilt für den Datenzugriff in Tests: IndexedDB läuft über
`fake-indexeddb`, der API-Client über eine injizierte `fetch`-Implementierung.
Kein Test greift auf echten Speicher oder das Netz zu.

[↑ Übersicht](#übersicht)

## Bauen und prüfen

```bash
make setup      # npm-Pakete, .venv und Werkzeuge in .tools/ einrichten
make dev-up     # Vite, Konto-API und StockInfo im Hintergrund starten
make dev-down   # Dev-Stack samt selbst gestartetem StockInfo stoppen, Ports freigeben
make check      # lint, typecheck, format-check und test für TS, Python und Bash
make security   # gitleaks über die Git-History, bandit für Python
make test       # Doku, Frontend-, API- und Python-Tests, einmalig
make clean      # erzeugte Dateien, .venv und .tools/ entfernen
make build          # Docker-Image lokal bauen (linux/amd64)
make push           # geprüftes Image veröffentlichen, danach Hub-README
```

`make hints` zeigt Links, URLs und Tipps, `make help` alle Ziele.
`make setup` ist der einzige Einrichtungsweg, auch für die Workspaces und
den Prüf-Worktree der Abnahme (agent-lessons, Schlüssel `worktree_setup`);
fehlt die Einrichtung oder ist sie veraltet, rufen `make dev-up`, Prüfziele wie `make test`,
Docker- und Versionsziele, Ziele mit ProjectTools sowie `make help`,
`make info` und `make hints` zuerst selbst `make setup` auf. Die gemeinsamen
Werkzeuge (ProjectTools, BashLib, CLITheme) kommen in der Version aus
`.dev-tools.conf.sh` nach `.tools/`, nicht als Links. Das
Root-Makefile bildet nur Abläufe des Gesamtprojekts ab. Unter Entwicklung
stehen `make dev-up`, `make dev-down` und `make clean`, unter Prüfen ein
Target je Prüfart (`check`, `lint`, `typecheck`, `format`, `format-check`,
`test`, `security`, `audit`, `quality`); darin läuft je Sprache das passende
Werkzeug. Befehle für ein einzelnes Paket laufen über dessen npm-Skripte.
Vor einer Übergabe laufen mindestens `make check` und `make security`. Das
Ergebnis gehört als Beleg ins Ticket. `make audit` braucht Netz,
`make quality` ist nur ein Bericht; beide gehören nicht zur Abnahme. Woran
ein gutes Ergebnis zu erkennen ist, auch wo kein Werkzeug misst, steht im
[Qualitätsprofil](docs/quality-profile.md); der Qualitätslauf am Sprintende
prüft den Code dagegen.

Für reproduzierbare Browserprüfungen startet der Teststack
`scripts/test-stack.py --stack` StockInfos Testinstanz für Konsumenten mit
temporären Kursen, die eigene Konto-API und Vite gemeinsam (T-158). StockInfo
läuft dabei über den Startweg, den sein Vertrag zusagt (StockInfos
`docs/rest-core-contract.md`, Abschnitt „Testinstanz für Konsumenten“); der
Teststack importiert nichts von StockInfo. Er ist nicht der
Dev-Stack von `make dev-up` und verwendet immer die lokalen Testkurse, auf die
sich die Prüfskripte verlassen. `make setup`
erstellt dafür StockPortfolios eigene `.venv` mit der Python-Mindestversion aus
`requires-python` in `pyproject.toml` (derzeit 3.14, wie StockInfo) und installiert
dort die Pakete aus `requirements-dev.txt`, darunter die gepinnten Prüfwerkzeuge
(ruff, bandit, pip-audit). Den Interpreter nimmt Setup als `python3` aus dem
`PATH` (`PYTHON_BOOTSTRAP` geht vor) und prüft ihn vor dem Anlegen; eine
bestehende `.venv`, deren Python nicht mehr startet oder zu alt ist, legt es
neu an. **Browsertests laufen sichtbar, nicht headless** (Mike,
2026-09-30), damit der geprüfte Ablauf im Browserfenster nachvollziehbar ist.
Das Skript startet sich selbst mit `.venv/bin/python` und lässt sich deshalb
direkt aufrufen:

```bash
scripts/test-stack.py --stack --run --stockinfo-root ../StockInfo
scripts/test-stack.py --stack --status
scripts/test-stack.py --stack --stop
```

StockInfos Testinstanz läuft mit `<stockinfo-root>/.venv`; `make setup` verändert
diese Umgebung nicht. Auch sie braucht dieselbe Mindestversion, weil dort die
eigene Testquelle aus `scripts/teststack/source_plugin/` läuft; der Stackstart weist eine ältere ab
und nennt `make setup` in StockInfo. `make clean` entfernt StockPortfolios `.venv`; danach
legt `make setup` sie neu an.

Den Live-Abgleich zwischen Browsern prüft ein sichtbarer Smoketest gegen
diesen Stack mit `--demo-accounts`:
`npm --prefix frontend run smoke:live-sync -- <Testverzeichnis>/demo-accounts.json`.
Er ordnet zwei Fenster 50:50 auf dem Hauptbildschirm an, links bleiben 100
Pixel frei, und lässt die Fenster bis Enter offen.

Der Start meldet `127.0.0.1:5185`, `:8090` und `:8899` (eigene Ports aus
`scripts/teststack/ports.json`, getrennt von `make dev-up`; beide Stacks
laufen nebeneinander, T-150), prüft Health,
Testkurs und die StockInfo-Weiterleitung über Vite zur Konto-API. Optionale
synthetische Konten entstehen mit `--demo-accounts` nur im temporären
Testverzeichnis. Ohne diese Option steht der einmalige Setup-Code im dortigen
API-Log. `--demo-details` zeigt für Screenshots und Sichtprüfungen nur zehn
lesbare Instrumente mit echten Namen, darunter ein Fonds und ein ETC. Gattung
und Detailwerte stammen aus `scripts/fixtures/demo-details.json` und folgen
StockInfos Deklarationen (TER, Fondsgröße in Mio., Anbieter, Ausschüttung für
ETF und ETC; Volatilität für alle Listings; eine manuelle Fondsgröße in USD).
„Aktualisieren“ behält die Demo-Detailwerte: Die eigene Testquelle liefert
sie bei jedem Kursabruf aus der Datei (T-84). Ohne die Option
bleiben die Randfälle: Kryptopaar, OTC-Anleihe, mehrdeutiges Symbol und
Listing ohne ISIN, dazu ein Papier mit 25 Jahren Kurshistorie für die
Entnahme-Simulation. Fehlerszenarien erzeugt ein Proxy des Teststacks vor
StockInfo (`POST /__test/scenario`), nicht StockInfo selbst. Stop entfernt eigene Prozesse und Testdaten; `.env`, `.local-data`,
Makefiles und StockInfo-Dateien bleiben unverändert. Die Portbelegung wird vor
dem Start geprüft, fremde Prozesse werden nicht beendet. `ps` dient zur
Identitätsprüfung und benötigt in eingeschränkten Agentenlaufzeiten die
entsprechende Freigabe; sie wird nicht umgangen. `--port PORT` ändert beim Start
nur den StockInfo-Testport; Status und Stop lesen den registrierten Port. Für
Worktrees außerhalb des gemeinsamen Elternverzeichnisses benötigen einen
absoluten Pfad für `--stockinfo-root`. Ohne `--stack` startet `--run` nur
StockInfo samt Fehler-Proxy. Details stehen in der
[Entwicklerdoku](docs/development.md#einrichten-und-starten).

[↑ Übersicht](#übersicht)

## Browserprüfung

**Browserbelege kommen aus den Werkzeugen im Repo, nicht aus eigenen
Skripten je Ticket** (Mike, 2026-10-02). Keine Kopie außerhalb des Repos
und kein Wegwerf-Skript, das nach dem Ticket verloren geht.

- **Umgebung:** der Teststack aus [Bauen und prüfen](#bauen-und-prüfen)
  (`scripts/test-stack.py --stack`), nie die Arbeitsdaten.
- **Vorhandene Abläufe:** Playwright-Skripte unter `frontend/scripts/`,
  derzeit `live-sync-smoke.mjs` (Live-Abgleich zwischen zwei Browsern) und
  `notice-texts-check.mjs` (Hinweistexte auf Methodenseite und Rebalancing
  in DE und EN, dazu die Handelstabelle mit Bandkursen, gekürztem Kopf und
  ohne waagrechtes Scrollen) und `demo-data-check.mjs` (lesbare Demodaten aus
  `--demo-details`: spielt das Backup-Testdepot ein, prüft Assets-Übersicht
  und Zusatzinformationen aller Positionen, auch nach „Aktualisieren“,
  dass ein offener Reiter den Live-Abgleich übersteht und dass der Balken
  „Ziel-Verteilung“ nur bei 100 % grün und sonst rot ist) und `stockinfo-proxy-check.mjs` (T-82:
  StockInfo über den eigenen Server; Kursverlauf, Aktualisieren,
  Statusseite, jedes Muster der Freigabeliste aus
  `api/src/stockinfo/proxy.ts` mit 200, 401 ohne Sitzung, 404 außerhalb der
  Liste; mit `--unreachable` der Ausfall als 502; dazu die
  stehende Ausfallmeldung, T-175, und der Hinweis auf `ALLOWED_HOSTS` bei
  einem unbekannten Hostnamen, T-228, und die Abweisung eines fremden Links,
  T-235) und
  `setup-dialog-check.mjs` (T-91: Info-Fenster am Einrichtungscode in DE
  und EN; braucht einen frischen Stack ohne `--demo-accounts`) und
  `reference-index-check.mjs` (T-143, T-204: Referenzindex im Gesamtwert-Diagramm;
  Abweisung, Umrechnung aus USD für Index und Rückblick samt Hinweis ohne Wechselkurse, normierte Linie je Zeitraum, Entfernen; dazu
  „Echt“ gesperrt und mit mehreren Tageswerten, T-171; ein Index kommt weder
  über die Auswahl noch über ein Backup in den Bestand, T-191) und
  `own-password-check.mjs` (T-94, T-236: eigener Kennwortwechsel des Admins in der
  Benutzerverwaltung samt Abweisungen in DE und EN; normale Konten ohne
  eigenen Wechsel; Admin-Konten nur mit dem eigenen Passwort anlegen und
  zurücksetzen) und `status-label-check.mjs` (T-161: eigene Wörter im
  Statusbadge statt des Punkts, einzeilige Statusleiste in der Mobilansicht)
  und `rebalancing-switch-check.mjs` (T-163, T-164, T-221: Schalter „Rebalancing“ je
  Position; bei Cash ohne Zutun aus, im Dialog wie in der Anzeige; aus zeigt ↔
  und neutrales Delta in Tabelle, Gruppenkopf, Plan und Karte; dazu Eingaben
  mit Komma in Positionsdialogen und Berechnung) und
  `withdrawal-check.mjs` (T-177, T-178, T-188, T-189, T-193, T-195, T-200, T-201, T-202, T-203, T-205, T-207, T-208, T-209, T-210, T-211, T-212, T-213, T-214, T-215, T-216, T-217, T-219, T-220, T-222, T-223, T-225: Seite „Entnahme“ mit Lebensdaten,
  bevorzugter Strategie, Basisbetrag, Renditebasis aus Wertpapier oder
  Index, x%-Strategie, Vanguard Dynamic Spending und
  Vergleich in Banddiagrammen, einzelnem Verlauf und Entnahmeplan samt Prognose; braucht
  `--demo-accounts` ohne `--demo-details`) und
  `confirm-dialog-check.mjs` (T-173, T-197, T-226: Rückfragen vor dem Löschen und
  Überschreiben; Titel, Verb, Rot und Fokus je Stelle, Abbruch mit Escape und
  Enter, Wirkung nach dem Bestätigen, Löschen eines Depots mit eigener
  Freigabeliste ohne Fehler, T-226, dazu der Hinweis bei einer Linkadresse
  ohne http oder https, T-197; braucht `--demo-accounts`) und
  `performance-import-check.mjs` (T-224: Import der Depotentwicklung aus
  Portfolio Performance; Abweisung, Vorschau, Wirkung in Wertverlauf,
  Entnahmeplan und Backup; braucht `--demo-accounts` ohne `--demo-details`) und
  `topbar-check.mjs` (T-182, T-107, T-184, T-187, T-194, T-196, T-199: Kopfzeile ohne
  Überdeckung von 390 bis 1440 px für Admins und normale Konten in DE und EN,
  Konto und „Aktualisieren“ nur als mittiges Symbol mit Tooltip, deren Kontrast
  in jedem Theme, Kontomenü und Abmelden, Meldungen lassen die Knöpfe frei,
  „Kurse fehlen“ nennt einen gemeinsamen Grund einmal, Menüreihenfolge,
  StockInfo-Link der Assets-Seite und gleicher Seitenanfang ohne Titel;
  braucht `--demo-accounts` ohne `--demo-details`) und
  `mobile-details-check.mjs` (T-183, T-185: Statusleiste am Telefon einzeilig
  und im Ausfall vollständig, Hinweise am Fragezeichen im Bild und per
  Antippen, Einstellungs-Reiter mit der Tastatur samt Rahmen; braucht `--demo-accounts`).
  Die Prüfskripte enden mit Exit-Code 1 bei Abweichung. Der Aufruf steht
  jeweils im Kopfkommentar. Eine neue StockInfo-Route braucht einen
  sichtbaren Schritt, der sie aufruft; sonst schlägt die Routenabdeckung fehl.
- **Bilder für die Anleitungen** (`docs/images/`) entstehen ausschließlich
  mit dem ProjectTools-Werkzeug `screenshots` und der Projekt-Config
  `.screenshots.conf.json` (T-95). Ein neues Bild kommt als Aufnahme in
  diese Config, nicht als eigenes Skript. Aufruf und Ablauf stehen in der
  [Entwicklerdoku](docs/development.md#anleitungsbilder).
- **Container:** `docker/browser-check.sh` startet zwei Wegwerf-Container
  gegen den laufenden Teststack (erreichbar über `host.docker.internal` und
  nicht auflösbar) und ruft dafür `stockinfo-proxy-check.mjs`,
  `license-source-check.mjs` (T-233: „About“ führt zur Lizenzseite, Lizenztexte
  und Quellcode der laufenden Version ohne Anmeldung abrufbar) und
  `page-protection-check.mjs` (T-232: Hauptseiten ohne gesperrte Inhalte,
  fremdes Skript und Einbetten gesperrt) auf.
- **Neuer sichtbarer Ablauf:** Er wird als wiederverwendbarer Schritt in
  einem Skript unter `frontend/scripts/` ergänzt, mit geprüften Inhalten
  statt nur einem Screenshot. Browserstart, Fensterlage, Ergebnisliste und
  Exit-Code kommen dabei aus `frontend/scripts/teststack/check.mjs`; Schritte
  zur Seite „Entnahme“ gehören in das passende Thema unter
  `frontend/scripts/withdrawal/` (T-231). Eine Gesamtprüfung aller Hauptwege wie in
  StockInfo gibt es hier noch nicht; wächst die Zahl der Abläufe, wird sie
  als eigenes Ticket angelegt statt nebenbei gebaut.
- **Fenster:** Sichtbare Läufe öffnen ihre Browserfenster auf dem
  Hauptmonitor; links bleiben 100 px frei, weil dort Mikes Dock liegt (Mike,
  2026-10-02).
- **StockInfo selbst:** Dessen Oberfläche prüft StockInfos
  `dashboard/e2e/visual-check.mjs` (siehe StockInfos `AGENTS.md`,
  Abschnitt „Browserprüfung“).

[↑ Übersicht](#übersicht)

## Oberfläche und Theme kommen aus ux-foundation

`@mmit/ux-foundation` liefert Token, Themes und Bausteine wie `safeStorage`.
Das Repository liegt unter `/Volumes/DevLocal/DevWeb/Production/ux-foundation`;
`pkg-link.sh` schaltet über `.pkg-link.conf.sh` zwischen npm-Fassung und lokalem
Stand um.

**Arbeit an Themes, Token und Kontrast gehört ins Fundament, nicht hierher.**
Hier entstünden sonst lokale Kopien, die beim nächsten Update auseinanderlaufen.
Aus demselben Grund kommt die ESLint-Mechanik gegen direkten Speicherzugriff
aus dem Fundament (T-36).

UX-Konventionen: Skill `ux-conventions`.

[↑ Übersicht](#übersicht)

## Tatsächlicher Entwicklungsstand

StockPortfolio ist Entwicklungsstand und wird bislang nur von Mike verwendet.
Release 0.1.0 ist draußen; die Unraid-Vorlage lief nie auf einer echten Instanz,
der Betrieb gegen die produktive StockInfo-Instanz ist ungeprüft.

**Keine Migrationspfade zwischen StockPortfolio-Versionen** (Mike, 2026-09-10).
Was sich einfach übernehmen lässt, wird übernommen; der Rest darf neu angelegt
werden. Keine Kompatibilitätsschichten oder aufwendige Datenüberführung allein
zum Erhalten alter Entwicklungsstände. Persistenter Browserzustand darf zur
Vereinfachung neuer Entwicklungen zurückgesetzt werden; neben localStorage
liegt der besitzerlose Altbestand noch in IndexedDB; neue private Depotdaten
liegen in der SQLite-Datenbank der Konto-API. Ein erforderlicher Reset wird als
solcher beschrieben, statt eine verlustfreie Migration zu behaupten.

Keine Zusatzarbeit für hypothetische Verbreitung. Aktuelle
Dokumentation beschreibt den gültigen Stand direkt; verworfene
Entwicklungsregeln brauchen keine Übergangshinweise. Prüfaufwand und
Befundgewicht folgen dem belegten Schaden. Diese Einordnung gilt, bis Mike einen
anderen Betriebsstand festlegt.

[↑ Übersicht](#übersicht)

## Dokumentation gehört zur Änderung

**Wie Dokumente geschrieben werden, steht nicht hier.** Schreibregeln,
welcher Inhalt in welches Dokument gehört, Sprachfassungen und den
Lizenzabschnitt regelt der Skill `docs-conventions`; `README.md` und
`README.de.md` entstehen nach der [README-Vorlage](docs/README.template.md).
Hier stehen nur StockPortfolios eigene Festlegungen.

**Docker-Hub-Beschreibung:** `docker/README.md` ist die eigene englische
Container-Anleitung für Docker Hub. Sie wird per KI erstellt und gepflegt,
nicht von einem Skript erzeugt, und beruht zumindest teilweise auf den
Angaben im Haupt-README `README.md`. Ändert sich dort eine übernommene
Aussage, zieht die KI sie in `docker/README.md` nach. Direkt nach der
Kurzbeschreibung steht ein gut sichtbarer Link zum GitHub-Repository. Sie
erklärt Start, Konfiguration, Browser-Daten, Backups und Updates;
Entwicklungsdetails stehen im Projekt-README.

Aus `docker/README.md` erzeugt der gemeinsame ProjectTools-Befehl
`dockerhub-readme` (aus `.tools/`, `make setup`) die Hub-Fassung: Pandoc
wandelt relative Links in absolute GitHub-Links um, das Ergebnis darf
höchstens **25.000 UTF-8-Bytes** enthalten; absolute Bild- und Dokumentlinks
zählen mit. `make push` schreibt zuerst die Vorschau
`docker/preview/README.md` und überträgt nach dem Image-Push denselben Inhalt
nach Docker Hub. Die Vorschau ist ein Erzeugnis und wird nie von Hand
bearbeitet. Nach Änderungen an `docker/README.md` die Vorschau neu erzeugen
und prüfen:
`.tools/bin/dockerhub-readme --readme docker/README.md --preview --ref master`.
Das Werkzeug bricht bei Überschreitung ab, ohne abzuschneiden. Die Grenze
gilt für die Hub-Beschreibung, nicht für das Projekt-README.
`DOCKER_README_REF` muss einen bereits veröffentlichten GitHub-Stand nennen.
Keine lokale Kopie des Helfers und kein separates README-Push-Target anlegen.

**`PUID`/`PGID` bleiben aus nutzersichtbarer Doku heraus** (Mike, 2026-10-03,
T-90). Das Image läuft ohne Zutun als 99:100 (Unraids `nobody:users`); die
Variablen funktionieren weiter, werden aber nicht beworben. Welche Begriffe in
welchen Dokumenten verboten sind, steht in `.docs-check.conf.sh` (`DOCS`,
`FORBIDDEN`) und wird bei `make test` geprüft. Nicht geprüft und deshalb von
Hand freizuhalten sind die App-Texte unter `frontend/src/i18n/` und die
Unraid-Vorlage. Die Doku sagt nur: Der Container übernimmt `/data` beim Start
und läuft danach ohne Root. Intern erlaubt sind `AGENTS.md`, `_tickets/`,
Code-Kommentare, Tests und Skripte. Dass die Variablen im Dockerfile und in
`docker/entrypoint.sh` stehen, ist kein Grund, sie zu dokumentieren.

**`make docs-check` prüft die Nutzerdoku** (läuft auch in `make test`):
tote Links und Anker, unbekannte Make-Targets, npm-Skripte und Variablen und
die verbotenen Begriffe oben. Diese Datei prüft es nur auf tote Links und
Anker; Verweise auf andere Dokumente deshalb als Link schreiben. Zusätzlich
meldet es Screenshots unter `docs/images/`, deren UI-Code sich nach der
Aufnahme geändert hat, und jede Umgebungsvariable, die der Code liest, aber
keine Doku nennt. `README.md` und `README.de.md` müssen gleich aufgebaut sein
(`TRANSLATIONS`). Abhängige Dateien stehen dort unter `DEPENDS`: Ändert sich
eine Basis wie `README.md` oder `docker/README.md` nach ihrer abhängigen Datei
(`README.de.md`, `docker/preview/README.md`), meldet es einen Hinweis und nach
der eingetragenen Frist ein Problem. Die Vorschau gehört in denselben Commit
wie `docker/README.md`. Alle Zeiten kommen aus git, nicht vom Dateidatum oder
Tagesdatum. Verlangt eine Änderung nichts, wird die Meldung nach dem Prüfen
mit `docs-check --ack <datei>` quittiert und `.docs-check.ack`
mitcommittet; ungesehen quittieren ist kein Weg, eine Meldung loszuwerden. Es
läuft vor jedem Commit (`.githooks/pre-commit`) und prüft dort genau den
vorgemerkten Stand; ein Link auf eine nicht versionierte Datei fällt deshalb
auf. Fehlt der Starter `devtools` oder lässt sich ProjectTools auch mit
`make setup` nicht in `.tools/` einrichten, warnt der Hook nur und lässt den Commit durch; das ist keine bestandene Doku-Prüfung,
`make test` bleibt die harte Grenze. `--no-verify` nur im Notfall und mit Begründung im Bericht.
Welche Dokumente und Begriffe, steht in `.docs-check.conf.sh`; eine neue
Doku-Regel dieser Art kommt dort mit hinein.

Änderungen an Board- oder Lessons-Konventionen werden im selben Auftrag im
Skill `task-verification-workflow` samt Referenzen und Vorlagen nachgezogen.
Der Doku-Abgleich nennt das Ergebnis, auch wenn dort keine Änderung nötig ist.
Der Skill beschreibt Verfahren und Format; er erhält keine zweite Wissenskopie.

Bei Änderungen an Verhalten, Verträgen, Konfiguration, Installation oder
beschlossenem Umfang gehört der **Doku-Abgleich zum selben Auftrag**. Mike muss
betroffene Anleitungen nicht eigens nennen. Betroffen sind hier vor allem
`README.md` und `README.de.md` als Projektanleitung, `docker/README.md` als Container-Anleitung,
die Dateien unter `docs/`, die Unraid-Anleitung unter `unraid/` und die zentrale
Vorlage `/Volumes/DevLocal/DevUnraid/Production/Templates/templates/stockportfolio.xml`.

**Beide READMEs gemeinsam prüfen:** Bei Änderungen an Funktionen,
Konfiguration, Installation oder Betrieb immer `README.md`, `README.de.md` und
`docker/README.md` abgleichen. Das gilt sowohl für Codeänderungen als auch
für Änderungen an einer der beiden Anleitungen. Gemeinsame Aussagen müssen
übereinstimmen; was in welches Dokument gehört, regelt `docs-conventions`.
Der Doku-Abgleich im Ticket beziehungsweise Abschlussbericht nennt die
nötigen Anpassungen oder begründet, weshalb die andere Datei unverändert
bleibt. Der Verifier prüft die inhaltliche Übereinstimmung; Änderungen an
beiden Dateien allein sind kein Nachweis.

Der Bearbeiter ermittelt die betroffenen Dokumente über ein Datei- und
Überschrifteninventar und verfolgt die geänderten Zusagen gezielt durch sie
hindurch. Geplantes wird ausdrücklich als noch nicht verfügbar gekennzeichnet;
bei Umsetzung entfällt diese Markierung.

Im Ticket beziehungsweise Abschlussbericht steht knapp: **Doku-Abgleich:**
betroffene Dateien und Abschnitte samt Ergebnis. Ist keine Anpassung nötig, wird
der Grund genannt. Der Verifier prüft die Zuordnung und die Aussagen gegen die
geprüfte Fassung; ein grüner Testlauf ersetzt diesen Inhaltsabgleich nicht.

[↑ Übersicht](#übersicht)
