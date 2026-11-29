"""Testquelle `stockportfolio-test` für StockInfos Testinstanz (T-158).

Läuft **in StockInfos Prozess**: Der Teststack kopiert diese Datei nach
`<Testordner>/plugins/`, und StockInfo lädt sie als Plugin. Sie ist deshalb
nur gegen die versionierte Plugin-API (`stockinfo_plugin`) und die
Standardbibliothek geschrieben, nie gegen StockInfos Module.

Sie bedient, was die mitgelieferte Dateiquelle `yaml-file` nicht abbildet:

- **Dasselbe Symbol an zwei Börsen** (`listings`): DUAL an NASDAQ und NYSE.
  Daraus entsteht in StockInfo die echte Mehrdeutigkeit (`409
  symbol_ambiguous`) über den Symbolweg.
- **Detailwerte** (`readings`): TER, Volatilität, Fondsvolumen, Anbieter und
  Ausschüttung je Papier, auch nach jedem Kursabruf. Weil diese Quelle die
  Volatilität liefert, rechnet StockInfo sie nicht aus der Tagesreihe neu.

Die Daten schreibt `scripts/teststack/stockinfo_data.py` als JSON-Datei; ihr
Pfad steht in `sources.yaml` unter `providers.stockportfolio-test.path`.
"""

from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path
from types import MappingProxyType
from typing import Any

from stockinfo_plugin import (
    FieldSpec,
    ListedIdentity,
    MetadataSource,
    MicCoverage,
    NotResponsible,
    Quote,
    QuoteRequest,
    QuoteResult,
    QuoteSource,
    Reading,
    Resolution,
    Resolved,
    Resolver,
    ResolveRequest,
    Unavailable,
    Unit,
    isin_of,
)

FUND_TYPES = frozenset({"etf", "etc"})
UNITS = {"ter": Unit.PERCENT, "volatility": Unit.PERCENT, "fund_size": Unit.MILLIONS}


class StockPortfolioTestSource(Resolver, QuoteSource, MetadataSource):
    """Mehrfach-Listings und Detailwerte aus einer JSON-Datei."""

    name = "stockportfolio-test"
    cost = "free"
    api_version = 2
    data_version = 1
    cacheable = False
    SUPPORTED_KINDS = frozenset({"listed", "pair"})
    SUPPORTED_TYPES = frozenset({"stock", "etf", "etc", "fund", "crypto", "bond"})
    # Beschriftungen und Gattungen wie StockInfos justETF-Plugin und die
    # berechnete Volatilität (alle Gattungen, Listings und Paare).
    FIELDS = (
        FieldSpec(
            "ter",
            kind="number",
            unit=Unit.PERCENT,
            plausible=(0, 5),
            label_en="Total expense ratio (TER)",
            label_de="Gesamtkostenquote (TER)",
            instrument_types=FUND_TYPES,
        ),
        FieldSpec(
            "volatility",
            kind="number",
            unit=Unit.PERCENT,
            plausible=(0, 500),
            label_en="Volatility (1y)",
            label_de="Volatilität (1 Jahr)",
        ),
        FieldSpec(
            "fund_size",
            kind="number",
            unit=Unit.MILLIONS,
            plausible=(0, 2_000_000),
            label_en="Fund size",
            label_de="Fondsvolumen",
            instrument_types=FUND_TYPES,
        ),
        FieldSpec("provider", label_en="Fund provider", label_de="Anbieter", instrument_types=FUND_TYPES),
        FieldSpec(
            "accumulating",
            kind="boolean",
            label_en="Accumulating",
            label_de="Thesaurierend",
            instrument_types=FUND_TYPES,
        ),
    )

    @classmethod
    def get_mic_support(cls, config: dict[str, Any]) -> MappingProxyType[str, MicCoverage]:
        """Nur die Börsen der eigenen Listings; Detailwerte sind an keine Börse gebunden."""
        mics = tuple(sorted({listing["mic"] for listing in read_data(config)["listings"]}))
        return MappingProxyType(
            {
                "resolvers": MicCoverage(mics, "inventory"),
                "quotes": MicCoverage(mics, "inventory"),
                "etf_meta": MicCoverage((), "inventory"),
            }
        )

    def configuration_problem(self) -> str:
        try:
            read_data(self._config)
        except (OSError, ValueError, KeyError, TypeError) as error:
            return f"providers.{self.name}.path ist nicht lesbar: {error}"
        return ""

    def _data(self) -> dict[str, Any] | None:
        try:
            return read_data(self._config)
        except OSError, ValueError, KeyError, TypeError:
            return None

    def resolve(self, request: ResolveRequest) -> Resolution:
        data = self._data()
        if data is None:
            return Unavailable(self.configuration_problem())
        ticker = (request.symbol or "").split(".", 1)[0].upper()
        listings = [listing for listing in data["listings"] if listing["ticker"] == ticker]
        if request.isin or not listings:
            return NotResponsible(f"{self.name} führt nur Listings ohne ISIN mit mehreren Börsen")
        listing = next((item for item in listings if item["mic"] == request.preferred_mic), listings[0])
        return Resolved(
            identity=ListedIdentity(ticker=listing["ticker"], mic=listing["mic"]),
            name=listing["name"],
            instrument_type=listing["instrument_type"],
        )

    def fetch_quote(self, request: QuoteRequest) -> QuoteResult:
        data = self._data()
        if data is None:
            return Unavailable(self.configuration_problem())
        identity = request.identity
        if not isinstance(identity, ListedIdentity):
            return NotResponsible(f"{self.name} führt nur Listings")
        listing = next(
            (item for item in data["listings"] if item["ticker"] == identity.ticker and item["mic"] == identity.mic),
            None,
        )
        if listing is None:
            return NotResponsible(f"{self.name} führt {identity.ticker} an {identity.mic} nicht")
        return Quote(
            price=float(listing["price"]),
            currency=listing["currency"],
            as_of=datetime.fromisoformat(data["as_of"]),
        )

    def fetch(self, request: ResolveRequest) -> list[Reading] | None:
        data = self._data()
        if data is None:
            return None
        key = request.isin or isin_of(getattr(request, "identity", None)) or request.symbol or ""
        return [
            Reading(
                field=entry["field"],
                value=entry["value"],
                unit=UNITS.get(entry["field"]),
                source=self.name,
                currency=entry.get("currency"),
            )
            for entry in data["readings"].get(key, [])
        ]


def read_data(config: dict[str, Any]) -> dict[str, Any]:
    """Die Testdaten; fehlt der Pfad oder die Datei, endet der Aufruf mit Fehler."""
    data = json.loads(Path(config["path"]).read_text())
    if not isinstance(data.get("listings"), list) or not isinstance(data.get("readings"), dict):
        raise ValueError("listings und readings fehlen")
    return data


SOURCES = [StockPortfolioTestSource]
