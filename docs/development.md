# StockPortfolio – Entwicklung

Diese Anleitung richtet die Entwicklungsumgebung ein und beschreibt Befehle,
Teststack, Browserprüfungen sowie Bau und Veröffentlichung. Was die App für
Nutzer tut, steht im [Benutzerhandbuch](user-guide.md); den Containerbetrieb
beschreibt der [Docker-Guide](../docker/README.md).

## Inhalt

- [Voraussetzungen](#voraussetzungen)
- [Einrichten und starten](#einrichten-und-starten)
- [Befehle](#befehle)
- [Projektaufbau](#projektaufbau)
- [StockInfo-Adresse](#stockinfo-adresse)
- [Teststack für Browserprüfungen](#teststack-für-browserprüfungen)
- [Browserprüfungen](#browserprüfungen)
- [Anleitungsbilder](#anleitungsbilder)
- [Sprache und Texte](#sprache-und-texte)
- [Docker-Image bauen und veröffentlichen](#docker-image-bauen-und-veröffentlichen)
- [Lizenz und Quellcode im Build](#lizenz-und-quellcode-im-build)
- [Release und Changelog](#release-und-changelog)

## Voraussetzungen

- Node.js 26 (aktuelle LTS) oder neuer und npm 11.18 oder neuer, keine
  Vorabversion; `make setup` prüft beides vor der Installation (Bereiche aus
  `engines` in den `package.json`). Unter npm 10 greifen die Freigaben in
  `allowScripts` nicht: `npm install -g npm@11`
- Bash 5 vorn im `PATH`; macOS bringt nur Bash 3.2 mit, damit scheitern schon
  `make help` und `make setup` (macOS: `brew install bash`)
- Python 3.14+ als `python3` im `PATH` für den Teststack und die Befehle aus
  `.tools/` (Quelle: `requires-python` in `pyproject.toml`); ruff, bandit,
  pip-audit und pytest installiert `make setup` gepinnt in die `.venv`. Unter
  macOS ist `/usr/bin/python3` nur 3.9: den Ordner von Homebrew vor `/usr/bin`
  stellen, wie es `eval "$(brew shellenv)"` tut
- shellcheck und gitleaks für `make lint` und `make security`
  (macOS: `brew install shellcheck gitleaks`)
- pipx und der Starter `devtools`, einmal je Rechner aus der lokalen
  DevTools-Arbeitskopie installiert (dort das Make-Ziel install); fehlt er, bricht
  `make setup` mit diesem Hinweis ab. Solange die Werkzeuge nicht auf GitHub
  oder PyPI veröffentlicht sind, holt DevTools sie über seine rechnerlokale
  Zuordnung aus den lokalen Repos.
- Overmind und tmux für den Dev-Stack (macOS: `brew install overmind tmux`)
- das StockInfo-Repository, eingerichtet mit dessen `make setup`; `make dev-up`
  startet es mit ([StockInfo im Dev-Stack](#stockinfo-im-dev-stack))

## Einrichten und starten

```bash
make setup                 # npm-Pakete, Python-venv, Werkzeuge in .tools/, Git-Hooks
cp .env.example .env       # STOCKINFO_API_URL anpassen, DEV_STOCKINFO wählen
make dev-up                # App, Konto-API und StockInfo; make hints nennt die Adressen
```

`make setup` ist der einzige Einrichtungsweg. Es installiert die
npm-Pakete von Frontend und API, legt StockPortfolios `.venv` mit Python
3.14+ an, installiert dort die gepinnten Pakete aus `requirements-dev.txt`
und bringt die gemeinsamen Werkzeuge ProjectTools, BashLib und CLITheme in
der Version aus `.dev-tools.conf.sh` nach `.tools/`. Jeder Schritt läuft nur,
wenn seine Lock- oder Config-Datei neuer ist als die letzte Einrichtung; ein
zweiter Aufruf dauert deshalb nur Bruchteile einer Sekunde. Die npm-Pakete
installiert es nur neu, wenn sich in `package.json` oder `package-lock.json`
Abhängigkeiten oder Skriptfreigaben (`allowScripts`) ändern; eine neue Version
allein, etwa nach `make tag-patch`, zählt nicht. Den Abgleich schreibt
`devtools tstamp` nach `.stamps/`. Fehlt etwas oder ist es
veraltet, rufen Prüfziele wie `make test` zuerst selbst `make setup` auf,
ebenso die Docker- und Versionsziele, Ziele mit ProjectTools und
`make help`, `make info` und `make hints` (`make build`, `make tag-patch`,
`make docs-check` …); `make check` kommt so auch in einem frischen Klon ohne
vorheriges `make setup` durch. Eingerichtet wird dabei nur über
`make setup`. Ein von außen gesetztes `BASH_LIBS` gilt vor dem aus
`.tools/`; zeigt es nicht auf BashLib, brechen die Ziele mit diesem Hinweis
ab, statt einzurichten. Ebenso geht ein gesetztes `CLI_LIBS` (Bash-Libs von
CLITheme) vor dem aus `.tools/`. `make help` nennt im Kopf die Version aus
`frontend/package.json`, `make hints` den letzten Release-Tag, `make info`
den Werkzeugstand.
Auch `make dev-up` und `make dev-down` setzen die Werkzeuge voraus.
`make dev-up` holt außerdem eine veraltete Einrichtung vor dem Start nach,
etwa npm-Pakete nach einem Merge. Läuft der Dev-Stack schon, bricht es vorher an
den belegten Ports ab und lässt die Pakete unberührt; dann zuerst
`make dev-down`. Sind auch die Werkzeuge in `.tools/` veraltet, läuft
`make setup` samt npm-Paketen dagegen schon vor der Portprüfung.

**Python-Mindestversion:** Sie steht nur in `requires-python` in
`pyproject.toml`. Das Makefile, ruff und die Prüfung von StockInfos `.venv`
im Teststack lesen sie dort; StockInfo verlangt dieselbe. `make setup` nimmt
`python3` aus dem `PATH`, `PYTHON_BOOTSTRAP` überschreibt den Interpreter von
außen. Ist er älter als die Mindestversion oder fehlt er, bricht `make setup`
mit Version und Pfad ab, bevor eine `.venv` entsteht. Derselbe Name wählt auch
das Python der Befehle aus `.tools/` (ProjectTools); ein gesetzter Wert muss
deshalb die Mindestversion erfüllen. Das Makefile selbst setzt die Variable
nicht.

**Tote `.venv`:** Startet `.venv/bin/python` nicht mehr, etwa weil Homebrew
die Python-Version dahinter entfernt hat, gilt die Einrichtung als veraltet,
auch im Worktree. Prüfziele rufen dann `make setup` auf, und es legt die
`.venv` neu an; ebenso, wenn ihr Python älter ist als eine gestiegene
Mindestversion.

**Ports des Dev-Stacks:** Jeder steht nur dort, wo er beim Start wirkt: der
Port der Konto-API als `PORT=…` in der Zeile `api` von `Procfile.dev`, der
Frontend-Port als `server.port` in `frontend/vite.config.ts`. `dev-ports`
(ProjectTools) liest sie dort und nennt sie mit den Prozessnamen
(`dev-ports --list`, `dev-ports --port-of api`). `Procfile.dev` übergibt damit
Vite das Proxy-Ziel (`VITE_DEV_API_TARGET`) und der Konto-API die Herkunft der
App (`STOCKPORTFOLIO_PUBLIC_ORIGIN`); `make hints` nennt die Adressen. Wer
einen Port ändert, ändert ihn nur an seiner Stelle.

### StockInfo im Dev-Stack

`make dev-up` startet auch das StockInfo-Backend, über StockInfos eigenes
`make dev-up` (Backend und Dashboard). Gesucht wird es neben dem
Hauptcheckout, also `../StockInfo`, auch wenn du in einem Worktree unter
`.worktrees/` arbeitest; `STOCKINFO_ROOT` nennt einen anderen Ort. Antwortet
StockInfo schon unter seiner Adresse, etwa weil du dort gerade arbeitest, wird
es mitbenutzt. Die Konto-API spricht im Dev-Stack dieses lokale StockInfo
an; `STOCKINFO_API_URL` aus `.env` gilt dann nur für Starts ohne
`make dev-up`. Das lokale Dashboard läuft auf eigenem Port; `make dev-up`
gibt dessen Adresse als `STOCKINFO_DASHBOARD_URL` an die Konto-API, die
Statusseite verlinkt es (T-166). Mit `DEV_STOCKINFO=remote` gilt dafür
`STOCKINFO_DASHBOARD_URL`, ohne sie die API-Adresse.
`scripts/dev-stack.sh --address dashboard` zeigt die verwendete Adresse.

Welches StockInfo `make dev-up` verwendet, legt `DEV_STOCKINFO` in `.env`
fest (Vorlage: `.env.example`):

| `DEV_STOCKINFO` | StockInfo im Dev-Stack |
|---|---|
| `local` (Vorgabe, auch ohne Eintrag) | startet StockInfo aus `../StockInfo` oder benutzt ein laufendes mit |
| `remote` | startet kein StockInfo; die Konto-API spricht das installierte unter `STOCKINFO_API_URL` an, etwa auf Unraid |

Mit `remote` prüft `make dev-up` vorher den Endpunkt `/health` von StockInfo
und bricht ab, wenn er nicht antwortet. `make dev-down` lässt StockInfo in
diesem Modus weiterlaufen. `make hints` zeigt die Adressen der App, der
Konto-API, der StockInfo-API samt API-Doku und des StockInfo-Dashboards.

Antwortet StockInfo nach 60 Sekunden nicht, bricht `make dev-up` ab und nennt
die Befehle für StockInfos Logs und Einrichtung. Den Ablauf übernimmt
`scripts/dev-stack.sh` (`--help` zeigt die Optionen); der Teststack für
Browserprüfungen ist davon getrennt `scripts/test-stack.py`.

**Einrichtungscode:** Solange es kein Admin-Konto gibt, gibt die API bei jedem
Start einen neuen Code nach `StockPortfolio setup code:` aus. Unter
`make dev-up` liest du ihn mit `overmind connect api` (verlassen mit Ctrl-B,
dann D); `overmind echo` zeigt nur neue Ausgaben und verpasst den Code.

**Stoppen:** `make dev-down` beendet den Stack und gibt seine Ports frei. Nach einem Absturz räumt es auch Overmind- und tmux-Reste und eine
veraltete `.overmind.sock` auf. StockInfo stoppt es nur, wenn `make dev-up`
es gestartet hat; ein vorher schon laufendes bleibt stehen. Andere Prozesse,
etwa Docker, bleiben unberührt. Ein zweiter Aufruf ohne Stack endet mit 0.

**Einzeln starten:** jeweils aus dem Projekt-Root, denn `dev-ports` findet
`Procfile.dev` nur dort. Nur Vite; ohne `VITE_DEV_API_TARGET` bricht der Start
mit diesem Befehl als Hinweis ab:

```bash
VITE_DEV_API_TARGET="http://127.0.0.1:$(dev-ports --port-of api)" npm run dev --prefix frontend
```

Nur die API:

```bash
STOCKPORTFOLIO_DATA_DIR="$PWD/.local-data" \
PORT="$(dev-ports --port-of api)" \
STOCKPORTFOLIO_PUBLIC_ORIGIN="http://localhost:$(dev-ports --port-of frontend)" \
npm run dev --prefix api
```

Ohne `STOCKPORTFOLIO_DATA_DIR` legt die API lokale Konten unter `.local-data`
ab. Meldet die Anmeldeseite, dass der Kontodienst nicht erreichbar ist, läuft
die API nicht: Vite allein liefert die Seite, aber keine Anmeldung.

## Befehle

`make help` listet alle Ziele, `make hints` zeigt Links, URLs und Tipps für
den Alltag.

| Befehl | Zweck |
|---|---|
| `make dev-up` / `make dev-down` | Dev-Stack starten / stoppen |
| `make check` | Alle technischen Prüfungen: `lint`, `typecheck`, `format-check`, `test` |
| `make lint` | ESLint (Frontend, API), ruff (Python), `bash -n` und shellcheck (Bash) |
| `make typecheck` | vue-tsc (Frontend) und tsc (API) |
| `make format` / `make format-check` | Prettier (Frontend, API) und ruff format anwenden / nur prüfen |
| `make test` | Doku-Prüfung, Frontend-, API- und Python-Tests, einmalig |
| `make security` | gitleaks über die Git-History, bandit ab mittlerer Schwere |
| `make audit` | Abhängigkeiten auf bekannte Lücken: npm (Laufzeit) und Python; braucht Netz |
| `make quality` | Bericht zu Komplexität, Dateigröße und doppeltem Code (jscpd); endet bei Befunden mit 0 |
| `make docs-check` | Nutzerdoku prüfen: Links, Anker, Befehle, verbotene Begriffe |
| `make clean` | Erzeugte Dateien, `.venv` und `.tools/` entfernen; danach wieder `make setup` |
| `make build` | Docker-Image lokal bauen (linux/amd64) |
| `make push` | Geprüftes Image veröffentlichen, danach Docker-Hub-README |
| `make tag-minor MSG="…"` | Version erhöhen, lokal taggen und Changelog committen; kein Push |
| `make changelog` | `CHANGELOG.md` neu erzeugen, ohne Commit |

Vor einer Übergabe laufen `make check` und `make security`. Einzelne
Pakete lassen sich weiter über ihre npm-Skripte prüfen, etwa
`npm --prefix api run lint`. Was davon die Abnahme bricht und was nur Bericht
ist, fasst das [Qualitätsprofil](quality-profile.md#messbare-grenzen) zusammen.

`make docs-check` liest seine Dokumentliste, Pflichtdateien und verbotenen
Begriffe aus `.docs-check.conf.sh`. Es läuft auch vor jedem Commit
(`.githooks/pre-commit`, eingerichtet von `make setup`) und bricht ihn bei
Problemen ab. Fehlt der Starter oder lässt sich ProjectTools auch mit
`make setup` nicht in `.tools/` einrichten, warnt der Hook nur („Doku nicht geprüft“) und lässt den Commit durch; ein solcher Commit
gilt nicht als geprüft, `make test` bleibt die harte Grenze. Der Hook prüft genau den vorgemerkten Stand, nicht den
Arbeitsbaum: Nicht vorgemerkte Änderungen zählen nicht, und ein Link auf eine
Datei, die nicht in git liegt, ist ein Problem. Jede Umgebungsvariable, die der Code unter `api/src`,
`frontend/src`, `frontend/scripts` oder `scripts` liest, muss in der Doku
stehen; eine neue Variable also gleich hier oder im Container-Guide
beschreiben.

Manche Dateien müssen einer anderen folgen: `README.de.md` dem `README.md`,
`docker/preview/README.md` dem `docker/README.md`, die Lizenzabschnitte der
`LICENSING.md`. Diese Paare stehen in `.docs-check.conf.sh` unter `DEPENDS`
mit einer Frist in Tagen. Ändert sich die Basis nach der abhängigen Datei,
meldet `make docs-check` einen Hinweis, nach Ablauf der Frist ein Problem. Die
Vorschau hat die Frist 0 und gehört deshalb in denselben Commit wie
`docker/README.md`. Maßgeblich ist der letzte Commit, uncommittete Änderungen
zählen als „jetzt“. Ändert sich `docs/README.template.md` nach den READMEs,
erscheint nur ein Hinweis (`DEPENDS_HINT`).

`README.md` und `README.de.md` müssen gleich aufgebaut sein (`TRANSLATIONS`):
dieselben Überschriften und je Abschnitt dieselben Links, Bilder, Code,
Hinweisboxen und gleich viele Absätze. Übersetzt werden nur Texte und
Mermaid-Beschriftungen. Jede Abweichung ist ein Problem und lässt den
Pre-Commit-Hook scheitern; quittieren lässt sie sich nicht. Wer eine Fassung
ändert, zieht die andere im selben Commit nach.

Screenshots unter `docs/images/` werden mit dem UI-Code verglichen, den sie
zeigen (`SCREENSHOTS`): Hat er sich nach der Aufnahme geändert, erscheint ein
Hinweis. Verlangt eine Änderung nichts, etwa eine Meldung, die auf keinem Bild
steht, die Meldung nach dem Prüfen quittieren und `.docs-check.ack`
mitcommitten:

```bash
.tools/bin/docs-check --ack docs/images/dashboard.png
```

Die Quittung gilt bis zum nächsten Commit der Basis. Einträge mit Frist 0 und
uncommittete Basen lassen sich nicht quittieren.

Vor Änderungen an `README.md` zuerst
`make docs-check` laufen lassen: Es meldet auch Anker, auf die andere
Dokumente verlinken. Das README folgt [`README.template.md`](README.template.md).

## Projektaufbau

```text
frontend/            Vue-3-App mit Vite
  src/api/           alle ausgehenden Aufrufe: stockinfo/, account/, data/
  src/db/            IndexedDB-Altbestand und Kurs-Zwischenspeicher
  src/stores/        Anwendungszustand
  src/i18n/          deutsche und englische Texte
  scripts/           sichtbare Playwright-Prüfungen
    teststack/       gemeinsamer Rahmen: Browserstart, Ergebnis, Anmeldung
    withdrawal/      Themen von withdrawal-check.mjs, nur importiert
api/                 Konto-API (Node, SQLite)
  src/routers/       HTTP-Routen
  src/persistence/   SQLite-Zugriff
  src/stockinfo/     Weiterleitung an StockInfo mit Freigabeliste
docker/              Dockerfile, Build-, Smoke- und Browserprüfung, Docker-Hub-README
scripts/             aufrufbare Skripte: test-stack.py (Teststack), dev-stack.sh (make dev-up)
  teststack/         Hilfsmodule des Teststacks, nur importiert; Übersetzungen in locale/
    source_plugin/   Testquelle, die der Teststack in StockInfos Testinstanz lädt
  fixtures/          Testkurse und Demo-Details des Teststacks
  tests/             pytest-Tests der Teststack-Skripte
unraid/              Unraid-Anleitung
```

`frontend/package.json` ist die Versionsquelle des Projekts. Der Router nutzt
Hash-URLs (`/#/rebalancing`); Einstellungsreiter sind direkt adressierbar
(`/#/settings?tab=calc`). Der Server braucht deshalb keine Rewrite-Regeln.

Die API liefert die gebaute App aus `STOCKPORTFOLIO_PUBLIC_DIR` aus. Ohne die
Variable ist das `dist/` im Projekt-Root, wohin `npm --prefix frontend run build`
baut; das Image setzt `/app/public`. Im Betrieb muss niemand den Wert ändern.

## StockInfo-Adresse

Die Adresse steht in `STOCKINFO_API_URL` der Konto-API, in der Entwicklung in
der lokalen `.env` (Vorlage: `.env.example`). Sie ist **nicht** ins Image
eingebaut und hat keine Rückfallebene. Fehlt sie, laufen Setup und Anmeldung
weiter, und die App meldet die fehlende Adresse.

Der Browser ruft StockInfo nie direkt. Er fragt `/api/stockinfo/*` beim eigenen
Server an; `api/src/stockinfo/proxy.ts` leitet nur Pfade aus seiner
Freigabeliste weiter, nur für angemeldete Konten, ohne Cookies und mit
60 Sekunden Zeitlimit. Ein neuer StockInfo-Endpunkt braucht deshalb:

1. Aufruf, Typ und Mapper unter `frontend/src/api/stockinfo/`,
2. ein Muster in der Freigabeliste von `api/src/stockinfo/proxy.ts`,
3. einen sichtbaren Schritt in `frontend/scripts/stockinfo-proxy-check.mjs`,
   der die Route aufruft – sonst schlägt die Routenabdeckung fehl.

Jede weitergeleitete Anfrage trägt den Header `X-StockInfo-Client:
StockPortfolio`. Eine künftige StockInfo-Version legt unbekannte Assets nur noch
an, wenn dieser Header da ist; die heutige beachtet ihn nicht. Er ist kein
Geheimnis: Eine fremde Webseite kann ihn nur nicht mitschicken. Deshalb verlangt
ihn auch der eigene Server von der Oberfläche und antwortet sonst mit 403
`client_header_required`; der Client unter `frontend/src/api/stockinfo/` setzt
ihn. Eigene Aufrufe mit `curl` brauchen ihn ebenfalls.

## Teststack für Browserprüfungen

Der Teststack `scripts/test-stack.py` startet StockInfo mit temporären
Testkursen, die eigene Konto-API und Vite gemeinsam. Er berührt
keine echten Daten und verwendet immer die lokalen Testkurse, auch wenn
`make dev-up` auf `DEV_STOCKINFO=remote` steht; die Prüfskripte verlassen sich
auf sie. Das Skript startet sich selbst mit `.venv/bin/python`, ein
vorangestelltes Python ist nicht nötig.

```bash
scripts/test-stack.py --stack --run --stockinfo-root ../StockInfo
scripts/test-stack.py --stack --status
scripts/test-stack.py --stack --stop
```

Hilfe und Meldungen gestaltet das Paket `cli_theme` (CLITheme), das
`make setup` in der Version aus `requirements-dev.txt` in die `.venv` bringt;
Farben und Abstände folgen dem gewählten Theme (`clitheme use`). Ohne das
Paket laufen die Skripte ohne Farben weiter.

Der Start kehrt zurück, sobald Vite (`127.0.0.1:5185`), Konto-API
(`127.0.0.1:8090`) und StockInfo-Testserver (`127.0.0.1:8899`) bereit sind.
Die Ports stehen nur in `scripts/teststack/ports.json`; die Prüfskripte unter
`frontend/scripts/` lesen sie von dort. Sie unterscheiden sich von denen aus
`make dev-up`, deshalb laufen Dev-Stack und Teststack nebeneinander.
Er prüft Health, einen Testkurs und die Weiterleitung über Vite zur Konto-API.
Ohne weitere Option steht der Einrichtungscode im ausgegebenen API-Log.

| Option | Wirkung |
|---|---|
| `--demo-accounts` | legt einen synthetischen Admin und Benutzer an; Zugangsdaten nur in der ausgegebenen temporären Datei |
| `--demo-details` | zehn lesbare Instrumente mit echten Namen für Screenshots, Detailwerte aus `scripts/fixtures/demo-details.json` |
| `--port PORT` | ändert nur den StockInfo-Testport; Status und Stop lesen den registrierten Port |

Mit `--demo-details` behält **Aktualisieren** die Demo-Detailwerte: Die
eigene Testquelle liefert sie bei jedem Kursabruf aus der Datei. Ohne die Option
liefert der Testserver Randfälle: Kryptopaar, OTC-Anleihe, mehrdeutiges Symbol
und Listing ohne ISIN. Dazu kommt „T177 Langreihe Welt“ (`LONG.DE`) mit 25
Jahren Monatskursen für die Entnahme-Simulation; ein Monat fehlt darin
absichtlich. Es liegt in keinem Testdepot.

### StockInfo im Teststack

StockInfo startet über den Weg, den sein REST-Core-Vertrag Konsumenten
zusagt (dort der Abschnitt „Testinstanz für Konsumenten“). Der Teststack
importiert nichts von StockInfo:

| Baustein | Ort |
|---|---|
| Testkurse, Tagesreihen, Devisen | `assets.yaml` für StockInfos Dateiquelle `yaml-file`, erzeugt von `scripts/teststack/stockinfo_data.py` |
| DUAL an zwei Börsen, Detailwerte | eigene Testquelle `scripts/teststack/source_plugin/stockportfolio_test.py`, nur gegen StockInfos Plugin-API geschrieben |
| Quellen je Rolle | `sources.yaml` mit allen fünf Rollen und ohne `plugins.packages`, also ohne Netz |
| Papiere | nach dem Start über `POST /instruments/intake`; die manuelle Fondsgröße über `PATCH /instruments/by-id/{listing_id}/details` |
| Fehlerszenarien | Proxy `scripts/teststack/fault_proxy.py` auf dem StockInfo-Testport vor der Testinstanz |

Die Testinstanz selbst hört auf einem freien Port; erreichbar ist sie nur über
den Proxy. `POST /__test/scenario` mit `{"mode": "…"}` wählt dort ein
Szenario, `{"mode": "normal"}` stellt den Ausgangszustand her. Mit
`unknown-host` spricht der Proxy StockInfo unter einem fremden Namen an, und
StockInfo lehnt selbst mit `host_not_allowed` ab.

Stop entfernt Testkonten und temporäre Datenbanken. `.env`, `.local-data`,
Makefiles und StockInfo-Dateien bleiben unverändert. Ein Portkonflikt bricht
den Start ab; fremde Prozesse werden nicht beendet, `dev-ports --status
--port <port>` zeigt, wer den Port belegt. Liegt StockInfo nicht neben diesem
Repository, braucht `--stockinfo-root` einen absoluten Pfad.

Das Verhalten der Teststack-Skripte prüfen pytest-Tests unter
`scripts/tests/`: Zustandsdatei, belegte Ports, nur eigene Prozesse und
Testdaten beenden oder entfernen, unlesbare Zustandsdatei, nur http(s) in
`request()`. Sie laufen in `make test`, ohne Netz und ohne StockInfo, API oder
Vite; einzeln mit `.venv/bin/python -m pytest scripts/tests`.

StockInfos Testinstanz läuft mit `../StockInfo/.venv`. Diese `.venv` braucht
dieselbe Mindestversion wie die eigene, weil dort die eigene Testquelle läuft.
Der Stackstart weist eine ältere ab und nennt `make setup` in StockInfo. Nur
den StockInfo-Testserver samt Fehler-Proxy ohne Stack startest du so:

```bash
scripts/test-stack.py --run --stockinfo-root ../StockInfo
```

## Browserprüfungen

Browserprüfungen laufen sichtbar gegen den Teststack, nie gegen echte Daten.
Die Skripte liegen unter `frontend/scripts/`; der genaue Aufruf steht jeweils
im Kopfkommentar. Prüfskripte enden mit Exit-Code 1 bei Abweichung.

Browserstart, Fensterlage, Ergebnisliste und Exit-Code liegen gemeinsam in
`frontend/scripts/teststack/check.mjs`. Ein Skript ruft `prepareCheck(…)` auf
und führt seine Schritte in `run(…)` aus; ein mit `check(…)` ausgeführter
Schritt hält bei einem Fehler die übrigen nicht auf. Anmelden, Beispiel-Depot
und Backup stehen in `session.mjs` daneben. Die Themen von `check:withdrawal`
liegen je Datei unter `frontend/scripts/withdrawal/`.

| npm-Skript | Prüft |
|---|---|
| `smoke:live-sync` | Live-Abgleich zwischen zwei Browsern desselben Kontos (braucht `--demo-accounts`) |
| `check:notice-texts` | Hinweistexte auf Methodenseite und Rebalancing, Handelstabelle mit Bandkursen, Name des ✕ an Meldungen, DE und EN |
| `check:demo-data` | lesbare Demodaten aus `--demo-details`, dazu das Kursdiagramm einer Position: vier Zeiträume und Tooltip |
| `check:stockinfo-proxy` | Weiterleitung an StockInfo: jede freigegebene Route, 401 ohne Sitzung, 404 außerhalb der Liste, 403 für den Link einer fremden Seite (T-235); bei einem Ausfall die stehende Meldung, die mit der Rückkehr verschwindet; bei einem Hostnamen, den StockInfo nicht kennt, der Hinweis auf `ALLOWED_HOSTS` in DE und EN (T-228) |
| `check:setup-dialog` | Info-Fenster am Einrichtungscode (braucht einen frischen Stack ohne `--demo-accounts`) |
| `check:reference-index` | Referenzindex: Abweisung, Umrechnung aus USD mit Hinweis bei fehlenden Wechselkursen, Speichern, normierte Linie je Zeitraum, Entfernen; „Echt“ gesperrt und mit mehreren Tageswerten; Rückblick eines Depots mit USD-Papieren (braucht `--demo-accounts`, ohne `--demo-details`) |
| `check:withdrawal` | Seite „Entnahme“: fehlende Lebensdaten, Lebensdaten speichern (auch in einem zweiten Browser), Basisbetrag überschreiben und wiederherstellen, Renditebasis mit Datenbasis und Banddiagrammen, Inflationsanpassung über den Text, Vergleich mit Dynamic Spending samt geänderten und wiederhergestellten Grenzen, Ziel Depoterhalt mit Linie im Diagramm, mögliche Entnahmequote samt Übernahme, Endalter und Schieberegler, einzelner Verlauf mit gekennzeichneter Untergrenze, nachgerechnetem Tooltip je Jahr und Schwankung, Flächen, Achsen und Erklärungen der Diagramme, Durchläufe neu auslosen, gleiche Börsenjahre bei geändertem Zuschlag und geänderter Inflation, Hauptaussage im Ergebnis, Eingabe während des Nachladens und Änderung aus einem zweiten Reiter, Karten und Fenstergruppen ein- und ausklappen, Betrag des laufenden Jahres mit Entnahmeplan (Startbetrag je Startjahr, Jahre ohne Depotwert, Schätzung erst nach Übernahme, Inflation je Jahr, eigene Werte und Übernahme in die Simulation), Prognose des Plans bis zur Lebenserwartung mit Diagrammen und Tabelle, Anpassung an die Schwankung des Depots samt Schalter, bevorzugte Strategie, Info-Link je Strategie samt Abweisung, zu kurze Kurshistorie samt Toast, Index als Renditebasis mit Dividendenzuschlag, Umrechnung mit früheren Wechselkursen, auch abgeschaltet, und Rückfall auf das Wertpapier, Hinweis bei fehlendem Kurs oder Wechselkurs samt Plan ohne Startbetrag, Mobilansicht ohne waagrechtes Scrollen (braucht `--demo-accounts`, ohne `--demo-details`) |
| `check:own-password` | eigener Kennwortwechsel des Admins: falsches bisheriges Passwort, abweichende Wiederholung (DE und EN), Wechsel; normale Konten ohne eigenen Wechsel; Admin-Konten anlegen und zurücksetzen nur mit dem eigenen Passwort (T-236; braucht `--demo-accounts`; ändert beide Passwörter in der Zugangsdatei) |
| `check:page-protection` | Schutzregeln des Servers: Hauptseiten, Einstellungs-Reiter und Lizenzseite ohne gesperrte Inhalte, eingefügtes Skript und Einbetten von einem anderen Port gesperrt (T-232; nur gegen den Container, Aufruf über `docker/browser-check.sh`, weil Vite die Regeln nicht setzt) |
| `check:license-source` | „About“ nennt in DE und EN die AGPL 3.0 und führt zur Lizenzseite; alles dort Verlinkte ohne Anmeldung abrufbar, Quellarchiv in der laufenden Version (T-233; nur gegen den Container, Aufruf über `docker/browser-check.sh`, weil erst der Build diese Dateien erzeugt) |
| `check:confirm-dialogs` | Rückfragen vor dem Löschen und Überschreiben: Titel, Verb am Knopf, Rot nur bei Verlust, Fokus auf „Abbrechen“, Abbruch mit Escape und Enter, Wirkung nach dem Bestätigen, Löschen eines Depots mit eigener Freigabeliste ohne Fehler (T-226); einzelner Link ohne Rückfrage, Hinweis bei einer Linkadresse ohne http oder https (T-197; braucht `--demo-accounts`) |
| `check:mobile-details` | Statusleiste bei 390 und 320 px einzeilig mit gekürztem Depotnamen, im Ausfall alle Angaben ganz; Hinweise am Fragezeichen ganz im Bild, Antippen zeigt die Erklärung statt die verlinkte Seite zu öffnen; Einstellungs-Reiter bei 1440, 900 und 800 px: jeder Druck auf Pfeiltasten, Pos1 und Ende wechselt Reiter und Fokus, Tastaturrahmen ganz im Bild (braucht `--demo-accounts`) |
| `check:performance-import` | Import der Depotentwicklung aus Portfolio Performance: fremde und unlesbare Datei abgewiesen, Vorschau mit Zeitraum, Tagen, Währung und Warnung bei Abweichung, eigener Tag bleibt, zweiter Import ohne doppelte Tage, Wirkung in Wertverlauf, Entnahmeplan und Backup, Englisch am Telefon (braucht `--demo-accounts`, ohne `--demo-details`) |
| `check:topbar` | Kopfzeile: von 390 bis 1440 px überdeckt sich nichts (Admin und normales Konto, DE und EN), Konto und „Aktualisieren“ zeigen nur ihr Symbol, mittig im Knopf und mit Tooltip und zugänglichem Namen, deren Kontrast in jedem Theme, Kontomenü mit langem Kontonamen und Abmelden, Meldungen lassen die Knöpfe frei, „Kurse fehlen“ nennt einen gemeinsamen Grund einmal, „Entnahme“ steht vor „Assets“, die Assets-Seite verlinkt StockInfo, und alle Seiten des Hauptmenüs beginnen ohne Seitentitel im selben Abstand zur Kopfzeile (braucht `--demo-accounts`, ohne `--demo-details`) |
| `check:rebalancing-switch` | Schalter „Rebalancing“ je Position (T-163, T-164): im Dialog bei Cash ohne Zutun aus, bei einer Anleihe an, Schalter links vom Text, Hilfstext je Stellung (T-167); Rebalancing aus zeigt ↔ und neutrales Delta in Tabelle, Gruppenkopf, Depotgruppe, Rebalancing-Plan und Karte bei 390 px, auch weit außerhalb des Bandes; Schalter bei Cash an und wieder aus, bei einer Anleihe aus und wieder an, deren Delta in der Bewertung dann ungefärbt ist und deren Bandkurse im Plan ohne Rot stehen; Legende am Status-Fragezeichen; Zahlen mit Komma beim Hinzufügen und Bearbeiten einer Position und unter _Einstellungen → Berechnung_ (T-221) (braucht `--demo-accounts --demo-details`) |
| `check:status-labels` | eigene Wörter im Statusbadge: Beispiele im Reiter „Meldungen“, Wort und Symbol in Tabelle und Karten, ohne Rebalancing ↔ ohne Wort, gleich breite Pillen unter dem Gruppenkopf, ohne waagrechtes Scrollen, breite Wörter (NACHKAUFEN, zehn chinesische Zeichen, zehn W) werden abgewiesen, angenommene stehen ungekürzt, keine Gruppentabelle breiter als sichtbar, einzeilige Statusleiste bei 390 und 320 px, auch mit langem Depotnamen (braucht `--demo-accounts --demo-details`) |

`check:demo-data` und `check:stockinfo-proxy` erreichen StockInfo unter
`STOCKINFO_URL` (Vorgabe `http://127.0.0.1:8899`, der Test-StockInfo des
Teststacks). `check:stockinfo-proxy` öffnet StockPortfolio unter
`STOCKPORTFOLIO_ORIGIN` (Vorgabe `http://127.0.0.1:5185`, der Vite-Server des
Teststacks). Beide Vorgaben kommen aus `scripts/teststack/ports.json`.

Beispiel:

```bash
npm --prefix frontend run smoke:live-sync -- <testverzeichnis>/demo-accounts.json
```

Der Live-Abgleich öffnet zwei Fenster eines Kontos nebeneinander und ein drittes
des zweiten Kontos. Er prüft Änderungen ohne Neuladen, Kursaktualisierung,
Backup-Wiederherstellung, Wiederverbindung, den 15-Sekunden-Keep-Alive über
den Vite-Proxy, Konflikte und Abmeldung. Die Fenster bleiben bis Enter offen.
Google Chrome muss installiert sein; `CHROME_PATH` überschreibt den Pfad.

## Anleitungsbilder

Die Bilder unter `docs/images/` nimmt das ProjectTools-Werkzeug `screenshots`
auf, nicht ein eigenes Skript. Was auf die Bilder kommt, beschreibt
`.screenshots.conf.json` im Projekt-Root: Adresse des Teststacks, Fenstergröße
1440 × 1000, englische Oberfläche, Theme MangoLila, Anmeldung und die Schritte
je Aufnahme. Ein neues Bild kommt als weitere Aufnahme in diese Datei. Ein
Beispiel des Formats gibt `.tools/bin/screenshots --example` aus; vollständig
beschreibt es die Anleitung screenshots.md unter docs/tools im
ProjectTools-Repository.

Die Aufnahme braucht einen frischen Teststack mit `--demo-accounts`, denn sie
lädt das Beispiel-Depot in ein leeres Konto:

```bash
scripts/test-stack.py --stack --run --demo-accounts --stockinfo-root ../StockInfo
.tools/bin/screenshots --doctor --credentials <testverzeichnis>/demo-accounts.json
.tools/bin/screenshots --run --credentials <testverzeichnis>/demo-accounts.json
scripts/test-stack.py --stack --stop
```

`--doctor` prüft Config, Chrome, Fensterlage und Adresse, ohne aufzunehmen.
`--run` meldet sich als synthetischer Admin an und speichert `login.png`,
`dashboard.png`, `drilldown.png`, `rebalancing.png`,
`settings-calculation.png` und `user-admin.png`. Verlangt die App dabei einen
Passwortwechsel, schreibt das Werkzeug das neue Passwort in die Zugangsdatei
zurück. Die Bilder kommen nur nach `docs/images/`, wenn alle sechs gelingen;
sonst bleibt der Ordner unverändert, und die Meldung nennt Aufnahme und
Schritt. Chrome läuft dabei sichtbar auf dem Hauptmonitor, links 100 px frei.

## Sprache und Texte

Alle sichtbaren Texte stehen im Katalog unter `frontend/src/i18n/`. Eine
ESLint-Regel macht fest eingetragenen Text im Template zum Fehler, und die
Typprüfung meldet jeden Schlüssel, der in einer Sprache fehlt.

**StockInfo-Fehler** kommen als Kennung mit Werten (`{code, params}`), bei
503 während einer Migration oder eines Starts als Kennung in `detail`. Den
Satz bildet StockPortfolio selbst aus `errors.reason` im Katalog; eine
unbekannte Kennung erscheint in einem allgemeinen Satz, ein Satz im alten
Format unverändert. Welche Kennungen es mit welchen Werten gibt, steht im
StockInfo-Repository: im REST-Vertrag (rest-core-contract.md unter docs) und im
Katalog `errors.reason` der StockInfo-Oberfläche. StockPortfolios Katalog
führt alle diese Kennungen, auch die von Wegen, die StockPortfolio heute nicht
aufruft; ein neuer Weg zeigt so gleich einen eigenen Satz. Eine neue Kennung
bekommt in beiden Sprachen einen Satz und einen Eintrag in
`frontend/tests/api/errorReasons.spec.ts`.

## Docker-Image bauen und veröffentlichen

Bauen und Veröffentlichen sind getrennte Schritte. Erst den gebauten Container
prüfen, dann `make push`.

```bash
make build                    # linux/amd64 bauen und laden, kein Push
make docker-samples           # Beispielbefehle zum Testen zeigen
make push                     # genau dieses Image veröffentlichen, danach README
make build PLATFORM=arm       # optional: lokaler ARM-Build
```

`make push` verwendet die unveränderliche Image-ID des lokalen Builds, auch
für `latest`. Gescheiterte Builds hinterlassen keine wiederverwendbare
Markierung. Der Build merkt sich den Release-Tag samt Tag-Objekt; vor dem Push
prüft `make push`, dass genau dieses Objekt auf `origin` liegt, damit die
Registry keine Version zeigt, die es im Repository so nicht gibt. Ein nur
lokal getaggtes Release bricht mit dem Hinweis auf
`git push --follow-tags origin master` ab. Wurde der Tag nach dem Build
umgesetzt oder liegt er auf `origin` anders, heißt der Hinweis `make build`. `TARGET=dockerhub` ist Standard; GHCR und ECR sind optional.
Voraussetzungen: Bash 5, BashLib und CLITheme (beide über `make setup`),
Docker mit buildx, ein Git-Tag und ein
sauberer Arbeitsbaum. `STRICT=2` erlaubt Commits nach dem Tag, `STRICT=1`
verlangt den getaggten Commit.

**Prüfskripte:**

- `./docker/smoke-test.sh` prüft das Image mit Wegwerf-Containern: Setup und
  Anmeldung, Rechte auf `/data`, Daten älterer Images, Netzfreigaben ohne
  `chown` und die Weiterleitung an StockInfo über einen Docker-internen Namen.
  Es entfernt alles, was es angelegt hat.
- `./docker/browser-check.sh` startet zwei Wegwerf-Container gegen den
  laufenden Teststack (ohne `--demo-details`): einer erreicht StockInfo über
  `host.docker.internal`, der andere bekommt eine nicht auflösbare Adresse.
  Beide führen `check:stockinfo-proxy`, `check:page-protection` und
  `check:license-source` aus.

**Docker-Hub-Beschreibung:** Nach erfolgreichem Push überträgt der
ProjectTools-Befehl `dockerhub-readme` aus `.tools/` `docker/README.md` nach
Docker Hub. Nur diese Datei
bearbeiten. Relative Links werden zu absoluten GitHub-Links; die konvertierte
Fassung darf höchstens 25.000 UTF-8-Bytes groß sein. Vorschau ohne Upload:

```bash
.tools/bin/dockerhub-readme --readme docker/README.md --preview --ref master
```

`DOCKER_README_REF` muss einen bereits veröffentlichten Stand nennen
(Standard `master`). Das Token liest der Helfer aus `DOCKER_PW_FILE` oder
`${DOCKER_CONFIG:-$HOME/.docker}/dockerhub.sec`; es braucht die Rechte
**Read, Write, Delete**. Scheitert nur der README-Upload, lässt er sich ohne
neuen Build wiederholen:

```bash
.tools/bin/dockerhub-readme \
  --readme docker/README.md --publish --ref master --repository mangolila/stockportfolio
```

## Lizenz und Quellcode im Build

**Jeder Produktionsbuild legt den Quellcode genau dieser Version bei.** Er
packt `stockportfolio-source.tgz` aus denselben Dateien, aus denen er baut, und
legt die Lizenztexte daneben (`frontend/scripts/licenseAssets.ts`). Die Seite
`legal.html` verlinkt alles und ist ohne Anmeldung erreichbar. Der Dev-Server
zeigt die Seite, die Dateien dahinter gibt es erst nach einem Build.

- **Neue Quelldatei außerhalb der Ordner im Archiv:** in `sourceFiles` in
  `frontend/package.json` eintragen. Lass danach das entpackte Archiv nach
  [SOURCE.md](../SOURCE.md) bauen.
- **Neue Abhängigkeit, Schrift oder Grafik:** prüfen, ob ihre Lizenz zur AGPL
  3.0 passt, und sie in
  [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md) nennen.
  `frontend/tests/licenseAssets.spec.ts` verlangt das für jedes Paket, das App
  oder Konto-API zur Laufzeit brauchen.
- **Lizenztexte der gebündelten Pakete** schreibt der Build in
  `BUNDLED_LICENSES.md`.

Die Lizenz selbst beschreibt der
[Lizenzabschnitt des README](../README.de.md#lizenz).

## Release und Changelog

`make tag-major`, `make tag-minor` und `make tag-patch` (jeweils mit
`MSG="Zusammenfassung"`) heben die Version in `frontend/package.json`,
committen und taggen sie lokal, erzeugen [CHANGELOG.md](../CHANGELOG.md) und
committen ihn. Nichts wird gepusht; veröffentlicht wird danach mit
`git push --follow-tags`. `make help` zeigt neben jedem Ziel die Version davor
und danach. Ein normaler Image-Build erhöht die Version nicht.

Den Ablauf übernimmt `tag-version` aus ProjectTools: Es bricht vor dem Bump
ab, wenn nicht `master` ausgecheckt ist. Der
Changelog-Generator `changelog` liest Release-Tags der First-Parent-Historie,
gruppiert Conventional Commits und lässt Ticket-, Aktivitäts-, Merge- und
Versions-Commits weg. Ungetaggte Änderungen erscheinen nicht.
`make changelog` erzeugt die Datei ohne Commit.

Scheitert der Changelog-Schritt nach dem Tag, existiert das Release bereits.
Ursache beheben und ohne neue Version wiederholen:

```bash
.tools/bin/changelog --commit
```
