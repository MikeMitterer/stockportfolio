"""Dev-Stack: Wahl des StockInfo über DEV_STOCKINFO und STOCKINFO_API_URL (T-148).

Dazu die Dashboard-Adresse für die Statusseite (T-166): Mit DEV_STOCKINFO=remote
gilt STOCKINFO_DASHBOARD_URL, ohne sie die API-Adresse.
"""

import os
import subprocess
from pathlib import Path

import pytest

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
DEV_STACK = PROJECT_ROOT / "scripts/dev-stack.sh"


def run_address(workdir: Path, source: str, url: str, dashboard: str | None = None) -> subprocess.CompletedProcess[str]:
    """--address wie make dev-up: Werte kommen über die Umgebung, so wie make sie aus .env übernimmt.

    Läuft in einem leeren Git-Verzeichnis, damit keine lokale Konfigurationsdatei
    des Projekts als Rückfall mitliest.
    """
    subprocess.run(["git", "init", "-q", str(workdir)], check=True, timeout=30)
    env = {
        key: value
        for key, value in os.environ.items()
        if key not in {"STOCKINFO_DASHBOARD_URL", "STOCKINFO_API_URL", "DEV_STOCKINFO"}
    }
    env.update(
        {
            "PATH": f"{PROJECT_ROOT / '.tools/bin'}:{os.environ['PATH']}",
            "NO_COLOR": "1",
            "DEV_STOCKINFO": source,
            "STOCKINFO_API_URL": url,
        }
    )
    if dashboard is not None:
        env["STOCKINFO_DASHBOARD_URL"] = dashboard
    return subprocess.run(
        [str(DEV_STACK), "--address", "dashboard"],
        capture_output=True,
        text=True,
        check=False,
        timeout=30,
        cwd=workdir,
        env=env,
    )


@pytest.mark.parametrize(
    ("source", "url"),
    [
        ("remote", "https://stockinfo.example.invalid/"),
        ('"remote"', '"https://stockinfo.example.invalid/"'),
        ("'remote'", "'https://stockinfo.example.invalid'"),
    ],
)
def test_remote_address_accepts_quoted_values(tmp_path: Path, source: str, url: str) -> None:
    """make übernimmt Anführungszeichen aus .env unverändert; dotenv akzeptiert sie auch."""
    result = run_address(tmp_path, source, url)

    assert result.returncode == 0, result.stderr
    assert result.stdout == "https://stockinfo.example.invalid\n"


@pytest.mark.parametrize(
    "dashboard",
    ["https://dashboard.example.invalid/", '"https://dashboard.example.invalid"'],
)
def test_remote_dashboard_uses_its_own_address(tmp_path: Path, dashboard: str) -> None:
    """Ein StockInfo-Dashboard auf eigenem Host bleibt im Link der Statusseite (T-166)."""
    result = run_address(tmp_path, "remote", "https://api.example.invalid", dashboard)

    assert result.returncode == 0, result.stderr
    assert result.stdout == "https://dashboard.example.invalid\n"


def test_unknown_source_names_the_allowed_values(tmp_path: Path) -> None:
    """Ein Tippfehler startet nicht still das lokale StockInfo."""
    result = run_address(tmp_path, '"remot"', "https://stockinfo.example.invalid")

    assert result.returncode == 1
    assert "DEV_STOCKINFO=remot ist unbekannt" in result.stderr
    assert result.stdout == ""
