// Prüft die Seite „Entnahme“ sichtbar im Browser (T-177, T-178, T-188, T-189, T-193, T-195, T-200, T-201, T-202, T-203, T-205, T-207, T-208, T-209, T-210, T-211, T-212, T-213, T-214, T-215, T-216, T-217, T-219, T-220, T-225).
//
// Erwartet wird der Teststack mit synthetischen Konten, ohne --demo-details —
// der Lauf braucht das Papier „T177 Langreihe Welt“ mit 25 Jahren
// Kurshistorie, das es nur im normalen Start gibt:
//   1. Ein leeres Depot bekommt das Beispiel-Depot, damit es einen Depotwert
//      als Vorschlag gibt. Lebensdaten und Renditebasis aus einem früheren
//      Lauf werden geleert.
//   2. Ohne Lebensdaten nennt die Seite beide fehlenden Angaben und führt mit
//      einem Knopf zu Einstellungen → Entnahme.
//   3. Dort werden Geburtsdatum und Lebenserwartung eingetragen; sie stehen
//      nach dem Neuladen und in einem zweiten, frisch angemeldeten Browser
//      noch da.
//   4. Der Basisbetrag schlägt den Depotwert vor; ein überschriebener Betrag
//      gilt (erste Entnahme 4 % davon), das Symbol „Depotwert übernehmen“ stellt den
//      Vorschlag wieder her. Ein Fragezeichen erklärt dort und unter „Dieses
//      Jahr“, dass der aktuelle Depotwert auf Tausender gerundet ist.
//   5. Ohne Renditebasis bittet die Seite um eine Wahl; mit der Langreihe
//      erscheinen Kennzahlen, Datenbasis und beide Banddiagramme, ohne Warnung
//      zu kurzer Geschichte. Der eine fehlende Monat der Langreihe wird
//      genannt, und die Erfolgsquote nennt die Zahl der Durchläufe.
//   6. Inflationsanpassung aus: Die Entnahme bleibt gleich; an: Sie steigt.
//      Eine höhere Quote ändert die erste Entnahme.
//   7. Vergleich: Beide Strategien stehen in Kennzahlen, Diagrammen und Legende.
//      Mit Ober- und Untergrenze 0 % ist Dynamic Spending die x%-Strategie mit
//      Inflationsanpassung; gleiche Kennzahlen belegen dieselben Durchläufe.
//      Die Vorgaben lassen sich wiederherstellen, einzeln gewählt zeigt die
//      Seite nur diese Strategie, und die Wahl übersteht das Neuladen.
//      Mit dem Ziel Depoterhalt nennt die Hauptaussage den Anteil dafür, das
//      Diagramm zeigt den Wert, der erhalten bleiben soll, auch am Telefon; die
//      Wahl übersteht das Neuladen, zurück beim Verzehr gelten dieselben Zahlen.
//      Die mögliche Quote erreicht nach der Übernahme die verlangte Sicherheit,
//      0,1 Prozentpunkte mehr verfehlen sie; gibt es keine, sagt es die Seite.
//   8. Simulation: Das Endalter wirkt, ohne die Lebensdaten zu ändern; der
//      Schieberegler ändert die Quote. Der einzelne Verlauf zeigt Verlustjahre
//      und verschiedene Entnahmen, kennzeichnet die Jahre an der Untergrenze
//      und erklärt sie als Text, zeigt Depotwert und tatsächliche Quote
//      (Tastatur, Tooltip und Text; der Tooltip wird je Jahr nachgerechnet), die Schwankung nennt ihre Basis, und
//      das nicht modale Fenster „Parameter“ steht neben dem Ergebnis,
//      bleibt beim Scrollen da und lässt sich schließen.
//      „Neu auslosen“ ändert Verlauf, Kennzahlen und Bänder, eine Quote danach
//      nur die Entnahme; nach dem Neuladen steht die erste Auslosung da.
//      Lädt die App während einer Eingabe nach, bleibt die Eingabe stehen; eine
//      Änderung aus einem zweiten Reiter erscheint ohne Neuladen.
//      Karten und Fenstergruppen klappen mit der Tastatur zu, bleiben nach dem
//      Neuladen zu, lassen die Datenbasis stehen und zeichnen ihre Diagramme
//      nach dem Aufklappen in der aktuellen Breite.
//   9. Dieses Jahr: ohne Plan der Betrag, als begänne die Entnahme heute. Mit
//      Plan stimmen die Beträge an beiden Grenzen, bei fast leerem Depot und
//      nach einer abweichenden Entnahme; der Plan übersteht Neuladen. Seine
//      Werte stehen rechts oben, ändern die Simulation nur über den Knopf und
//      bleiben von ihr unberührt. Ohne Aufzeichnung bietet er den Januarwert als
//      Schätzung an und rechnet erst nach der Übernahme damit; ohne Kurse
//      bleibt er offen, und ein anderes Depot ändert ihn nicht. Ein früheres
//      Startjahr fragt nach seinem Startbetrag und nennt die Jahre ohne
//      Depotwert, und eine eingetragene Inflation wirkt. Eine in den
//      Einstellungen bevorzugte Strategie steht nach dem Neuladen allein da,
//      in Karte und Tabelle; die andere lässt sich ein- und ausblenden, und
//      „Simulation“ kennzeichnet die bevorzugte. Ein Info-Link je
//      Strategie wird nur als Webadresse angenommen, steht nach dem
//      Neuladen in beiden Bereichen und verschwindet mit der Adresse.
//      Die Prognose darunter nennt jedes Jahr bis zur Lebenserwartung, zeichnet
//      bekannte Jahre und Spanne und misst Dynamic Spending an der
//      eingetragenen Entnahme dieses Jahres; bei einem anderen Depot steht
//      statt ihrer ein Hinweis (T-222). Mit drei Jahren Tageswerten eines
//      halb so bewegten Depots nennt sie das Verhältnis und wird schmaler;
//      der Schalter nimmt die Anpassung zurück (T-223). Zuletzt wird der Plan
//      gelöscht.
//  10. Ein Papier mit 60 Tagen Geschichte wird als zu kurz abgewiesen; die
//      Warnung steht auch als Toast da. Dann führt StockInfo zwei Indizes
//      (untergeschoben, der Teststack hat keine): Die Seite rechnet mit dem
//      MSCI ACWI statt mit dem gewählten Papier, der Dividendenzuschlag wirkt,
//      die Wahl des anderen Index übersteht das Neuladen, und sein alter
//      letzter Kurs wird gemeldet. Ohne Index gilt wieder das Papier.
//      Der Index in USD wird mit den Wechselkursen des Teststacks umgerechnet:
//      Die Datenbasis nennt den kürzeren Zeitraum ab 1995 und erklärt
//      die Jahre vor dem Euro. Der Schalter für die Umrechnung zeigt den Index
//      in seiner Währung und übersteht das Neuladen. Ohne Wechselkurse ändern sich die Renditen, und der Hinweis auf
//      fehlende Wechselkursbewegungen erscheint. Zuschlag und Inflation lassen
//      die Börsenjahre des einzelnen Verlaufs stehen; liegt er danach woanders,
//      sagt es ein Hinweis, bis neu ausgelost wird.
//      Fehlt ein Kurs oder Wechselkurs, nennt ein Hinweis in beiden Bereichen
//      die Positionen, ein neuer Plan hält den Teilbetrag nicht fest, und nach
//      „Aktualisieren“ stimmen Depotwert und Entnahme wieder.
//  11. Tablet hoch und quer: Parameter neben dem Ergebnis, Eingaben wirken.
//      Mobilansicht beider Bereiche: kein waagrechtes Scrollen, Fenster
//      „Parameter“ zu; auch in der englischen Oberfläche. Antippen zeigt im
//      einzelnen Verlauf das Jahr unter dem Finger, und es bleibt stehen.
//  12. Der Browser fragt während des ganzen Laufs nur StockPortfolio an.
// Bei jeder Abweichung endet das Skript mit Exit-Code 1.
//
// Voraussetzung:
//   scripts/test-stack.py --stack --run --demo-accounts --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:withdrawal -- <data_dir>/demo-accounts.json [Bildordner]
//
// Die Themen liegen unter withdrawal/ und laufen in dieser Reihenfolge, weil
// spätere auf den Eingaben der früheren aufbauen. Fällt eines aus, laufen die
// übrigen weiter.
//
// Ohne Bildordner entstehen keine Bilder. Deutsche Oberfläche; der Browser
// läuft sichtbar auf dem Hauptmonitor, links bleiben 100 px frei.
import { prepareCheck } from './teststack/check.mjs'
import { checkBase } from './withdrawal/base.mjs'
import { checkCourse } from './withdrawal/course.mjs'
import { checkMobile, checkTablet } from './withdrawal/devices.mjs'
import { checkGoal, checkPossibleRate } from './withdrawal/goal.mjs'
import { checkIndexBasis } from './withdrawal/indexBasis.mjs'
import { checkLifeData, checkMissingLife, resetAccount } from './withdrawal/life.mjs'
import { createWithdrawalView, viewport } from './withdrawal/page.mjs'
import { checkPartialValue } from './withdrawal/partialValue.mjs'
import { checkPlan } from './withdrawal/plan.mjs'
import { checkShortHistory } from './withdrawal/shortHistory.mjs'
import { checkFolding, checkRedraw, checkReloadDuringInput } from './withdrawal/simulation.mjs'
import { checkComparison, checkStrategy } from './withdrawal/strategies.mjs'

/** Alle Themen; jedes beginnt mit dem Stand, den das vorige hinterlässt. */
const topics = [
  resetAccount,
  checkMissingLife,
  checkLifeData,
  checkBase,
  checkStrategy,
  checkComparison,
  checkGoal,
  checkPossibleRate,
  checkCourse,
  checkRedraw,
  checkReloadDuringInput,
  checkFolding,
  checkPlan,
  checkShortHistory,
  checkIndexBasis,
  checkPartialValue,
  checkTablet,
  checkMobile,
]

const stack = prepareCheck({
  usage:
    'Aufruf: npm --prefix frontend run check:withdrawal -- <data_dir>/demo-accounts.json [Bildordner]',
  viewport,
  watchRequests: true,
})
await stack.run('Entnahmeseite wie erwartet.', async () => {
  const { page } = await stack.openWindow()
  await stack.signIn(page)
  const view = createWithdrawalView(stack, page)
  for (const checkTopic of topics) await checkTopic(view)
})
