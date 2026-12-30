<div align="center">

<img src="frontend/public/stockportfolio-icon.png" alt="StockPortfolio-Symbol" width="96" height="96">

# StockPortfolio

**Selbst gehostete Depotverwaltung mit Rebalancing nach Toleranzbändern.**

[English](README.md) · Deutsch

[![Version](https://img.shields.io/github/package-json/v/MikeMitterer/stockportfolio?filename=frontend%2Fpackage.json)](CHANGELOG.md)
[![Docker Hub](https://img.shields.io/docker/v/mangolila/stockportfolio?label=docker&sort=semver)](https://hub.docker.com/r/mangolila/stockportfolio)
[![License: AGPL 3.0](https://img.shields.io/badge/license-AGPL%203.0-blue.svg)](LICENSE)

[Funktionen](#funktionen) · [StockInfo](#schwester-app-stockinfo) · [Schnellstart](#schnellstart) · [Konfiguration](#konfiguration) · [Benutzerhandbuch](docs/user-guide.md) · [Docker-Anleitung](docker/README.md)

</div>

StockPortfolio ersetzt die Rebalancing-Tabelle. Du legst Zielanteile und
Toleranzbänder fest; die App bewertet deine Bestände mit aktuellen Kursen und
zeigt, welche Positionen ihr Band verlassen haben und wie viele Stück du kaufen
oder verkaufen musst, um wieder auf Ziel zu kommen.

Sie richtet sich an Privatanleger, die zu Hause einen eigenen Server betreiben.

Die Kurse kommen von der Schwester-App
[StockInfo](https://github.com/MikeMitterer/stockinfo), die du selbst betreibst.

![StockPortfolio-Dashboard](docs/images/dashboard.png)

_Das Dashboard: oben die Depotgruppen, darunter die Positionen. Jede Zeile
zeigt Bestand, Ziel- und Ist-Anteil und die nötige Änderung in Stück. Pfeile
markieren Positionen unter (↓) oder über (↑) ihrem Band. Der Screenshot zeigt
das eingebaute Beispiel-Depot mit Testkursen._

> [!WARNING]
> Stelle StockPortfolio und StockInfo nicht ins Internet. Betreibe beide nur im
> Heimnetz und greife von außen über ein VPN zu, zum Beispiel WireGuard oder
> Tailscale.

## Funktionen

- **[Dashboard und Depotgruppen](#dashboard-und-depotgruppen)** – Positionen in sechs Gruppen mit Ziel- und Ist-Anteil, Bandstatus und nötiger Änderung in Stück.
- **Toleranzbänder und Termine** – Rebalancing, wenn eine Position ihr Band verlässt, zu festen Terminen oder beides.
- **[Rebalancing-Simulation](#rebalancing-simulation)** – Geschäfte durchspielen und Kosten, resultierende Anteile und die Finanzierung des Plans sehen. Gebucht wird nichts.
- **[Positionsdetails und Kursverlauf](#positionsdetails-und-kursverlauf)** – Kurschart von einem Monat bis „Max“, Bewertung und Fondsdaten wie TER und Volatilität.
- **[Sicherheitspuffer und Investitionsreserve](#berechnung-sicherheitspuffer-und-investitionsreserve)** – ein Barpolster behalten und sehen, wie viel frei investierbar ist.
- **Mehrere Depots** – jedes mit eigener Basiswährung, eigenen Beständen, eigener Instrumentauswahl und eigenen Einstellungen.
- **Währungsumrechnung** – Fremdwährungskurse werden mit Wechselkursen aus StockInfo umgerechnet; veraltete Kurse werden markiert, fehlende schließen die Position aus.
- **Wertverlauf** – täglich aufgezeichnete Depotwerte, ein Rückblick auf die heutigen Bestände zu früheren Kursen und auf Wunsch ein Referenzindex, etwa ein ETF auf den FTSE All-World, als Vergleichslinie. Frühere Tageswerte lassen sich aus Portfolio Performance importieren.
- **Entnahmeplanung** – wie lange eine regelmäßige Entnahme bis zur Lebenserwartung im 90. Perzentil reicht: x%-Strategie mit oder ohne Inflationsanpassung und Vanguard Dynamic Spending im Vergleich, vielfach durchgerechnet über die echte Kurshistorie eines Index aus StockInfo oder, wenn es keinen gibt, eines gewählten Wertpapiers. Ein Entnahmeplan nennt den möglichen Betrag für das laufende Jahr und zeigt eine Prognose für die Jahre danach.
- **[Konten und Benutzerverwaltung](#konten-und-benutzerverwaltung)** – jedes Konto hat eigene Depots auf deinem Server.
- **Live-Abgleich** – offene Browser desselben Kontos aktualisieren sich gegenseitig, ohne neu zu laden.
- **Backup und Wiederherstellung** – JSON-Export je Depot; beim Einspielen zeigt die App den Inhalt und fragt vor dem Überschreiben nach.
- **Deutsch und Englisch, helle und dunkle Themes, Leseansicht für Mobilgeräte.**

## Die wichtigsten Funktionen

### Dashboard und Depotgruppen

Im Dashboard arbeitest du täglich. Die Positionen sind in ETFs, Aktien,
Anleihen, Edelmetalle, Geldmarkt und Cash gruppiert. Zu jeder Position siehst
du Bestand, Ziel- und Ist-Anteil, ob sie ihr Band verlassen hat und wie viele
Stück sie zurückbringen würden. Bei Cash und Geldmarkt ist das Rebalancing
ohne Zutun aus: Sie dürfen vom Ziel abweichen und zeigen ein neutrales ↔ statt
↓ oder ↑. Der Schalter „Rebalancing“ im Positionsdialog ändert das je Position.

Bestände und Ziele lassen sich direkt in der Tabelle bearbeiten.

Bänder beziehen sich auf das Ziel: Bei 10 % Ziel und 6 % unterem Band löst die
Position bei 9,4 % aus.

### Rebalancing-Simulation

![Rebalancing-Simulation](docs/images/rebalancing.png)

Unter _Rebalancing_ übernimmst du vorgeschlagene Geschäfte oder gibst eigene
Stückzahlen und Probe-Zielanteile ein. Der Plan zeigt die Kosten, die
resultierenden Anteile und Bänder und ob das Geld reicht. Unter jedem Kurs
stehen die Bandkurse: der Kurs, bei dem der Anteil das untere oder obere Band
erreichen würde, wenn alle anderen Kurse gleich blieben. Reicht es nicht,
schlägt _Decken aus_ liquide Positionen zum Verkauf vor.

> [!NOTE]
> Rebalancing ist eine Simulation. Die App führt keine Orders aus und prüft
> nicht, ob ein Geschäft für dich geeignet ist.
>
> Gib die Orders bei deiner Bank auf und trage danach die Bestände im Dashboard
> nach.

### Positionsdetails und Kursverlauf

![Geöffnete Position mit Kursverlauf](docs/images/drilldown.png)

Öffne eine Position, um ihren Kursverlauf zu sehen, von einem Monat bis „Max“,
mit Kurs und prozentualer Veränderung auf zwei Achsen.

Der Reiter _Bewertung_ zeigt Marktwert, Ziel und Bänder; _Informationen_ listet
die Daten, die StockInfo für das Instrument liefert, etwa TER, Fondsgröße,
Anbieter und Volatilität.

### Berechnung, Sicherheitspuffer und Investitionsreserve

![Einstellungen → Berechnung](docs/images/settings-calculation.png)

Unter _Einstellungen → Berechnung_ wählst du, wann rebalanciert wird: nach
Bändern, nach einem festen Termin in Monaten oder beides.

Dort legst du auch das Mindest-Handelsvolumen und den Sicherheitspuffer fest.

Der Sicherheitspuffer ist Geld, das du nie investieren willst.

Die Investitionsreserve zeigt, was übrig bleibt: Geldmarkt und Cash minus
Puffer. Sie dient nur der Information und löst keine Investition aus.

### Konten und Benutzerverwaltung

![Benutzerverwaltung](docs/images/user-admin.png)

Konten, Sitzungen und Depots liegen in einer SQLite-Datenbank auf deinem
Server, nicht im Browser.

Du kannst dich von jedem Browser und Gerät aus anmelden und findest dieselben
Depots.

Admins legen Konten unter **Benutzerverwaltung** an und verwalten sie, können
aber die Depots anderer Konten nicht öffnen. Dort ändern Admins auch ihr
eigenes Passwort, mit dem bisherigen. Andere Konten ändern ihr Passwort nicht
selbst: Ein Admin setzt es zurück, und die Person legt bei der nächsten
Anmeldung ein neues fest.

## Schwester-App StockInfo

StockInfo ist ein eigener Dienst, der Marktdaten sammelt. StockPortfolio läuft
nicht ohne ihn: Jeder Kurs, jeder Wechselkurs, jede Fondskennzahl und jeder
Kursverlauf kommt von deiner StockInfo-Instanz.

StockInfo funktioniert auch allein, etwa für Skripte oder Tabellenkalkulationen.

```mermaid
flowchart LR
    Browser -- "App, /api/*" --> SP["StockPortfolio<br/>(Vue-App + Konto-API)"]
    SP -- "Konten, Depots" --> DB[("SQLite<br/>/data")]
    SP -- "Kurse, Wechselkurse,<br/>Fondsdaten, Verlauf" --> SI["StockInfo<br/>(deine Instanz)"]
    SI --> SRC["Marktdatenquellen"]
```

Der Browser spricht nur mit StockPortfolio. Der Server leitet zulässige
StockInfo-Anfragen angemeldeter Benutzer weiter, ohne Cookies. StockInfo
erfährt nichts über deine Bestände.

| | StockInfo | StockPortfolio |
|---|---|---|
| Zweck | Kurse, Kursverlauf, Fondskennzahlen | Depots, Bewertung, Rebalancing |
| Läuft allein | Ja | Nein – braucht StockInfo |
| Repository | [MikeMitterer/stockinfo](https://github.com/MikeMitterer/stockinfo) | [MikeMitterer/stockportfolio](https://github.com/MikeMitterer/stockportfolio) |
| Docker-Image | [`mangolila/stockinfo`](https://hub.docker.com/r/mangolila/stockinfo) | [`mangolila/stockportfolio`](https://hub.docker.com/r/mangolila/stockportfolio) |

## Schnellstart

Du brauchst eine laufende StockInfo-Instanz, die der Container erreicht.

```bash
docker run -d --name stockportfolio \
    -p 8080:8080 \
    --mount type=volume,source=stockportfolio-data,target=/data \
    -e STOCKINFO_API_URL=https://stockinfo.example.com \
    --restart unless-stopped \
    mangolila/stockportfolio:latest
```

1. Den einmaligen Einrichtungscode auslesen: `docker logs stockportfolio`.
2. <http://localhost:8080> öffnen und das erste Admin-Konto anlegen.
3. Positionen hinzufügen oder zum Umsehen das Beispiel-Depot laden.

`STOCKINFO_API_URL` muss **vom Container aus** erreichbar sein; `localhost`
bezeichnet den Container selbst.

Enthält die Adresse eine Domain wie im Beispiel, trag diesen Namen in StockInfo
unter `ALLOWED_HOSTS` ein. Sonst lehnt StockInfo jede Anfrage ab, und die Kurse
bleiben leer. IP-Adressen und Namen wie `tower` brauchen keinen Eintrag; siehe
[Hostnames](https://github.com/MikeMitterer/stockinfo/blob/master/docker/README.md#hostnames) (englisch).

Die [Docker-Anleitung](docker/README.md) (englisch) behandelt außerdem Docker
Compose, Daten und Backups, Updates, Reverse Proxys und Fehlersuche.

Für Unraid siehe die [Unraid-Anleitung](unraid/README.md) (englisch).

## Konfiguration

| Einstellung | Standard | Bedeutung |
|---|---|---|
| `STOCKINFO_API_URL` | keiner (Pflicht) | Adresse deiner StockInfo-Instanz, vom Container aus erreichbar. Ohne sie funktioniert die Anmeldung, die Kurse bleiben aber leer. |
| `STOCKINFO_DASHBOARD_URL` | `STOCKINFO_API_URL` | Adresse des StockInfo-Dashboards, wie der Browser sie öffnet; die Statusseite verlinkt sie. Nur nötig, wenn sie von `STOCKINFO_API_URL` abweicht. |
| Volume `/data` | – | Konten, Sitzungen, Depots und Tageswerte. Beim Aktualisieren des Containers behalten. |
| Port `8080/tcp` | `8080` | Weboberfläche; auf einen beliebigen Host-Port abbilden. |
| `STOCKPORTFOLIO_PUBLIC_ORIGIN` | – | Genaue Adresse in der Adresszeile des Browsers, wenn ein Reverse Proxy StockPortfolio ausliefert (etwa über HTTPS): Schema, Host und Port, z. B. `https://portfolio.example.com`. Einrichtung und Anmeldung prüfen sie. |
| `STOCKPORTFOLIO_SECURE_COOKIES` | `false` | Auf `true` setzen, wenn der Browser HTTPS verwendet. |
| `STOCKPORTFOLIO_SESSION_IDLE_DAYS` | `7` | Tage ohne Nutzung, bis du dich neu anmelden musst. Jede Nutzung startet die Frist neu. Ganze Tage von 1 bis 365. |

Alle Einstellungen, Hinweise zu Reverse Proxys und die Statusseite beschreibt
die [Docker-Anleitung](docker/README.md#configuration).

## Entwicklung

Einrichtung, Befehle, der Teststack und der Release-Ablauf stehen in der
[Entwicklerdoku](docs/development.md).

## Weitere Dokumentation

- [Benutzerhandbuch](docs/user-guide.md) – wie die App rechnet und wie du jede Seite benutzt
- [Docker-Anleitung](docker/README.md) – Container einrichten, Konfiguration, Backups und Updates (englisch)
- [Unraid-Anleitung](unraid/README.md) – Installation über Unraid Apps (englisch)
- [Changelog](CHANGELOG.md) – Änderungen je Release

## Support

StockPortfolio ist für den Eigengebrauch des Autors entstanden und wird
kostenlos geteilt.

[Issues](https://github.com/MikeMitterer/stockportfolio/issues) und Pull
Requests werden gelesen, ohne Zusage auf Antwort, Fehlerbehebung oder neue
Funktion. Code von anderen braucht vorher eine
[schriftliche Vereinbarung](LICENSING.md#contributions).

## Lizenz

Copyright © 2026 Michael Mitterer. **MangoLila GmbH** ist Anbieterin und
Lizenzgeberin.

StockPortfolio steht unter der **[GNU AGPL 3.0](LICENSE)**, nur Version 3. Sie
erlaubt private und gewerbliche Nutzung, Änderungen, Weitergabe, Verkauf und
Hosting ohne kostenpflichtige Lizenz. Wer StockPortfolio unverändert auf dem
eigenen Server betreibt, hat keine Pflichten.

Wer StockPortfolio oder eine geänderte Fassung weitergibt, muss die Urheber- und
Lizenzhinweise erhalten, Änderungen kennzeichnen und den zugehörigen
Quellcode unter derselben Lizenz bereitstellen. Nutzen andere eine geänderte
Fassung über ein Netz, muss ihnen auch deren Quellcode angeboten werden.

Eine kommerzielle Lizenz ohne diese Pflichten gibt es auf Anfrage.

Die Gewährleistungs- und Haftungsausschlüsse der Abschnitte 15 und 16 der
Lizenz gelten auch gegenüber Verbrauchern, soweit das Gesetz es zulässt.
Zwingende Rechte bleiben unberührt, darunter die Haftung für Vorsatz, grobe
Fahrlässigkeit, Personenschäden und nach dem Produkthaftungsgesetz. Eine
zusätzliche Garantie wird nicht übernommen.

Die Versionen 0.4.0 bis 0.13.0 stehen weiter unter der
[EUPL 1.2](LICENSING.md#earlier-versions). Komponenten Dritter behalten ihre
eigenen Lizenzen.

Kontakt: **office@MangoLila.at**.

Details: [LICENSE](LICENSE) · [Anbieter- und
Verbrauchererklärung](LICENSING.md) · [Hinweise zu
Fremdkomponenten](THIRD_PARTY_NOTICES.md) · [Quelltext](SOURCE.md)
