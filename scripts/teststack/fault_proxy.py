"""Fehlerszenarien vor StockInfos Testinstanz (T-158).

StockInfo hat keinen Schalter für künstliche Fehler; sein Vertrag verweist
Konsumenten auf den Weg zwischen sich und StockInfo. Dieser Proxy steht
deshalb auf dem bekannten StockInfo-Testport und leitet an die Testinstanz
weiter. Auf Wunsch (`POST /__test/scenario`) bricht er gezielt Antworten oder
antwortet selbst, ohne StockInfo zu fragen. Im Modus `normal` reicht er jede
Antwort unverändert durch.
"""

from __future__ import annotations

import json
import threading
from collections.abc import Mapping
from email.message import Message
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.error import HTTPError
from urllib.request import Request, urlopen

SCENARIO_MODES = {
    "normal",
    "invalid-quote",
    "invalid-catalog",
    "unknown-identity",
    "fields-down",
    "fx-stale",
    "fx-missing",
    "fx-invalid",
    "types-empty",
    "types-incomplete",
    "types-future",
    "types-down",
    "unknown-host",
}
# Name, unter dem StockInfo im Szenario `unknown-host` angesprochen wird; seine
# Ablehnung kommt dann von StockInfo selbst.
UNKNOWN_HOST = "stockinfo.example.com"
TYPE_FIXTURES = {
    "types-empty": "instrument-types-200-empty.json",
    "types-incomplete": "instrument-types-200-incomplete.json",
    "types-future": "instrument-types-200.json",
}
# Versionierte StockInfo-Antworten für die Typkatalog-Szenarien.
TYPE_FIXTURE_DIR = Path(__file__).resolve().parents[2] / "frontend/tests/fixtures/stockinfo"
# Kopfzeilen, die nur für eine Verbindung gelten oder sich mit dem Rumpf ändern.
HOP_HEADERS = {"connection", "content-length", "transfer-encoding", "keep-alive", "date", "server"}
# Dazu ohne Kompression, damit sich Antworten umschreiben lassen; Host setzt urllib.
UNFORWARDED_HEADERS = HOP_HEADERS | {"host", "accept-encoding"}
# Ein Kursabruf fragt erst die Quellen; die Konto-API wartet bis zu 60 s.
UPSTREAM_TIMEOUT = 60


class Scenarios:
    """Gewählter Modus und betroffenes Symbol; von allen Anfragen geteilt."""

    def __init__(self, origin: str) -> None:
        self.origin = origin
        self.lock = threading.Lock()
        self.state = {"mode": "normal", "symbol": "NOSI.DE"}

    def snapshot(self) -> dict[str, str]:
        with self.lock:
            return dict(self.state)

    def change(self, changes: dict[str, Any]) -> dict[str, str] | None:
        if changes.get("mode") not in SCENARIO_MODES:
            return None
        with self.lock:
            self.state.update({key: str(changes[key]) for key in ("mode", "symbol") if key in changes})
            return dict(self.state)


Answer = tuple[int, dict[str, str], bytes]


def json_answer(body: object, status: int = 200, headers: dict[str, str] | None = None) -> Answer:
    return status, {"Content-Type": "application/json", **(headers or {})}, json.dumps(body).encode()


def answer_without_stockinfo(path: str, state: dict[str, str], cors: dict[str, str]) -> Answer | None:
    """Antworten, die StockInfo gar nicht erst erreichen."""
    mode = state["mode"]
    if path == "/instrument-types" and mode.startswith("types-"):
        headers = {**cors, "Cache-Control": "no-store"}
        if mode == "types-down":
            return json_answer({"detail": "Typkatalog im Testszenario nicht verfügbar"}, 503, headers)
        fixture = json.loads((TYPE_FIXTURE_DIR / TYPE_FIXTURES[mode]).read_text())
        return json_answer(fixture["response"]["body"], 200, headers)
    if path == "/fx" and mode == "fx-missing":
        return json_answer({"code": "fx_source_unavailable"}, 502, cors)
    if path == "/fields" and mode == "fields-down":
        return json_answer({"code": "t40_test_fields_unavailable"}, 503, cors)
    return None


def rewrite_fx(body: bytes, mode: str) -> bytes:
    """Macht aus einem gültigen Wechselkurs einen ungültigen oder veralteten."""
    fx = json.loads(body)
    if mode == "fx-invalid":
        fx["rate"] = 0
    else:
        fx.update(stale=True, cached=True, quote_time="2026-09-01T10:00:00Z")
    return json.dumps(fx).encode()


def rewrite(path: str, status: int, body: bytes, state: dict[str, str]) -> bytes | None:
    """Bricht Devisen-, Kurs- und Katalogantworten; ``None`` heißt unverändert."""
    mode, symbol = state["mode"], state["symbol"]
    if status != 200 or mode == "normal":
        return None
    if path == "/fx" and mode in {"fx-stale", "fx-invalid"}:
        return rewrite_fx(body, mode)
    is_quote = path.startswith(("/quote", "/refresh"))
    is_catalog = path == "/instruments"
    if not (is_quote or is_catalog):
        return None
    data = json.loads(body)
    if isinstance(data, dict) and data.get("symbol") == symbol:
        if mode == "invalid-quote":
            data.pop("currency", None)
        elif mode == "unknown-identity":
            data["identity"] = {"kind": "future-kind"}
    if is_catalog and mode == "invalid-catalog":
        for item in data:
            if item["symbol"] == symbol:
                item["latest_currency"] = None
    return json.dumps(data).encode()


def forward(upstream: str, method: str, target: str, headers: dict[str, str], body: bytes | None) -> Answer:
    """Leitet eine Anfrage unverändert an StockInfo weiter."""
    url = upstream + target
    if not url.startswith("http://127.0.0.1:"):
        raise ValueError(f"Only the local test instance is allowed: {url}")
    request = Request(url, data=body, method=method, headers=headers)
    try:
        with urlopen(request, timeout=UPSTREAM_TIMEOUT) as response:  # nosec B310
            return response.status, dict(response.headers.items()), response.read()
    except HTTPError as error:
        return error.code, dict(error.headers.items()), error.read()


def change_scenario(scenarios: Scenarios, body: bytes | None, cors: dict[str, str]) -> Answer:
    """Stellt das gewünschte Szenario ein und antwortet mit dem neuen Stand."""
    state = scenarios.change(json.loads(body or b"{}"))
    if state is None:
        return json_answer({"error": "unknown test mode"}, 400)
    return json_answer(state, 200, cors)


def without_headers(headers: Mapping[str, str] | Message, skipped: set[str]) -> dict[str, str]:
    """Kopfzeilen ohne die genannten; ``skipped`` steht in Kleinbuchstaben."""
    return {key: value for key, value in headers.items() if key.lower() not in skipped}


def headers_for_stockinfo(headers: Message, mode: str) -> dict[str, str]:
    """Kopfzeilen der weitergeleiteten Anfrage; `unknown-host` nennt einen fremden Namen."""
    kept = without_headers(headers, UNFORWARDED_HEADERS)
    return {**kept, "Host": UNKNOWN_HOST} if mode == "unknown-host" else kept


def make_handler(upstream: str, scenarios: Scenarios) -> type[BaseHTTPRequestHandler]:
    """Handler-Klasse, die an `upstream` weiterleitet und Szenarien anwendet."""

    class FaultProxyHandler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def handle_any(self) -> None:
            length = int(self.headers.get("Content-Length") or 0)
            body = self.rfile.read(length) or None
            path = self.path.split("?", 1)[0]
            cors = {"Access-Control-Allow-Origin": scenarios.origin}
            if path == "/__test/scenario" and self.command == "POST":
                self.send(*change_scenario(scenarios, body, cors))
                return
            state = scenarios.snapshot()
            fault = answer_without_stockinfo(path, state, cors)
            if fault is not None:
                self.send(*fault)
                return
            headers = headers_for_stockinfo(self.headers, state["mode"])
            status, upstream_headers, payload = forward(upstream, self.command, self.path, headers, body)
            changed = rewrite(path, status, payload, state)
            if changed is not None:
                upstream_headers["Content-Type"] = "application/json"
            self.send(status, upstream_headers, payload if changed is None else changed)

        do_GET = do_POST = do_PATCH = do_PUT = do_DELETE = do_OPTIONS = handle_any

        def send(self, status: int, headers: dict[str, str], payload: bytes) -> None:
            self.send_response(status)
            for key, value in without_headers(headers, HOP_HEADERS).items():
                self.send_header(key, value)
            # 204 und 304 tragen keinen Rumpf, auch keine Länge.
            if status not in {204, 304}:
                self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            if status not in {204, 304} and self.command != "HEAD":
                self.wfile.write(payload)

        def log_message(self, format: str, *args: Any) -> None:  # noqa: A002 - Name aus BaseHTTPRequestHandler
            print(f"fault-proxy {self.address_string()} {format % args}", flush=True)

    return FaultProxyHandler


def create_server(port: int, upstream: str, origin: str) -> ThreadingHTTPServer:
    """Proxy auf `127.0.0.1:port` vor der Testinstanz unter `upstream`."""
    server = ThreadingHTTPServer(("127.0.0.1", port), make_handler(upstream, Scenarios(origin)))
    server.daemon_threads = True
    return server
