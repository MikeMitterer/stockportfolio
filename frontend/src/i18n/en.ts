/**
 * Englischer Message-Katalog.
 *
 * Schlüssel und Struktur kommen aus `de.ts` — dort steht die Wahrheit. Fehlt
 * hier ein Schlüssel, meckert der Typecheck; das ist die Absicht.
 */
import type { MessageSchema } from './de'

export const en: MessageSchema = {
  tradeNotice:
    'Buy and sell amounts and unit counts show which changes would be needed, by calculation, to reach the targets you set yourself. The app does not check whether a trade or a financial instrument suits you, and it does not place orders. Check data, prices, costs and risks before you trade.',
  fx: {
    baseCurrency: 'Base currency',
    invalidCurrency: 'Choose a valid base currency.',
    changeTitle: 'Change base currency?',
    changeAction: 'Change',
    changeHint:
      'The base currency can be changed at any time. Cash and absolute amount limits will be converted.',
    changeConfirm:
      'Switch from {from} to {to}? Cash and absolute amount limits will be converted; holdings and percentage limits stay unchanged. The chart shows the new currency series. Earlier series remain stored.',
    changeRate: '1 {from} = {rate} {to}, rate as of {time}.',
    changeUnavailable:
      'No valid exchange rate for the stored amounts. The base currency was not changed.',
    title: 'Exchange rates',
    retry: 'Reload exchange rates',
    stalePair: '{pair}: Using a stale exchange rate from {time}.',
    missingPair:
      '{pair}: No valid exchange rate. Affected positions are excluded from totals and trade amounts.',
    converted: 'Valued at {price} per unit · {pair}',
    historyUnavailable:
      'No look back: there are no matching past exchange rates for {pairs}. Recorded daily values still appear.',
    amountCurrency: 'Amount in {currency}',
  },
  detailFields: {
    title: 'Additional information',
    yes: 'Yes',
    no: 'No',
    ter: 'TER',
    ratio: 'ratio',
    basisPoints: 'basis points',
    millions: 'million',
    amountMillions: '{amount} million {currency}',
    provider: 'Provider',
    manual: 'Manual',
    asOf: 'As of: {value}',
    shadowed: 'Manual value (overridden by provider): {value}',
    unavailable: 'Additional information is currently unavailable. Quotes remain usable.',
    notLoaded: 'Additional values have not been loaded yet. Reload the quote.',
    empty: 'No further additional information.',
    retry: 'Reload field catalog',
  },
  app: {
    title: 'StockPortfolio',
    brandLead: 'Stock',
    brandAccent: 'Portfolio',
  },
  auth: {
    loading: 'Checking your session…',
    setupTitle: 'Set up the first admin account',
    setupHint: 'Create the first admin account for this installation.',
    setupCode: 'Setup code',
    setupCodeHelp:
      'You will find the code in the StockPortfolio log, on the line “StockPortfolio setup code: …”. On Unraid: open the “Docker” tab, click the StockPortfolio icon, choose “Logs”. With Docker: docker logs <container name>, for example docker logs stockportfolio. Until an admin account exists, every restart creates a new code; always use the latest one. After creating the admin account, this page no longer appears.',
    username: 'Username',
    password: 'Password',
    newPassword: 'New password',
    passwordRequirements:
      '12 to 1024 characters, with at least one uppercase letter, one number and one special character.',
    createAdmin: 'Create admin account',
    loginTitle: 'Sign in',
    login: 'Sign in',
    investmentNotice:
      'StockPortfolio calculates portfolio values and deviations from your holdings, the targets and tolerance bands you set yourself, and external price data.\n\nThe status symbols ↓ and ↑ show deviations from the targets and limits you set yourself. Buy and sell amounts and unit counts show which changes would be needed, **by calculation**, to reach these targets.\n\nThe app **does not check** whether a trade or a financial instrument suits you, and it **does not place orders**.\n\nPrices and calculations may be delayed, incomplete or wrong. **Check data, prices, costs and risks before you trade.**',
    investmentConfirm: 'I have read the notice.',
    logout: 'Sign out',
    accountMenu: 'Account {username}: open menu',
    signedInAs: 'Signed in as {username}',
    changeTitle: 'Change password',
    changeHint: 'This account needs a new password before you can continue.',
    changePassword: 'Save password',
    unavailableTitle: 'Sign in is unavailable',
    unavailableHint: 'The StockPortfolio API did not respond. Check the service and try again.',
    retry: 'Try again',
    adminHint: 'Manage user accounts and access to this instance.',
    manageUsers: 'Open user management',
    usersHint: 'Create accounts, reset passwords and deactivate access to this instance.',
    createUserTitle: 'Create account',
    createUserHint: 'Set a username, a temporary password and a role.',
    accountsTitle: 'Existing accounts',
    createUser: 'Create account',
    temporaryPassword: 'Temporary password',
    temporaryPasswordHelp:
      'You set this password for the first sign-in or after a reset. The person must change it at the next login.',
    role: 'Role',
    userRole: 'User',
    adminRole: 'Admin',
    active: 'Active',
    inactive: 'Deactivated',
    passwordChangePending: 'A password change is required at the next sign in.',
    resetPassword: 'Reset password',
    saveTemporaryPassword: 'Set new password',
    yourAccount: 'Your account',
    changeOwnPassword: 'Change password',
    currentPassword: 'Current password',
    repeatPassword: 'Repeat new password',
    saveOwnPassword: 'Change password',
    ownPasswordChanged: 'Your password has been changed. Other browsers are signed out.',
    deactivate: 'Deactivate',
    reactivate: 'Reactivate',
    deactivateTitle: 'Deactivate account “{username}”?',
    deactivateText:
      'The account is signed out everywhere and can no longer sign in. Its portfolios are kept; “Reactivate” undoes this.',
    loadingUsers: 'Loading accounts…',
    errors: {
      request_failed: 'The request failed. Please try again.',
      invalid_credentials: 'The username, password or setup code is incorrect.',
      invalid_username:
        'Use 3 to 64 letters, numbers, dots, hyphens or underscores for the username.',
      invalid_password:
        'The password needs 12 to 1024 characters, an uppercase letter, a number and a special character.',
      rate_limited: 'Too many failed attempts. Please wait and try again.',
      setup_closed: 'Initial setup is already complete.',
      invalid_origin: 'The browser address does not match the server configuration.',
      username_taken: 'This username is already in use.',
      last_admin: 'The last active admin account cannot be deactivated.',
      forbidden: 'Admin rights are required for this action.',
      unauthorized: 'The session has expired. Please sign in again.',
      invalid_current_password: 'The current password is incorrect. Nothing was changed.',
      password_mismatch: 'The new password and its repetition do not match. Nothing was changed.',
    },
  },
  nav: {
    dashboard: 'Dashboard',
    rebalancing: 'Rebalancing',
    instruments: 'Assets',
    withdrawal: 'Withdrawal',
    settings: 'Settings',
    users: 'Users',
  },
  actions: {
    refresh: 'Refresh',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    close: 'Close',
    toggleTheme: 'Switch theme',
    addPosition: 'Add position',
    exportJson: 'Export JSON',
    importJson: 'Import JSON',
  },
  groups: {
    stocks: 'Stocks',
    etfs: 'ETFs',
    bonds: 'Bonds',
    metals: 'Precious metals',
    moneymarket: 'Money market',
    cash: 'Cash',
  },
  // Die Badges zeigen nur Symbol und Farbe (Mike, 2026-10-01). Die Texte hier
  // sind ihr zugänglicher Name und Tooltip; erklärt unter `hints.status`.
  startup: {
    noApiUrlTitle: 'No API address configured',
    noApiUrlBody:
      'StockPortfolio gets its prices from a StockInfo instance; without its address there is nothing to calculate. Set STOCKINFO_API_URL on the StockPortfolio server: as an environment variable in the container, in the .env file in the project folder during development. The server must reach StockInfo at this address; the browser does not need it.',
    noApiUrlRepo: 'StockInfo: https://github.com/MikeMitterer/stockinfo',
  },

  privateData: {
    title: 'Portfolio data not saved',
    conflict:
      'The data changed in another browser. Your last change was not saved. Reload the current server data and repeat the change if needed.',
    unavailable:
      'The account API is unavailable or your session has expired. Changes are not possible right now. Reload the page when the connection is back.',
    rejected:
      'The account API rejected the change. It was not saved. Reload the server data and check your access and input.',
    reload: 'Reload server data',
  },

  legacy: {
    title: 'Existing browser portfolios',
    intro:
      'This browser contains portfolios from before user accounts were introduced. Only the setup account may import them.',
    alreadyImported:
      'The one-time legacy import has already been used. You can export additional portfolios from this browser one at a time and restore them in your account.',
    source: 'Source',
    browser: 'This browser profile',
    target: 'Target account',
    portfolios: 'Portfolios',
    positions: 'positions',
    importHint:
      'Import adds these portfolios to the server. Existing server portfolios and settings remain. This can only be done once. Until imported, the data remains readable through this browser profile’s developer tools.',
    restoreHint:
      'A second bulk import is blocked. Export each portfolio you need and restore the file through Backup/Restore.',
    import: 'Import portfolios now',
    export: 'Export file',
    later: 'Decide later',
    discard: 'Discard local portfolios',
    discardTitle: 'Discard local portfolios?',
    discardText: 'The portfolios and their daily values in this browser will be deleted for good.',
    discardAction: 'Discard',
  },

  valueHistory: {
    partialRates:
      'The look back covers only {from} to {to}: exchange rates are missing for the other days.',
    heading: 'Value history',
    chartLabel: 'Value history {change}',
    empty: 'No history yet — it appears once prices are loaded.',
    captionFrom:
      'Bold from {date}: actually recorded daily values. Pale: today’s holdings valued at past prices — not the portfolio’s history but a look back at today’s allocation.',
    captionBacktestOnly:
      'Pale: today’s holdings valued at past prices — not the portfolio’s history but a look back at today’s allocation. From today on, the app also records the actual daily value.',
    captionReal:
      'Only the daily values actually recorded, from {date} on — what you see here is what stood there. The calculated look back stays out of this view.',
    periodReal: 'Real',
    periodRealDisabled:
      'This view shows only daily values that were actually recorded. It needs at least two — a single one makes no line. The app records one each day from now on; earlier ones can be imported under Settings → Data.',
  },

  referenceIndex: {
    heading: 'Reference index',
    hint: 'Comparison line in the total value chart, for example the FTSE All-World. ISIN or ticker of a security StockInfo knows — it does not have to be in the portfolio. The line starts at the portfolio value on the first day shown and then follows the index; if it runs above, the index did better in that period.',
    placeholder: 'ISIN or ticker, e.g. IE00BK5BQT80',
    apply: 'Apply',
    remove: 'Remove',
    none: 'No reference index set.',
    current: '{name} ({key}, {currency})',
    noClient: 'Without a StockInfo connection, no reference index can be checked.',
    catalogueFailed: 'The StockInfo catalogue could not be loaded: {reason}',
    empty: 'Please enter an ISIN or a ticker.',
    unknown: '“{query}” is not known to StockInfo. The security has to be added there first.',
    ambiguous:
      'The ticker matches several listings ({candidates}). Please enter the full symbol or the ISIN.',
    quote: 'StockInfo returns no price for this security: {reason}',
    legendSnapshots: 'Portfolio (recorded)',
    legendBacktest: 'Portfolio (look back)',
    legendReference: '{name} (normalised)',
    noRates:
      '{name} is quoted in {currency}, the portfolio in {base}. Matching past exchange rates are missing — so there is no comparison line.',
    partialRates:
      'Exchange rates for {name} are available only from {from} to {to}. The comparison line is missing for the other days.',
    noHistory: 'StockInfo returns no price history for {name} — so there is no comparison line.',
    noOverlap: 'There is no price history for {name} in the period shown.',
  },

  seed: {
    portfolioName: 'My portfolio',
    demoName: 'Sample portfolio',
    cashAccount: 'Cash account',
  },

  suggestion: {
    buy: 'Below',
    sell: 'Above',
    ok: 'OK',
    near: 'Near the limit',
    rebalancingOff: 'Rebalancing off – deviation allowed',
    belowMinTradeMark: 'min',
    belowMinTrade: 'Outside the band, but below the minimum trade size.',
  },
  kpi: {
    total: 'Total value',
    investmentReserve: 'Investable reserve',
    investmentReserveHint: 'Money market + cash − safety buffer',
    investmentReservePercent: 'Reserve in %',
    securityBufferHint: 'Safety buffer: {buffer}',
    dataStatus: 'Data status',
    dataComplete: 'Complete',
    dataIncomplete: '{count} incomplete',
  },
  table: {
    symbol: 'Symbol',
    position: 'Position',
    name: 'Name',
    units: 'Holding',
    price: 'Price',
    marketValue: 'Market value',
    actualPercent: 'Actual\u00a0%',
    targetPercent: 'Target\u00a0%',
    delta: 'Delta',
    status: 'Status',
    quoteAge: 'Price {minutes} min ago',
    quoteAgeStale: 'Price stale',
    openDetails: 'Show details',
    collapseAllGroups: 'Collapse all groups',
    expandAllGroups: 'Expand all groups',
    quoteMissing: 'No price available',
  },
  drilldown: {
    editHeading: 'Edit position',
    openDetails: 'Show position details',
    closeDetails: 'Hide position details',
    sections: 'Position details',
    sectionPortfolio: 'Valuation',
    sectionHistory: 'Price history',
    sectionAsset: 'Information',
    sectionDetails: 'Additional information',
    tradeSimulator: 'Trade simulator',
    tradeSimulatorHint: 'Positive means buy, negative means sell',
    tradeUnits: 'Units',
    tradeApply: 'Apply',
    projectedActual: 'New actual',
    projectedDelta: 'New delta',
    volatility: 'Volatility',
    optimalUnits: 'Units at target',
    deltaEuro: 'Delta',
    lowerBand: 'Lower band',
    upperBand: 'Upper band',
    reportingFundCheck: 'myOEKB — reporting fund check',
    notes: 'Notes',
    displayName: 'Name',
    group: 'Group',
    enabled: 'Active',
    rebalancing: 'Rebalancing',
    rebalancingOnHint: 'The position shows ↓ or ↑ as soon as it leaves its band.',
    rebalancingOffHint:
      'The position may deviate from its target, for example because it is used for rebalancing: ↔ instead of ↓/↑. Target and calculation stay.',
  },
  bands: {
    lower: 'Lower band',
    upper: 'Upper band',
    unit: '%',
  },
  refresh: {
    justNow: 'just now',
    ago: '{value} ago',
    minutesShort: '{n} min',
    hoursShort: '{n} h',
    never: 'never',
  },

  /**
   * Anzahl mit Einheit. Die Pluralform gehört in den Katalog, nicht in den
   * Code — welche Formen eine Sprache hat, weiß nur die Sprache selbst.
   */
  units: {
    positions: '{count} position | {count} positions',
    days: '{count} day | {count} days',
    quotes: '{count} price | {count} prices',
    assets: '{count} asset | {count} assets',
  },

  history: {
    heading: 'Price history',
    columnTitle: 'History {period}',
    short: { d1: '1D', w1: '1W', m1: '1M', m3: '3M', y1: '1Y', max: 'Max' },
    periodNames: { day: 'One day', week: 'One week', month: 'One month' },
    periodHeading: 'History in the table',
    periodHint:
      'Period of the small line next to the price. “One day” shows no line but the change from the last trading day to today.',
    none: 'No history available for this instrument.',
    sinceStart: 'Since start',
    chartLabel: 'Price history {change}',
    periodGroup: 'Period',
    axisHint: 'Prices on the left, change since {date} on the right.',
  },

  currency: {
    badgeTitle: 'No usable exchange rate for {currency} — excluded from totals',
    statusForeign: 'exchange rate missing',
    notCounted: 'not counted',
    missingQuote: 'No valid quote — not counted',
    inactive: 'inactive',
    warningTitle: 'Foreign currency',
    warningBody:
      'Valid exchange rates into {base} are missing: {list}. Affected positions are excluded from totals.',
    verb: 'is quoted | are quoted',
    counts: 'is | are',
  },

  errors: {
    noResponse: 'No response from {url}: {detail}',
    network: 'Network error',
    staleQuote: 'An outdated quote is being used.',
    invalidResponse:
      'Invalid StockInfo response: field "{field}" is missing or invalid. The quote was not accepted.',
    indexNotHoldable: '“{name}” is an index and cannot be held in a portfolio.',
    unsupportedIdentity:
      'StockInfo returned an unsupported identity: "{kind}". The quote was not accepted.',
    stockinfo: {
      stockinfo_unreachable:
        'StockInfo cannot be reached from the StockPortfolio server. Check STOCKINFO_API_URL and whether StockInfo is running.',
      stockinfo_timeout: 'StockInfo did not answer in time.',
      stockinfo_not_configured: 'STOCKINFO_API_URL is not set on the StockPortfolio server.',
    },
    reason: {
      quote_unavailable:
        'StockInfo could not look it up at any source: {identifier}. Whether the security exists is therefore open.',
      instrument_not_found:
        'None of the sources configured in StockInfo found a security for {identifier}.',
      unsupported_instrument_type:
        '{symbol} is a {instrument_type}. StockInfo does not currently accept this instrument type.',
      quote_currency_mismatch:
        '{symbol} is quoted in {expected} but the source delivered {delivered}. That is a different instrument.',
      identity_conflict:
        'Two stored entries in StockInfo claim the same identity ({identity}). This has to be resolved in StockInfo.',
      symbol_ambiguous: 'Symbol "{symbol}" is ambiguous. No unique quote is available.',
      invalid_isin_format: '{isin} is not shaped like an ISIN.',
      invalid_symbol_format: '{symbol} is not shaped like a symbol.',
      daily_series_not_found:
        'None of the sources configured in StockInfo carries a price history for {identifier}.',
      daily_source_unavailable:
        'The price history for {identifier} could not be fetched. At least one source did not answer.',
      fx_pair_not_found:
        'None of the sources configured in StockInfo carries the rate {base}/{quote}.',
      fx_source_unavailable:
        'The rate {base}/{quote} could not be fetched. At least one source did not answer.',
      invalid_currency_code: '{base} and {quote} must be three-letter currency codes.',
      identifier_empty: 'Nothing was entered.',
      identifier_unknown_form:
        '{identifier} is neither an ISIN nor a symbol with an exchange suffix.',
      exchange_not_covered: 'StockInfo has no quote source for the trading venue {mic}.',
      ambiguous_exchange_suffix:
        'The exchange suffix matches more than one trading venue. The input does not say which one is meant.',
      symbol_without_exchange_suffix:
        'The symbol has no exchange suffix. The trading venue cannot be derived from it alone.',
      unknown_exchange_suffix:
        'The exchange suffix in the symbol is unknown and matches no trading venue.',
      non_canonical_ticker:
        'The ticker does not match the canonical spelling of its trading venue.',
      migration_pending:
        'StockInfo is waiting for a data migration and answers no requests until then.',
      startup_running: 'StockInfo is still starting. Please try again in a moment.',
      startup_failed: 'StockInfo could not start and answers no requests.',
      contract_unavailable: 'StockInfo cannot read its field description right now.',
      // Kennungen von StockInfo-Wegen, die StockPortfolio heute nicht aufruft (siehe de.ts, T-138).
      invalid_timestamp: '“{name}” is not an ISO 8601 timestamp: {value}.',
      time_range_reversed: 'The start {from} lies after the end {to}.',
      isin_or_symbol_required: 'StockInfo needs exactly one of ISIN or symbol.',
      refresh_in_progress: 'StockInfo is already refreshing all instruments.',
      instrument_not_stored: '{identifier} is not among the instruments stored in StockInfo.',
      listing_not_found: 'StockInfo has no instrument with this listing ID.',
      isin_taken: 'In StockInfo, the ISIN {isin} already belongs to another instrument.',
      detail_number_required: '{field}: a finite number is required here.',
      detail_below_minimum: '{field}: the value is below the minimum {minimum}.',
      detail_above_maximum: '{field}: the value is above the maximum {maximum}.',
      detail_boolean_required: '{field}: yes or no is required here.',
      detail_text_required:
        '{field}: a non-empty text is required here (at most {max_length} characters).',
      detail_currency_code_required: '{field}: a three-letter currency code is required here.',
      detail_currency_required: '{field}: the amount needs a currency.',
      detail_currency_not_allowed: '{field}: this field carries no currency.',
      detail_not_declared: '{field}: this field does not exist for this instrument.',
      detail_not_editable: '{field}: this field cannot be changed by hand.',
      migration_not_pending:
        'No StockInfo migration is pending, or the migration or startup is already running.',
      backup_not_found: 'There is no StockInfo backup named {name}.',
      backup_incompatible:
        'The backup {name} does not fit the running StockInfo instance. The backup list in StockInfo names the reason.',
      backup_schema_too_new:
        'The backup {name} comes from a newer StockInfo version and cannot be restored there.',
      restore_failed:
        'StockInfo could not restore the backup {name} at startup. The StockInfo server log names the reason.',
      provenance_mismatch:
        'StockInfo’s data comes from source setup {stamped}; the instance runs under {running}.',
      unknown: 'StockInfo reports an error that StockPortfolio does not know: {code}.',
    },
  },

  notify: {
    quotesMissingTitle: 'Prices missing',
    historyFailed: 'Price history could not be loaded',
    assetsFailed: 'Instruments could not be loaded',
    noClient: 'No API client available',
    apiOfflineTitle: 'StockInfo unreachable',
    apiOfflineBody:
      'Until it is back, the last loaded prices remain in use; their age is shown in the status bar.',
    apiOfflineRetry: 'Check again',
    apiOfflineSettings: 'Go to status page',
    unknownError: 'Unknown error',
    quotesMissingBody: '{quotes} could not be loaded — {details}',
    targetsExceededTitle: 'Targets above 100 %',
    targetsExceededBody:
      'Target shares add up to {sum} — more than 100 %. While that is the case, the buy and sell amounts do not add up either.',
    assetsFailedTitle: 'Assets could not be loaded',
    backupTitle: 'Backup',
    doneTitle: 'Done',
    closesIn: 'closes in {n} s',
    close: 'Close message',
  },

  settings: {
    sectionLabel: 'Settings section',
    tabs: {
      calc: 'Calculation',
      life: 'Withdrawal',
      theme: 'Theme',
      language: 'Language',
      links: 'Links',
      notifications: 'Messages',
      data: 'Data',
      backup: 'Backup',
      about: 'About',
    },
    triggerHeading: 'Trigger',
    trigger: {
      bands: 'Tolerance bands',
      calendar: 'Fixed schedule',
      both: 'Bands and schedule',
    },
    triggerHint: {
      bands: 'Rebalance as soon as a share leaves its band — continuously, no calendar.',
      calendar: 'Rebalance only on the due date, but then every deviation from target.',
      both: 'Bands apply continuously; the due date additionally picks up the smaller deviations.',
    },
    intervalMonths: 'Interval (months)',
    intervalHint: '12 = yearly, 6 = twice a year, 3 = quarterly.',
    refreshHeading: 'Updating prices',
    autoOnLoad: 'Update when opening a view',
    autoOnLoadHint:
      'Fetches prices as soon as the portfolio or the rebalancing view is opened. Switched off, new prices only arrive at the press of a button.',
    staleAfter: 'Prices count as old after (minutes)',
    staleAfterHint:
      'Anything younger is not fetched again when a view opens — otherwise every switch between views triggered a full round. “Refresh” in the header ignores this and always fetches fresh prices.',
    lastRebalanced: 'Last rebalanced ({depot})',
    markToday: 'Today',
    neverRebalanced: 'Never rebalanced — the review counts as due.',
    dueSince: 'Due for {days} days.',
    dueIn: '{days} days to go — next review {date}.',
    bandsHeading: 'Tolerance bands',
    lowerHint: 'Market value below target by more than this share → status ↓ (below target).',
    upperHint: 'Market value above target by more than this share → status ↑ (above target).',
    metricsHeading: 'Liquidity',
    securityBuffer: 'Safety buffer',
    minTradeSize: 'Minimum trade size',
    minTradeUnset: 'Off — every deviation outside the band is reported.',
    amountMode: 'Unit for {label}',
    bufferPercent: '% of total value',
    bufferAbsolute: 'Fixed amount (€)',
    bufferUnset: 'Not set — all liquidity counts as reserve.',
    bufferEquals: 'Currently equals {amount}.',
    notificationsHeading: 'Display duration',
    notificationSeconds: 'Dismiss messages after (s)',
    notificationKeep: 'They stay until the cause is fixed or you dismiss them.',
    notificationAuto: 'They dismiss themselves — sooner if the cause disappears first.',
    statusLabelsHeading: 'Status text',
    statusLabel: {
      buy: 'Buy (↓)',
      sell: 'Sell (↑)',
      hold: 'Hold (✓ and →)',
    },
    statusLabelPlaceholder: 'e.g. {example}',
    statusLabelHint:
      'Replaces the dot in the status badge; the symbol stays after it. Leave empty to keep the dot.',
    statusLabelTooWide: 'Too wide for the status — not saved. Please shorten it.',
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
      classic: 'Dark, neutral grey',
      macos: 'Dark in the macOS system colours — bars lighter than the content',
      slate: 'Dark, cool blue-grey — bars sit below the content',
      ocean: 'Dark, blueish',
      forest: 'Dark, greenish',
      mangolila: 'Dark, warm anthracite — light header, deep footer, coral the only colour',
      petrol: 'Dark, cool blue-green — warm accent',
      amber: 'Dark, warm amber — violet accent',
      aurora: 'Dark, violet — bars carry a colour wash',
      carbon: 'Near black, high contrast — bars lighter than the content',
      paper: 'Light, warm off-white',
      sepia: 'Light content between dark bars',
      meadow: 'Light, cool green — bars in deep green',
      mono: 'Light, almost colourless',
    },
    themeActive: 'active',
    languageHeading: 'Language',
    languageHint:
      'Applies to labels, numbers and dates. The choice is kept in this browser; without one, the browser language decides.',
    linksHeading: 'External links',
  },

  statusPage: {
    title: 'Status',
    heading: 'StockInfo API',
    recheck: 'Check again',
    address: 'Address',
    noAddress: 'No address configured',
    dashboard: 'Dashboard',
    state: 'State',
    version: 'Version',
    latency: 'Response time',
    latencyUnit: '{ms} ms',
    checked: 'Checked',
    reason: 'Reason',
    reports: '— reports “{status}”',
    offlineHint:
      'Without the API there are no prices and therefore no key figures. The prices loaded last remain stored and are still used — their age is shown in the status bar.',
    states: {
      unknown: 'not checked yet',
      checking: 'checking …',
      online: 'reachable',
      offline: 'unreachable',
    },
  },

  portfolios: {
    heading: 'Portfolios',
    intro:
      'Several portfolios side by side — one for the kids, say, or a variant to think through. Only the active one is used for calculations; its name is shown in the status bar. Base currency, safety buffer and minimum trade amount belong to each portfolio. Tolerance bands and appearance are shared.',
    active: 'active',
    namePlaceholder: 'Portfolio name',
    newPlaceholder: 'Name of the new portfolio',
    create: 'Create portfolio',
    switch: 'Switch',
    lastRemains: 'The last portfolio stays',
    changed: 'changed {age}',
    deleteTitle: 'Delete portfolio “{name}”?',
    deleteText: '{positions}, settings and daily values will be lost for good.',
  },

  performanceImport: {
    heading: 'Import portfolio history',
    intro:
      'Adds earlier daily values from Portfolio Performance to the active portfolio. In its performance chart, use “Export data as CSV” and choose “Entire portfolio”; the reporting period determines how far back the values go.',
    choose: 'Choose CSV file …',
    period: 'Period',
    periodValue: '{from} to {to}',
    taken: 'To be added',
    skipped: 'Skipped',
    skippedValue: '{days}: recorded by StockPortfolio itself, they stay unchanged.',
    lastValue: 'Last value',
    currency:
      'The file does not name a currency. The amounts are taken as {currency}, the currency of this portfolio.',
    deviation:
      'On the days StockPortfolio recorded itself, the file differs by {percent} on average. Check that portfolio and currency match.',
    apply: 'Add values',
    done: '{days} added. The value history on the dashboard now shows them.',
    failed: 'The values could not be added: {reason}',
    errors: {
      columns:
        'This file does not contain the columns Date, Value, Deposits and Withdrawals. Export “Entire portfolio”, not the chart data; Portfolio Performance must be set to English or German.',
      date: 'Line {line}: “{value}” is not a readable date. Nothing was added.',
      duplicate: 'Line {line}: the day {value} appears twice in the file. Nothing was added.',
      amount:
        'Line {line}: “{value}” is not a readable amount. Nothing was added. If Portfolio Performance hides amounts, turn that off before exporting.',
      empty: 'The file contains no day with a portfolio value above zero.',
    },
  },

  backup: {
    heading: 'Backup and restore',
    intro:
      'Your portfolio and settings are stored in your account on the server. The backup file is an additional copy for you to keep. Prices are not included — the app fetches those anyway.',
    download: 'Download backup',
    restore: 'Restore backup …',
    confirmHeading: 'Restore this backup?',
    portfolio: 'Portfolio',
    positions: 'Positions',
    hidden: 'Hidden',
    valueHistory: 'Daily values',
    ofWhichCash: 'of which cash',
    savedAt: 'Saved on',
    appVersion: 'App version',
    unknown: 'unknown',
    replaceWarning:
      'The current portfolio with {positions} and all settings will be replaced. This cannot be undone — if in doubt, download your own backup first.',
    indexDropped:
      'Not restored: {names}. An index is a benchmark and cannot be held in a portfolio.',
    replaceNow: 'Replace now',
    replaceTitle: 'Replace the current portfolio?',
    replaceText:
      '“{name}” with {positions}, its daily values and asset selection, and all settings will be replaced by the backup.',
    alsoReplaced:
      'The existing portfolio “{name}” with {positions}, its daily values and asset selection will also be overwritten with the state from the backup.',
    irreversible: 'This cannot be undone.',
    replaceAction: 'Replace',
    saved: 'Saved: {file}',
    exportFailed: 'The backup could not be created: {reason}',
    importFailed: 'Restoring failed: {reason}',
  },

  rebalancing: {
    heading: 'Sell and buy — enter unit counts',
    freed: 'Freed up',
    freedHint: 'Sales and withdrawals',
    spent: 'Committed',
    spentHint: 'Purchases',
    balance: 'Balance',
    nothingPlanned: 'nothing planned yet',
    underfunded: 'not covered',
    balanced: 'adds up',
    leftOver: 'left over',
    coverFrom: 'Cover from',
    coverNothing: 'nothing open',
    coverHint: 'Cash and money market',
    coverTitle: '{label}: take {units} units into the plan',
    reserve: 'Available from reserve',
    reserveHint: 'Cash + money market above the buffer',
    simulationNote: 'Everything here is a simulation — neither holdings nor targets are changed.',
    clearPlan: 'Clear plan',
    empty: 'No instruments in this portfolio yet',
    bandsLabel: 'Bands: −{lower} / +{upper}',
    columns: {
      delta: 'Delta',
      trade: '± Units',
      value: 'Value',
      relativeDeviationAfter: 'Rel. dev.',
      relativePercent: 'Rel. %',
      deviation: 'Off target',
    },
    shareAfterLabel: 'Share after: {share}',
    relativeUndefined: 'Undefined for a 0 % target',
    tradeTooltip: 'Positive values mean buying, negative values mean selling.',
    bandPriceLower: '↓ {price}',
    bandPriceUpper: '↑ {price}',
    bandPriceTooltip:
      'Band prices: at this price the share after the plan reaches the lower (↓) or upper (↑) band. Calculated on the assumption that all other prices stay the same; if the whole market falls, the limit is lower.',
    relativeDeviationTooltip:
      'Relative deviation from the target after the planned trade. Example: a 9.5 % share against a 10 % target gives −5 % relative deviation. The number is green or red according to its sign; the bar colour indicates the band status.',
    deviationTooltip:
      'Difference from the target after the planned trade, in percentage points. Example: a 9.5 % share minus a 10 % target gives −0.5 percentage points.',
    deltaTooltip:
      'Units to reach the target: positive means buy, negative means sell. Click to put the value into the input.',
    deltaTooltipMore:
      'If the target shares add up to 100 %, all deltas cancel each other out — follow them all and the plan adds up by itself.',
    adoptDelta: 'Take into the input',
    targetProbe: 'Changed for this run only — the portfolio says {target}',
    footerQuestion: 'Does the plan add up?',
    footerNothing: 'Nothing planned yet.',
    footerBalanced: 'Purchases and sales cancel out.',
    footerLeftOver: '{amount} left over.',
    footerShort: '{amount} comes from the reserve.',
    footerTargetsBalanced: 'Targets add up to 100 %',
    footerTargetsOver: '{deviation} too much',
    footerTargetsUnder: '{deviation} missing',
    underfundedTitle: 'Plan not covered',
    underfundedBody:
      '{amount} is missing for the planned purchases. Sell an instrument or withdraw from cash or money market — enter the withdrawal there as a negative number.',
    targetSumTitle: 'Targets do not add up to 100 %',
    targetSumBody:
      'The targets add up to {sum} instead of 100 %. What one position gains, another has to give up.',
    bufferTitle: 'Safety buffer breached',
    bufferBody:
      'The plan lowers cash and money market to {liquid}, breaching the safety buffer of {buffer}.',
  },

  dashboard: {
    loading: 'Loading portfolio and prices …',
    empty: 'No securities in this portfolio yet',
    positionsHeading: 'Positions — holdings and targets are editable in place',
    positionsShort: 'Positions',
    assetClasses: 'Portfolio groups',
    targetDistribution: 'Target allocation',
    bands: 'Bands: −{lower} / +{upper}',
    scheduleDue: 'Review due',
    scheduleNext: 'Next review {date}',
    emptyTitle: 'No instruments in this portfolio yet',
    emptyHint: 'Add your first position, load a sample portfolio or restore an existing backup.',
    loadDemo: 'Load sample portfolio',
    reloadQuote: 'Reload price',
    noMatchingLinks: 'No matching links — configurable under “Settings”.',
    removeTitle: 'Delete position “{name}”?',
    removeText: 'Holdings, target share and note of this position will be lost.',
    kind: 'Kind',
    kindEtf: 'ETF',
    kindStock: 'Stock',
    kindEtc: 'ETC',
    kindFund: 'Fund',
    kindBond: 'Bond',
    kindCrypto: 'Crypto',
    kindIndex: 'Index',
    isin: 'ISIN',
    quoteAge: 'Price age',
    details: 'Details',
    amountEuro: 'Amount in {currency}',
    unitsDelta: 'Δ holding (units)',
    ter: 'TER',
    targetValue: 'Target value',
  },

  instruments: {
    countLabel: '{shown} of {total}',
    origin: 'Assets come from {source}.',
    source: 'StockInfo',
    hint: 'The “In selection” switch controls which instruments are offered when adding a position.',
    searchPlaceholder: 'Symbol, ISIN or name',
    allTypes: 'All types',
    type: 'Type',
    noPrice: 'none yet',
    points: 'Price points',
    inSelection: 'In selection',
    inPortfolio: 'held',
    unknownType: 'unknown',
  },

  addPosition: {
    heading: 'Add position',
    allInPortfolio:
      'All enabled instruments are already in the portfolio. More can be enabled under “Assets”.',
    instrument: 'Instrument',
    searchPlaceholder: 'Symbol, ISIN or name',
    group: 'Group',
    targetExceeds: 'That pushes the sum of target shares above 100 %.',
    add: 'Add',
    remaining: 'still free: {value}',
    groupHint: 'Suggested from the name — change if needed.',
    volatility: 'Volatility',
  },

  links: {
    typesSource: 'Asset types are supplied by StockInfo.',
    typesLoading: 'Loading asset types …',
    typesFailed: 'Could not load asset types: {reason}. Saved filters are preserved.',
    typesIncomplete:
      'The type catalog is incomplete. Known types are selectable; saved filters are preserved.',
    typesEmpty: 'StockInfo currently offers no asset types. Saved filters are preserved.',
    reloadTypes: 'Reload types',
    typeNotOffered: '{type} (not in the current catalog)',
    typeUnconfirmed: '{type} (saved, currently unconfirmed)',
    newLink: 'New link',
    hint: "In the address, {'{isin}'} and {'{symbol}'} are substituted. An empty type or group selection includes all types or groups. When both are set, a position must match both. A link using {'{isin}'} does not appear for positions without one.",
    labelPlaceholder: 'Label',
    url: 'Address',
    urlPlaceholder: "https://…/{'{isin}'}",
    addressRejected:
      'Not shown as a link: The address must be complete, starting with https:// or http://.',
    appliesTo: 'Applies to',
    appliesToKind: 'Asset type',
    appliesToGroup: 'Portfolio group',
    allKinds: 'All types',
    allGroups: 'All groups',
    enabled: 'Link enabled',
    add: 'Add link',
    reset: 'Reset to defaults',
    etf: 'ETF',
    stock: 'Stock',
    noneConfigured: 'No links configured — the drilldown then shows none.',
    resetTitle: 'Reset links?',
    resetText: 'All links will be replaced with the defaults. Your own links will be lost.',
    resetAction: 'Reset',
  },

  /** Life data in the settings (T-177). */
  life: {
    heading: 'Personal data',
    birthDate: 'Date of birth',
    birthDateHint: 'The Withdrawal page calculates from your current age.',
    ageToday: 'You are {age} years old today.',
    lifeExpectancy: 'Life expectancy (90th percentile)',
    lifeExpectancyHint:
      'Do not plan with the average life expectancy: about half of all people live longer, and the money would then run out too early. Choose an age that only about one in ten people of your birth year reaches; experts call it the 90th percentile. The life tables of your country give you an idea.',
    years: 'years',
  },
  /** Withdrawal page (T-177). */
  withdrawal: {
    tabCurrent: 'This year',
    tabSimulate: 'Simulation',
    currentHeading: 'Possible withdrawal {year}',
    needsValue: 'The possible amount needs a portfolio value above zero.',
    valueBefore: 'Portfolio value before withdrawal',
    valueChange: '{change} compared with the previous year',
    limitFloor:
      'Dynamic Spending hits the floor: without it, the amount would be {target}. It only falls as far as the rule allows.',
    limitCeiling:
      'Dynamic Spending hits the ceiling: without it, the amount would be {target}. It only rises as far as the rule allows.',
    valueRecorded: 'As of January, today {today}',
    valueEstimated: 'estimated from January prices and today’s holdings, today {today}',
    valueCreated: 'as of creating the plan, today {today}',
    limitValue:
      'Dynamic Spending would allow more, but only {value} is left in the portfolio. You cannot withdraw more than that.',
    limitNone: 'Dynamic Spending hits no limit: the amount is {rate} of the portfolio value.',
    rulesAdjusted:
      'Calculated with: x% strategy {rate}, adjusted for inflation every year; Dynamic Spending {dynamicRate}, at most +{ceiling} and −{floor}; inflation {inflation}.',
    rulesFlat:
      'Calculated with: x% strategy {rate}, the same amount every year; Dynamic Spending {dynamicRate}, at most +{ceiling} and −{floor}; inflation {inflation}.',
    planHeading: 'Withdrawal plan',
    rulesFixedAdjusted:
      'Calculated with: x% strategy {rate}, adjusted for inflation every year; inflation {inflation}.',
    rulesFixedFlat: 'Calculated with: x% strategy {rate}, the same amount every year.',
    rulesDynamic:
      'Calculated with: Dynamic Spending {dynamicRate}, at most +{ceiling} and −{floor}; inflation {inflation}.',
    planMissing:
      'No plan yet: the amount above assumes that withdrawals start today, using the values from “Simulation”. A plan starts with them and then has its own; from the second year on it applies inflation and limits.',
    planCreate: "Start a plan with today's portfolio value",
    startYear: 'Start year',
    startAmount: 'Starting amount',
    startAmountHint: 'Portfolio value {year}, before the first withdrawal.',
    startMissing:
      'The portfolio value for the start year {year} is missing. Enter it below as the starting amount; the withdrawals of all years build on it.',
    valuesMissing:
      'Portfolio values are missing for: {years}. Enter them; your year-end portfolio statement lists them.',
    estimateNote: 'An estimate assumes today’s holdings and only counts once you accept it.',
    estimateAdopt: 'Estimate {amount}',
    estimateAdoptIn: 'Accept the estimate {amount} for {year}',
    inflationColumn: 'Inflation',
    inflationIn: 'Inflation from {from} to {to} in percent',
    inflationAssumed: 'Assumed {rate}',
    inflationEntered: 'as in the table',
    inflationMixed: 'as in the table, otherwise {assumed}',
    inflationHint:
      'Inflation raises the amount from the previous year to the year of the row. The official annual rate of the previous year fits here. Without an entry, the assumption of the plan applies.',
    planRules: 'Plan settings',
    planRateHint: 'This share of the starting amount in the first year.',
    planInflationHint: 'Applies to years without their own entry in the table.',
    planRulesCopy: 'Copy values to the simulation',
    planRulesCopied: 'Copied. You can change them in the simulation without changing the plan.',
    year: 'Year',
    withdrawn: 'Actually withdrawn',
    withdrawnIn: 'Actually withdrawn {year}',
    valueBeforeIn: 'Portfolio value before withdrawal {year}',
    withdrawnPlaceholder: 'Amount',
    valueUnknown: 'unknown',
    unknown: 'open',
    tagFloor: 'Floor',
    tagCeiling: 'Ceiling',
    tagValue: 'Entire portfolio',
    tagRecorded: 'daily value',
    tagEstimated: 'estimated',
    tagCreated: 'at creation',
    januaryMissing:
      'The app does not know the portfolio value of January {year}. Enter it in the table below; only then is the Dynamic Spending amount known.',
    januaryMissingFixed:
      'The app does not know the portfolio value of January {year}. You can enter it in the table below; it only affects the amount if the portfolio held less than that.',
    januaryLoading: 'Finding the portfolio value of January {year}.',
    planOther:
      'The plan belongs to the portfolio “{name}”. A different one is selected; the app does not take January values from it.',
    planOrphan:
      'The portfolio this plan belongs to does not exist here. The app therefore does not fill in January values; enter them yourself or start a new plan.',
    withdrawnHint:
      'Enter what you really withdrew: Dynamic Spending measures the limits of the following year against it. Without an entry, the possible amount applies.',
    withdrawnHintFixed:
      'You can enter what you really withdrew. With the x% strategy, this does not change the amount of the following years.',
    planHint:
      'The app only fills in missing portfolio values from a daily value of January. You can import earlier daily values from Portfolio Performance under Settings → Data.',
    planRemove: 'Delete plan',
    planRemoveTitle: 'Delete the withdrawal plan?',
    planRemoveText: 'Start year, starting amount and all entered years will be lost.',
    forecastHeading: 'Forecast',
    forecastLasts: 'of the runs last until {year}, up to the life expectancy of {age} years.',
    forecastNear:
      'For {year}, the withdrawal lies between {low} and {high} in 80% of the runs, with a median of {median}.',
    forecastNearSame: 'For {year}, the withdrawal is {median} in at least 80% of the runs.',
    forecastStartOpen:
      "The starting point is today's portfolio value of {amount}. No withdrawal has been entered for {year} yet, so the possible amount has been deducted. If you have already withdrawn money, enter it above.",
    forecastStartWithdrawn:
      "The starting point is today's portfolio value of {amount}. The withdrawal for {year} has been entered and is already reflected in it.",
    forecastExplainValue:
      'The dots are your portfolio values at the start of each year. After that, the line shows the median and the area shows how far good and bad courses deviate from it.',
    forecastExplainWithdrawal:
      'The dots are your withdrawals; without an entry, the possible amount is shown. After that, the line shows the median and the area shows the withdrawal in good and bad courses.',
    volatility: 'Match the swings of my portfolio',
    volatilityOn:
      'From {from} to {to}, your portfolio swung about {share} as much as {name}. The forecast takes good and bad years from there and adjusts their size by this ratio. The average return remains that of {name}.',
    volatilityMeasured:
      'Measured from your imported daily values, with deposits and withdrawals taken out.',
    volatilityEstimated: "Estimated from past prices of today's holdings.",
    volatilityCalmer:
      'A calmer portfolio usually returns less than {name} in the long run. The forecast may therefore be too favourable.',
    volatilityShort:
      'Not adjusted: this needs {needed} months shared by your portfolio and {name}, and {count} can be compared. The forecast swings as much as {name}. You can import earlier daily values under Settings → Data.',
    volatilityOff: 'The forecast swings as much as {name}, not as much as your portfolio.',
    forecastPastValue: 'Portfolio values of the plan',
    forecastPastWithdrawal: 'Withdrawals so far',
    forecastTable: 'Future years',
    forecastTableHint:
      'For each year the middle course (median), with the bad to good course below it (10th to 90th percentile) where they differ. These values are calculated and cannot be changed.',
    forecastValueOf: '{strategy}: portfolio value',
    forecastWithdrawalOf: '{strategy}: withdrawal',
    forecastRange: '{low} to {high}',
    forecastShowAll: 'Show all years until {year}',
    forecastShowLess: 'Show fewer years',
    forecastCaption: 'Amounts are in the money of the respective year, so inflation is included.',
    forecastLastYear:
      'You reach your life expectancy of {age} years in {year}. That leaves no later year to forecast.',
    forecastForeign:
      "The forecast starts from today's portfolio value. Select the portfolio this plan belongs to.",
    forecastNeedsYear:
      'The forecast needs the portfolio value for {year}. Enter it in the plan above.',
    forecastPartial:
      "Today's portfolio value is incomplete because prices or exchange rates are missing. The forecast appears as soon as they are available.",
    forecastNeedsValue: 'The forecast needs a portfolio value above zero today.',
    endAge: 'Calculate until age',
    endAgeHint:
      '{count} year. Life expectancy in the settings: {expectancy}. | {count} years. Life expectancy in the settings: {expectancy}.',
    useLifeExpectancy: 'Use life expectancy',
    courseHeading: 'A single course',
    coursePoor: 'Poor',
    courseMiddle: 'Middle',
    courseGood: 'Good',
    coursePoorMeans: 'About one in ten runs supports lower withdrawals than this one.',
    courseMiddleMeans:
      'About half of the runs support lower withdrawals, the other half higher ones.',
    courseGoodMeans: 'About one in ten runs supports higher withdrawals than this one.',
    courseShift:
      'After your change, {share} of the runs support lower withdrawals than this one. The market years stay the same so you can see the effect; the refresh icon draws new ones.',
    courseRedraw: 'Draw again',
    courseChart: 'Market return, portfolio value and withdrawal per year',
    courseNote: '{strategy}: withdrawal between {low} and {high} per year.',
    courseCeiling: 'Ceiling at age {ages}.',
    courseFloor: 'Floor at age {ages}.',
    courseShort: 'Entire portfolio at age {ages}: nothing more was left.',
    courseFloorWhy:
      'At the floor, the withdrawal loses {floor} of its purchasing power every year; with inflation at {inflation}, it changes by {nominal} a year in money. This holds even in good market years, as long as {rate} of the portfolio value is below the floor.',
    courseFloorShare:
      'In these years you withdraw up to {share} of the portfolio value, at age {age}; the target is {target}.',
    legendCeiling: 'Ceiling applies',
    legendFloor: 'Floor applies',
    legendReturn: 'Market return: gain / loss',
    legendValue: '{strategy}: portfolio value (area, left axis)',
    legendWithdrawal: '{strategy}: withdrawal (line, right axis)',
    axisValue: 'Portfolio value',
    axisWithdrawal: 'Withdrawal',
    chartReturn: 'Market return',
    tipYear: 'At age {age}',
    tipReturn: 'Market this year: {value}',
    tipValue: 'Portfolio at start of year',
    tipRateOfBase: '{rate} of the starting amount',
    tipSurcharge: 'Inflation supplement so far',
    tipPrevious: 'Previous year incl. inflation',
    tipBelowPrevious: 'prev. year − {limit}',
    tipAbovePrevious: 'prev. year + {limit}',
    tipRate: 'Rate',
    tipOfValue: '{share} of portfolio',
    tipWithdrawal: 'Withdrawal ({month} per month)',
    tipCeiling: '▲ Ceiling reached: the rate would give more than the ceiling allows.',
    tipFloor: '▼ Floor reached: the rate would give less than the floor allows.',
    tipWithin: 'Within the range: you withdraw exactly the rate.',
    tipFirstYear: 'First year: the rate applies; limits start with the second year.',
    tipShort: 'The portfolio does not cover the planned {planned}: you withdraw all that is left.',
    tipDepleted: 'Portfolio used up: there is nothing left to withdraw.',
    spreadHeading: 'Volatility of the return basis',
    spreadSource:
      'This is how much the twelve-month returns of {name} fluctuate. Your portfolio is not part of this.',
    deviation: 'Volatility',
    deviationHint: 'standard deviation of the twelve-month returns',
    worstYear: 'Worst twelve months',
    bestYear: 'Best twelve months',
    lossShare: 'Years with a loss',
    lossShareHint: 'share of twelve-month periods with a loss',
    intro:
      'How long will your portfolio carry a regular withdrawal? The simulation replays the real price history of an index or a security many times in random order and shows how far the outcomes spread.',
    lifeMissing: 'The calculation period still needs details in the settings:',
    missingBirthDate: 'Date of birth',
    missingLifeExpectancy: 'Life expectancy (90th percentile)',
    openSettings: 'Enter personal data',
    lifeReached:
      'According to your personal data you are {age} and have reached the life expectancy of {expectancy}. Adjust it in the settings.',
    parametersHeading: 'Parameters',
    groupBase: 'Goal, amount and period',
    groupReturns: 'Returns',
    groupStrategy: 'Strategy and inflation',
    showParameters: 'Show parameters',
    hideParameters: 'Hide parameters',
    goal: 'Goal',
    goalDeplete: 'Use up the portfolio',
    goalDepleteHint: 'The money should last until the final age. After that it may be used up.',
    goalPreserve: 'Preserve the portfolio',
    goalPreserveHint:
      'At the end, the portfolio should buy you at least as much as the base amount does today.',
    certainty: 'Required certainty (%)',
    certaintyHint:
      'This percentage of the runs should reach the goal. The result shows the withdrawal rate that allows it.',
    baseAmount: 'Starting amount',
    roundedValue:
      'The current portfolio value is rounded to full thousands, as in rebalancing. An amount you enter yourself applies unchanged.',
    baseAmountSuggested: 'Suggested: current portfolio value.',
    baseAmountPartial: 'Suggestion: current portfolio value, but incomplete.',
    partialTitle: 'Portfolio value incomplete',
    partialEffect:
      'The portfolio value of {amount} is missing positions. The withdrawal is therefore too low.',
    partialNoQuote: 'Without a price: {names}.',
    partialNoRate: 'Without an exchange rate: {names}.',
    partialAdvice: 'Refresh the prices with the icon at the top right.',
    partialAdviceBase:
      'Refresh the prices with the icon at the top right or enter the base amount yourself.',
    partialAmount: '{amount} (incomplete)',
    valueLoading: 'Loading portfolio value …',
    planPartial:
      'Today’s portfolio value is incomplete. The plan therefore starts without a starting amount; you enter it yourself afterwards.',
    planCreateOpen: 'Start plan without a starting amount',
    baseAmountOverridden: 'Set by you. The current portfolio value is {amount}.',
    useSuggestion: 'Use portfolio value',
    basis: 'Return basis',
    basisPlaceholder: 'Choose a security',
    basisHint: 'The annual returns of the simulation come from the price history of this security.',
    basisHintIndex:
      'StockInfo provides an index. The annual returns of the simulation therefore come from the index, not from a single security.',
    dividend: 'Dividend supplement (%)',
    dividendHint:
      'Added to every annual return of the index. Suggested for this index: {suggested}. If an index already includes dividends, like the DAX, enter 0.',
    useSuggestedDividend: 'Use suggestion',
    basisHeld: 'In the portfolio',
    basisOther: 'Other assets',
    basisMissing: 'Choose a security whose price history the simulation should use.',
    catalogueFailed: 'The list of assets could not be loaded: {reason}',
    strategy: 'Strategy',
    preferredHeading: 'Withdrawal strategy',
    preferred: 'Preferred strategy',
    preferredNone: 'None set',
    preferredHint:
      'On the “Withdrawal” page, “This year” then shows only this strategy; the other one can be shown on demand. “Simulation” can still show both.',
    preferredName: '{strategy} · preferred',
    infoLink: 'Info link: {strategy}',
    infoLinkPlaceholder: 'https://…',
    infoLinkHint:
      'Your own address with more information about the strategy. The “Withdrawal” page links to it; without an address there is no link.',
    infoLinkRejected: 'Not saved: Enter the full address, starting with https:// or http://.',
    moreInfo: 'More info: {strategy}',
    showOther: 'Show other strategy',
    hideOther: 'Hide other strategy',
    strategyCompare: 'Comparison',
    strategyFixed: 'x% strategy',
    strategyDynamic: 'Vanguard Dynamic Spending',
    dynamicRateHint:
      'This share of the starting amount in the first year, then this share of the current portfolio value every year.',
    ceiling: 'Ceiling (+ %)',
    floor: 'Floor (− %)',
    limitsHint:
      'The most a withdrawal may rise or fall compared with the inflation-adjusted previous year.',
    resetDynamic: 'Restore defaults',
    rate: 'Withdrawal rate (%)',
    rateHint: 'This share of the starting amount in the first year.',
    inflationAdjusted: 'Adjust for inflation every year',
    inflationAdjustedOn:
      'The amount rises with inflation every year; its purchasing power stays the same.',
    inflationAdjustedOff: 'The same amount every year; its purchasing power falls with inflation.',
    inflation: 'Inflation (% per year)',
    needsLife: 'The result appears here once your personal data is complete.',
    needsBase: 'The calculation needs a starting amount above zero.',
    resultHeading: 'Result',
    loading: 'Loading price history …',
    historyFailed: 'The price history of {name} could not be loaded: {reason}',
    historyTooShort:
      'The price history of {name} is too short or has too many gaps: the simulation needs prices from at least three years.',
    basisLine: 'Data basis: {name}, price history {from} to {to} ({years} years), {runs} runs.',
    historyGaps:
      'The price history has no prices for {count} month. The simulation does not draw twelve-month periods that start or end there. | The price history has no prices for {count} months. The simulation does not draw twelve-month periods that start or end there.',
    shortHistory:
      'The price history contains prices from less than {solid} years. It may not contain a full cycle of crash and recovery; the range may come out too narrow or too favourable.',
    shortageTitle: 'Not enough price data',
    shortHistoryToast:
      'The price history of {name} contains prices from less than {solid} years. The result of the simulation is not very reliable.',
    indexOutdated:
      'The last price of {name} is from {date}. The index is out of date; check it in StockInfo.',
    dividendNote: 'A dividend supplement of {percent} is added to every annual return.',
    conversionNote: 'Converted from {currency} to {base} at month-end exchange rates.',
    conversionShortened:
      'Prices are available from {from} to {to}; those without an exchange rate are left out.',
    beforeEuro:
      'The euro did not exist before 1999; until then the exchange rates of the {currency} apply.',
    predecessorCurrency: { DEM: 'German mark' },
    ownCurrencyNote: 'Calculated with the returns in {currency}, without exchange rates.',
    convertBasis: 'Convert to {base}',
    convertBasisOn:
      'If exchange rates are available, the returns also include how {currency} has moved against {base}.',
    convertBasisOff: 'Only the returns in {currency} count. Exchange rates are left out.',
    historyGapsConverted:
      'A price or an exchange rate is missing for {count} month. The simulation does not draw twelve-month periods that start or end there. | Prices or exchange rates are missing for {count} months. The simulation does not draw twelve-month periods that start or end there.',
    currencyNote:
      '{name} is quoted in {currency}, your portfolio in {base}. The returns contain no exchange rate movements.',
    lasts: 'of the runs last until {age}.',
    depletedBefore:
      'In none of the {runs} runs was the money used up earlier. | In {count} of {runs} runs the money was used up earlier. | In {count} of {runs} runs the money was used up earlier.',
    preserves: 'of the runs preserve the portfolio until {age}.',
    notPreserved:
      'In none of the {runs} runs does it have less purchasing power at the end than today. | In {count} of {runs} runs it has less purchasing power at the end than today. | In {count} of {runs} runs it has less purchasing power at the end than today.',
    possibleRate:
      'For {certainty} % of the runs to reach the goal, you can withdraw at most {rate}: {amount} in the first year.',
    possibleCurrent: 'This is the rate you have set.',
    possibleAdopt: 'Use this rate',
    possibleNone:
      'No withdrawal rate lets {certainty} % of the runs reach the goal. Lower the required certainty or choose another goal.',
    lastsFlexible: 'The withdrawal can fall in weak years.',
    kpiFirst: 'Withdrawal in the first year',
    kpiFirstHint: 'about {amount} per month',
    kpiAverage: 'Average withdrawal per year',
    kpiAverageHint:
      'median in today’s purchasing power; {amount} in poor courses (10th percentile)',
    kpiEnd: 'Portfolio value at {age}',
    kpiEndHint: 'median; below {amount} in 10 % of runs',
    kpiEndHintDepleted: 'median; used up in at least 10 % of runs',
    kpiEndHintPreserve: 'median; the portfolio is preserved from {amount}',
    chartValue: 'Portfolio value over the years',
    chartWithdrawal: 'Withdrawal per year',
    legendMedian: 'Median',
    legendBand: '80 % of runs (10th to 90th percentile)',
    legendPreserve: 'Value to be preserved',
    ageAxis: '{age} y',
    tipAge: 'At {age}',
    tipMedian: 'Median {amount}',
    tipBand: '10–90 %: {low} to {high}',
    caption:
      'Amounts are in money of the respective year, so inflation is included. Only the average withdrawal is in today’s purchasing power.',
    explainValue:
      'The line shows the median portfolio value at the start of each year, before the withdrawal. The area shows how far it deviates in good and poor courses.',
    explainValuePreserve:
      'The line shows the median portfolio value at the start of each year, before the withdrawal. The area shows how far it deviates in good and poor courses. The dotted line is the base amount plus inflation: the portfolio is preserved if it does not end up below it.',
    explainWithdrawal:
      'The line shows how much you can withdraw per year in the median. The area shows the withdrawal in good and poor courses.',
    method:
      'How the simulation works: for every year it draws a real twelve-month period from the price history, at most {block} years in a row, then from a new random month. The withdrawal happens at the start of the year, then the return applies to the rest. This produces {runs} runs; here you see one of them.',
  },
  common: {
    edit: 'Click to edit',
    clear: 'Clear value',
    none: '—',
    version: 'v{version}',
    units: '{count} units',
    loading: '· loading …',
    overHundred: '· over 100 %',
  },

  method: {
    title: 'The method',
    intro:
      'This page explains what the app calculates. It is here to look things up — the app works without reading it.',
    openSetting: 'Open setting →',
    more: 'Read more →',

    bandsHeading: 'Tolerance bands',
    bandsBody:
      'A portfolio is meant to have a certain allocation. Prices keep shifting it, but not every deviation calls for action: rebalancing on every percentage point costs fees and taxes for a precision that is gone again the next day.',
    bandsBody2:
      'The bands draw a line. Only when a share deviates from its target by more than the lower or upper band does the status show ↓ (below target) or ↑ (above target). Relative, that is: with a target of 10 % and a lower band of 6 %, ↓ starts at 9.4 % — not at 4 %.',
    bandsDelta:
      'The delta column shows this deviation — relative to the target, not in percentage points. The difference is not hair-splitting: with a target of 10 %, −10 % does not mean “down to zero” but a tenth below the target value, that is 9 %. In percentage points, −10 would indeed be zero.',
    bandsDelta2:
      'The relative reading makes one band mean the same for every position. With a target of 45 %, 6 percentage points would be about an eighth of the position; with a target of 5 %, more than all of it — the same number would mean something different in every row. As a share of the target, “6 %” is the same threshold everywhere.',
    bandsBody3:
      'The two bands are set separately because the two directions lead to different steps. A share below your target would, by the numbers, call for a purchase; one above it for a sale, which depending on the account costs taxes and fees. Many therefore allow more room on the way up than on the way down.',
    bandsBody4:
      'The difference to the common calendar rebalancing: there you rebalance on fixed dates, whether or not it is needed. With bands it happens when there is something to do — in quiet years not at all, in turbulent ones several times.',

    bandsMinTrade:
      'Bands relative to the target have a flip side. They do fix the blindness towards small positions — 6 % of 2 % is 6 % of 2 %, however small the share — but they make them oversensitive in euro terms: in a €100,000 portfolio a 2 % target already signals at €120 of deviation. No order is worth that; the fee eats the benefit.',
    bandsMinTrade2:
      'The minimum trade size in the settings counters this. If a position sits outside its band but the missing amount is smaller than that limit, the status stays ✓ (OK) and the row gets a small “min”. The deviation does not disappear — it remains in the delta column — only the ↓ or ↑ symbol does. The default is 0, i.e. off.',
    bandsBandPrice:
      'Band prices: below each price in the trade table you see the price at which the share after the plan reaches the lower (↓) or upper (↑) band. They are calculated from the values after the planned trade and on the assumption that all other prices stay the same; if the whole market falls, the limit is lower. A limit the share has already left is shown in red.',

    triggerHeading: 'Bands, schedule — or both',
    triggerBody:
      'The app knows three triggers. “Tolerance bands” is what is described above: something happens when there is something to do. “Fixed schedule” is the common calendar rebalancing: once a year, regardless of where the shares stand — but then every deviation, not just the large ones. On a due date the status therefore follows the target value: ↓ or ↑ appears for any deviation, not only outside the bands.',
    triggerBody2:
      'Pure calendar rebalancing has a known weakness: if the market drops in March, the allocation shifts at once, but the date is in December. For nine months nothing happens. Conversely a year can be so quiet that the date would only shuffle rounding remainders.',
    triggerBody3:
      'Hence the third option, “Bands and schedule”: the bands keep running and report any coarse shift immediately; the date is an additional occasion on which the smaller deviations are picked up as well. The minimum trade size still applies — otherwise every rounding remainder would carry an order on the due date.',
    triggerBody4:
      'The date belongs to the portfolio, not to the settings: every portfolio has its own date of last rebalancing. It is set by hand — only whoever placed an order knows whether it was actually filled.',

    classesHeading: 'Six portfolio groups',
    classesBody:
      'Stocks, ETFs, bonds, precious metals, money market and cash. You can choose a security’s group when adding or editing it; a bond ETF can stay under bonds. Only money market and cash count as available liquidity.',

    reserveHeading: 'Safety buffer and investable reserve',
    reserveBody:
      'The safety buffer is the amount meant to stay untouched — an emergency fund, not an investment. Whatever money market and cash hold above it is the investable reserve.',
    reserveBody2:
      'It is purely informational: it says how much could at most be invested in a downturn, not how much should be. The app does not take that decision from anyone.',
    reserveBody3:
      'The buffer comes as a fixed amount or as a share of total value. Both readings are legitimate: an emergency fund of three months of expenses does not grow with the portfolio, a liquidity share does.',

    planHeading: 'The rebalancing plan',
    planBody:
      'The plan calculates, it does not book. You enter unit counts and see at once what that costs or brings in and where the shares end up. You place the orders with your bank and update the holdings yourself afterwards.',
    planBody2:
      'The delta column gives the units to reach the target. If the target shares add up to 100 %, all deltas cancel each other out in euro terms — follow them all and the plan adds up by itself. Every euro spent has to come from somewhere visible: from a sale, or from cash or money market.',

    limitsHeading: 'What the app deliberately does not do',
    limitsCurrency:
      'Each portfolio is valued in its chosen base currency. Foreign quotes are converted using StockInfo exchange rates. Without a valid exchange rate the position is excluded; a stale rate remains usable with a visible warning.',
    limitsRisk:
      'It says nothing about currency risk. A EUR-quoted MSCI World holds two thirds in US dollars; that is a different question from the quoting currency.',
    limitsAdvice:
      'It does not check whether a trade or a financial instrument suits you, and it does not place orders. It works out what follows from the target allocation you entered — whether that allocation makes sense is your call.',
    limitsData:
      'Portfolios, settings and daily values are kept in your account on the StockPortfolio server, separately for each account. The price source StockInfo only learns which instruments are queried.',
  },

  hints: {
    statusBands:
      '↓ below, ↑ above target, each outside your bands ({lower} / {upper} relative to target). ✓ within the bands. → still inside the band but close to the limit: between {lower} and {nearLower} and between {nearUpper} and {upper}. ✓ with “min”: outside the band, amount below the minimum trade size.',
    statusDueDate: 'On a due date any deviation from the target counts.',
    statusRebalancingOff:
      '↔ Rebalancing off: the position may deviate, such as cash and money market. Set it in the position’s edit dialog.',
    statusCalendar:
      '↓ below, ↑ above target: on a due date for any deviation. ✓ no date due or exactly on target. ✓ with “min”: amount below the minimum trade size.',
    baseCurrency:
      'Currency in which the active portfolio is valued. Positions in other currencies are converted with current exchange rates. Each portfolio has its own base currency.',
    bands:
      'A position only shows ↓ (below target) or ↑ (above target) once its share deviates from its target by more than the band. Small swings are ignored — otherwise they cost fees for a precision that does not hold.',
    investmentReserve:
      'Money market and cash minus the safety buffer. Says how much could at most be invested in a downturn — not how much should be.',
    securityBuffer:
      'The amount meant to stay untouched — an emergency fund, not an investment. Either a fixed amount or a share of total value.',
    trigger:
      'What decides a rebalance: the bands continuously, a fixed date, or both. Pure calendar rebalancing leaves a March crash unattended until the end of the year.',
    minTradeSize:
      'Smallest amount for which an order is worthwhile. A deviation below it shows ✓ (OK) with a small “min” — it stays visible all the same. 0 switches the limit off.',
    delta:
      'Deviation from the target, relative to the target itself: −10 % means “a tenth below the target value”, not “ten percentage points”. The colour shows whether the position is inside the band.',
    coverFrom:
      'Purchases have to be paid for within the plan — there is no pot to draw from. If money is missing, the plan gives the units with which cash or money market closes the gap.',
    historyPeriod:
      'Period of the small line next to the price. A month, a week or a day — with “one day” it shows the change from the last trading day to today.',
    dataStatus:
      'Complete means that each position has a price and any required currency conversion. Missing prices or exchange rates make the valuation incomplete. Affected positions remain visible and are excluded from totals; usable stale rates carry a warning. Whether a position is below or above its target is not shown here but in the status column of each row.',
    moneymarket:
      'Money-market instruments barely fluctuate and therefore count, together with cash, as available liquidity. Bonds with a maturity do not.',
  },

  backupErrors: {
    invalidAmountSettings: 'Invalid portfolio amount settings in backup.',
    invalidCurrency: 'Invalid portfolio currency in backup.',
    invalidJson: 'The file does not contain valid JSON.',
    notAnObject: 'The file does not contain an object.',
    wrongKind: 'This is not a StockPortfolio backup — the marker is missing or does not match.',
    noSchemaVersion: 'The file has no format version (schemaVersion).',
    newerFormat:
      'The file comes from a newer version (format {found}, this app knows {known}). Please update the app.',
    noSettings: 'The file has no settings.',
    noPortfolio: 'The file has no portfolio.',
    noPortfolioId: 'The portfolio has no id.',
    noPortfolioName: 'The portfolio has no name.',
    noPositions: 'The portfolio has no list of positions.',
    duplicateId: 'Position {at}: the id “{id}” appears more than once.',
    positionNotAnObject: 'Position {at}: not an object.',
    positionNoId: 'Position {at}: id missing.',
    positionNoSymbol: 'Position {at}: symbol missing.',
    positionGroup: 'Position {at}: unknown asset class “{group}”.',
    positionUnits: 'Position {at}: holding is not a number.',
    positionTarget: 'Position {at}: target share is not a number.',
    positionTargetRange: 'Position {at}: target share outside 0–100 %.',
  },

  status: {
    aboutLabel: 'About StockPortfolio',
    poweredBy: 'powered by',
    repositoryLabel: 'StockPortfolio on GitHub (opens a new tab)',
    quotes: 'Prices',
    quotesLoading: 'loading …',
    quotesMissing: '{quotes} missing',
    apiDetails: '{state} — details on the status page',
    apiUnknown: 'API not checked',
    apiChecking: 'API being checked',
    apiOnline: 'API reachable',
    apiOffline: 'API unreachable',
    syncConnecting: 'Connecting live updates …',
    syncDisconnected: 'Live connection interrupted',
    syncLoading: 'Loading portfolio changes …',
  },
  about: {
    title: 'About StockPortfolio',
    providerName: 'MangoLila GmbH',
    providerStreet: 'Dorfstrasse 112',
    providerCity: '6363 Westendorf',
    providerCountry: 'Austria',
    websiteLink: 'MangoLila website',
    intro:
      'StockPortfolio gets quotes from StockInfo and calculates values from your holdings, target shares and settings.',
    data: 'Data may be missing, outdated or incorrect. Displayed prices are not binding trading prices.',
    use: 'The status symbols ↓ and ↑ show deviations from the targets and limits you set yourself. Buy and sell amounts and unit counts show which changes would be needed, by calculation, to reach these targets. The app does not check whether a trade or a financial instrument suits you, and it does not place orders. Check data, prices, costs and risks before you trade.',
    legal:
      'The software is licensed under EUPL 1.2. MangoLila’s consumer declaration explains the applicable warranty and liability rules.',
    licenseLink: 'EUPL 1.2 (English)',
    licensingLink: 'Licensing and consumer declaration',
    sourceLink: 'License page and source archive',
    financialContentLink: 'MangoLila: Financial content disclaimer (German)',
  },
}
