"""StockInfos Testinstanz für Konsumenten starten und mit Testdaten füllen (T-158).

Folgt dem Startweg aus StockInfos `docs/rest-core-contract.md`, Abschnitt
„Testinstanz für Konsumenten“: `uvicorn app.main:app --app-dir <Checkout>` mit
StockInfos Python-Umgebung, `DATABASE_PATH` im Testordner, Arbeitsordner =
Testordner (dort liest StockInfo `sources.yaml` und keine `.env` aus dem
Checkout), bereit bei `GET /ready` = 200. Danach legt der Stack die Papiere
über `POST /instruments/intake` an, wie im Betrieb.

Von StockInfo wird nichts importiert; es spricht nur HTTP.
"""

from __future__ import annotations

import json
import os
import shutil
import socket
import subprocess
import time
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from teststack.stockinfo_data import SOURCE_NAME, TestData, build_test_data, sources_yaml

PLUGIN_SOURCE = Path(__file__).resolve().parent / "source_plugin" / "stockportfolio_test.py"
READY_TIMEOUT = 60
REQUEST_TIMEOUT = 30


def free_port() -> int:
    """Ein freier Port für die Testinstanz hinter dem Fehler-Proxy."""
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        return int(probe.getsockname()[1])


def prepare_test_dir(test_dir: Path, demo_details: bool) -> TestData:
    """Schreibt Testdaten, eigene Testquelle und `sources.yaml` in den Testordner."""
    data = build_test_data(demo_details)
    assets_path = test_dir / "assets.yaml"
    source_path = test_dir / f"{SOURCE_NAME}.json"
    # JSON ist gültiges YAML; `yaml-file` liest die Datei deshalb unverändert.
    assets_path.write_text(json.dumps(data.assets, indent=1))
    source_path.write_text(json.dumps(data.source, indent=1))
    (test_dir / "sources.yaml").write_text(sources_yaml(assets_path, source_path))
    (test_dir / "plugins").mkdir()
    shutil.copyfile(PLUGIN_SOURCE, test_dir / "plugins" / PLUGIN_SOURCE.name)
    return data


def start_instance(stockinfo_root: Path, test_dir: Path, port: int, cors_origin: str) -> subprocess.Popen[bytes]:
    """Startet StockInfo im Testordner; die Ausgabe geht in die des Aufrufers."""
    return subprocess.Popen(  # nosec B603 - fester Befehl aus StockInfos Vertrag
        [
            str(stockinfo_root / ".venv/bin/uvicorn"),
            "app.main:app",
            "--app-dir",
            str(stockinfo_root),
            "--host",
            "127.0.0.1",
            "--port",
            str(port),
        ],
        cwd=test_dir,
        env={
            **os.environ,
            "DATABASE_PATH": str(test_dir / "stockinfo.db"),
            "CORS_ORIGINS": json.dumps([cors_origin]),
        },
        stdin=subprocess.DEVNULL,
    )


def call(base_url: str, method: str, path: str, body: dict[str, Any] | None = None) -> tuple[int, Any]:
    """Eine JSON-Anfrage an die Testinstanz; Fehlerstatus kommen als Rückgabe."""
    url = base_url + path
    if not url.startswith("http://127.0.0.1:"):
        raise ValueError(f"Only the local test instance is allowed: {url}")
    request = Request(
        url,
        data=json.dumps(body).encode() if body is not None else None,
        method=method,
        headers={"Content-Type": "application/json"} if body is not None else {},
    )
    try:
        with urlopen(request, timeout=REQUEST_TIMEOUT) as response:  # nosec B310
            return response.status, json.loads(response.read() or b"null")
    except HTTPError as error:
        return error.code, error.read().decode(errors="replace")


def wait_ready(base_url: str, process: subprocess.Popen[bytes]) -> None:
    deadline = time.monotonic() + READY_TIMEOUT
    while time.monotonic() < deadline:
        if process.poll() is not None:
            raise RuntimeError(f"StockInfo exited during startup with code {process.returncode}")
        try:
            if call(base_url, "GET", "/ready")[0] == 200:
                return
        except URLError, ConnectionError, TimeoutError:
            pass
        time.sleep(0.25)
    raise RuntimeError(f"StockInfo did not answer GET /ready within {READY_TIMEOUT} s")


def seed_instance(base_url: str, data: TestData) -> None:
    """Legt jedes Testpapier an und setzt die manuellen Detailwerte."""
    listing_ids: dict[str, str] = {}
    for identifier in data.intake:
        status, answer = call(base_url, "POST", "/instruments/intake", {"identifier": identifier})
        if status not in {200, 201}:
            raise RuntimeError(f"Intake of {identifier} failed: HTTP {status} {answer}")
        listing_ids[identifier] = answer["listing_id"]
    for key, details in data.manual_overrides.items():
        # Nicht Teil des REST-Core-Vertrags, aber StockInfos dokumentierter
        # Weg für Handeinträge (docs/plugin-authors.md, Open detail fields).
        status, answer = call(base_url, "PATCH", f"/instruments/by-id/{listing_ids[key]}/details", details)
        if status != 200:
            raise RuntimeError(f"Manual details for {key} failed: HTTP {status} {answer}")
