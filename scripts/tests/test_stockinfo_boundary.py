"""Der Teststack spricht StockInfo nur über dessen zugesagten Startweg an (T-158)."""

from __future__ import annotations

import ast
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent.parent
# StockInfos Innenleben: die App, ihre Tests und das Plugin-API-Paket.
STOCKINFO_PACKAGES = {"app", "tests", "stockinfo_plugin"}
# Die eigene Testquelle läuft in StockInfos Prozess und darf nur die Plugin-API nutzen.
PLUGIN_DIR = SCRIPTS / "teststack" / "source_plugin"


def imported_packages(path: Path) -> set[str]:
    """Oberste Paketnamen aller Importe einer Datei, auch verschachtelter."""
    packages: set[str] = set()
    for node in ast.walk(ast.parse(path.read_text(), filename=str(path))):
        if isinstance(node, ast.Import):
            packages.update(alias.name.split(".", 1)[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module and node.level == 0:
            packages.add(node.module.split(".", 1)[0])
    return packages


def test_teststack_imports_nothing_from_stockinfo() -> None:
    """Kein Modul des Teststacks importiert StockInfos app, tests oder stockinfo_plugin."""
    sources = [SCRIPTS / "test-stack.py", *(SCRIPTS / "teststack").rglob("*.py")]
    offenders = {
        str(path.relative_to(SCRIPTS)): sorted(imported_packages(path) & STOCKINFO_PACKAGES)
        for path in sources
        if not path.is_relative_to(PLUGIN_DIR) and imported_packages(path) & STOCKINFO_PACKAGES
    }
    assert offenders == {}


def test_test_source_uses_only_the_plugin_api() -> None:
    """Die eigene Testquelle importiert von StockInfo nur stockinfo_plugin."""
    plugins = sorted(PLUGIN_DIR.glob("*.py"))
    assert plugins, "keine Testquelle gefunden"
    offenders = {
        path.name: sorted(imported_packages(path) & (STOCKINFO_PACKAGES - {"stockinfo_plugin"})) for path in plugins
    }
    assert all(not packages for packages in offenders.values()), offenders
