/** Deutscher Message-Katalog. Source of Truth für Key-Struktur. */
export const de = {
  tradeNotice:
    'Kauf- und Verkaufsbeträge und Stückzahlen zeigen, welche Änderungen rechnerisch nötig wären, um deine selbst gesetzten Ziele zu erreichen. Die App prüft nicht, ob ein Geschäft oder ein Finanzinstrument für dich geeignet ist, und führt keine Orders aus. Prüfe Daten, Kurse, Kosten und Risiken, bevor du handelst.',
  fx: {
    baseCurrency: 'Basiswährung',
    invalidCurrency: 'Bitte eine gültige Basiswährung wählen.',
    changeTitle: 'Basiswährung ändern?',
    changeAction: 'Umstellen',
    changeHint:
      'Die Basiswährung kann jederzeit geändert werden. Cash und absolute Geldschwellen werden dabei umgerechnet.',
    changeConfirm:
      'Von {from} zu {to} wechseln? Cash und absolute Geldschwellen werden umgerechnet; Stückzahlen und Prozentgrenzen bleiben erhalten. Der Verlauf zeigt die Reihe der neuen Währung. Frühere Reihen bleiben gespeichert.',
    changeRate: '1 {from} = {rate} {to}, Kursstand {time}.',
    changeUnavailable:
      'Kein gültiger Devisenkurs für die gespeicherten Geldbeträge. Die Basiswährung wurde nicht geändert.',
    title: 'Devisenkurse',
    retry: 'Devisenkurse erneut laden',
    stalePair: '{pair}: Veralteter Devisenkurs vom {time} wird weiterverwendet.',
    missingPair:
      '{pair}: Kein gültiger Devisenkurs. Betroffene Positionen zählen nicht in Summen und Handelsbeträge.',
    converted: 'Bewertet mit {price} je Stück · {pair}',
    historyUnavailable:
      'Kein Rückblick: Für {pairs} fehlen passende frühere Wechselkurse. Aufgezeichnete Tageswerte erscheinen weiterhin.',
    amountCurrency: 'Betrag in {currency}',
  },
  detailFields: {
    title: 'Zusatzinformationen',
    yes: 'Ja',
    no: 'Nein',
    ter: 'TER',
    ratio: 'Anteil',
    basisPoints: 'Basispunkte',
    millions: 'Mio.',
    amountMillions: '{amount} Mio. {currency}',
    provider: 'Quelle',
    manual: 'Manuell',
    asOf: 'Stand: {value}',
    shadowed: 'Manueller Wert (durch Quelle ersetzt): {value}',
    unavailable: 'Zusatzinformationen sind derzeit nicht verfügbar. Die Kurse bleiben nutzbar.',
    notLoaded: 'Zusatzwerte noch nicht geladen. Lade den Kurs neu.',
    empty: 'Keine weiteren Zusatzinformationen.',
    retry: 'Feldkatalog erneut laden',
  },
  app: {
    title: 'StockPortfolio',
    /*
     * Die Wortmarke in zwei Teilen, zusammengesetzt ergeben sie `title`. Der
     * zweite trägt die Kennfarbe: „Stock" teilen sich beide Apps, farbig gehört
     * der Teil, der sie unterscheidet. Getrennt im Katalog und nicht im
     * Template zerschnitten, damit die Teilung mit dem Namen wandert.
     */
    brandLead: 'Stock',
    brandAccent: 'Portfolio',
  },
  auth: {
    loading: 'Anmeldung wird geprüft …',
    setupTitle: 'Erstes Admin-Konto einrichten',
    setupHint: 'Lege das erste Admin-Konto für diese Installation an.',
    setupCode: 'Einrichtungscode',
    setupCodeHelp:
      'Den Code findest du im Log von StockPortfolio in der Zeile „StockPortfolio setup code: …“. Unter Unraid: Reiter „Docker“, auf das StockPortfolio-Symbol klicken, „Logs“ wählen. Mit Docker: docker logs <Containername>, zum Beispiel docker logs stockportfolio. Solange es kein Admin-Konto gibt, entsteht bei jedem Neustart ein neuer Code; verwende immer den neuesten. Nach dem Anlegen des Admin-Kontos erscheint diese Seite nicht mehr.',
    username: 'Benutzername',
    password: 'Passwort',
    newPassword: 'Neues Passwort',
    passwordRequirements:
      '12 bis 1024 Zeichen, mindestens ein Großbuchstabe, eine Zahl und ein Sonderzeichen.',
    createAdmin: 'Admin-Konto anlegen',
    loginTitle: 'Anmelden',
    login: 'Anmelden',
    investmentNotice:
      'StockPortfolio berechnet Depotwerte und Abweichungen aus deinen Beständen, deinen selbst festgelegten Zielen und Toleranzbändern sowie externen Kursdaten.\n\nDie Statussymbole ↓ und ↑ zeigen Abweichungen von deinen selbst gesetzten Zielen und Grenzwerten. Kauf- und Verkaufsbeträge und Stückzahlen zeigen, welche Änderungen **rechnerisch** nötig wären, um diese Ziele zu erreichen.\n\nDie App **prüft nicht**, ob ein Geschäft oder ein Finanzinstrument für dich geeignet ist, und **führt keine Orders aus**.\n\nKurse und Berechnungen können verzögert, unvollständig oder fehlerhaft sein. **Prüfe Daten, Kurse, Kosten und Risiken, bevor du handelst.**',
    investmentConfirm: 'Ich habe den Hinweis gelesen.',
    logout: 'Abmelden',
    accountMenu: 'Konto {username}: Menü öffnen',
    signedInAs: 'Angemeldet als {username}',
    changeTitle: 'Passwort ändern',
    changeHint: 'Für dieses Konto ist vor der weiteren Nutzung ein neues Passwort nötig.',
    changePassword: 'Passwort speichern',
    unavailableTitle: 'Anmeldung nicht erreichbar',
    unavailableHint:
      'Die StockPortfolio-API antwortet nicht. Prüfe den Dienst und versuche es erneut.',
    retry: 'Erneut versuchen',
    adminHint: 'Benutzerkonten und Zugänge dieser Instanz verwalten.',
    manageUsers: 'Benutzerverwaltung öffnen',
    usersHint: 'Konten dieser Instanz anlegen, Passwörter zurücksetzen und Zugänge deaktivieren.',
    createUserTitle: 'Konto anlegen',
    createUserHint: 'Vergib einen Benutzernamen, ein vorläufiges Passwort und eine Rolle.',
    accountsTitle: 'Vorhandene Konten',
    createUser: 'Konto anlegen',
    temporaryPassword: 'Temporäres Passwort',
    temporaryPasswordHelp:
      'Du vergibst dieses Passwort für die erste Anmeldung oder nach einem Zurücksetzen. Die Person muss es beim nächsten Login ändern.',
    role: 'Rolle',
    userRole: 'Nutzer',
    adminRole: 'Admin',
    active: 'Aktiv',
    inactive: 'Deaktiviert',
    passwordChangePending: 'Beim nächsten Login ist ein Passwortwechsel nötig.',
    resetPassword: 'Passwort zurücksetzen',
    saveTemporaryPassword: 'Neues Passwort setzen',
    yourAccount: 'Dein Konto',
    changeOwnPassword: 'Passwort ändern',
    currentPassword: 'Bisheriges Passwort',
    repeatPassword: 'Neues Passwort wiederholen',
    saveOwnPassword: 'Passwort ändern',
    ownPasswordChanged: 'Dein Passwort ist geändert. Andere Browser sind abgemeldet.',
    deactivate: 'Deaktivieren',
    reactivate: 'Reaktivieren',
    deactivateTitle: 'Konto „{username}“ deaktivieren?',
    deactivateText:
      'Das Konto wird überall abgemeldet und kann sich nicht mehr anmelden. Seine Depots bleiben erhalten; „Reaktivieren“ hebt es wieder auf.',
    loadingUsers: 'Konten werden geladen …',
    errors: {
      request_failed: 'Die Anfrage ist fehlgeschlagen. Bitte versuche es erneut.',
      invalid_credentials: 'Benutzername, Passwort oder Einrichtungscode stimmen nicht.',
      invalid_username:
        'Der Benutzername muss 3 bis 64 Zeichen aus Buchstaben, Zahlen, Punkt, Bindestrich oder Unterstrich enthalten.',
      invalid_password:
        'Das Passwort braucht 12 bis 1024 Zeichen, einen Großbuchstaben, eine Zahl und ein Sonderzeichen.',
      rate_limited: 'Zu viele Fehlversuche. Bitte warte und versuche es später erneut.',
      setup_closed: 'Die Ersteinrichtung ist bereits abgeschlossen.',
      invalid_origin: 'Die Browseradresse stimmt nicht mit der Serverkonfiguration überein.',
      username_taken: 'Dieser Benutzername ist bereits vergeben.',
      last_admin: 'Das letzte aktive Admin-Konto kann nicht deaktiviert werden.',
      forbidden: 'Für diese Aktion fehlen Admin-Rechte.',
      unauthorized: 'Die Sitzung ist abgelaufen. Bitte melde dich erneut an.',
      invalid_current_password: 'Das bisherige Passwort stimmt nicht. Es wurde nichts geändert.',
      password_mismatch:
        'Neues Passwort und Wiederholung stimmen nicht überein. Es wurde nichts geändert.',
    },
  },
  nav: {
    dashboard: 'Dashboard',
    rebalancing: 'Rebalancing',
    instruments: 'Assets',
    withdrawal: 'Entnahme',
    settings: 'Einstellungen',
    users: 'Benutzerverwaltung',
  },
  actions: {
    refresh: 'Aktualisieren',
    save: 'Speichern',
    cancel: 'Abbrechen',
    delete: 'Löschen',
    close: 'Schließen',
    toggleTheme: 'Theme wechseln',
    addPosition: 'Position hinzufügen',
    exportJson: 'JSON exportieren',
    importJson: 'JSON importieren',
  },
  groups: {
    stocks: 'Aktien',
    etfs: 'ETFs',
    bonds: 'Anleihen',
    metals: 'Edelmetalle',
    moneymarket: 'Geldmarkt',
    cash: 'Cash',
  },
  // Die Badges zeigen nur Symbol und Farbe (Mike, 2026-10-01): ↓ unter Ziel,
  // ↑ über Ziel, ✓ OK, → knapp an der Grenze. Die Texte hier sind ihr
  // zugänglicher Name und Tooltip; erklärt werden sie unter `hints.status`.
  startup: {
    noApiUrlTitle: 'Keine API-Adresse gesetzt',
    noApiUrlBody:
      'StockPortfolio holt seine Kurse von einer StockInfo-Instanz; ohne deren Adresse gibt es nichts zu rechnen. Setze STOCKINFO_API_URL am StockPortfolio-Server: im Container als Umgebungsvariable, in der Entwicklung in der Datei .env im Projektordner. Der Server muss StockInfo unter dieser Adresse erreichen; der Browser braucht sie nicht.',
    noApiUrlRepo: 'StockInfo: https://github.com/MikeMitterer/stockinfo',
  },

  privateData: {
    title: 'Depotdaten nicht gespeichert',
    conflict:
      'Der Stand wurde in einem anderen Browser geändert. Deine letzte Änderung wurde nicht gespeichert. Lade den aktuellen Serverstand neu und wiederhole sie bei Bedarf.',
    unavailable:
      'Die Konto-API ist nicht erreichbar oder die Sitzung ist abgelaufen. Änderungen sind derzeit nicht möglich. Lade die Seite neu, sobald die Verbindung wieder besteht.',
    rejected:
      'Die Konto-API hat die Änderung abgelehnt. Sie wurde nicht gespeichert. Lade den Serverstand neu und prüfe deine Berechtigung und Eingabe.',
    reload: 'Serverstand neu laden',
  },

  legacy: {
    title: 'Vorhandene Browserdepots',
    intro:
      'In diesem Browser liegen Depots aus der Zeit vor den Benutzerkonten. Nur das Einrichtungskonto darf sie übernehmen.',
    alreadyImported:
      'Der einmalige Altimport wurde bereits durchgeführt. Weitere Depots aus diesem Browser kannst du einzeln als Datei sichern und anschließend im Konto wiederherstellen.',
    source: 'Quelle',
    browser: 'Dieses Browserprofil',
    target: 'Zielkonto',
    portfolios: 'Depots',
    positions: 'Positionen',
    importHint:
      'Die Übernahme ergänzt die Depots auf dem Server. Vorhandene Serverdepots und Einstellungen bleiben erhalten. Der Vorgang ist nur einmal möglich. Ohne Übernahme bleiben die Daten in diesem Browserprofil über Browserwerkzeuge lesbar.',
    restoreHint:
      'Ein weiterer pauschaler Import ist gesperrt. Exportiere jedes benötigte Depot und spiele die Datei über Backup/Wiederherstellung ein.',
    import: 'Depots jetzt übernehmen',
    export: 'Datei exportieren',
    later: 'Später entscheiden',
    discard: 'Lokale Depots verwerfen',
    discardTitle: 'Lokale Depots verwerfen?',
    discardText: 'Die Depots und ihre Tageswerte in diesem Browser werden endgültig gelöscht.',
    discardAction: 'Verwerfen',
  },

  valueHistory: {
    partialRates:
      'Der Rückblick reicht nur von {from} bis {to}: Für die übrigen Tage fehlen Wechselkurse.',
    heading: 'Wertverlauf',
    chartLabel: 'Wertverlauf {change}',
    empty: 'Noch kein Verlauf — sobald Kurse geladen sind, entsteht er.',
    captionFrom:
      'Kräftig ab {date}: tatsächlich festgehaltene Tageswerte. Blass: der heutige Bestand gegen alte Kurse gerechnet — kein Verlauf des Depots, sondern ein Rückblick auf die heutige Aufteilung.',
    captionBacktestOnly:
      'Blass: der heutige Bestand gegen alte Kurse gerechnet — kein Verlauf des Depots, sondern ein Rückblick auf die heutige Aufteilung. Ab heute hält die App zusätzlich den tatsächlichen Tageswert fest.',
    captionReal:
      'Nur die tatsächlich festgehaltenen Tageswerte ab {date} — was hier steht, stand so auch da. Der gerechnete Rückblick bleibt in diesem Ausschnitt außen vor.',
    periodReal: 'Echt',
    periodRealDisabled:
      'Dieser Ausschnitt zeigt nur tatsächlich festgehaltene Tageswerte. Dafür braucht es mindestens zwei — aus einem einzigen entsteht keine Linie. Die App hält ab jetzt täglich einen fest; frühere lassen sich unter Einstellungen → Daten importieren.',
  },

  referenceIndex: {
    heading: 'Referenzindex',
    hint: 'Vergleichslinie im Gesamtwert-Diagramm, etwa der FTSE All-World. ISIN oder Ticker eines Papiers, das StockInfo kennt — es muss nicht im Depot liegen. Die Linie beginnt am ersten gezeigten Tag beim Depotwert und folgt dann dem Index; liegt sie darüber, lief der Index im Zeitraum besser.',
    placeholder: 'ISIN oder Ticker, z. B. IE00BK5BQT80',
    apply: 'Übernehmen',
    remove: 'Entfernen',
    none: 'Kein Referenzindex festgelegt.',
    current: '{name} ({key}, {currency})',
    noClient: 'Ohne StockInfo-Verbindung lässt sich kein Referenzindex prüfen.',
    catalogueFailed: 'Der StockInfo-Katalog ließ sich nicht laden: {reason}',
    empty: 'Bitte eine ISIN oder einen Ticker eingeben.',
    unknown: '„{query}“ ist in StockInfo nicht bekannt. Das Papier muss dort aufgenommen sein.',
    ambiguous:
      'Der Ticker passt zu mehreren Listings ({candidates}). Bitte das vollständige Symbol oder die ISIN angeben.',
    quote: 'Für das Papier liefert StockInfo keinen Kurs: {reason}',
    legendSnapshots: 'Depot (festgehalten)',
    legendBacktest: 'Depot (Rückblick)',
    legendReference: '{name} (normiert)',
    noRates:
      '{name} notiert in {currency}, das Depot in {base}. Passende frühere Wechselkurse fehlen — deshalb keine Vergleichslinie.',
    partialRates:
      'Für {name} gibt es Wechselkurse nur von {from} bis {to}. Für die übrigen Tage fehlt die Vergleichslinie.',
    noHistory: 'Für {name} liefert StockInfo keinen Kursverlauf — deshalb keine Vergleichslinie.',
    noOverlap: 'Für {name} gibt es im gezeigten Zeitraum keinen Kursverlauf.',
  },

  seed: {
    portfolioName: 'Mein Depot',
    demoName: 'Beispiel-Depot',
    cashAccount: 'Verrechnungskonto',
  },

  suggestion: {
    buy: 'Unter Ziel',
    sell: 'Über Ziel',
    ok: 'OK',
    near: 'Knapp an der Grenze',
    rebalancingOff: 'Rebalancing aus – Abweichung erlaubt',
    belowMinTradeMark: 'min',
    belowMinTrade: 'Außerhalb des Bandes, aber unter dem Mindest-Handelsvolumen.',
  },
  kpi: {
    total: 'Gesamtwert',
    investmentReserve: 'Investitionsreserve',
    investmentReserveHint: 'Geldmarkt + Cash − Sicherheitspuffer',
    investmentReservePercent: 'Reserve in %',
    securityBufferHint: 'Sicherheitspuffer: {buffer}',
    dataStatus: 'Datenlage',
    dataComplete: 'Vollständig',
    dataIncomplete: '{count} unvollständig',
  },
  table: {
    symbol: 'Symbol',
    position: 'Position',
    name: 'Bezeichnung',
    units: 'Bestand',
    price: 'Kurs',
    marketValue: 'Marktwert',
    actualPercent: 'IST\u00a0%',
    targetPercent: 'Ziel\u00a0%',
    delta: 'Delta',
    status: 'Status',
    quoteAge: 'Kurs vor {minutes} Min.',
    quoteAgeStale: 'Kurs veraltet',
    openDetails: 'Details anzeigen',
    collapseAllGroups: 'Alle Gruppen schließen',
    expandAllGroups: 'Alle Gruppen öffnen',
    quoteMissing: 'Kein Kurs verfügbar',
  },
  drilldown: {
    editHeading: 'Position bearbeiten',
    openDetails: 'Positionsdetails anzeigen',
    closeDetails: 'Positionsdetails schließen',
    sections: 'Positionsdetails',
    sectionPortfolio: 'Bewertung',
    sectionHistory: 'Kursverlauf',
    sectionAsset: 'Informationen',
    sectionDetails: 'Zusatzinformationen',
    tradeSimulator: 'Trade-Simulator',
    tradeSimulatorHint: 'Positive Anzahl = Kauf, negative = Verkauf',
    tradeUnits: 'Stück',
    tradeApply: 'Übernehmen',
    projectedActual: 'Neues IST',
    projectedDelta: 'Neues Delta',
    volatility: 'Volatilität',
    optimalUnits: 'Bestand optimal',
    deltaEuro: 'Delta',
    lowerBand: 'Untergrenze',
    upperBand: 'Obergrenze',
    reportingFundCheck: 'myOEKB — Meldefond-Check',
    notes: 'Notizen',
    displayName: 'Bezeichnung',
    group: 'Gruppe',
    enabled: 'Aktiv',
    rebalancing: 'Rebalancing',
    rebalancingOnHint: 'Die Position zeigt ↓ oder ↑, sobald sie ihr Band verlässt.',
    rebalancingOffHint:
      'Die Position darf vom Ziel abweichen, etwa weil sie zum Rebalancen dient: ↔ statt ↓/↑. Ziel und Rechnung bleiben.',
  },
  bands: {
    lower: 'Lower Band',
    upper: 'Upper Band',
    unit: '%',
  },
  refresh: {
    justNow: 'gerade eben',
    ago: 'vor {value}',
    minutesShort: '{n} Min',
    hoursShort: '{n} Std',
    never: 'noch nie',
  },

  /**
   * Anzahl mit Einheit. Die Pluralform gehört in den Katalog, nicht in den
   * Code — welche Formen eine Sprache hat, weiß nur die Sprache selbst.
   */
  units: {
    positions: '{count} Position | {count} Positionen',
    days: '{count} Tag | {count} Tage',
    quotes: '{count} Kurs | {count} Kurse',
    assets: '{count} Asset | {count} Assets',
  },

  history: {
    heading: 'Kursverlauf',
    columnTitle: 'Verlauf {period}',
    short: { d1: '1T', w1: '1W', m1: '1M', m3: '3M', y1: '1J', max: 'Max' },
    periodNames: { day: 'Ein Tag', week: 'Eine Woche', month: 'Ein Monat' },
    periodHeading: 'Verlauf in der Tabelle',
    periodHint:
      'Zeitraum der kleinen Linie neben dem Kurs. „Ein Tag" zeigt keinen Verlauf, sondern die Veränderung vom letzten Handelstag auf heute.',
    none: 'Für dieses Papier liegt kein Verlauf vor.',
    sinceStart: 'Seit Beginn',
    chartLabel: 'Kursverlauf {change}',
    periodGroup: 'Zeitraum',
    axisHint: 'Links die Kurse, rechts die Veränderung seit dem {date}.',
  },

  currency: {
    badgeTitle: 'Kein verwendbarer Devisenkurs für {currency} — zählt nicht in die Summen',
    statusForeign: 'Devisenkurs fehlt',
    notCounted: 'zählt nicht mit',
    missingQuote: 'Kein gültiger Kurs — zählt nicht mit',
    inactive: 'inaktiv',
    warningTitle: 'Fremde Währung',
    warningBody:
      'Für die Umrechnung nach {base} fehlen gültige Devisenkurse: {list}. Betroffene Positionen zählen nicht in die Summen.',
    verb: 'notiert | notieren',
    counts: 'zählt | zählen',
  },

  /*
   * Meldungen zu StockInfo. Die Codes `stockinfo_*` liefert der eigene Server,
   * der StockInfo-Abfragen weiterleitet (T-82).
   */
  errors: {
    noResponse: 'Keine Antwort von {url}: {detail}',
    network: 'Netzwerkfehler',
    staleQuote: 'Ein veralteter Kurs wird verwendet.',
    invalidResponse:
      'Ungültige StockInfo-Antwort: Feld „{field}“ fehlt oder ist ungültig. Der Kurs wird nicht übernommen.',
    indexNotHoldable: '„{name}“ ist ein Index und gehört nicht in den Bestand.',
    unsupportedIdentity:
      'StockInfo liefert eine nicht unterstützte Identität: „{kind}“. Der Kurs wird nicht übernommen.',
    stockinfo: {
      stockinfo_unreachable:
        'StockInfo ist vom StockPortfolio-Server aus nicht erreichbar. Prüfe STOCKINFO_API_URL und ob StockInfo läuft.',
      stockinfo_timeout: 'StockInfo hat nicht rechtzeitig geantwortet.',
      stockinfo_not_configured: 'STOCKINFO_API_URL ist am StockPortfolio-Server nicht gesetzt.',
    },
    /*
     * StockInfos Fehler als Kennung (`code`) mit Werten (`params`); den Satz
     * bildet StockPortfolio selbst (T-117). Kennungen und Platzhalter folgen
     * dem StockInfo-Katalog `errors.reason` und `migration.reason` in
     * dashboard/src/i18n. Die Gate-Kennungen `migration_pending`,
     * `startup_running` und `startup_failed` kommen bei 503 als `detail`.
     */
    reason: {
      quote_unavailable:
        'StockInfo konnte bei keiner Quelle nachsehen: {identifier}. Ob es das Papier gibt, ist damit offen.',
      instrument_not_found:
        'Zu {identifier} hat keine der in StockInfo eingerichteten Quellen ein Wertpapier gefunden.',
      unsupported_instrument_type:
        '{symbol} ist ein {instrument_type}. Diese Gattung nimmt StockInfo derzeit nicht auf.',
      quote_currency_mismatch:
        '{symbol} notiert in {expected}, die Quelle lieferte {delivered}. Das ist ein anderes Instrument.',
      identity_conflict:
        'In StockInfo beanspruchen zwei gespeicherte Einträge dieselbe Identität ({identity}). Das muss in StockInfo bereinigt werden.',
      symbol_ambiguous: 'Symbol „{symbol}“ ist mehrdeutig. Kein eindeutiger Kurs verfügbar.',
      invalid_isin_format: '{isin} hat nicht das Format einer ISIN.',
      invalid_symbol_format: '{symbol} hat nicht das Format eines Symbols.',
      daily_series_not_found:
        'Für {identifier} führt keine der in StockInfo eingerichteten Quellen eine Kurshistorie.',
      daily_source_unavailable:
        'Die Kurshistorie zu {identifier} war nicht abrufbar. Mindestens eine Quelle hat nicht geantwortet.',
      fx_pair_not_found:
        'Keine der in StockInfo eingerichteten Quellen führt den Kurs {base}/{quote}.',
      fx_source_unavailable:
        'Der Kurs {base}/{quote} war nicht abrufbar. Mindestens eine Quelle hat nicht geantwortet.',
      invalid_currency_code: '{base} und {quote} müssen dreibuchstabige Währungscodes sein.',
      identifier_empty: 'Es wurde nichts eingegeben.',
      identifier_unknown_form: '{identifier} ist weder eine ISIN noch ein Symbol mit Börsenkürzel.',
      exchange_not_covered:
        'Für den Handelsplatz {mic} ist in StockInfo keine Kursquelle verfügbar.',
      ambiguous_exchange_suffix:
        'Das Börsenkürzel im Symbol passt auf mehrere Handelsplätze. Welcher gemeint ist, sagt die Eingabe nicht.',
      symbol_without_exchange_suffix:
        'Dem Symbol fehlt das Börsenkürzel. Aus ihm allein lässt sich der Handelsplatz nicht ableiten.',
      unknown_exchange_suffix:
        'Das Börsenkürzel im Symbol ist unbekannt und lässt sich keinem Handelsplatz zuordnen.',
      non_canonical_ticker:
        'Der Ticker entspricht nicht der kanonischen Schreibweise des Handelsplatzes.',
      migration_pending:
        'StockInfo wartet auf eine Datenmigration und beantwortet bis dahin keine Abfragen.',
      startup_running: 'StockInfo startet noch. Bitte gleich noch einmal versuchen.',
      startup_failed: 'StockInfo konnte nicht starten und beantwortet keine Abfragen.',
      contract_unavailable: 'StockInfo kann seine Feldbeschreibung gerade nicht lesen.',
      /*
       * Ab hier Kennungen von StockInfo-Wegen, die StockPortfolio heute nicht
       * aufruft (Zeitfenster der Historie, Bestandspflege, Detailwerte, Umzug,
       * Sicherungen, Diagnose). Sie stehen hier, damit ein neuer Weg sofort
       * einen eigenen Satz zeigt statt des allgemeinen (T-138).
       */
      invalid_timestamp: '„{name}“ ist kein ISO-8601-Zeitpunkt: {value}.',
      time_range_reversed: 'Der Beginn {from} liegt nach dem Ende {to}.',
      isin_or_symbol_required: 'StockInfo braucht genau eines: ISIN oder Symbol.',
      refresh_in_progress: 'In StockInfo läuft bereits eine Aktualisierung aller Papiere.',
      instrument_not_stored: '{identifier} ist nicht im Bestand von StockInfo.',
      listing_not_found: 'Zu dieser Listing-Kennung gibt es in StockInfo kein Papier.',
      isin_taken: 'Die ISIN {isin} gehört in StockInfo bereits zu einem anderen Papier.',
      detail_number_required: '{field}: Hier ist eine endliche Zahl nötig.',
      detail_below_minimum: '{field}: Der Wert liegt unter dem Minimum {minimum}.',
      detail_above_maximum: '{field}: Der Wert liegt über dem Maximum {maximum}.',
      detail_boolean_required: '{field}: Hier ist Ja oder Nein nötig.',
      detail_text_required:
        '{field}: Hier ist ein nicht leerer Text nötig (höchstens {max_length} Zeichen).',
      detail_currency_code_required: '{field}: Hier ist ein dreistelliger Währungscode nötig.',
      detail_currency_required: '{field}: Der Betrag braucht eine Währung.',
      detail_currency_not_allowed: '{field}: Dieses Feld trägt keine Währung.',
      detail_not_declared: '{field}: Dieses Feld gibt es für dieses Papier nicht.',
      detail_not_editable: '{field}: Dieses Feld lässt sich nicht von Hand ändern.',
      migration_not_pending:
        'In StockInfo steht kein Umzug aus, oder Umzug beziehungsweise Start laufen bereits.',
      backup_not_found: 'Eine StockInfo-Sicherung namens {name} gibt es nicht.',
      backup_incompatible:
        'Die Sicherung {name} passt nicht zur laufenden StockInfo-Instanz. Den Grund nennt die Liste der Sicherungen in StockInfo.',
      backup_schema_too_new:
        'Die Sicherung {name} stammt aus einer neueren StockInfo-Version und lässt sich dort nicht einspielen.',
      restore_failed:
        'StockInfo konnte die Sicherung {name} beim Start nicht einspielen. Das Serverprotokoll von StockInfo nennt den Grund.',
      provenance_mismatch:
        'Der Bestand von StockInfo stammt aus der Quellenlage {stamped}, die Instanz läuft unter {running}.',
      unknown: 'StockInfo meldet einen Fehler, den StockPortfolio nicht kennt: {code}.',
    },
  },

  notify: {
    quotesMissingTitle: 'Kurse fehlen',
    historyFailed: 'Kursverlauf konnte nicht geladen werden',
    assetsFailed: 'Instrumente konnten nicht geladen werden',
    noClient: 'Kein API-Client verfügbar',
    apiOfflineTitle: 'StockInfo nicht erreichbar',
    apiOfflineBody:
      'Bis dahin gelten die zuletzt geladenen Kurse weiter; ihr Alter steht in der Statusleiste.',
    apiOfflineRetry: 'Erneut prüfen',
    apiOfflineSettings: 'Zur Statusseite',
    unknownError: 'Unbekannter Fehler',
    quotesMissingBody: '{quotes} konnten nicht geladen werden — {details}',
    targetsExceededTitle: 'Ziele über 100 %',
    targetsExceededBody:
      'Die Ziel-Anteile summieren sich auf {sum} — mehr als 100 %. Solange das so ist, sind die Kauf- und Verkaufsbeträge nicht schlüssig.',
    assetsFailedTitle: 'Assets konnten nicht geladen werden',
    backupTitle: 'Backup',
    doneTitle: 'Erledigt',
    // Beschriftung der Restzeit am Balken einer Meldung. Steht hier einmal,
    // weil sie in der ganzen App gleich lautet — das Fundament nimmt sie
    // deshalb bewusst als eigenen Parameter und nicht je Meldung entgegen.
    closesIn: 'schließt in {n} s',
    close: 'Meldung schließen',
  },

  settings: {
    sectionLabel: 'Bereich der Einstellungen',
    tabs: {
      calc: 'Berechnung',
      life: 'Entnahme',
      theme: 'Theme',
      language: 'Sprache',
      links: 'Links',
      notifications: 'Meldungen',
      data: 'Daten',
      backup: 'Backup',
      about: 'About',
    },
    triggerHeading: 'Auslöser',
    trigger: {
      bands: 'Toleranzbänder',
      calendar: 'Fester Termin',
      both: 'Bänder und Termin',
    },
    triggerHint: {
      bands: 'Ausgleich, sobald ein Anteil sein Band verlässt — laufend, ohne Kalender.',
      calendar: 'Ausgleich nur zum Termin, dann aber jede Abweichung vom Ziel.',
      both: 'Bänder gelten laufend; der Termin nimmt zusätzlich die kleineren Abweichungen mit.',
    },
    intervalMonths: 'Abstand (Monate)',
    intervalHint: '12 = jährlich, 6 = halbjährlich, 3 = quartalsweise.',
    refreshHeading: 'Kurse aktualisieren',
    autoOnLoad: 'Beim Öffnen einer Ansicht aktualisieren',
    autoOnLoadHint:
      'Holt die Kurse, sobald das Depot oder der Ausgleich geöffnet wird. Abgeschaltet kommen neue Kurse nur noch auf Knopfdruck.',
    staleAfter: 'Kurse gelten als alt nach (Minuten)',
    staleAfterHint:
      'Jünger als das, wird beim Öffnen nichts geholt — sonst löste jeder Wechsel zwischen den Ansichten einen vollen Abruf aus. „Aktualisieren" in der Kopfzeile übergeht die Frist und holt immer frische Kurse.',
    lastRebalanced: 'Zuletzt ausgeglichen ({depot})',
    markToday: 'Heute',
    neverRebalanced: 'Noch nie ausgeglichen — der Termin gilt als fällig.',
    dueSince: 'Seit {days} Tagen fällig.',
    dueIn: 'Noch {days} Tage — nächster Termin {date}.',
    bandsHeading: 'Toleranzbänder',
    lowerHint:
      'Unterschreitet der Marktwert das Ziel um mehr als diesen Anteil → Status ↓ (unter Ziel).',
    upperHint:
      'Überschreitet der Marktwert das Ziel um mehr als diesen Anteil → Status ↑ (über Ziel).',
    metricsHeading: 'Liquidität',
    securityBuffer: 'Sicherheitspuffer',
    minTradeSize: 'Mindest-Handelsvolumen',
    minTradeUnset: 'Aus — jede Abweichung außerhalb des Bandes wird gemeldet.',
    amountMode: 'Einheit für {label}',
    bufferPercent: '% vom Gesamtwert',
    bufferAbsolute: 'Fester Betrag (€)',
    bufferUnset: 'Nicht festgelegt — die ganze Liquidität gilt als Reserve.',
    bufferEquals: 'Entspricht derzeit {amount}.',
    notificationsHeading: 'Anzeigedauer',
    notificationSeconds: 'Meldungen ausblenden nach (s)',
    notificationKeep: 'Bleiben stehen, bis die Ursache behoben ist oder du sie wegklickst.',
    notificationAuto: 'Blenden sich selbst aus — früher, wenn die Ursache vorher wegfällt.',
    statusLabelsHeading: 'Text im Status',
    statusLabel: {
      buy: 'Kaufen (↓)',
      sell: 'Verkaufen (↑)',
      hold: 'Halten (✓ und →)',
    },
    statusLabelPlaceholder: 'z. B. {example}',
    statusLabelHint:
      'Ersetzt den Punkt im Status-Badge, das Symbol bleibt dahinter. Leer lassen, um den Punkt zu behalten.',
    statusLabelTooWide: 'Zu breit für den Status — nicht gespeichert. Bitte kürzer.',
    themeHeading: 'Theme',
    themeNames: {
      classic: 'Classic',
      macos: 'macOS',
      slate: 'Slate',
      ocean: 'Ocean',
      forest: 'Forest',
      mangolila: 'MangoLila',
      amber: 'Amber',
      petrol: 'Petrol',
      aurora: 'Aurora',
      carbon: 'Carbon',
      paper: 'Paper',
      sepia: 'Sepia',
      meadow: 'Meadow',
      mono: 'Mono',
    },
    themeHints: {
      classic: 'Dunkel, neutralgrau',
      macos: 'Dunkel in den Systemfarben von macOS — Leisten heller als der Inhalt',
      slate: 'Dunkel, kühles Blaugrau — Leisten tiefer als der Inhalt',
      ocean: 'Dunkel, blaustichig',
      forest: 'Dunkel, grünstichig',
      mangolila: 'Dunkel, warmes Anthrazit — Kopf hell, Fuß tief, Koralle als einzige Farbe',
      petrol: 'Dunkel, kühles Blaugrün — warmer Akzent',
      amber: 'Dunkel, warmes Bernstein — violetter Akzent',
      aurora: 'Dunkel, Violett — Leisten mit Farbschleier',
      carbon: 'Fast schwarz, kontraststark — Leisten heller als der Inhalt',
      paper: 'Hell, warmes Off-White',
      sepia: 'Heller Inhalt zwischen dunklen Leisten',
      meadow: 'Hell, kühles Grün — Leisten in Tannengrün',
      mono: 'Hell, nahezu farblos',
    },
    themeActive: 'aktiv',
    languageHeading: 'Sprache',
    languageHint:
      'Gilt für Beschriftungen, Zahlen und Datumsangaben. Die Wahl bleibt in diesem Browser gespeichert; ohne eigene Wahl entscheidet die Spracheinstellung des Browsers.',
    linksHeading: 'Externe Links',
  },

  statusPage: {
    title: 'Status',
    heading: 'StockInfo-API',
    recheck: 'Erneut prüfen',
    address: 'Adresse',
    noAddress: 'Keine Adresse konfiguriert',
    dashboard: 'Dashboard',
    state: 'Zustand',
    version: 'Version',
    latency: 'Antwortzeit',
    latencyUnit: '{ms} ms',
    checked: 'Geprüft',
    reason: 'Grund',
    reports: '— meldet „{status}"',
    offlineHint:
      'Ohne die API gibt es keine Kurse und damit keine Kennzahlen. Die zuletzt geladenen Kurse bleiben gespeichert und werden weiter verwendet — erkennbar am Alter in der Statusleiste.',
    states: {
      unknown: 'noch nicht geprüft',
      checking: 'wird geprüft …',
      online: 'erreichbar',
      offline: 'nicht erreichbar',
    },
  },

  portfolios: {
    heading: 'Depots',
    intro:
      'Mehrere Depots nebeneinander — etwa eines für die Kinder oder eine Variante zum Durchrechnen. Gerechnet wird immer nur mit dem aktiven; sein Name steht in der Statuszeile am unteren Rand. Basiswährung, Sicherheitspuffer und Mindesthandelsbetrag gehören zum jeweiligen Depot. Toleranzbänder und Darstellung gelten gemeinsam.',
    active: 'aktiv',
    namePlaceholder: 'Name des Depots',
    newPlaceholder: 'Name des neuen Depots',
    create: 'Depot anlegen',
    switch: 'Wechseln',
    lastRemains: 'Das letzte Depot bleibt bestehen',
    changed: 'geändert {age}',
    deleteTitle: 'Depot „{name}“ löschen?',
    deleteText: '{positions}, Einstellungen und Tageswerte gehen endgültig verloren.',
  },

  performanceImport: {
    heading: 'Depotentwicklung importieren',
    intro:
      'Übernimmt frühere Tageswerte aus Portfolio Performance in das aktive Depot. Exportiere dort im Performance-Diagramm über „Daten exportieren“ den Eintrag „Gesamtportfolio“; der Berichtszeitraum bestimmt, wie weit die Werte zurückreichen.',
    choose: 'CSV-Datei wählen …',
    period: 'Zeitraum',
    periodValue: '{from} bis {to}',
    taken: 'Wird übernommen',
    skipped: 'Übersprungen',
    skippedValue: '{days}: Dafür gibt es eigene Aufzeichnungen, sie bleiben unverändert.',
    lastValue: 'Letzter Wert',
    currency:
      'Die Datei nennt keine Währung. Die Beträge gelten als {currency}, die Währung dieses Depots.',
    deviation:
      'An den Tagen, die StockPortfolio selbst aufgezeichnet hat, weicht die Datei im Mittel um {percent} ab. Prüfe, ob Depot und Währung stimmen.',
    apply: 'Werte übernehmen',
    done: '{days} übernommen. Der Wertverlauf im Dashboard zeigt sie jetzt.',
    failed: 'Die Werte ließen sich nicht übernehmen: {reason}',
    errors: {
      columns:
        'Diese Datei enthält nicht die Spalten Datum, Wert, Zugänge und Abgänge. Exportiere „Gesamtportfolio“, nicht die Diagrammdaten; Portfolio Performance muss auf Deutsch oder Englisch eingestellt sein.',
      date: 'Zeile {line}: „{value}“ ist kein lesbares Datum. Es wurde nichts übernommen.',
      duplicate:
        'Zeile {line}: Der Tag {value} steht doppelt in der Datei. Es wurde nichts übernommen.',
      amount:
        'Zeile {line}: „{value}“ ist kein lesbarer Betrag. Es wurde nichts übernommen. Blendet Portfolio Performance Beträge aus, schalte das vor dem Export ab.',
      empty: 'Die Datei enthält keinen Tag mit einem Depotwert über null.',
    },
  },

  backup: {
    heading: 'Backup und Wiederherstellung',
    intro:
      'Depot und Einstellungen liegen in deinem Konto auf dem Server. Die Backup-Datei ist eine zusätzliche Sicherung, die du selbst aufbewahrst. Kurse sind nicht enthalten — die holt die App ohnehin neu.',
    download: 'Backup',
    restore: 'Backup einspielen …',
    confirmHeading: 'Dieses Backup einspielen?',
    portfolio: 'Depot',
    positions: 'Positionen',
    hidden: 'Ausgeblendet',
    valueHistory: 'Tageswerte',
    ofWhichCash: 'davon Cash',
    savedAt: 'Backup vom',
    appVersion: 'App-Fassung',
    unknown: 'unbekannt',
    replaceWarning:
      'Das aktuelle Depot mit {positions} und alle Einstellungen werden dabei ersetzt. Das lässt sich nicht rückgängig machen — bei Zweifeln vorher ein eigenes Backup herunterladen.',
    indexDropped:
      'Nicht übernommen: {names}. Ein Index ist ein Vergleichswert und gehört nicht in den Bestand.',
    replaceNow: 'Jetzt ersetzen',
    replaceTitle: 'Aktuelles Depot ersetzen?',
    replaceText:
      '„{name}“ mit {positions}, Tageswerten und Asset-Auswahl sowie alle Einstellungen werden durch das Backup ersetzt.',
    alsoReplaced:
      'Auch das vorhandene Depot „{name}“ mit {positions}, Tageswerten und Asset-Auswahl wird mit dem Stand aus dem Backup überschrieben.',
    irreversible: 'Das lässt sich nicht rückgängig machen.',
    replaceAction: 'Ersetzen',
    saved: 'Backup erstellt: {file}',
    exportFailed: 'Das Backup konnte nicht erstellt werden: {reason}',
    importFailed: 'Das Einspielen ist fehlgeschlagen: {reason}',
  },

  rebalancing: {
    heading: 'Verkaufen und kaufen — Stückzahlen eintragen',
    freed: 'Frei gemacht',
    freedHint: 'Verkäufe und Entnahmen',
    spent: 'Eingesetzt',
    spentHint: 'Käufe',
    balance: 'Bilanz',
    nothingPlanned: 'noch nichts geplant',
    underfunded: 'nicht gedeckt',
    balanced: 'geht auf',
    leftOver: 'bleibt übrig',
    coverFrom: 'Decken aus',
    coverNothing: 'nichts offen',
    coverHint: 'Cash und Geldmarkt',
    coverTitle: '{label}: {units} Stück in den Plan übernehmen',
    reserve: 'Aus Reserve entnehmbar',
    reserveHint: 'Cash + Geldmarkt über dem Puffer',
    simulationNote: 'Alles hier ist Simulation — weder Bestände noch Ziele werden geändert.',
    clearPlan: 'Plan leeren',
    empty: 'Noch keine Wertpapiere im Depot',
    bandsLabel: 'Bänder: −{lower} / +{upper}',
    columns: {
      delta: 'Delta',
      trade: '± Stück',
      value: 'Wert',
      relativeDeviationAfter: 'Rel. Abw.',
      relativePercent: 'Rel. %',
      deviation: 'Abw. Ziel',
    },
    shareAfterLabel: 'Anteil nachher: {share}',
    relativeUndefined: 'Bei Ziel 0 % nicht definiert',
    tradeTooltip: 'Positive Werte bedeuten Kauf, negative Werte Verkauf.',
    bandPriceLower: '↓ {price}',
    bandPriceUpper: '↑ {price}',
    bandPriceTooltip:
      'Bandkurse: Bei diesem Kurs erreicht der Anteil nach dem Plan das untere (↓) bzw. obere (↑) Band. Rechnerisch und unter der Annahme, dass alle anderen Kurse gleich bleiben; fällt der Markt breit, liegt die Grenze tiefer.',
    relativeDeviationTooltip:
      'Relative Abweichung vom Ziel nach dem geplanten Handel. Beispiel: 9,5 % Anteil bei 10 % Ziel ergeben −5 % relative Abweichung. Die Zahl ist je nach Vorzeichen grün oder rot; die Balkenfarbe zeigt den Bandstatus.',
    deviationTooltip:
      'Abweichung vom Ziel nach dem geplanten Handel in Prozentpunkten. Beispiel: 9,5 % Anteil minus 10 % Ziel ergeben −0,5 Prozentpunkte.',
    deltaTooltip:
      'Stückzahl bis zum Ziel: positiv kaufen, negativ verkaufen. Anklicken übernimmt den Wert in die Eingabe.',
    deltaTooltipMore:
      'Ergeben die Ziel-Anteile zusammen 100 %, heben sich alle Deltas gegenseitig auf — wer allen folgt, bekommt einen Plan, der von selbst aufgeht.',
    adoptDelta: 'In die Eingabe übernehmen',
    targetProbe: 'Probeweise geändert — im Depot steht {target}',
    footerQuestion: 'Geht der Plan auf?',
    footerNothing: 'Noch nichts geplant.',
    footerBalanced: 'Käufe und Verkäufe gleichen sich aus.',
    footerLeftOver: '{amount} bleiben übrig.',
    footerShort: '{amount} kommen aus der Reserve.',
    footerTargetsBalanced: 'Ziele ergeben 100 %',
    footerTargetsOver: '{deviation} zu viel',
    footerTargetsUnder: '{deviation} fehlen',
    underfundedTitle: 'Plan nicht gedeckt',
    underfundedBody:
      'Für die geplanten Käufe fehlen {amount}. Verkaufe ein Papier oder entnimm aus Cash bzw. Geldmarkt — trage die Entnahme dort als negative Zahl ein.',
    targetSumTitle: 'Ziele ergeben nicht 100 %',
    targetSumBody:
      'Die Ziele ergeben zusammen {sum} statt 100 %. Was eine Position zusätzlich bekommen soll, muss eine andere abgeben.',
    bufferTitle: 'Sicherheitspuffer unterschritten',
    bufferBody:
      'Der Plan senkt Cash und Geldmarkt auf {liquid} und unterschreitet damit den Sicherheitspuffer von {buffer}.',
  },

  dashboard: {
    loading: 'Depot und Kurse werden geladen …',
    empty: 'Noch keine Wertpapiere im Depot',
    positionsHeading: 'Positionen — Bestand und Ziel sind direkt änderbar',
    positionsShort: 'Positionen',
    assetClasses: 'Depotgruppen',
    targetDistribution: 'Ziel-Verteilung',
    bands: 'Bänder: −{lower} / +{upper}',
    scheduleDue: 'Termin fällig',
    scheduleNext: 'Nächster Termin {date}',
    emptyTitle: 'Noch keine Wertpapiere im Depot',
    emptyHint:
      'Lege deine erste Position an, lade ein Beispiel-Depot oder spiele ein vorhandenes Backup ein.',
    loadDemo: 'Beispiel-Depot laden',
    reloadQuote: 'Kurs neu laden',
    noMatchingLinks: 'Keine passenden Links — unter „Einstellungen" konfigurierbar.',
    removeTitle: 'Position „{name}“ löschen?',
    removeText: 'Bestand, Zielanteil und Notiz dieser Position gehen verloren.',
    kind: 'Gattung',
    kindEtf: 'ETF',
    kindStock: 'Aktie',
    kindEtc: 'ETC',
    kindFund: 'Fonds',
    kindBond: 'Anleihe',
    kindCrypto: 'Krypto',
    kindIndex: 'Index',
    isin: 'ISIN',
    quoteAge: 'Kurs-Stand',
    details: 'Details',
    amountEuro: 'Betrag in {currency}',
    unitsDelta: 'Δ Bestand (Stück)',
    ter: 'TER',
    targetValue: 'Ziel-Wert',
  },

  instruments: {
    countLabel: '{shown} von {total}',
    origin: 'Die Assets kommen aus {source}.',
    source: 'StockInfo',
    hint: 'Der Schalter „In Auswahl" steuert, welche Papiere beim Hinzufügen einer Position angeboten werden.',
    searchPlaceholder: 'Symbol, ISIN oder Name',
    allTypes: 'Alle Typen',
    type: 'Typ',
    noPrice: 'noch keiner',
    points: 'Kurspunkte',
    inSelection: 'In Auswahl',
    inPortfolio: 'im Depot',
    unknownType: 'unbekannt',
  },

  addPosition: {
    heading: 'Position hinzufügen',
    allInPortfolio:
      'Alle freigegebenen Papiere sind bereits im Depot. Weitere lassen sich unter „Assets" freischalten.',
    instrument: 'Wertpapier',
    searchPlaceholder: 'Symbol, ISIN oder Name',
    group: 'Gruppe',
    targetExceeds: 'Damit liegt die Summe der Ziel-Anteile über 100 %.',
    add: 'Hinzufügen',
    remaining: 'noch frei: {value}',
    groupHint: 'Vorschlag anhand des Namens — bei Bedarf ändern.',
    volatility: 'Volatilität',
  },

  links: {
    typesSource: 'Asset-Typen werden von StockInfo vorgegeben.',
    typesLoading: 'Asset-Typen werden geladen …',
    typesFailed:
      'Asset-Typen konnten nicht geladen werden: {reason}. Gespeicherte Filter bleiben erhalten.',
    typesIncomplete:
      'Die Typauskunft ist unvollständig. Bekannte Typen sind auswählbar; gespeicherte Filter bleiben erhalten.',
    typesEmpty:
      'StockInfo bietet derzeit keine Asset-Typen an. Gespeicherte Filter bleiben erhalten.',
    reloadTypes: 'Typen neu laden',
    typeNotOffered: '{type} (nicht im aktuellen Katalog)',
    typeUnconfirmed: '{type} (gespeichert, derzeit unbestätigt)',
    newLink: 'Neuer Link',
    hint: "In der Adresse werden {'{isin}'} und {'{symbol}'} ersetzt. Leere Typ- oder Gruppenauswahl gilt jeweils für alle. Sind beide gesetzt, muss die Position beide erfüllen. Ein Link mit {'{isin}'} erscheint nicht bei Positionen ohne ISIN.",
    labelPlaceholder: 'Bezeichnung',
    url: 'Adresse',
    urlPlaceholder: "https://…/{'{isin}'}",
    addressRejected:
      'Erscheint nicht als Link: Die Adresse muss vollständig sein, mit https:// oder http:// am Anfang.',
    appliesTo: 'Gilt für',
    appliesToKind: 'Asset-Typ',
    appliesToGroup: 'Depotgruppe',
    allKinds: 'Alle Typen',
    allGroups: 'Alle Gruppen',
    enabled: 'Link aktiv',
    add: 'Link hinzufügen',
    reset: 'Auf Vorgaben zurücksetzen',
    etf: 'ETF',
    stock: 'Aktie',
    noneConfigured: 'Keine Links konfiguriert — im Drilldown erscheinen dann keine externen Links.',
    resetTitle: 'Links zurücksetzen?',
    resetText: 'Alle Links werden durch die Vorgaben ersetzt. Eigene Links gehen verloren.',
    resetAction: 'Zurücksetzen',
  },

  /** Lebensdaten in den Einstellungen (T-177). */
  life: {
    heading: 'Lebensdaten',
    birthDate: 'Geburtsdatum',
    birthDateHint: 'Ab deinem heutigen Alter rechnet die Seite „Entnahme“.',
    ageToday: 'Heute bist du {age} Jahre alt.',
    lifeExpectancy: 'Lebenserwartung (90. Perzentil)',
    lifeExpectancyHint:
      'Plane nicht mit der durchschnittlichen Lebenserwartung: Rund die Hälfte der Menschen wird älter, und dann wäre das Geld zu früh aufgebraucht. Nimm ein Alter, das nur etwa jede zehnte Person deines Jahrgangs erreicht; Fachleute nennen es das 90. Perzentil. Anhaltspunkte geben die Sterbetafeln deines Landes.',
    years: 'Jahre',
  },
  /** Seite „Entnahme“ (T-177). */
  withdrawal: {
    tabCurrent: 'Dieses Jahr',
    tabSimulate: 'Simulation',
    currentHeading: 'Mögliche Entnahme {year}',
    needsValue: 'Für den möglichen Betrag braucht es einen Depotwert über null.',
    valueBefore: 'Depotwert vor der Entnahme',
    valueChange: '{change} gegenüber dem Vorjahr',
    limitFloor:
      'Bei Dynamic Spending greift die Untergrenze: Ohne sie wären es {target}. Der Betrag sinkt nur so weit, wie die Regel es zulässt.',
    limitCeiling:
      'Bei Dynamic Spending greift die Obergrenze: Ohne sie wären es {target}. Der Betrag steigt nur so weit, wie die Regel es zulässt.',
    valueRecorded: 'Stand vom Januar, heute {today}',
    valueEstimated: 'geschätzt aus Januarkursen und heutigem Bestand, heute {today}',
    valueCreated: 'Stand beim Anlegen des Plans, heute {today}',
    limitValue:
      'Dynamic Spending sähe mehr vor, im Depot sind aber nur noch {value}. Mehr lässt sich nicht entnehmen.',
    limitNone: 'Bei Dynamic Spending greift keine Grenze: Der Betrag ist {rate} des Depotwerts.',
    rulesAdjusted:
      'Gerechnet mit: x%-Strategie {rate}, jährlich an die Inflation angepasst; Dynamic Spending {dynamicRate}, höchstens +{ceiling} und −{floor}; Inflation {inflation}.',
    rulesFlat:
      'Gerechnet mit: x%-Strategie {rate}, jedes Jahr derselbe Betrag; Dynamic Spending {dynamicRate}, höchstens +{ceiling} und −{floor}; Inflation {inflation}.',
    planHeading: 'Entnahmeplan',
    rulesFixedAdjusted:
      'Gerechnet mit: x%-Strategie {rate}, jährlich an die Inflation angepasst; Inflation {inflation}.',
    rulesFixedFlat: 'Gerechnet mit: x%-Strategie {rate}, jedes Jahr derselbe Betrag.',
    rulesDynamic:
      'Gerechnet mit: Dynamic Spending {dynamicRate}, höchstens +{ceiling} und −{floor}; Inflation {inflation}.',
    planMissing:
      'Noch kein Plan: Der Betrag oben gilt, als begänne die Entnahme heute, mit den Werten aus „Simulation“. Ein Plan startet mit ihnen und hat danach eigene; ab dem zweiten Jahr rechnet er mit Inflation und Grenzen weiter.',
    planCreate: 'Plan mit heutigem Depotwert beginnen',
    startYear: 'Startjahr',
    startAmount: 'Startbetrag',
    startAmountHint: 'Depotwert {year}, vor der ersten Entnahme.',
    startMissing:
      'Für das Startjahr {year} fehlt der Depotwert. Trage ihn unten als Startbetrag ein; die Entnahmen aller Jahre bauen darauf auf.',
    valuesMissing:
      'Depotwerte fehlen für: {years}. Trage sie ein; sie stehen im Depotauszug zum Jahreswechsel.',
    estimateNote:
      'Eine Schätzung geht vom heutigen Bestand aus und zählt erst, wenn du sie übernimmst.',
    estimateAdopt: 'Schätzung {amount}',
    estimateAdoptIn: 'Schätzung {amount} für {year} übernehmen',
    inflationColumn: 'Inflation',
    inflationIn: 'Inflation von {from} auf {to} in Prozent',
    inflationAssumed: 'Annahme {rate}',
    inflationEntered: 'laut Tabelle',
    inflationMixed: 'laut Tabelle, sonst {assumed}',
    inflationHint:
      'Die Inflation erhöht den Betrag vom Vorjahr auf das Jahr der Zeile. Dafür passt die amtliche Jahresrate des Vorjahres. Ohne Eintrag gilt die Annahme des Plans.',
    planRules: 'Werte des Plans',
    planRateHint: 'Im ersten Jahr dieser Anteil des Startbetrags.',
    planInflationHint: 'Gilt für Jahre ohne eigenen Eintrag in der Tabelle.',
    planRulesCopy: 'Werte in die Simulation übernehmen',
    planRulesCopied:
      'Übernommen. In der Simulation kannst du sie ändern, ohne dass sich der Plan ändert.',
    year: 'Jahr',
    withdrawn: 'Tatsächlich entnommen',
    withdrawnIn: 'Tatsächlich entnommen {year}',
    valueBeforeIn: 'Depotwert vor der Entnahme {year}',
    withdrawnPlaceholder: 'Betrag',
    valueUnknown: 'unbekannt',
    unknown: 'offen',
    tagFloor: 'Untergrenze',
    tagCeiling: 'Obergrenze',
    tagValue: 'ganzer Depotwert',
    tagRecorded: 'Tageswert',
    tagEstimated: 'geschätzt',
    tagCreated: 'beim Anlegen',
    januaryMissing:
      'Den Depotwert vom Januar {year} kennt die App nicht. Trage ihn unten in der Tabelle ein; erst dann steht der Betrag nach Dynamic Spending fest.',
    januaryMissingFixed:
      'Den Depotwert vom Januar {year} kennt die App nicht. Du kannst ihn unten in der Tabelle eintragen; auf den Betrag wirkt er sich nur aus, wenn weniger im Depot lag.',
    januaryLoading: 'Der Depotwert vom Januar {year} wird ermittelt.',
    planOther:
      'Der Plan gehört zum Depot „{name}“. Gewählt ist ein anderes; daraus ergänzt die App keine Januarwerte.',
    planOrphan:
      'Das Depot, zu dem dieser Plan gehört, gibt es hier nicht. Januarwerte ergänzt die App deshalb nicht; trage sie selbst ein oder beginne einen neuen Plan.',
    withdrawnHint:
      'Trage ein, was du wirklich entnommen hast: Daran misst Dynamic Spending im Folgejahr die Grenzen. Ohne Eintrag gilt der mögliche Betrag.',
    withdrawnHintFixed:
      'Du kannst eintragen, was du wirklich entnommen hast. Den Betrag der folgenden Jahre ändert das bei der x%-Strategie nicht.',
    planHint:
      'Fehlende Depotwerte ergänzt die App nur aus einem Tageswert vom Januar. Frühere Tageswerte kannst du unter Einstellungen → Daten aus Portfolio Performance importieren.',
    planRemove: 'Plan löschen',
    planRemoveTitle: 'Entnahmeplan löschen?',
    planRemoveText: 'Startjahr, Startbetrag und alle eingetragenen Jahre gehen verloren.',
    forecastHeading: 'Prognose',
    forecastLasts: 'der Durchläufe reichen bis {year}, bis zur Lebenserwartung von {age} Jahren.',
    forecastNear:
      'Für {year} liegt die Entnahme in 80 % der Durchläufe zwischen {low} und {high}, im Median bei {median}.',
    forecastNearSame: 'Für {year} beträgt die Entnahme in mindestens 80 % der Durchläufe {median}.',
    forecastStartOpen:
      'Ausgangspunkt ist der heutige Depotwert von {amount}. Für {year} ist noch keine Entnahme eingetragen, deshalb ist der mögliche Betrag davon abgezogen. Hast du schon entnommen, trage es oben ein.',
    forecastStartWithdrawn:
      'Ausgangspunkt ist der heutige Depotwert von {amount}. Die Entnahme {year} ist eingetragen und darin schon berücksichtigt.',
    forecastExplainValue:
      'Die Punkte sind deine Depotwerte vom Jahresanfang. Danach zeigt die Linie den Median und die Fläche, wie weit gute und schlechte Verläufe davon abweichen.',
    forecastExplainWithdrawal:
      'Die Punkte sind deine Entnahmen; ohne Eintrag steht der mögliche Betrag da. Danach zeigt die Linie den Median und die Fläche die Entnahme in guten und schlechten Verläufen.',
    volatility: 'Schwankung an mein Depot anpassen',
    volatilityOn:
      'Dein Depot schwankte von {from} bis {to} etwa {share} so stark wie {name}. Die Prognose übernimmt gute und schlechte Jahre von dort und passt ihre Ausschläge in diesem Verhältnis an. Die Durchschnittsrendite bleibt die von {name}.',
    volatilityMeasured:
      'Gemessen an deinen importierten Tageswerten, Ein- und Auszahlungen sind herausgerechnet.',
    volatilityEstimated: 'Geschätzt aus den früheren Kursen deiner heutigen Bestände.',
    volatilityCalmer:
      'Ein ruhigeres Depot bringt auf Dauer meist weniger Rendite als {name}. Die Prognose kann deshalb zu günstig sein.',
    volatilityShort:
      'Nicht angepasst: Dafür braucht es {needed} gemeinsame Monate von Depot und {name}, vergleichbar sind {count}. Die Prognose schwankt so stark wie {name}. Frühere Tageswerte kannst du unter Einstellungen → Daten importieren.',
    volatilityOff: 'Die Prognose schwankt so stark wie {name}, nicht wie dein Depot.',
    forecastPastValue: 'Depotwerte des Plans',
    forecastPastWithdrawal: 'Bisherige Entnahmen',
    forecastTable: 'Künftige Jahre',
    forecastTableHint:
      'Je Jahr der mittlere Verlauf (Median), darunter schlechter bis guter Verlauf (10. bis 90. Perzentil), sofern sie sich unterscheiden. Diese Werte sind berechnet und lassen sich nicht ändern.',
    forecastValueOf: '{strategy}: Depotwert',
    forecastWithdrawalOf: '{strategy}: Entnahme',
    forecastRange: '{low} bis {high}',
    forecastShowAll: 'Alle Jahre bis {year} anzeigen',
    forecastShowLess: 'Weniger Jahre anzeigen',
    forecastCaption:
      'Beträge gelten in Geld des jeweiligen Jahres, die Inflation ist also enthalten.',
    forecastLastYear:
      'Die Lebenserwartung von {age} Jahren erreichst du noch {year}. Danach bleibt kein Jahr für eine Prognose.',
    forecastForeign:
      'Die Prognose beginnt beim heutigen Depotwert. Wähle dafür das Depot, zu dem der Plan gehört.',
    forecastNeedsYear: 'Für die Prognose fehlt der Depotwert {year}. Trage ihn oben im Plan ein.',
    forecastPartial:
      'Der heutige Depotwert ist unvollständig, weil Kurse oder Wechselkurse fehlen. Die Prognose erscheint, sobald sie da sind.',
    forecastNeedsValue: 'Für die Prognose braucht es einen heutigen Depotwert über null.',
    endAge: 'Rechnen bis Alter',
    endAgeHint:
      '{count} Jahr. Lebenserwartung laut Einstellungen: {expectancy}. | {count} Jahre. Lebenserwartung laut Einstellungen: {expectancy}.',
    useLifeExpectancy: 'Lebenserwartung übernehmen',
    courseHeading: 'Ein einzelner Verlauf',
    coursePoor: 'Schlecht',
    courseMiddle: 'Mittel',
    courseGood: 'Gut',
    coursePoorMeans: 'Etwa einer von zehn Durchläufen trägt weniger Entnahme als dieser.',
    courseMiddleMeans: 'Etwa die Hälfte der Durchläufe trägt weniger, die andere Hälfte mehr.',
    courseGoodMeans: 'Etwa einer von zehn Durchläufen trägt mehr Entnahme als dieser.',
    courseShift:
      'Nach deiner Änderung tragen {share} der Durchläufe weniger Entnahme als dieser. Die Börsenjahre bleiben gleich, damit du die Wirkung siehst; neue ziehst du mit dem Aktualisieren-Symbol.',
    courseRedraw: 'Neu auslosen',
    courseChart: 'Börsenrendite, Depotwert und Entnahme je Jahr',
    courseNote: '{strategy}: Entnahme zwischen {low} und {high} im Jahr.',
    courseCeiling: 'Obergrenze mit {ages}.',
    courseFloor: 'Untergrenze mit {ages}.',
    courseShort: 'Ganzer Depotwert mit {ages}: Mehr war nicht da.',
    courseFloorWhy:
      'An der Untergrenze verliert die Entnahme jedes Jahr {floor} Kaufkraft, bei {inflation} Inflation ändert sie sich in Geld um {nominal} im Jahr. Das gilt auch in guten Börsenjahren, solange {rate} des Depotwerts unter der Untergrenze liegen.',
    courseFloorShare:
      'In diesen Jahren entnimmst du höchstens {share} des Depotwerts, mit {age}; das Ziel sind {target}.',
    legendCeiling: 'Obergrenze greift',
    legendFloor: 'Untergrenze greift',
    legendReturn: 'Börsenrendite: Gewinn / Verlust',
    legendValue: '{strategy}: Depotwert (Fläche, linke Achse)',
    legendWithdrawal: '{strategy}: Entnahme (Linie, rechte Achse)',
    axisValue: 'Depotwert',
    axisWithdrawal: 'Entnahme',
    chartReturn: 'Börsenrendite',
    tipYear: 'Mit {age} Jahren',
    tipReturn: 'Börse in diesem Jahr: {value}',
    tipValue: 'Depotwert am Jahresanfang',
    tipRateOfBase: '{rate} vom Basisbetrag',
    tipSurcharge: 'Inflationszuschlag seit Beginn',
    tipPrevious: 'Vorjahr samt Inflation',
    tipBelowPrevious: 'Vorjahr − {limit}',
    tipAbovePrevious: 'Vorjahr + {limit}',
    tipRate: 'Quote',
    tipOfValue: '{share} vom Depot',
    tipWithdrawal: 'Entnahme ({month} im Monat)',
    tipCeiling: '▲ Obergrenze erreicht: Die Quote ergäbe mehr, als die Obergrenze zulässt.',
    tipFloor: '▼ Untergrenze erreicht: Die Quote ergäbe weniger, als die Untergrenze zulässt.',
    tipWithin: 'Innerhalb des Bandes: Du entnimmst genau die Quote.',
    tipFirstYear: 'Erstes Jahr: Es gilt die Quote; Grenzen gibt es erst ab dem zweiten.',
    tipShort: 'Das Depot reicht nicht für die geplanten {planned}: Du entnimmst den ganzen Rest.',
    tipDepleted: 'Depot aufgebraucht: Es ist nichts mehr zum Entnehmen da.',
    spreadHeading: 'Schwankung der Renditebasis',
    spreadSource:
      'So stark schwanken die Zwölf-Monats-Renditen von {name}. Dein Depot fließt hier nicht ein.',
    deviation: 'Volatilität',
    deviationHint: 'Standardabweichung der Zwölf-Monats-Renditen',
    worstYear: 'Schlechteste zwölf Monate',
    bestYear: 'Beste zwölf Monate',
    lossShare: 'Verlustjahre',
    lossShareHint: 'Anteil der Zwölf-Monats-Zeiträume mit Verlust',
    intro:
      'Wie lange trägt dein Depot eine regelmäßige Entnahme? Die Simulation spielt die echte Kurshistorie eines Index oder Wertpapiers vielfach in zufälliger Reihenfolge durch und zeigt, wie weit die Ergebnisse auseinanderliegen.',
    lifeMissing: 'Für den Zeitraum der Rechnung fehlen noch Angaben in den Einstellungen:',
    missingBirthDate: 'Geburtsdatum',
    missingLifeExpectancy: 'Lebenserwartung (90. Perzentil)',
    openSettings: 'Lebensdaten eintragen',
    lifeReached:
      'Laut deinen Lebensdaten bist du {age} Jahre alt und hast die Lebenserwartung von {expectancy} Jahren erreicht. Passe sie in den Einstellungen an.',
    parametersHeading: 'Parameter',
    groupBase: 'Ziel, Betrag und Zeitraum',
    groupReturns: 'Renditen',
    groupStrategy: 'Strategie und Inflation',
    showParameters: 'Parameter anzeigen',
    hideParameters: 'Parameter ausblenden',
    goal: 'Ziel',
    goalDeplete: 'Depotverzehr',
    goalDepleteHint: 'Das Geld soll bis zum Endalter reichen. Danach darf es aufgebraucht sein.',
    goalPreserve: 'Depoterhalt',
    goalPreserveHint:
      'Mit dem Depot sollst du dir am Ende mindestens so viel kaufen können wie heute mit dem Basisbetrag.',
    certainty: 'Verlangte Sicherheit (%)',
    certaintyHint:
      'So viel Prozent der Durchläufe sollen das Ziel erreichen. Daraus ergibt sich im Ergebnis die mögliche Entnahmequote.',
    baseAmount: 'Basisbetrag',
    roundedValue:
      'Der aktuelle Depotwert ist auf volle Tausender gerundet, wie beim Rebalancing. Ein selbst eingetragener Betrag gilt unverändert.',
    baseAmountSuggested: 'Vorschlag: aktueller Depotwert.',
    baseAmountPartial: 'Vorschlag: aktueller Depotwert, aber unvollständig.',
    partialTitle: 'Depotwert unvollständig',
    partialEffect:
      'Im Depotwert von {amount} fehlen Positionen. Die Entnahme ist deshalb zu niedrig.',
    partialNoQuote: 'Ohne Kurs: {names}.',
    partialNoRate: 'Ohne Wechselkurs: {names}.',
    partialAdvice: 'Aktualisiere die Kurse über das Symbol oben rechts.',
    partialAdviceBase:
      'Aktualisiere die Kurse über das Symbol oben rechts oder trage den Basisbetrag selbst ein.',
    partialAmount: '{amount} (unvollständig)',
    valueLoading: 'Depotwert wird geladen …',
    planPartial:
      'Der heutige Depotwert ist unvollständig. Der Plan beginnt deshalb ohne Startbetrag; du trägst ihn danach selbst ein.',
    planCreateOpen: 'Plan ohne Startbetrag beginnen',
    baseAmountOverridden: 'Selbst festgelegt. Der aktuelle Depotwert beträgt {amount}.',
    useSuggestion: 'Depotwert übernehmen',
    basis: 'Renditebasis',
    basisPlaceholder: 'Wertpapier wählen',
    basisHint: 'Aus der Kurshistorie dieses Papiers stammen die Jahresrenditen der Simulation.',
    basisHintIndex:
      'StockInfo führt einen Index. Die Jahresrenditen der Simulation stammen deshalb aus dem Index und nicht aus einem einzelnen Wertpapier.',
    dividend: 'Dividendenzuschlag (%)',
    dividendHint:
      'Kommt auf jede Jahresrendite des Index. Vorschlag für diesen Index: {suggested}. Enthält ein Index Dividenden schon, wie der DAX, gehört hier 0 hin.',
    useSuggestedDividend: 'Vorschlag übernehmen',
    basisHeld: 'Im Depot',
    basisOther: 'Weitere Assets',
    basisMissing: 'Wähle ein Wertpapier, dessen Kurshistorie die Simulation verwenden soll.',
    catalogueFailed: 'Die Liste der Assets ließ sich nicht laden: {reason}',
    strategy: 'Strategie',
    preferredHeading: 'Entnahmestrategie',
    preferred: 'Bevorzugte Strategie',
    preferredNone: 'Keine festgelegt',
    preferredHint:
      'Auf der Seite „Entnahme“ zeigt „Dieses Jahr“ dann nur diese Strategie; die andere lässt sich einblenden. „Simulation“ kann weiterhin beide zeigen.',
    preferredName: '{strategy} · bevorzugt',
    infoLink: 'Info-Link: {strategy}',
    infoLinkPlaceholder: 'https://…',
    infoLinkHint:
      'Eine eigene Adresse mit weiteren Infos zur Strategie. Die Seite „Entnahme“ verlinkt sie; ohne Adresse erscheint kein Link.',
    infoLinkRejected:
      'Nicht gespeichert: Gib die vollständige Adresse an, mit https:// oder http:// am Anfang.',
    moreInfo: 'Mehr Infos: {strategy}',
    showOther: 'Andere Strategie anzeigen',
    hideOther: 'Andere Strategie ausblenden',
    strategyCompare: 'Vergleich',
    strategyFixed: 'x%-Strategie',
    strategyDynamic: 'Vanguard Dynamic Spending',
    dynamicRateHint:
      'Im ersten Jahr dieser Anteil des Basisbetrags, danach jedes Jahr dieser Anteil des aktuellen Depotwerts.',
    ceiling: 'Obergrenze (+ %)',
    floor: 'Untergrenze (− %)',
    limitsHint:
      'So viel darf die Entnahme gegenüber dem inflationsangepassten Vorjahr höchstens steigen oder sinken.',
    resetDynamic: 'Vorgaben wiederherstellen',
    rate: 'Entnahmequote (%)',
    rateHint: 'Im ersten Jahr dieser Anteil des Basisbetrags.',
    inflationAdjusted: 'Jährlich an die Inflation anpassen',
    inflationAdjustedOn:
      'Der Betrag steigt jedes Jahr um die Inflation; die Kaufkraft bleibt gleich.',
    inflationAdjustedOff: 'Jedes Jahr derselbe Betrag; seine Kaufkraft sinkt mit der Inflation.',
    inflation: 'Inflation (% pro Jahr)',
    needsLife: 'Sobald die Lebensdaten stehen, erscheint hier das Ergebnis.',
    needsBase: 'Für die Rechnung braucht es einen Basisbetrag über null.',
    resultHeading: 'Ergebnis',
    loading: 'Kurshistorie wird geladen …',
    historyFailed: 'Die Kurshistorie von {name} ließ sich nicht laden: {reason}',
    historyTooShort:
      'Die Kurshistorie von {name} ist zu kurz oder zu lückenhaft: Die Simulation braucht Kurse aus mindestens drei Jahren.',
    basisLine:
      'Datenbasis: {name}, Kurshistorie {from} bis {to} ({years} Jahre), {runs} Durchläufe.',
    historyGaps:
      'In der Kurshistorie fehlen Kurse für {count} Monat. Zwölf-Monats-Zeiträume, die dort beginnen oder enden, zieht die Simulation nicht. | In der Kurshistorie fehlen Kurse für {count} Monate. Zwölf-Monats-Zeiträume, die dort beginnen oder enden, zieht die Simulation nicht.',
    shortHistory:
      'Die Kurshistorie enthält Kurse aus weniger als {solid} Jahren. Sie enthält womöglich keinen vollen Zyklus aus Einbruch und Erholung; die Spanne kann zu eng oder zu günstig ausfallen.',
    shortageTitle: 'Zu wenig Kursdaten',
    shortHistoryToast:
      'Die Kurshistorie von {name} enthält Kurse aus weniger als {solid} Jahren. Das Ergebnis der Simulation ist damit wenig belastbar.',
    indexOutdated:
      'Der letzte Kurs von {name} stammt vom {date}. Der Index ist veraltet; prüfe ihn in StockInfo.',
    dividendNote: 'Auf jede Jahresrendite kommen {percent} Dividendenzuschlag.',
    conversionNote: 'Umgerechnet von {currency} in {base} mit Wechselkursen vom Monatsende.',
    conversionShortened:
      'Kurse gibt es von {from} bis {to}; wo Wechselkurse fehlen, bleiben sie außen vor.',
    beforeEuro:
      'Vor 1999 gab es den Euro noch nicht; bis dahin gelten die Wechselkurse der {currency}.',
    predecessorCurrency: { DEM: 'D-Mark' },
    ownCurrencyNote: 'Gerechnet mit den Renditen in {currency}, ohne Wechselkurse.',
    convertBasis: 'In {base} umrechnen',
    convertBasisOn:
      'Liegen Wechselkurse vor, enthalten die Renditen auch, wie sich {currency} gegenüber {base} bewegt hat.',
    convertBasisOff: 'Es zählen nur die Renditen in {currency}. Wechselkurse bleiben außen vor.',
    historyGapsConverted:
      'Für {count} Monat fehlt ein Kurs oder ein Wechselkurs. Zwölf-Monats-Zeiträume, die dort beginnen oder enden, zieht die Simulation nicht. | Für {count} Monate fehlen Kurse oder Wechselkurse. Zwölf-Monats-Zeiträume, die dort beginnen oder enden, zieht die Simulation nicht.',
    currencyNote:
      '{name} notiert in {currency}, dein Depot in {base}. Die Renditen enthalten keine Wechselkursbewegungen.',
    lasts: 'der Durchläufe reichen bis {age}.',
    depletedBefore:
      'In keinem der {runs} Durchläufe war das Geld vorher aufgebraucht. | In {count} von {runs} Durchläufen war das Geld vorher aufgebraucht. | In {count} von {runs} Durchläufen war das Geld vorher aufgebraucht.',
    preserves: 'der Durchläufe erhalten das Depot bis {age}.',
    notPreserved:
      'In keinem der {runs} Durchläufe hat es am Ende weniger Kaufkraft als heute. | In {count} von {runs} Durchläufen hat es am Ende weniger Kaufkraft als heute. | In {count} von {runs} Durchläufen hat es am Ende weniger Kaufkraft als heute.',
    possibleRate:
      'Damit {certainty} % der Durchläufe das Ziel erreichen, sind höchstens {rate} Entnahme möglich: {amount} im ersten Jahr.',
    possibleCurrent: 'Das ist deine eingestellte Quote.',
    possibleAdopt: 'Quote übernehmen',
    possibleNone:
      'Mit keiner Entnahmequote erreichen {certainty} % der Durchläufe das Ziel. Senke die verlangte Sicherheit oder wähle ein anderes Ziel.',
    lastsFlexible: 'Die Entnahme kann dabei in schwachen Jahren sinken.',
    kpiFirst: 'Entnahme im ersten Jahr',
    kpiFirstHint: 'rund {amount} im Monat',
    kpiAverage: 'Entnahme im Schnitt pro Jahr',
    kpiAverageHint:
      'Median in heutiger Kaufkraft; in schlechten Verläufen {amount} (10. Perzentil)',
    kpiEnd: 'Depotwert mit {age}',
    kpiEndHint: 'Median; in 10 % der Durchläufe unter {amount}',
    kpiEndHintDepleted: 'Median; in mindestens 10 % der Durchläufe aufgebraucht',
    kpiEndHintPreserve: 'Median; erhalten ist das Depot ab {amount}',
    chartValue: 'Depotwert im Lauf der Jahre',
    chartWithdrawal: 'Entnahme pro Jahr',
    legendMedian: 'Median',
    legendBand: '80 % der Durchläufe (10. bis 90. Perzentil)',
    legendPreserve: 'Wert, der erhalten bleiben soll',
    ageAxis: '{age} J.',
    tipAge: 'Mit {age}',
    tipMedian: 'Median {amount}',
    tipBand: '10–90 %: {low} bis {high}',
    caption:
      'Beträge gelten in Geld des jeweiligen Jahres, die Inflation ist also enthalten. Nur die Entnahme im Schnitt steht in heutiger Kaufkraft.',
    explainValue:
      'Die Linie zeigt den Depotwert im Median, jeweils am Jahresanfang vor der Entnahme. Die Fläche zeigt, wie weit er in guten und schlechten Verläufen davon abweicht.',
    explainValuePreserve:
      'Die Linie zeigt den Depotwert im Median, jeweils am Jahresanfang vor der Entnahme. Die Fläche zeigt, wie weit er in guten und schlechten Verläufen davon abweicht. Die gepunktete Linie ist der Basisbetrag samt Inflation: Erhalten ist das Depot, wenn es am Ende nicht darunter liegt.',
    explainWithdrawal:
      'Die Linie zeigt, wie viel du im Median pro Jahr entnehmen kannst. Die Fläche zeigt die Entnahme in guten und schlechten Verläufen.',
    method:
      'So rechnet die Simulation: Für jedes Jahr zieht sie einen echten Zwölf-Monats-Zeitraum aus der Kurshistorie, höchstens {block} Jahre am Stück, dann ab einem neuen zufälligen Monat. Entnommen wird am Jahresanfang, danach wirkt die Rendite auf den Rest. So entstehen {runs} Durchläufe; hier siehst du einen davon.',
  },
  common: {
    edit: 'Klicken zum Ändern',
    clear: 'Wert löschen',
    none: '—',
    version: 'v{version}',
    units: '{count} Stk',
    loading: '· lädt …',
    overHundred: '· über 100 %',
  },

  method: {
    title: 'Die Methode',
    intro:
      'Diese Seite erklärt, wonach die App rechnet. Sie ist zum Nachschlagen da — die App lässt sich auch ohne sie bedienen.',
    openSetting: 'Zur Einstellung →',
    more: 'Mehr dazu →',

    bandsHeading: 'Toleranzbänder',
    bandsBody:
      'Ein Depot soll eine bestimmte Aufteilung haben. Kurse verschieben sie laufend, aber nicht jede Abweichung ist ein Handlungsbedarf: Wer bei jedem Prozentpunkt umschichtet, zahlt Gebühren und Steuern für eine Genauigkeit, die am nächsten Tag wieder dahin ist.',
    bandsBody2:
      'Die Bänder ziehen eine Grenze. Erst wenn ein Anteil relativ zu seinem Ziel um mehr als das untere oder obere Band abweicht, zeigt der Status ↓ (unter Ziel) oder ↑ (über Ziel). Relativ heißt: Bei einem Ziel von 10 % und einem unteren Band von 6 % beginnt ↓ bei 9,4 % — nicht bei 4 %.',
    bandsDelta:
      'Die Delta-Spalte zeigt diese Abweichung — relativ zum Ziel, nicht in Prozentpunkten. Der Unterschied ist keine Spitzfindigkeit: Bei einem Ziel von 10 % heißt −10 % nicht „bei null angekommen", sondern ein Zehntel unter dem Zielwert, also 9 %. In Prozentpunkten gerechnet wären −10 dagegen tatsächlich null.',
    bandsDelta2:
      'Relativ gerechnet wird, damit ein Band für jede Position dasselbe bedeutet. Bei einem Ziel von 45 % wären 6 Prozentpunkte gut ein Achtel der Position, bei einem Ziel von 5 % mehr als die ganze — dieselbe Zahl hieße an jeder Zeile etwas anderes. Als Anteil des Ziels ist „6 %" überall dieselbe Schwelle.',
    bandsBody3:
      'Die beiden Bänder sind getrennt einstellbar, weil die beiden Richtungen Verschiedenes auslösen. Liegt ein Anteil unter deinem Ziel, wäre rechnerisch ein Kauf nötig; liegt er darüber, ein Verkauf, der je nach Depot Steuern und Gebühren kostet. Viele lassen deshalb nach oben mehr Spielraum als nach unten.',
    bandsBody4:
      'Der Unterschied zum verbreiteten Kalender-Rebalancing: Dort schichtet man zu festen Terminen um, unabhängig davon, ob es nötig ist. Nach Bändern geschieht es, wenn es etwas zu tun gibt — in ruhigen Jahren gar nicht, in bewegten mehrmals.',

    bandsMinTrade:
      'Dass die Bänder relativ zum Ziel gelten, hat eine Kehrseite. Es löst zwar die Blindheit bei kleinen Positionen — 6 % von 2 % sind 6 % von 2 %, egal wie klein der Anteil ist —, macht sie in Euro aber überempfindlich: Bei einem Depot von 100.000 € meldet sich ein Ziel von 2 % schon bei 120 € Abweichung. Für diesen Betrag lohnt keine Order; die Gebühr frisst den Nutzen.',
    bandsMinTrade2:
      'Dagegen steht das Mindest-Handelsvolumen in den Einstellungen. Liegt eine Position außerhalb ihres Bandes, ist die fehlende Summe aber kleiner als diese Grenze, bleibt der Status auf ✓ (OK) und die Zeile bekommt ein kleines „min". Die Abweichung verschwindet nicht — sie steht weiter in der Delta-Spalte —, nur die Anzeige ↓ oder ↑ unterbleibt. Vorgabe ist 0, also aus.',
    bandsBandPrice:
      'Bandkurse: Unter jedem Kurs in der Handelstabelle steht, bei welchem Kurs der Anteil nach dem Plan das untere (↓) bzw. obere (↑) Band erreicht. Gerechnet wird mit den Werten nach dem geplanten Handel und unter der Annahme, dass alle anderen Kurse gleich bleiben; fällt der Markt breit, liegt die Grenze tiefer. Hat der Anteil eine Grenze schon verlassen, steht sie rot.',

    triggerHeading: 'Bänder, Termin — oder beides',
    triggerBody:
      'Die App kennt drei Auslöser. „Toleranzbänder" ist das oben Beschriebene: Es geschieht etwas, wenn etwas zu tun ist. „Fester Termin" ist das verbreitete Kalender-Rebalancing: einmal im Jahr, unabhängig davon, wie die Anteile stehen — dafür dann jede Abweichung, nicht nur die großen. Am fälligen Termin richtet sich der Status deshalb nach dem Zielwert: ↓ oder ↑ erscheint dann schon bei jeder Abweichung, nicht erst außerhalb der Bänder.',
    triggerBody2:
      'Reines Kalender-Rebalancing hat eine bekannte Schwäche: Bricht der Markt im März ein, verschiebt sich die Aufteilung sofort, der Termin aber liegt im Dezember. Neun Monate lang passiert nichts. Umgekehrt kann ein Jahr so ruhig verlaufen, dass am Termin nur Rundungsreste umzuschichten wären.',
    triggerBody3:
      'Deshalb die dritte Möglichkeit, „Bänder und Termin": Die Bänder laufen weiter und melden jede grobe Verschiebung sofort; der Termin ist ein zusätzlicher Anlass, bei dem auch die kleineren Abweichungen mitgenommen werden. Das Mindest-Handelsvolumen wirkt dabei weiter — am Stichtag stünde sonst hinter jedem Rundungsrest ein Auftrag.',
    triggerBody4:
      'Der Termin hängt am Depot, nicht an den Einstellungen: Jedes Depot hat sein eigenes Datum des letzten Ausgleichs. Gesetzt wird es von Hand — ob eine Order tatsächlich ausgeführt wurde, weiß nur, wer sie aufgegeben hat.',

    classesHeading: 'Sechs Depotgruppen',
    classesBody:
      'Aktien, ETFs, Anleihen, Edelmetalle, Geldmarkt und Cash. Die Gruppe eines Papiers kannst du beim Hinzufügen oder Bearbeiten wählen; auch ein Anleihe-ETF kann unter Anleihen stehen. Nur Geldmarkt und Cash zählen zur verfügbaren Liquidität.',

    reserveHeading: 'Sicherheitspuffer und Investitionsreserve',
    reserveBody:
      'Der Sicherheitspuffer ist der Betrag, der unangetastet bleiben soll — ein Notgroschen, kein Anlagebetrag. Was an Geldmarkt und Cash darüber liegt, ist die Investitionsreserve.',
    reserveBody2:
      'Sie ist rein informativ: Sie sagt, wie viel bei einem Rückgang höchstens eingesetzt werden könnte, nicht wie viel eingesetzt werden soll. Diese Entscheidung nimmt die App niemandem ab.',
    reserveBody3:
      'Den Puffer gibt es als festen Betrag oder als Anteil am Gesamtwert. Beide Lesarten sind berechtigt: Ein Notgroschen von drei Monatsausgaben wächst nicht mit dem Depot, ein Liquiditätsanteil schon.',

    planHeading: 'Der Rebalancing-Plan',
    planBody:
      'Der Plan rechnet, er bucht nicht. Man trägt Stückzahlen ein und sieht sofort, was das kostet oder einbringt und wo die Anteile danach liegen. Die Aufträge gibt man bei seiner Bank auf und pflegt die Bestände danach selbst nach.',
    planBody2:
      'Die Delta-Spalte nennt die Stückzahl bis zum Ziel. Ergeben die Ziel-Anteile zusammen 100 %, heben sich alle Deltas in der Depotwährung gegenseitig auf — wer allen folgt, bekommt einen Plan, der von selbst aufgeht. Jeder Kauf muss im Plan bezahlt werden — aus einem Verkauf oder aus Cash beziehungsweise Geldmarkt. Einen abstrakten Topf, aus dem man schöpft, gibt es nicht.',

    limitsHeading: 'Was die App bewusst nicht tut',
    limitsCurrency:
      'Sie bewertet jedes Depot in seiner gewählten Basiswährung. Fremde Notierungen werden mit den Devisenkursen von StockInfo umgerechnet. Ohne gültigen Devisenkurs zählt die Position nicht mit; bei einem veralteten Kurs wird mit sichtbarer Warnung weitergerechnet.',
    limitsRisk:
      'Sie sagt nichts über Währungsrisiko. Ein EUR-notierter MSCI World steckt zu zwei Dritteln in US-Dollar; das ist eine andere Frage als die Notierungswährung.',
    limitsAdvice:
      'Sie prüft nicht, ob ein Geschäft oder ein Finanzinstrument für dich geeignet ist, und führt keine Orders aus. Sie rechnet aus, was aus der eingegebenen Zielverteilung folgt — ob diese Verteilung sinnvoll ist, entscheidest du.',
    limitsData:
      'Depots, Einstellungen und Tageswerte liegen in deinem Konto auf dem StockPortfolio-Server, getrennt je Konto. Die Kursquelle StockInfo erfährt nur, welche Papiere abgefragt werden.',
  },

  hints: {
    statusBands:
      '↓ unter, ↑ über dem Ziel, jeweils außerhalb deiner Bänder ({lower} / {upper} relativ zum Ziel). ✓ innerhalb der Bänder. → noch im Band, aber nahe der Grenze: zwischen {lower} und {nearLower} sowie zwischen {nearUpper} und {upper}. ✓ mit „min“: außerhalb des Bands, Betrag unter dem Mindest-Handelsvolumen.',
    statusDueDate: 'An einem fälligen Termin zählt jede Abweichung vom Ziel.',
    statusRebalancingOff:
      '↔ Rebalancing aus: Die Position darf abweichen, etwa Cash und Geldmarkt. Einstellbar im Bearbeiten-Dialog der Position.',
    statusCalendar:
      '↓ unter, ↑ über dem Ziel: an einem fälligen Termin bei jeder Abweichung. ✓ kein Termin fällig oder genau im Ziel. ✓ mit „min“: Betrag unter dem Mindest-Handelsvolumen.',
    baseCurrency:
      'Währung, in der das aktive Depot bewertet wird. Positionen in anderen Währungen rechnet die App mit aktuellen Devisenkursen um. Jedes Depot hat seine eigene Basiswährung.',
    bands:
      'Erst wenn ein Anteil relativ zu seinem Ziel um mehr als das Band abweicht, zeigt die Position ↓ (unter Ziel) oder ↑ (über Ziel). Kleine Ausschläge bleiben unbeachtet — sie kosten sonst Gebühren für eine Genauigkeit, die nicht hält.',
    investmentReserve:
      'Geldmarkt und Cash abzüglich Sicherheitspuffer. Sagt, wie viel bei einem Rückgang höchstens eingesetzt werden könnte — nicht, wie viel eingesetzt werden soll.',
    securityBuffer:
      'Der Betrag, der unangetastet bleiben soll — ein Notgroschen, kein Anlagebetrag. Wählbar als fester Betrag oder als Anteil am Gesamtwert.',
    trigger:
      'Woran sich der Ausgleich entscheidet: laufend an den Bändern, an einem festen Termin, oder an beidem. Reines Kalender-Rebalancing lässt einen Einbruch im März bis zum Jahresende unbeachtet.',
    minTradeSize:
      'Kleinster Betrag, für den sich eine Order lohnt. Bleibt eine Abweichung darunter, zeigt die Position ✓ (OK) mit dem Zusatz „min" — die Abweichung bleibt trotzdem sichtbar. 0 schaltet die Grenze ab.',
    delta:
      'Abweichung vom Ziel, relativ zum Ziel selbst: −10 % heißt „ein Zehntel unter dem Zielwert", nicht „zehn Prozentpunkte". Die Farbe zeigt, ob die Position im Band liegt.',
    coverFrom:
      'Käufe müssen im Plan bezahlt werden — es gibt keinen Topf, aus dem man schöpft. Fehlt Geld, nennt der Plan die Stückzahl, mit der Cash oder Geldmarkt die Lücke schließt.',
    historyPeriod:
      'Zeitraum der kleinen Linie neben dem Kurs. Ein Monat, eine Woche oder ein Tag — bei „ein Tag" steht dort die Veränderung vom letzten Handelstag auf heute.',
    dataStatus:
      'Vollständig heißt: Für jede Position sind Kurs und nötige Währungsumrechnung verfügbar. Fehlende Kurse oder Devisenkurse machen die Bewertung unvollständig. Betroffene Positionen bleiben sichtbar und werden aus den Summen ausgeschlossen; veraltete verwendbare Kurse sind gewarnt. Ob eine Position unter oder über ihrem Ziel liegt, steht nicht hier, sondern in der Status-Spalte jeder Zeile.',
    moneymarket:
      'Geldmarktnahe Papiere schwanken kaum und zählen deshalb zusammen mit Cash zur verfügbaren Liquidität. Laufzeit-Anleihen tun das nicht.',
  },

  backupErrors: {
    invalidAmountSettings: 'Ungültige Geldschwellen im Backup.',
    invalidCurrency: 'Ungültige Depotwährung im Backup.',
    invalidJson: 'Die Datei enthält kein gültiges JSON.',
    notAnObject: 'Die Datei enthält kein Objekt.',
    wrongKind: 'Das ist kein StockPortfolio-Backup — die Kennung fehlt oder passt nicht.',
    noSchemaVersion: 'Der Datei fehlt die Format-Angabe (schemaVersion).',
    newerFormat:
      'Die Datei stammt aus einer neueren Fassung (Format {found}, diese App kennt {known}). Bitte die App aktualisieren.',
    noSettings: 'Der Datei fehlen die Einstellungen.',
    noPortfolio: 'Der Datei fehlt das Depot.',
    noPortfolioId: 'Dem Depot fehlt die Kennung.',
    noPortfolioName: 'Dem Depot fehlt der Name.',
    noPositions: 'Dem Depot fehlt die Liste der Positionen.',
    duplicateId: 'Position {at}: Die Kennung „{id}“ kommt mehrfach vor.',
    positionNotAnObject: 'Position {at}: kein Objekt.',
    positionNoId: 'Position {at}: Kennung fehlt.',
    positionNoSymbol: 'Position {at}: Symbol fehlt.',
    positionGroup: 'Position {at}: Unbekannte Assetklasse „{group}“.',
    positionUnits: 'Position {at}: Bestand ist keine Zahl.',
    positionTarget: 'Position {at}: Ziel-Anteil ist keine Zahl.',
    positionTargetRange: 'Position {at}: Ziel-Anteil liegt außerhalb von 0–100 %.',
  },

  status: {
    aboutLabel: 'Über StockPortfolio',
    poweredBy: 'powered by',
    repositoryLabel: 'StockPortfolio auf GitHub (öffnet einen neuen Tab)',
    quotes: 'Kurse',
    quotesLoading: 'werden geladen …',
    quotesMissing: '{quotes} fehlen',
    apiDetails: '{state} — Details auf der Statusseite',
    apiUnknown: 'API ungeprüft',
    apiChecking: 'API wird geprüft',
    apiOnline: 'API erreichbar',
    apiOffline: 'API nicht erreichbar',
    syncConnecting: 'Live-Abgleich verbindet …',
    syncDisconnected: 'Live-Verbindung unterbrochen',
    syncLoading: 'Depotänderungen werden geladen …',
  },
  about: {
    title: 'Über StockPortfolio',
    providerName: 'MangoLila GmbH',
    providerStreet: 'Dorfstraße 112',
    providerCity: '6363 Westendorf',
    providerCountry: 'Österreich',
    websiteLink: 'Website von MangoLila',
    intro:
      'StockPortfolio übernimmt Kurse aus StockInfo und berechnet Werte aus deinen Beständen, Zielanteilen und Einstellungen.',
    data: 'Daten können fehlen, veraltet oder fehlerhaft sein. Angezeigte Kurse sind keine verbindlichen Handelskurse.',
    use: 'Die Statussymbole ↓ und ↑ zeigen Abweichungen von deinen selbst gesetzten Zielen und Grenzwerten. Kauf- und Verkaufsbeträge und Stückzahlen zeigen, welche Änderungen rechnerisch nötig wären, um diese Ziele zu erreichen. Die App prüft nicht, ob ein Geschäft oder ein Finanzinstrument für dich geeignet ist, und führt keine Orders aus. Prüfe Daten, Kurse, Kosten und Risiken, bevor du handelst.',
    legal:
      'Die Software steht unter der EUPL 1.2. MangoLilas Erklärung für Verbraucher erläutert die geltenden Regeln zu Gewährleistung und Haftung.',
    licenseLink: 'EUPL 1.2 (Deutsch)',
    licensingLink: 'Lizenz- und Verbrauchererklärung',
    sourceLink: 'Lizenzseite und Quellarchiv',
    financialContentLink: 'MangoLila: Hinweise zu Finanzinhalten',
  },
} as const

/**
 * Alle Werte auf `string` gelockert.
 *
 * Ohne das erzwänge `as const` in jedem weiteren Katalog wörtlich den
 * deutschen Text. Gefordert ist die **Struktur**: Fehlt ein Schlüssel, meckert
 * der Typecheck — welcher Text dahintersteht, ist Sache der Sprache.
 */
type Loosen<T> = {
  [K in keyof T]: T[K] extends string ? string : Loosen<T[K]>
}

export type MessageSchema = Loosen<typeof de>
