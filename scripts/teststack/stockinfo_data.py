"""Testdaten der StockInfo-Testinstanz: Dateien für `yaml-file` und die eigene Testquelle (T-158).

StockInfo sagt für Konsumenten einen Startweg zu (StockInfos
`docs/rest-core-contract.md`, Abschnitt „Testinstanz für Konsumenten“): echte
App, Testdaten in einer Datei im Format der Dateiquelle `yaml-file`,
Wegwerf-Datenbank, kein Netz. Dieses Modul baut daraus nur Dateiinhalte und
importiert nichts von StockInfo.

Aufgeteilt wird nach dem, was `yaml-file` kann:

- **`yaml-file`** bedient alle Papiere mit genau einem Listing je Symbol in
  allen fünf Rollen: Auflösung, Kurs, Tagesreihe und Devisen. JSON ist
  gültiges YAML; die Datei wird deshalb ohne YAML-Bibliothek geschrieben.
- **Die eigene Testquelle** (`source_plugin/stockportfolio_test.py`) bedient,
  was die Dateiquelle nicht abbildet: dasselbe Symbol an zwei Börsen (DUAL)
  und Detailwerte jenseits von TER, Anbieter und Fondsdomizil.

Was der Mensch von Hand einträgt, setzt der Stack nach dem Start über StockInfos
Route `PATCH /instruments/by-id/{listing_id}/details` (`manual_overrides`).
"""

from __future__ import annotations

import calendar
import json
import math
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from pathlib import Path
from typing import Any

# Testkurse und Demo-Details liegen in scripts/fixtures/, neben dem Paket.
FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"
SOURCE_NAME = "stockportfolio-test"

BASE = {
    "identity": {"kind": "listed", "ticker": "EUNL", "mic": "XETR", "isin": "IE00B4L5Y983"},
    "symbol": "EUNL.DE",
    "name": "T39 Listed mit ISIN",
    "type": "etf",
    "price": 128.7,
    "currency": "EUR",
    "ter": 0.2,
    "accumulating": False,
}
EDGE_CASE_SEEDS = [
    BASE,
    {
        **BASE,
        "identity": {"kind": "listed", "ticker": "NOSI", "mic": "XETR"},
        "symbol": "NOSI.DE",
        "name": "T39 Listed ohne ISIN",
        "type": "stock",
        "price": 42.5,
    },
    {
        **BASE,
        "identity": {"kind": "pair", "base": "BTC", "quote_currency": "EUR"},
        "symbol": "BTC-EUR",
        "name": "T39 Kryptopaar",
        "type": "crypto",
        "price": 50000,
    },
    {
        **BASE,
        "identity": {"kind": "isin_only", "isin": "DE0001135275"},
        "symbol": "DE0001135275",
        "name": "T39 OTC Anleihe",
        "type": "bond",
        "price": 99.5,
    },
    {
        **BASE,
        "identity": {"kind": "listed", "ticker": "VTI", "mic": "ARCX", "isin": "US9229087690"},
        "symbol": "VTI",
        "name": "T39 USD Listing",
        "currency": "USD",
        "price": 291.4,
    },
    {
        **BASE,
        "identity": {"kind": "listed", "ticker": "AAPL", "mic": "XNAS", "isin": "US0378331005"},
        "symbol": "AAPL",
        "name": "Apple Inc.",
        "type": "stock",
        "currency": "USD",
        "price": 225.0,
        "ter": None,
        "accumulating": None,
    },
    {
        **BASE,
        "identity": {"kind": "listed", "ticker": "847652", "mic": "XFRA", "isin": "DE0008476524"},
        "symbol": "847652.F",
        "name": "DWS Vermögensbildungsfonds I",
        "type": "fund",
        "price": 210.5,
        "ter": None,
        "accumulating": None,
    },
    *[
        {
            **BASE,
            "identity": {"kind": "listed", "ticker": "DUAL", "mic": mic},
            "symbol": "DUAL",
            "name": "T39 Mehrdeutig",
            "type": "stock",
            "currency": "USD",
        }
        for mic in ["XNAS", "XNYS"]
    ],
]
# Papier mit langer Kurshistorie für die Entnahme-Simulation (T-177). Nur im
# normalen Start, in keinem Testdepot: Die Simulation braucht Jahre, die übrigen
# Abläufe bleiben bei ihrer kurzen Tagesreihe.
SIMULATION_SEEDS = [
    {
        **BASE,
        "identity": {"kind": "listed", "ticker": "LONG", "mic": "XETR"},
        "symbol": "LONG.DE",
        "name": "T177 Langreihe Welt",
        "price": 100.0,
        "history_years": 25,
    },
]
# Jahresrenditen der langen Reihe, Jahr für Jahr wiederholt: gute und schlechte
# Jahre und ein Einbruch, damit die Bänder der Simulation Streuung zeigen.
LONG_HISTORY_RETURNS = [0.18, 0.09, -0.12, 0.22, -0.35, 0.25, 0.07, 0.12, -0.04, 0.15]
# Dieser Monat vor der Tagesreihe fehlt absichtlich: Eine Lücke darf den
# Zwölf-Monats-Zeitraum nicht verlängern, und die Seite nennt sie.
LONG_HISTORY_GAP = 100
# Kurse je Währung in EUR; jedes Paar daraus steht in `fx_rates` (wie bisher).
EUR_PER_UNIT = {"EUR": 1.0, "USD": 0.8, "GBP": 1.2, "CAD": 1 / 1.5}
# Frühere Kurse für USD/EUR: schwankend, damit die Umrechnung die Renditen
# sichtbar ändert, und vor 1999 mit der D-Mark als Ersatz (T-201). Die letzten
# Monate stehen Tag für Tag, ohne Wochenenden wie bei der EZB (T-204).
FX_HISTORY_START_YEAR = 1995
FX_HISTORY_SWING = 0.15
FX_DAILY_DAYS = 90
# Tage der künstlichen Tagesreihe: fällt um 0,1 % je Tag bis heute.
HISTORY_DAYS = 60
FUND_TYPES = ["etf", "etc"]


@dataclass(frozen=True)
class TestData:
    """Was der Stack in den Testordner schreibt und danach bei StockInfo anlegt."""

    assets: dict[str, Any]
    source: dict[str, Any]
    intake: list[str]
    manual_overrides: dict[str, dict[str, Any]]
    symbols: list[str]


def load_seeds(demo: dict[str, Any], demo_details: bool) -> list[dict[str, Any]]:
    """Testkurse: Randfälle und Beispieldepot, mit `--demo-details` nur lesbare Instrumente.

    Das versionierte Fixture demo-quotes.json deckt das Beispieldepot ab; der
    Frontend-Test prüft die Übereinstimmung bei späteren Änderungen der
    Positionen. --demo-details zeigt nur verständliche Instrumente: echte
    Namen, keine Dubletten, je Instrument eigene Werte. demo-details.json ist
    dafür die einzige Quelle für Gattung und Detailwerte; der Vitest-Wächter
    demoDetails.spec.ts liest dieselbe Datei. Die Randfälle (Kryptopaar,
    OTC-Anleihe ohne Listing, mehrdeutiges Symbol, Listing ohne ISIN) bleiben
    dem normalen Start vorbehalten.
    """
    seeds = [
        *EDGE_CASE_SEEDS,
        *SIMULATION_SEEDS,
        *[{**BASE, **item} for item in json.loads((FIXTURES / "demo-quotes.json").read_text())],
    ]
    if not demo_details:
        return seeds
    missing = sorted(set(demo["instruments"]) - {seed["symbol"] for seed in seeds})
    if missing:
        raise SystemExit(f"demo-details.json nennt Instrumente ohne Testkurs: {', '.join(missing)}")
    return [
        {
            **seed,
            "name": demo["names"].get(seed["symbol"], seed["name"]),
            "type": demo["instruments"][seed["symbol"]]["type"],
            "ter": demo["instruments"][seed["symbol"]].get("ter"),
            "accumulating": demo["instruments"][seed["symbol"]].get("accumulating"),
        }
        for seed in seeds
        if seed["symbol"] in demo["instruments"]
    ]


def is_dual(seed: dict[str, Any]) -> bool:
    """Dasselbe Symbol an mehreren Börsen kann `yaml-file` nicht führen."""
    return sum(other["symbol"] == seed["symbol"] for other in EDGE_CASE_SEEDS) > 1


def history(seed: dict[str, Any], today: datetime) -> dict[str, Any]:
    """Tagesreihe für die echte History- und Diagrammkette.

    Mit `history_years` stehen davor Monatsschlusskurse über so viele Jahre.
    """
    daily = [
        {
            "date": (today.date() - timedelta(days=day)).isoformat(),
            "value": round(seed["price"] * (1 - day / 1000), 4),
        }
        for day in range(HISTORY_DAYS, -1, -1)
    ]
    return {
        "currency": seed["currency"],
        "closes": [*long_closes(daily[0], seed.get("history_years", 0)), *daily],
    }


def long_closes(first: dict[str, Any], years: int) -> list[dict[str, Any]]:
    """Monatsschlusskurse vor der Tagesreihe, vom ersten Tageskurs rückwärts gerechnet.

    Je Kalendermonat genau ein Kurs, nur `LONG_HISTORY_GAP` bleibt leer.
    """
    start = date.fromisoformat(first["date"])
    value = first["value"]
    closes = []
    for month in range(1, years * 12 + 1):
        annual = LONG_HISTORY_RETURNS[(month - 1) // 12 % len(LONG_HISTORY_RETURNS)]
        value /= (1 + annual) ** (1 / 12)
        if month == LONG_HISTORY_GAP:
            continue
        year, month_index = divmod(start.year * 12 + start.month - 1 - month, 12)
        closes.append(
            {
                "date": date(year, month_index + 1, 28).isoformat(),
                "value": round(value, 4),
            }
        )
    return closes[::-1]


def yaml_file_entry(seed: dict[str, Any], now: datetime) -> dict[str, Any]:
    """Ein Eintrag im Format von `yaml-file`."""
    return {
        "id": seed["symbol"].lower().replace(".", "-"),
        "identity": seed["identity"],
        "name": seed["name"],
        "instrument_type": seed["type"],
        "price": {"value": seed["price"], "currency": seed["currency"], "as_of": now.isoformat()},
        "history": history(seed, now),
    }


def fx_history(now: datetime) -> list[dict[str, Any]]:
    """USD/EUR seit `FX_HISTORY_START_YEAR`: Monatsenden, zuletzt jeder Wochentag und heute."""
    today = now.date()
    daily_start = today - timedelta(days=FX_DAILY_DAYS)
    month_ends = [
        date(year, month, calendar.monthrange(year, month)[1])
        for year in range(FX_HISTORY_START_YEAR, now.year + 1)
        for month in range(1, 13)
    ]
    recent = [daily_start + timedelta(days=offset) for offset in range(FX_DAILY_DAYS + 1)]
    days = [
        *[day for day in month_ends if day < daily_start],
        *[day for day in recent if day.weekday() < 5 or day == today],
    ]
    return [fx_point(day, today) for day in days]


def fx_point(day: date, today: date) -> dict[str, Any]:
    """Kurs eines Tages; heute gilt der Kurs aus `EUR_PER_UNIT`."""
    months_ago = (today - day).days / 30.44
    rate = EUR_PER_UNIT["USD"] * (1 + FX_HISTORY_SWING * math.sin(months_ago / 9))
    point: dict[str, Any] = {"date": day.isoformat(), "rate": round(rate, 6)}
    if day.year < 1999:
        point["substitute_currency"] = "DEM"
    return point


def fx_rates(now: datetime) -> list[dict[str, Any]]:
    rates = [
        {"base": base, "quote": quote, "rate": EUR_PER_UNIT[base] / EUR_PER_UNIT[quote], "as_of": now.isoformat()}
        for base in EUR_PER_UNIT
        for quote in EUR_PER_UNIT
        if base != quote
    ]
    for rate in rates:
        if (rate["base"], rate["quote"]) == ("USD", "EUR"):
            rate["history"] = fx_history(now)
    return rates


def reading(name: str, value: Any, currency: str | None = None) -> dict[str, Any]:
    return {"field": name, "value": value, "currency": currency}


def edge_case_readings(seed: dict[str, Any]) -> list[dict[str, Any]]:
    """TER und Ausschüttung der Randfälle, nur für ETF und ETC deklariert."""
    if seed["type"] not in FUND_TYPES:
        return []
    return [reading(name, seed[name]) for name in ("ter", "accumulating") if seed.get(name) is not None]


def demo_readings(entries: dict[str, Any]) -> list[dict[str, Any]]:
    """Quellenwerte aus demo-details.json; die manuelle Fondsgröße ist keiner."""
    return [
        reading(name, value, "EUR" if name == "fund_size" else None)
        for name, value in entries.items()
        if name not in {"type", "manual_fund_size"}
    ]


def lookup_key(seed: dict[str, Any]) -> str:
    """Woran die Testquelle ein Papier erkennt: ISIN, sonst das Symbol."""
    return seed["identity"].get("isin") or seed["symbol"]


def intake_identifier(seed: dict[str, Any]) -> str:
    """Eingabe für `POST /instruments/intake`, wie ein Mensch sie tippt."""
    identity = seed["identity"]
    if identity.get("isin"):
        return identity["isin"]
    if identity["kind"] == "listed":
        return f"{identity['ticker']}.{identity['mic']}"
    return seed["symbol"]


def build_test_data(demo_details: bool, now: datetime | None = None) -> TestData:
    """Alle Testdaten eines Starts aus den versionierten Fixtures."""
    moment = now or datetime.now(UTC)
    demo = json.loads((FIXTURES / "demo-details.json").read_text())
    seeds = load_seeds(demo, demo_details)
    regular = [seed for seed in seeds if not is_dual(seed)]
    readings = {
        lookup_key(seed): demo_readings(demo["instruments"][seed["symbol"]])
        if demo_details
        else edge_case_readings(seed)
        for seed in seeds
    }
    manual = {
        lookup_key(seed): {"fund_size": demo["instruments"][seed["symbol"]]["manual_fund_size"]}
        for seed in seeds
        if demo_details and "manual_fund_size" in demo["instruments"][seed["symbol"]]
    }
    return TestData(
        assets={
            "version": 1,
            "instruments": [yaml_file_entry(seed, moment) for seed in regular],
            "fx_rates": fx_rates(moment),
        },
        source={
            "as_of": moment.isoformat(),
            "listings": [
                {
                    "ticker": seed["identity"]["ticker"],
                    "mic": seed["identity"]["mic"],
                    "name": seed["name"],
                    "instrument_type": seed["type"],
                    "price": seed["price"],
                    "currency": seed["currency"],
                }
                for seed in seeds
                if is_dual(seed)
            ],
            "readings": {key: values for key, values in readings.items() if values},
        },
        intake=[intake_identifier(seed) for seed in seeds],
        manual_overrides=manual,
        symbols=[seed["symbol"] for seed in seeds],
    )


def sources_yaml(assets_path: Path, source_path: Path) -> str:
    """`sources.yaml` mit allen fünf Rollen und ohne `plugins.packages`.

    Fehlt eine Rolle, gelten StockInfos Online-Vorgaben; Pakete installierte
    StockInfo beim Start per pip. Beides hieße Netz.
    """
    return "\n".join(
        (
            f"resolvers: [{SOURCE_NAME}, yaml-file]",
            f"quotes:    [{SOURCE_NAME}, yaml-file]",
            "daily:     [yaml-file]",
            f"etf_meta:  [{SOURCE_NAME}]",
            "fx:        [yaml-file]",
            "",
            "providers:",
            "  yaml-file:",
            f"    path: {json.dumps(str(assets_path))}",
            f"  {SOURCE_NAME}:",
            f"    path: {json.dumps(str(source_path))}",
            "",
        )
    )
