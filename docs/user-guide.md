# StockPortfolio – Benutzerhandbuch

Dieses Handbuch erklärt, wie StockPortfolio rechnet und wie die einzelnen
Seiten funktionieren. Installation und Betrieb stehen im
[Docker-Guide](../docker/README.md), die Entwicklung in
[development.md](development.md).

## Inhalt

- [Rebalancing-Methode](#rebalancing-methode)
- [Dashboard](#dashboard)
- [Positionen hinzufügen](#positionen-hinzufügen)
- [Positionsdetails](#positionsdetails)
- [Sechs Depotgruppen](#sechs-depotgruppen)
- [Sicherheitspuffer und Investitionsreserve](#sicherheitspuffer-und-investitionsreserve)
- [Rebalancing-Simulation](#rebalancing-simulation)
- [Wertverlauf und Kursverlauf](#wertverlauf-und-kursverlauf)
- [Entnahme](#entnahme)
- [Basiswährung und Wechselkurse](#basiswährung-und-wechselkurse)
- [Mehrere Depots](#mehrere-depots)
- [Konten, Anmeldung und Live-Abgleich](#konten-anmeldung-und-live-abgleich)
- [Backup und Wiederherstellung](#backup-und-wiederherstellung)
- [Links zu externen Seiten](#links-zu-externen-seiten)
- [Sprache, Themes und Mobilansicht](#sprache-themes-und-mobilansicht)
- [Noch nicht vorhanden](#noch-nicht-vorhanden)

## Rebalancing-Methode

Du legst für jede Position einen Zielanteil fest und wählst unter
_Einstellungen → Berechnung_, wann umgeschichtet wird:

| Auslöser | Bedeutung |
|---|---|
| Toleranzbänder | Handeln, sobald eine Position ihr Band verlässt. |
| Fester Termin | Am Fälligkeitstag bei jeder Abweichung vom Ziel handeln. |
| Bänder und Termin | Bänder laufend prüfen, kleinere Abweichungen am Termin. |

Bänder sind **relativ zum Ziel**: Ein Ziel von 10 % mit einem unteren Band von
6 % löst bei 9,4 % aus. Unteres und oberes Band sind getrennt einstellbar. Der
Termin rechnet mit einem Intervall in Monaten ab dem letzten Rebalancing-Datum
des Depots. Dieses Datum trägst du selbst ein, nachdem du die Aufträge bei
deiner Bank erteilt hast.

Jede Position zeigt ihre Abweichung in Stück. Eine optionale
**Mindest-Handelsvolumen** blendet kleine Beträge aus, die Abweichung bleibt aber
sichtbar. Die Grenze ist ein fester Betrag in der Depotwährung oder ein
Prozentsatz; Standard ist null (aus). Puffer und Mindest-Handelsvolumen gehören
zum aktiven Depot.

Kauf- und Verkaufsbeträge sind reine Rechenergebnisse gegen **deine eigenen**
Ziele. Die App prüft nicht, ob ein Kauf zu dir passt, und erteilt keine
Aufträge. Der Hinweis dazu steht unter den Tabellen, auf der Anmeldeseite und
unter _About_. Bei jeder Anmeldung bestätigst du ihn mit „Ich habe den Hinweis
gelesen“; die Bestätigung gilt nur für diese Anmeldung.

_Über StockPortfolio_ in der Statusleiste öffnet _Einstellungen → About_;
in der Mobilansicht fehlt der Link, dort führt _Einstellungen → About_ hin.
Dort stehen die Anbieterin MangoLila GmbH mit Adresse und Website, die Grenzen
der Daten und Links auf den Lizenztext der AGPL 3.0, die Lizenz- und
Verbrauchererklärung, die Seite mit dem Quellcode der laufenden Version und MangoLilas Hinweise
zu Finanzinhalten.

Fragezeichen-Tooltips erklären die Methode und verlinken auf die passende
Einstellung oder die Referenzseite _Die Methode_.

## Dashboard

Oben stehen die Depotgruppen, darunter die Positionen. Bestand und Ziel
lassen sich direkt in der Tabelle oder im Positionsdialog ändern. Pfeile
markieren Positionen unter (↓) oder über (↑) ihrem Band; Positionen mit
ausgeschaltetem Rebalancing wie Cash zeigen ↔ (siehe [Sechs Depotgruppen](#sechs-depotgruppen)). Neben dem Gesamtwert
steht die Basiswährung des Depots. Der Balken **Ziel-Verteilung** über den
Positionen ist grün, wenn die Ziele zusammen 100 % ergeben, sonst rot. Über
100 % markiert ein kräftigerer roter Streifen am Ende den Überhang.

Vor dem Symbol im **Status** steht ein farbiger Punkt. Unter
_Einstellungen → Meldungen_ ersetzt ein eigenes Wort den Punkt, je eines für
Kaufen (↓), Verkaufen (↑) und Halten (✓ und →), etwa _Buy_, _Sell_ und _Hold_.
Die Wörter gelten für dein Konto in jedem Browser. Ein leeres Feld behält den
Punkt. Ein Wort, das nicht ungekürzt in den Status passt, nimmt das Feld nicht
an und sagt das; der Tooltip am Badge nennt Wort und Zustand.

Die Spalte **Position** zeigt Ticker und ISIN, getrennt durch einen senkrechten
Strich, wenn StockInfo beide liefert. Bei Instrumenten nur mit ISIN erscheint
die ISIN, ohne einen Ticker zu erfinden. Kennungen kommen von StockInfo und
sind hier nicht editierbar. Ein kleines Symbol neben dem Namen zeigt die
Gattung; Hover oder Fokus nennt den genauen Typ aus StockInfo.

Die beiden Symbole neben der Überschrift schließen oder öffnen alle Gruppen (**Alle Gruppen schließen**, **Alle Gruppen öffnen**).
Die Wahl bleibt für den nächsten Besuch erhalten. Das Aktualisieren-Symbol
neben dem Kursalter lädt den Kurs einer einzelnen Position neu.

Ein leeres Depot bietet „Position hinzufügen“, „Beispiel-Depot laden“
und **Backup einspielen …**.

## Positionen hinzufügen

Zur Auswahl stehen die Assets, die in StockInfo aufgenommen sind. Die Seite
**Assets** listet sie auf und führt mit einem Link zum StockInfo-Dashboard,
wenn dessen Adresse bekannt ist. Mit _In Auswahl_ blendest du ein Asset beim
Hinzufügen ein oder aus.

Führt StockInfo einen **Index** wie den MSCI World, steht er in der Liste, aber
nicht zur Auswahl: Ein Index ist ein Vergleichswert und kein handelbares
Papier. Er kommt auch nicht über ein Backup in den Bestand.

Beim Hinzufügen ruft die App zuerst den Kurs ab und prüft ihn. Ist das Symbol
mehrdeutig oder fehlt ein gültiger Preis oder eine Kurswährung, nennt der
Dialog den Grund, und das Wertpapier kommt nicht ins Depot. Ein Preis, der
nur im Instrumentenkatalog steht, reicht nicht.

Scheitert später eine Aktualisierung, bleibt die Position sichtbar. Ihr letzter
gültiger Preis wird als veraltet markiert und darf weiter verwendet werden.
Ohne gültigen Preis fällt die Position aus Berechnung und Handelsbeträgen
heraus.

Hast du das Verrechnungskonto gelöscht, legt **Position hinzufügen → Verrechnungskonto** es
neu an: Saldo in der Depotwährung und Zielanteil eingeben. Cash braucht
keinen Kurs von StockInfo. Die Option erscheint nur, solange das Depot kein
Verrechnungskonto hat.

In Zahlenfeldern mit Nachkommastellen kannst du `7,5` oder `7.5` eingeben. In
Beträgen und Stückzahlen darf ein Tausenderpunkt stehen: `250.000` gilt dort als
250000.

## Positionsdetails

Ein Klick auf eine Position öffnet ihre Details mit drei Bereichen:

- **Kursverlauf** – großes Diagramm mit Preis links und prozentualer
  Veränderung rechts, Zeitraum von einem Monat bis „max“. Mit dem Zeiger oder
  durch Antippen erscheinen Datum, Preis und Veränderung seit Beginn.
- **Bewertung** – Marktwert, Ziel und Bänder. Die Stückabweichung wird ganzzahlig
  angezeigt; gerechnet wird mit voller Genauigkeit. Das Stiftsymbol öffnet den
  Bearbeitungsdialog. **Löschen** fragt nach.
- **Informationen** – die Felder, die StockInfo für das Instrument liefert, etwa
  TER, Fondsgröße, Anbieter und Volatilität. Jeder Wert zeigt Herkunft
  (Anbieter oder manuell) und Datum. Eine manuell eingetragene Fondsgröße behält
  ihre Währung.

Bezeichnungen, Einheiten und Gültigkeit der Felder kommen aus StockInfos
Feldkatalog. Ist der Katalog nicht erreichbar, bleiben Kurse und
Grundinformationen nutzbar. Ältere zwischengespeicherte Kurse ohne Details
sind als „noch nicht geladen“ markiert; ein Neuladen des Kurses holt sie.
Felder, die schon in einer Hauptspalte stehen, werden nicht wiederholt. Bereiche
ohne Inhalt sind ausgeblendet.

Gespeicherte Notizen zur Position erscheinen unter der Werkzeugleiste. Cash
öffnet direkt mit **Bewertung**.

## Sechs Depotgruppen

`ETFs`, `Aktien`, `Anleihen`, `Edelmetalle`, `Geldmarkt`, `Cash`.

Die Gruppe wird aus Typ und Name des Wertpapiers vorgeschlagen und lässt sich
beim Hinzufügen und Bearbeiten ändern. Ein Anleihen-ETF kann so unter
`Anleihen` bleiben.

Geldmarkt steht bewusst getrennt von den übrigen Anleihen. Anleihen mit
Laufzeit schwanken, Geldmarktinstrumente kaum. Zusammen mit Cash sind sie das,
woraus ein Kauf bezahlt werden kann.

Deshalb ist bei Positionen in `Cash` und `Geldmarkt` das **Rebalancing** ohne
Zutun aus: Sie dürfen vom Ziel abweichen. Statt ↓ oder ↑ zeigen sie ein graues
↔, ihr Delta ist grau, auch im Gruppenkopf und im Rebalancing-Plan. Ziel,
Zielsumme, Investitionsreserve und die Beträge des Plans rechnen unverändert.
Der Schalter **Rebalancing** im Bearbeiten-Dialog der Position zeigt diese
Einstellung. Er schaltet das Rebalancing für Cash oder Geldmarkt ein oder für
eine Position einer anderen Gruppe aus. Ohne eigene Einstellung folgt eine
Position der Vorgabe ihrer Gruppe, auch nach einem Gruppenwechsel.

Gruppen, deren Ist- und Zielanteil beide null sind, blendet die Übersicht aus.
Eine Gruppe mit Zielanteil bleibt auch ohne Bestand sichtbar.

## Sicherheitspuffer und Investitionsreserve

```text
Investitionsreserve = (Geldmarkt + Cash) − Sicherheitspuffer
```

Der Puffer ist Geld, das nie investiert werden soll – als fester Betrag oder
Prozentsatz, Standard null. Die Reserve ist eine Information und löst keine
Investition aus.

## Rebalancing-Simulation

Unter _Rebalancing_ gibst du Stückzahlen und probeweise Zielanteile ein und
siehst Kosten, resultierende Anteile und Bänder. Vorgeschlagene Trades aus der
Delta-Spalte lassen sich übernehmen. Reicht das Geld nicht, bietet
_Decken aus_ liquide Positionen an.

**Es wird nichts gebucht.** Aufträge erteilst du bei deiner Bank und trägst
danach die Bestände im Dashboard nach.

Balken und Spalte _Rel. %_ zeigen die relative Abweichung vom Ziel nach dem
geplanten Trade. Der resultierende Anteil steht unter dem Balken, die Spalte
_Abw. Ziel_ zeigt die Differenz in Prozentpunkten. Positive relative Werte
sind grün, negative rot. Bei einem Ziel von null ist die relative Abweichung
nicht definiert. Die gepunkteten Spaltenköpfe erklären die Begriffe beim
Darüberfahren.

Unter jedem Kurs stehen die **Bandkurse** `↓ unterer · ↑ oberer`: der Kurs, bei
dem der Anteil nach dem Plan das untere bzw. obere Band erreicht, rechnerisch
und unter der Annahme, dass alle anderen Kurse gleich bleiben. Hat der Anteil
eine Grenze schon verlassen, steht sie rot. Das „?“ im Spaltenkopf _Kurs_
erklärt die Bandkurse beim Darüberfahren; angeklickt oder per Tastatur
geöffnet führt es zur ausführlichen Erklärung auf der Methodenseite. Die
Spalte _± Stück_ nimmt die geplante Stückzahl auf.

Der Plan bleibt stehen, wenn du zwischendurch eine andere Seite der App
öffnest. Er gilt für das gewählte Depot; ein Depotwechsel, die Abmeldung,
_Plan leeren_ oder ein Neuladen der Seite leeren ihn. Änderst du inzwischen
den Bestand einer Position, etwa im Dashboard, fällt ihr Eintrag aus dem
Plan; die übrigen bleiben.

Die letzte Zeile beantwortet „Geht der Plan auf?“ zweimal: Unter _Ziel %_
steht die Summe aller Ziele, auch der probeweise geänderten, mit der
Abweichung von 100 % (etwa „+1,0 % zu viel“ oder „−0,03 % fehlen“). Grün
heißt, die Ziele ergeben zusammen 100 %; eine Abweichung bis 0,01 % gilt
noch als ausgeglichen. Rot heißt, ihre Summe liegt weiter darüber oder
darunter. Rechts daneben steht die Geldbilanz der Käufe und Verkäufe.

Auf schmalen Bildschirmen verschwinden zuerst der Balken (unter 1280 px), dann
der Simulationshinweis (unter 1160 px). Unter 890 px scrollen Zusammenfassung
und Tabelle gemeinsam waagrecht, auch per Tastatur.

## Wertverlauf und Kursverlauf

Ein Klick auf die 90-Tage-Linie in der Gesamtwert-Kachel öffnet den
**Wertverlauf**. Die kräftige Linie enthält die aufgezeichneten
und importierten Tageswerte des Depots, einschließlich Bestandsänderungen. Die
blasse Rückschau bewertet die **heutigen Bestände** zu früheren Kursen;
sie ist keine historische Wertentwicklung. Die Aufzeichnung beginnt, sobald du
die App nutzt. Tageswerte sind Teil des Backups.

**Frühere Werte importieren:** Führst du dein Depot auch in Portfolio
Performance, übernimmst du dessen Tageswerte:

1. Öffne in Portfolio Performance das Performance-Diagramm und wähle den
   Berichtszeitraum, der übernommen werden soll. Das Programm muss auf Deutsch
   oder Englisch eingestellt sein und darf keine Beträge ausblenden.
2. Wähle _Daten exportieren → „Gesamtportfolio“ exportieren_. Fehlt der
   Eintrag, nimm das Gesamtportfolio erst ins Diagramm auf. _Diagrammdaten
   exportieren_ passt nicht, diese Datei enthält nur Prozentwerte.
3. Wähle die CSV-Datei in StockPortfolio unter _Einstellungen → Daten →
   Depotentwicklung importieren_. Die Vorschau zeigt Zeitraum und Zahl der
   Tage; gespeichert wird erst mit _Werte übernehmen_.

Tage, die StockPortfolio selbst aufgezeichnet hat, bleiben unverändert. Ein
zweiter Import ersetzt nur früher importierte Tage. Die Datei nennt keine
Währung, die Beträge gelten in der Basiswährung des aktiven Depots. Weichen
sie an gemeinsamen Tagen im Mittel um mindestens 5 % von den eigenen Werten ab,
warnt die Vorschau. Ist eine Zeile unlesbar, wird nichts übernommen. Die
importierten Werte erscheinen im Wertverlauf und füllen fehlende Januarwerte
im [Entnahmeplan](#dieses-jahr). Dessen Prognose misst daran auch, wie stark dein
Depot schwankt.

**Referenzindex:** Unter _Einstellungen → Daten_ legst du per ISIN oder Ticker
ein Vergleichspapier fest, etwa einen ETF auf den FTSE All-World. Es muss in
StockInfo aufgenommen sein, aber nicht im Depot liegen; unbekannte oder
mehrdeutige Eingaben werden abgewiesen. Voreingestellt ist keiner. Der
Wertverlauf zeigt den Index dann als gestrichelte Linie mit Legende: Sie beginnt am
ersten gezeigten Tag beim Depotwert und folgt danach dem Index. Liegt sie über
der Depotlinie, lief der Index im gewählten Zeitraum besser; mit dem Zeitraum
wechselt der Starttag. Liefert StockInfo keinen Verlauf, erscheint ein Hinweis
statt der Linie. Die kleine Linie in der Gesamtwert-Kachel bleibt ohne Vergleich.

Die kleine Linie in jeder Zeile zeigt, ob der Kurs von oben oder von unten
kommt. Ihren Zeitraum (ein Monat, eine Woche oder ein Tag) wählst du unter
_Einstellungen → Daten_. „Ein Tag“ zeigt keine Linie, sondern die Veränderung
seit dem letzten Handelstag. Tagesschlusskurse werden im Browser
zwischengespeichert und höchstens einmal täglich je Wertpapier abgerufen.

## Entnahme

Die Seite **Entnahme** hat zwei Bereiche: _Dieses Jahr_ nennt den Betrag, den
du im laufenden Jahr entnehmen kannst, _Simulation_ zeigt, wie lange das
Depot trägt.

### Dieses Jahr

Oben steht der mögliche Betrag nach beiden Strategien, dazu der Depotwert vor
der Entnahme und ob bei Dynamic Spending eine Grenze greift. Ohne Plan gilt
der Betrag, als begänne die Entnahme heute, mit den Werten aus _Simulation_.

Hast du dich für eine Strategie entschieden, lege sie unter _Einstellungen →
Entnahme_ als bevorzugte fest. Dann zeigen Betrag und Tabelle nur noch sie;
_Andere Strategie anzeigen_ blendet die zweite ein, bis du die Seite
verlässt. _Simulation_ kann weiterhin beide zeigen und kennzeichnet die
bevorzugte.

Dort kannst du zu jeder Strategie auch einen **Info-Link** hinterlegen, etwa
zu einem Artikel, der sie erklärt. Er steht dann in beiden Bereichen bei der
Strategie und öffnet einen neuen Reiter. Die Adresse muss vollständig sein und
mit `https://` oder `http://` beginnen.

**Gerundeter Depotwert:** Die Seite rechnet wie das Rebalancing mit dem
aktuellen Depotwert, gerundet auf volle Tausender. Daran erinnert ein
Fragezeichen am Basisbetrag, am Depotwert unter _Dieses Jahr_ und in der
Prognose. Beträge, die du selbst einträgst, gelten unverändert.

**Unvollständiger Depotwert:** Fehlt einer aktiven Position der Kurs oder der
Wechselkurs, zählt sie nicht in den Depotwert, und die Entnahme fällt zu
niedrig aus. Ein Hinweis über dem Ergebnis nennt dann in beiden Bereichen die
Positionen. Aktualisiere die Kurse; in der _Simulation_ kannst du auch einen
eigenen Basisbetrag eintragen. Ein neuer Plan beginnt in diesem Fall ohne
Startbetrag, damit er den zu niedrigen Wert nicht festhält.

Mit dem **Entnahmeplan** rechnet die Seite Jahr für Jahr weiter:

- **Startjahr und Startbetrag:** Der Startbetrag ist der Depotwert des
  Startjahrs vor der ersten Entnahme. Wählst du ein anderes Startjahr, gilt
  dessen Depotwert; kennt der Plan ihn nicht, fragt die Seite danach. Deine
  Einträge bleiben bei ihrem Jahr erhalten.
- **Depotwert je Jahr:** Es gilt der Stand vom Januar. Kennt die App
  einen Tageswert aus diesem Monat, selbst aufgezeichnet oder
  [importiert](#wertverlauf-und-kursverlauf), trägt sie ihn ein und hält ihn
  fest; spätere Käufe und Verkäufe ändern ihn nicht mehr. Du kannst ihn
  überschreiben; leerst du das Feld, kommt der Tageswert zurück.
- **Jahre ohne Daten:** Dein Depot darf älter sein als deine Daten in
  StockPortfolio. Die Seite nennt die Jahre, deren Depotwert fehlt; du
  findest ihn im Depotauszug zum Jahreswechsel oder importierst ihn aus
  Portfolio Performance. Die x%-Strategie braucht nur
  den Startbetrag, Dynamic Spending den Depotwert jedes Jahres. Der heutige
  Wert springt nicht ein.
- **Schätzung:** Reichen die Kurse aller Papiere, bei fremder Währung auch
  die Wechselkurse, bis in den Januar eines fehlenden Jahres zurück, bietet die
  Tabelle eine Schätzung an. Sie rechnet mit deinem heutigen Bestand. Hast du
  seither gekauft, verkauft oder entnommen, stimmt sie nicht. Gerechnet wird
  damit erst, wenn du sie anklickst; danach ist der Wert als geschätzt
  gekennzeichnet.
- **Inflation je Jahr:** Trage ab dem zweiten Jahr die Inflation vom Vorjahr
  auf dieses Jahr ein, am besten die amtliche Jahresrate des Vorjahres. Sie
  wirkt auf dieses Jahr und alle folgenden: auf Dynamic Spending immer, auf
  die x%-Strategie nur mit Inflationsanpassung. Ohne Eintrag gilt die Annahme
  des Plans, die grau im Feld steht.
- **Obergrenze:** Mehr als der Depotwert eines Jahres ist nie möglich.
- **Tatsächlich entnommen:** Daran misst Dynamic Spending im Folgejahr die
  Grenzen. Ohne Eintrag gilt der mögliche Betrag. Die x%-Strategie rechnet
  unabhängig davon weiter.
- **Werte des Plans:** Quoten, Grenzen und angenommene Inflation stehen rechts
  oben, auf schmalen Bildschirmen unter dem Betrag. Beim Anlegen kommen sie aus
  _Simulation_, danach änderst du sie hier. Zu sehen sind nur die der
  angezeigten Strategien.
- **In die Simulation übernehmen:** Der Knopf darunter kopiert die gezeigten
  Werte in die Simulation. Dort kannst du sie ändern, ohne dass sich der Plan
  ändert. Sonst berühren sich Plan und Simulation nicht.

Unter dem Plan zeigt die **Prognose**, wie es nach dem laufenden Jahr bis zur
Lebenserwartung weitergeht, als schlechter, mittlerer und guter Verlauf:

- **Zeitraum:** Sie endet mit dem Kalenderjahr, in dem du die Lebenserwartung
  erreichst. Ist das schon das laufende, steht statt der Prognose ein Hinweis.
- **Aussage:** Oben steht, wie viele Durchläufe bis zur Lebenserwartung
  reichen und welche Entnahme in fünf Jahren zu erwarten ist.
- **Diagramme und Tabelle:** Die Punkte sind die Depotwerte und Entnahmen
  deines Plans, danach folgt die Spanne. Die Tabelle zeigt zuerst fünf
  künftige Jahre, der Knopf darunter alle. Diese Werte sind berechnet und
  lassen sich nicht ändern.
- **Woraus gerechnet wird:** Gute und schlechte Jahre stammen aus derselben
  Renditebasis wie in der _Simulation_, die Regeln aus dem Plan. Bei einer
  kurzen Kurshistorie steht derselbe Vorbehalt da. Ein in der Simulation
  gewähltes Endalter gilt hier nicht.
- **Schwankung an mein Depot anpassen:** Eingeschaltet vergleicht die App, wie
  stark dein Depot und der Index in den gemeinsamen Monaten geschwankt haben,
  und macht die Ausschläge der Prognose entsprechend größer oder kleiner. Die
  Durchschnittsrendite bleibt die des Index. Die Seite nennt Zeitraum und
  Verhältnis.
  - Am genauesten sind Tageswerte, die du
    [aus Portfolio Performance importiert](#wertverlauf-und-kursverlauf) hast;
    Ein- und Auszahlungen sind herausgerechnet. Sonst schätzt die App aus den
    früheren Kursen deiner heutigen Bestände. Selbst aufgezeichnete Tageswerte
    zählen nicht, weil sie keine Einzahlungen nennen.
  - Unter 24 gemeinsamen Monaten bleibt es bei der Schwankung des Index, und
    die Seite sagt es.
  - Bei viel Cash oder Anleihen ist die Prognose eher zu günstig: Sie schwankt
    dann weniger, rechnet aber weiter mit der Rendite des Index.
- **Ausgangspunkt:** Es gilt der heutige Depotwert. Ist für das laufende Jahr
  keine Entnahme eingetragen, zieht die Prognose den möglichen Betrag noch ab.
  Hast du schon entnommen, trage es ein, sonst zählt die Entnahme doppelt.
  Daran misst Dynamic Spending dann auch das nächste Jahr.

Fehlen Lebensdaten, Renditebasis, ein Depotwert oder Kurse, steht statt der
Prognose da, was fehlt. Gehört der Plan zu einem anderen Depot, wähle dieses.

Der Plan gehört zu deinem Konto und ist im Backup enthalten. Es gibt einen
Plan je Konto, und er gehört fest zu dem Depot, mit dem du ihn begonnen hast.
Ist ein anderes gewählt, sagt die Seite das und ergänzt keine Januarwerte;
deine eigenen Einträge kannst du trotzdem ändern.

### Simulation

Die Parameter stehen rechts in einem eigenen Fenster, das für sich scrollt.
Jede Änderung wirkt sofort auf das Ergebnis daneben. _Parameter ausblenden_
gibt dem Ergebnis die volle Breite. Die Seite ist für Tablet und Desktop
gedacht; am Telefon liegt das Fenster über dem Ergebnis und ist anfangs zu.
Gerechnet wird ab deinem heutigen Alter bis zur Lebenserwartung, die
du unter _Einstellungen → Entnahme_ einträgst: Geburtsdatum und
Lebenserwartung im 90. Perzentil, also das Alter, das nur jede zehnte Person
deines Jahrgangs erreicht. Der Durchschnitt eignet sich nicht: Rund die Hälfte
der Menschen wird älter, und dann wäre das Geld zu früh aufgebraucht. Fehlt eine der beiden Angaben, nennt die Seite sie
und führt mit einem Knopf zu den Einstellungen.

Jeder Block des Ergebnisses ist eine eigene Karte, und das Fenster ist in
Gruppen geteilt. Über den Kopf klappst du Karten und Gruppen einzeln ein und
aus, mit der Tastatur über Eingabe- oder Leertaste. Der Browser merkt sich,
was zu ist. Eine zugeklappte Gruppe rechnet weiter mit ihren Werten, und die
Datenbasis mit ihren Hinweisen steht immer da.

**Parameter:**

- **Ziel:** Beim _Depotverzehr_ (Vorgabe) soll das Geld bis zum Endalter
  reichen und darf dann aufgebraucht sein. Beim _Depoterhalt_ sollst du dir mit
  dem Depot am Ende mindestens so viel kaufen können wie heute mit dem
  Basisbetrag. Aus 500.000 € werden dafür bei 2 % Inflation in 30 Jahren rund
  905.700 €. Das Ziel ändert, woran die Durchläufe gemessen werden, nicht die
  Entnahme selbst.
- **Verlangte Sicherheit:** So viel Prozent der Durchläufe sollen das Ziel
  erreichen, voreingestellt 90 %. Daraus berechnet die Seite die mögliche
  Entnahmequote.
- **Basisbetrag:** Vorgeschlagen ist der aktuelle Depotwert, auf volle
  Tausender gerundet. Du kannst einen eigenen Betrag eintragen; dann erscheint
  neben der Beschriftung ein Pfeil, _Depotwert übernehmen_, der den Vorschlag
  wiederherstellt.
- **Rechnen bis Alter:** Vorgeschlagen ist die Lebenserwartung. Ein anderes
  Alter gilt nur hier; die Lebensdaten in den Einstellungen bleiben gleich.
- **Renditebasis:** ein Wertpapier aus deinen Assets, Papiere im Depot stehen
  oben in der Liste. Aus seiner Kurshistorie stammen die Renditen der
  Simulation. Führt StockInfo mindestens einen Index, etwa den MSCI ACWI,
  rechnet die Simulation immer mit einem Index; zur Wahl stehen dann nur
  Indizes. Dein gewähltes Wertpapier bleibt gespeichert und gilt wieder,
  sobald es keinen Index mehr gibt.
- **Dividendenzuschlag:** erscheint nur bei einem Index und kommt auf jede
  seiner Jahresrenditen. MSCI ACWI und MSCI World enthalten in StockInfo
  keine Dividenden, dafür sind 2 % vorgeschlagen; für jeden anderen Index 0 %.
  Enthält ein Index Dividenden schon, wie der DAX, lass den Zuschlag auf 0.
  Ein eigener Wert gilt nur für den Index, bei dem du ihn einträgst. Wählst
  du einen anderen oder rückt einer nach, weil StockInfo deinen nicht mehr
  führt, gilt dessen Vorschlag.
- **x%-Strategie:** Im ersten Jahr wird die Entnahmequote vom Basisbetrag
  entnommen, voreingestellt 4 %. Mit _Jährlich an die Inflation anpassen_
  steigt der Betrag jedes Jahr um die angenommene Inflation (Vorgabe 2 %);
  ohne bleibt er gleich und verliert an Kaufkraft.
- **Vanguard Dynamic Spending:** Im ersten Jahr wird die Entnahmequote vom
  Basisbetrag entnommen (Vorgabe 4 %), danach jedes Jahr dieselbe Quote vom
  aktuellen Depotwert. Gegenüber der inflationsangepassten Entnahme des
  Vorjahres darf der Betrag höchstens um die Obergrenze steigen (Vorgabe
  5 %) und höchstens um die Untergrenze sinken (Vorgabe 2,5 %). Alle drei
  Werte lassen sich ändern; _Vorgaben wiederherstellen_ setzt sie zurück.

Unter _Strategie_ wählst du eine der beiden oder den _Vergleich_. Die
Inflation gilt für beide. Im Vergleich rechnen beide Strategien mit denselben
Durchläufen; Unterschiede kommen also aus der Strategie, nicht aus dem Zufall.

**So rechnet die Simulation:** Sie spielt 2.000 mögliche Verläufe durch. Für
jedes Jahr zieht sie einen echten Zwölf-Monats-Zeitraum aus der
Kurshistorie, höchstens fünf Jahre am Stück, dann ab einem neuen zufälligen
Monat. Fehlen in der Kurshistorie Monate, zieht sie keinen Zeitraum, der
dort beginnt oder endet, und die Seite nennt die Zahl der fehlenden Monate.
Es gibt keine angenommene Normalverteilung; Einbrüche und schwache Jahre in
Folge kommen so vor, wie sie stattgefunden haben. Entnommen wird zu
Jahresbeginn, danach wirkt die Rendite auf den Rest. Die Diagramme zeigen
die Beträge in Geld des jeweiligen Jahres. Nur die Kennzahl _Entnahme im
Schnitt pro Jahr_ gibt die heutige Kaufkraft an.

**Warum die Verläufe gleich bleiben:** Bei gleichen Angaben zeigt die Seite
immer dieselben 2.000 Verläufe. Änderst du eine Quote, siehst du so deren
Wirkung und nicht eine neue Zufallsfolge. Auch der einzelne Verlauf behält
seine Börsenjahre, wenn du Dividendenzuschlag oder Inflation änderst. Liegt er
danach merklich anders unter allen Durchläufen, sagt es ein Hinweis über
_Schlecht_, _Mittel_ und _Gut_. Das Aktualisieren-Symbol beim
einzelnen Verlauf, _Neu auslosen_, zieht 2.000 neue; Kennzahlen, Verlauf und
beide Diagramme rechnen danach mit ihnen. Wie stark sich die Zahlen dabei bewegen, zeigt dir, wie viel
am Zufall der Auslosung liegt; ob die Börse künftig so läuft wie früher, sagt
es nicht. Beim nächsten Öffnen der Seite gilt wieder die erste Auslosung,
und der einzelne Verlauf wird passend zu deinen Angaben neu gewählt.

**Ergebnis:**

- **Hauptaussage:** in wie viel Prozent der Verläufe das Geld bis zum Endalter
  reicht und in wie vielen es vorher aufgebraucht war. Der Anteil ist abgerundet. Beim Ziel _Depoterhalt_
  steht hier, wie viele Verläufe das Depot erhalten: Jede geplante Entnahme
  wurde ausgezahlt, und der Endwert hat mindestens die Kaufkraft des
  Basisbetrags. Bei Dynamic Spending kann die Entnahme dabei in schwachen
  Jahren sinken.
- **Mögliche Entnahmequote:** die höchste Quote je Strategie, auf 0,1
  Prozentpunkte, mit der die verlangte Sicherheit erreicht wird, samt Betrag
  im ersten Jahr. _Quote übernehmen_ stellt sie in den Parametern ein.
  Wechselst du das Ziel, siehst du, wie viel weniger beim Depoterhalt möglich
  ist. Erreicht keine Quote das Ziel, sagt die Seite das.
- _Entnahme im ersten Jahr_ samt Monatsbetrag und _Depotwert_ am Ende als
  Median.
- _Entnahme im Schnitt pro Jahr_: was du bis zum Endalter durchschnittlich
  pro Jahr entnimmst, in heutiger Kaufkraft. Groß steht der Median, darunter
  der Wert für schlechte Verläufe (10. Perzentil). Jahre, in denen das Geld
  aufgebraucht ist, zählen mit null.
- _Ein einzelner Verlauf_: die Börsenrendite jedes Jahres, darunter je
  Strategie der Depotwert am Jahresanfang als Fläche (linke Achse) und die
  Entnahme als Linie darüber (rechte Achse). Die Fläche von Dynamic Spending
  ist schraffiert, seine Linie gestrichelt. _Schlecht_, _Mittel_ und _Gut_
  stehen etwa für das 10., 50. und 90. Perzentil aller Durchläufe, geordnet nach
  der Entnahme, die ein Verlauf bis zum Ende trägt. Hier siehst du, wie
  Schwankungen auf Dynamic Spending wirken; die Bänder darunter glätten sie.
  Dreiecke auf der Linie zeigen Jahre, in denen die Ober- oder Untergrenze
  den Betrag bestimmt hat; darunter stehen dieselben Jahre als Text. An der
  Untergrenze kann die Entnahme auch in guten Börsenjahren sinken: Mit 2 %
  Inflation und 2,5 % Untergrenze sind es 0,55 % im Jahr, solange die Quote
  vom Depotwert weniger ergibt. Zeigst oder tippst du auf ein Jahr, siehst du, wie
  die Entnahme entsteht: bei der x%-Strategie die Quote vom Basisbetrag und den
  Inflationszuschlag, bei Dynamic Spending Unter- und Obergrenze, den Betrag
  aus der Quote und ob eine Grenze erreicht ist oder die Entnahme dazwischen
  liegt. Die Grenzen beziehen sich auf das Vorjahr samt Inflation, der Anteil
  der Entnahme auf den Depotwert. Mit der
  Tastatur wählst du das Jahr über die Pfeiltasten.
- _Schwankung der Renditebasis_: Volatilität, beste und schlechteste zwölf
  Monate und der Anteil der Zeiträume mit Verlust. Die Zahlen gehören zum
  gewählten Index oder Wertpapier, nicht zu deinem Depot; Umrechnung und
  Dividendenzuschlag sind enthalten, wenn du sie verwendest.
- _Depotwert im Lauf der Jahre_ und _Entnahme pro Jahr_: zwei Diagramme über
  alle Verläufe, mit einer Erklärung unter der Legende. Die Linie zeigt den
  Median, die Fläche gute und schlechte Verläufe (10. bis 90. Perzentil).
  Die Beträge gelten in Geld des jeweiligen Jahres. Beim Ziel _Depoterhalt_
  zeigt eine gepunktete Linie den Wert, der erhalten bleiben soll: den
  Basisbetrag samt Inflation.
  Im Vergleich liegen beide Strategien im selben Diagramm, Dynamic Spending
  mit gestrichelter Linie, und jede hat ihre eigene Zeile Kennzahlen.

Unter den Kennzahlen steht die Datenbasis: Wertpapier, Zeitraum der
Kurshistorie und Zahl der Durchläufe. Unter drei Jahren Kurshistorie
rechnet die Seite nicht. Unter 15 Jahren rechnet sie, warnt aber, weil ein
voller Zyklus aus Einbruch und Erholung fehlen kann. In beiden Fällen
erscheint zusätzlich eine Meldung am Rand des Fensters. Ist der letzte Kurs
eines Index älter als sieben Tage, warnt die Seite ebenfalls. Fehlen Monate, muss die
Kurshistorie entsprechend weiter zurückreichen.

Notiert die Renditebasis in einer anderen Währung als das Depot, rechnet die
Seite ihre Kurse mit früheren Wechselkursen aus StockInfo um. Die Renditen
enthalten dann auch die Bewegung der Währung: Steigt ein Index in USD um 10 %
und verliert der Dollar 5 % zum Euro, bleiben 4,5 %.

- **Zeitraum:** Die Datenbasis nennt den Zeitraum, für den Kurse und
  Wechselkurse vorliegen. Reichen die Kurse weiter, steht das dabei.
- **Vor 1999:** Damals gab es den Euro noch nicht. Für diese Jahre gelten die
  Wechselkurse der D-Mark; die Datenbasis nennt das.
- **Ohne Umrechnung rechnen:** Schalte unter _Parameter_ bei der Renditebasis
  _In EUR umrechnen_ aus (dort steht deine Depotwährung). Dann zählen nur die
  Renditen in der Währung des Papiers oder Index, und seine ganze Kurshistorie
  wird verwendet. Der Schalter erscheint nur, wenn sich die Währungen
  unterscheiden.
- **Ohne Wechselkurse:** Fehlen sie oder reichen sie für die Rechnung nicht
  aus, bleibt es bei den Renditen der Kurswährung, und ein Hinweis sagt, dass
  Wechselkursbewegungen nicht enthalten sind.

> [!NOTE]
> Die Simulation zeigt eine Spanne, keine Vorhersage. Die Zukunft muss keinem
> Abschnitt der Vergangenheit gleichen.

## Basiswährung und Wechselkurse

Jedes Depot hat eine eigene Währung, einstellbar unter
_Einstellungen → Daten → Depots_. Neue Depots starten mit EUR; USD, CAD
und weitere ISO-Währungen stehen zur Wahl. Die Statusleiste zeigt den Code
neben dem Depotnamen.

Cash, Sicherheitspuffer und Mindest-Handelsvolumen gehören zum Depot und
verwenden seine Währung. Wechselst du die Währung, nennt eine Rückfrage den
verwendeten Kurs für Cash und absolute Grenzen; Bestände und prozentuale
Grenzen bleiben unverändert. Ohne gültigen Kurs bleibt alles beim Alten.

Fremdwährungskurse werden mit StockInfo-Wechselkursen umgerechnet, bevor
Summen, Anteile, Bänder und Trades entstehen. Bei 0,8 EUR je USD wird aus einer
Position von 100 $ ein Wert von 80 €. Pence-Kurse (`GBp`) werden zuerst durch
100 in GBP geteilt. Originalkurse behalten ihre eigene Währung.

- **Veralteter Wechselkurs:** bleibt nutzbar, mit dauerhafter Warnung samt
  Währungspaar und Datum.
- **Kein gültiger Wechselkurs:** Die Position bleibt sichtbar, fällt aber aus
  Summen und Trades heraus. Unvollständige Bewertungen überschreiben keine
  Tageswerte.

**Frühere Kurse** rechnet die App mit früheren Wechselkursen um: in der
Rückschau, beim Referenzindex und in der [Entnahme-Simulation](#entnahme).
Rückschau und Referenzindex nehmen den Wechselkurs des jeweiligen Tages.

- **Börsentag ohne Wechselkurs:** Es gilt der letzte davor, höchstens sieben
  Tage alt. Das überbrückt Bankfeiertage wie Karfreitag bis Ostermontag.
- **Größere Lücke:** Die Linie zeigt nur den Zeitraum nach der letzten Lücke,
  und ein Hinweis unter dem Diagramm nennt ihn.
- **Gar keine Wechselkurse:** Die Linie entfällt, und ein Hinweis nennt das
  Währungspaar. Für die Rückschau genügt dafür ein betroffenes Papier.
- **Vor 1999:** Für den Euro steht die D-Mark, umgerechnet zum späteren
  Festkurs.

Die Kurswährung sagt nichts über das Währungsrisiko: Ein in Euro notierter
MSCI World hält trotzdem Werte in anderen Währungen. Dieses Risiko berechnet
die App nicht.

## Mehrere Depots

Unter _Einstellungen → Daten_ legst du Depots an, benennst sie um,
wechselst und löschst sie – etwa eines für die Kinder oder eine Variante zum
Durchspielen. Berechnet wird immer nur das aktive; sein Name steht in der
Statusleiste.

Zu einem Depot gehören Bestände, Ziele, die **Asset-Auswahl**, das Datum
des letzten Rebalancings, Basiswährung, Sicherheitspuffer und
Mindest-Handelsvolumen. Allgemeine Berechnungsvorgaben und das Aussehen gelten
für alle Depots.

## Konten, Anmeldung und Live-Abgleich

Konten, Sitzungen, Depots, Einstellungen und Tageswerte liegen in der
SQLite-Datenbank des Servers unter `/data`. Jedes Konto hat eigene Daten, auch
weitere Admin-Konten. Admins verwalten Konten über das Personensymbol in der
Kopfleiste, können aber die Depots anderer Konten nicht öffnen. StockInfo
liefert nur Kurse und Stammdaten und erfährt nichts über Bestände.

Neue Passwörter brauchen 12 bis 1024 Zeichen mit Großbuchstabe, Ziffer und
Sonderzeichen. Ein neues Konto startet mit einem leeren Depot.

**Passwort ändern:** Admins ändern ihr eigenes Passwort in der
Benutzerverwaltung beim eigenen Konto mit **Passwort ändern**: bisheriges
Passwort, neues Passwort und dessen Wiederholung. Andere Browser desselben
Kontos sind danach abgemeldet. Normale Konten ändern ihr Passwort nicht
selbst; ein Admin setzt es mit **Passwort zurücksetzen** zurück, und die
Person legt bei der nächsten Anmeldung ein neues fest.

**Admin-Konten:** Legst du ein weiteres Admin-Konto an oder setzt du das
Passwort eines anderen Admins zurück, fragt die Benutzerverwaltung zusätzlich
nach deinem eigenen Passwort. So kann niemand an einem offen gelassenen Browser
ein Admin-Konto übernehmen. Nach mehreren falschen Eingaben ist die Bestätigung
vorübergehend gesperrt.

Was daraus folgt:

- Dasselbe Konto findet seine Depots nach der Anmeldung in jedem Browser
  und auf jedem Gerät.
- Offene Browser desselben Kontos gleichen sich ohne Neuladen ab. Aktualisiert
  ein Browser die Kurse oder spielt ein Backup ein, ziehen die
  anderen nach. Fällt die Live-Verbindung aus, warnt die Statusleiste, und die
  App fragt alle 30 Sekunden beim Server nach.
- Gleichzeitige Änderungen aus zwei Browsern erzeugen einen Konflikt, statt
  still zu überschreiben.
- Ist der Server nicht erreichbar, lassen sich Änderungen nicht speichern.
- Das Löschen der Browserdaten entfernt nur Kurs-Zwischenspeicher und
  Browser-Vorlieben; die Depots auf dem Server bleiben.

**Alte Browserdaten:** Depots aus der Zeit vor den Konten liegen noch in der
IndexedDB des alten Browserprofils. Nur das ursprüngliche Einrichtungskonto
kann sie dort einmal ansehen und mit Bestätigung übernehmen. Weitere alte
Browserprofile bieten danach je Depot einen Dateiexport an, den du über
die normale Wiederherstellung einspielst.

## Backup und Wiederherstellung

_Einstellungen → Backup_ exportiert das **aktive** Depot als JSON-Datei:
Bestände, Einstellungen und die Liste ausgeblendeter Assets, einschließlich
aller Währungsreihen der Tageswerte. Kurse sind nicht enthalten, die App holt
sie ohnehin neu.

Beim Wiederherstellen wird die Datei geprüft und ihr Inhalt zuerst angezeigt.
Nichts wird ohne Bestätigung überschrieben. Das Backup ersetzt das aktive
Depot und alle Einstellungen. Gibt es das Depot aus der Datei noch als
weiteres Depot, wird auch dieses überschrieben; Vorschau und Rückfrage nennen
dann beide. Der Server übernimmt die
bestätigte Wiederherstellung in einem Schritt. Ältere Backups mit der
früheren Gruppe `Aktien / ETFs` ordnen ETFs dabei einmalig nach `ETFs` um.
Eine Position, die StockInfo als Index führt, wird nicht übernommen; die
Vorschau nennt sie. Ist StockInfo dabei nicht erreichbar, erkennt die App den
Index an der Gattung in der Datei, sonst beim nächsten Kursabruf: Die Position
bekommt keinen Kurs und zählt nirgends mit.

## Links zu externen Seiten

Unter _Einstellungen → Links_ legst du Links zu externen Seiten an, etwa einem
Fondsporträt. Ein Link lässt sich auf Gattungen und unabhängig davon auf
Depotgruppen beschränken, auch auf `Cash`. Eine leere Auswahl bedeutet
„alle“; sind beide Filter gesetzt, muss eine Position beide erfüllen. Links,
die eine ISIN brauchen, stehen bei Positionen ohne ISIN nicht zur Verfügung.
Die Adresse muss vollständig sein, mit `https://` oder `http://` am Anfang;
sonst erscheint kein Link, und der Editor sagt es unter der Zeile. Das gilt auch
für Links aus einem Backup.
**Löschen** entfernt einen Link sofort, ohne Rückfrage; soll er nur
vorübergehend verschwinden, schaltest du ihn aus.

Die Gattungen kommen aus StockInfos Katalog und werden beim Öffnen des Reiters
geladen; **Typen neu laden** frischt sie auf. Neue Gattungen erscheinen ohne
StockPortfolio-Update. Ist der Katalog unvollständig oder nicht erreichbar,
steht ein Hinweis neben dem Editor; bestehende Filter bleiben erhalten.

## Sprache, Themes und Mobilansicht

**Sprache:** Deutsch und Englisch, umschaltbar unter
_Einstellungen → Sprache_. Die Wahl gilt für Beschriftungen, Zahlen und Datum
gemeinsam. Ohne eigene Wahl entscheidet die Browsersprache; alles außer
Deutsch ergibt Englisch.

**Themes:** Unter _Einstellungen → Theme_ stehen helle und dunkle zur Wahl. Ohne
eigene Wahl entscheidet die Systemeinstellung zwischen MangoLila und Paper.
Die Schriften sind eingebaut; es geht keine Anfrage an Google.

**Mobil:** Das Dashboard ist eine **Leseansicht** mit Grundzahlen, Delta und
Status. Positionen erscheinen als Karten unter ihrer Gruppe; ein Tippen öffnet
Kursverlauf, Bewertung und Informationen. Bearbeiten ist auf der Karte nicht
möglich. Die Statusleiste bleibt auch bei 320 px einzeilig: Depot, Kursalter
und Verbindungspunkt; ein langer Depotname wird gekürzt. Rebalancing behält die Tabelle und scrollt waagrecht; zum Eintragen
von Trades ist ein breiteres Fenster praktischer. Die Einstellungen nutzen
unter 768 px eine Bereichsauswahl.

## Noch nicht vorhanden

| Thema | Stand |
|---|---|
| Benachrichtigung bei Schwellen | bewusst nicht Teil der ersten Fassung |
| Aufräumen des Kursverlauf-Zwischenspeichers | offen – er wächst nur |
