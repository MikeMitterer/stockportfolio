#!/bin/sh
# ------------------------------------------------------------------------------
# test-stack.py — Teststack für Browserprüfungen: StockInfo mit Testkursen,
# Konto-API und Vite mit temporären Daten
#
# Nicht der Dev-Stack: Der läuft mit `make dev-up` (scripts/dev-stack.sh) auf
# den Arbeitsdaten. Direkt aufgerufen läuft das Skript mit StockPortfolios
# .venv (siehe unten). StockInfo selbst startet es als eigenen Prozess mit
# StockInfos Python-Umgebung; importiert wird von StockInfo nichts (T-158).
#
# Verwendung:
#   scripts/test-stack.py --stack --run
#   scripts/test-stack.py --stack --status
#   scripts/test-stack.py --stack --stop
#
# Optionen:
#   -r | --run              Testserver beziehungsweise Stack starten
#   -s | --status           Registrierte Prozesse und Endpunkte prüfen
#   -t | --stop             Nur registrierte eigene Prozesse beenden
#   -S | --stack            Konto-API und Vite ebenfalls verwalten
#   -i | --stockinfo-root   StockInfo-Repository angeben
#   -d | --demo-accounts    Synthetische Konten im Stack anlegen
#   -p | --port             StockInfo-Testport angeben
#   -o | --origin           Erlaubte Browser-Herkunft angeben
#   -D | --demo-details     Lesbare Instrumente und Detailwerte verwenden
#   -h | --help             Diese Hilfe anzeigen; auch ohne Argumente
#
# StockInfo startet über den Weg, den sein Vertrag Konsumenten zusagt
# (StockInfos docs/rest-core-contract.md, „Testinstanz für Konsumenten“):
# echte App, Testdaten für die Dateiquelle yaml-file und eine eigene Testquelle
# unter plugins/, Wegwerf-Datenbank, kein Netz. Die Papiere legt das Skript über
# POST /instruments/intake an. Vor der Testinstanz steht auf --port ein
# Fehler-Proxy, der auf Wunsch (POST /__test/scenario) Fehlantworten erzeugt.
#
# StockInfo-only: --run --stockinfo-root PFAD und optional --port. Ganzer
# Stack: zusätzlich --stack; --demo-accounts legt auf Wunsch zwei
# synthetische Konten an. --stack --status prüft Prozesse, Endpunkte, Kurs und
# die StockInfo-Weiterleitung der Konto-API; StockInfo läuft dort ohne CORS für
# den Browser. --stack --stop entfernt eigene Prozesse und temporäre
# Kontodaten. Ohne --stack beendet --stop nur den StockInfo-Testserver, während
# Konto-API und Vite weiterlaufen können. Port, PID, Prozessstart und
# Scriptpfad werden im temporären Benutzerverzeichnis vermerkt. Ein fremder
# Portbesitzer wird niemals gesucht oder beendet. Das Script benötigt ps für
# die Prozessidentität.
# ------------------------------------------------------------------------------
# Direkt aufgerufen startet sh das Skript mit StockPortfolios .venv neu (T-148):
# Ein System-Python ist zu alt, um es überhaupt zu parsen. Für Python ist die
# folgende Zeile ein String (deshalb stehen Erklärungen hier als Kommentar und
# nicht als Docstring), für sh ein exec.
''''[ -x "$(dirname -- "$0")/../.venv/bin/python" ] || { echo "Missing .venv/bin/python; run make setup" >&2; exit 127; }; exec "$(dirname -- "$0")/../.venv/bin/python" "$0" "$@" # '''  # fmt: skip

import argparse
import atexit
import json
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from types import FrameType
from typing import Any

from teststack.stack import STOCKINFO_PORT, process_identity, run_stack_cli, translate
from teststack.state import OwnedStateFile
from teststack.terminal_style import HelpFormatter, has_theme, print_message


class ScriptArgumentParser(argparse.ArgumentParser):
    """Gestaltet Fehler nach dem CLITheme, falls cli_theme installiert ist."""

    def error(self, message: str) -> None:
        if not has_theme():
            super().error(message)
        self.print_usage(sys.stderr)
        print_message("✗ " + message, "DANGER", sys.stderr)
        self.exit(2)


def parse_args(argv: list[str]) -> tuple[argparse.Namespace, argparse.ArgumentParser]:
    """Parst die CLI, ohne beim Import einen Server zu starten."""
    parser = ScriptArgumentParser(
        prog=Path(__file__).name,
        description=translate("Run the local StockInfo fixture server and optional browser stack."),
        epilog="\n".join(
            (
                translate("Examples:"),
                "  --stack --run --stockinfo-root ../StockInfo",
                "  --stack --run --demo-accounts --stockinfo-root ../StockInfo",
                "  --stack --status",
                "  --stack --stop",
                "  --run --stockinfo-root ../StockInfo --port 8899",
            )
        ),
        formatter_class=HelpFormatter,
        add_help=False,
    )
    actions = parser.add_argument_group(translate("Actions")).add_mutually_exclusive_group(required=True)
    actions.add_argument("-r", "--run", action="store_true", help=translate("Start the test server or the full stack."))
    actions.add_argument(
        "-s", "--status", action="store_true", help=translate("Check registered processes and endpoints.")
    )
    actions.add_argument("-t", "--stop", action="store_true", help=translate("Stop only registered processes."))
    options = parser.add_argument_group(translate("Options"))
    options.add_argument(
        "-S", "--stack", action="store_true", help=translate("Manage StockInfo, the account API, and Vite together.")
    )
    options.add_argument(
        "-i",
        "--stockinfo-root",
        type=Path,
        help=translate("StockInfo repository path (required for a single-server start)."),
    )
    options.add_argument(
        "-d",
        "--demo-accounts",
        action="store_true",
        help=translate("Create synthetic accounts in the temporary stack."),
    )
    options.add_argument(
        "-p",
        "--port",
        type=int,
        default=STOCKINFO_PORT,
        help=translate("StockInfo test port (default: {port}).").format(port=STOCKINFO_PORT),
    )
    options.add_argument("-o", "--origin", help=translate("Allowed browser origin for CORS."))
    options.add_argument(
        "-D",
        "--demo-details",
        action="store_true",
        help=translate("Use readable instruments and detail values for browser checks."),
    )
    options.add_argument("-h", "--help", action="help", help=translate("Show this help and exit."))
    args = parser.parse_args(argv or ["--help"])
    if not 1 <= args.port <= 65535:
        parser.error(translate("--port must be between 1 and 65535."))
    if args.demo_accounts and not (args.stack and args.run):
        parser.error(translate("--demo-accounts requires --stack --run."))
    return args, parser


def read_owned_state(
    state_path: Path, script_path: Path, port: int, parser: argparse.ArgumentParser
) -> dict[str, Any] | None:
    """Zustand des eigenen Testservers; ein verwaister Eintrag wird entfernt."""
    if not state_path.exists():
        return None
    try:
        state = json.loads(state_path.read_text())
        if not isinstance(state, dict):
            raise ValueError("State file must contain an object")
    except OSError, UnicodeError, ValueError:
        parser.error(
            translate("The state file is unreadable: {path}. Check the server before removing it.").format(
                path=state_path,
            )
        )
    if state.get("script") != str(script_path) or state.get("port") != port:
        parser.error(translate("The state file does not belong to this test server: {path}").format(path=state_path))
    pid = state.get("pid")
    if not isinstance(pid, int) or pid <= 1:
        parser.error(translate("The state file has an invalid process ID."))
    identity = process_identity(pid)
    if not identity or identity != state.get("identity") or script_path.name not in identity:
        state_path.unlink()
        return None
    return state


def report_server_status(existing_state: dict[str, Any] | None, port: int) -> int:
    if not existing_state:
        print_message(translate("No own test server is registered on port {port}.").format(port=port), "WARNING")
        return 1
    print_message(
        translate("StockInfo test server: {url} (PID {pid})").format(
            url=f"http://127.0.0.1:{port}",
            pid=existing_state["pid"],
        )
    )
    return 0


def stop_server(
    existing_state: dict[str, Any] | None, state_path: Path, port: int, parser: argparse.ArgumentParser
) -> int:
    """Beendet nur den eigenen Testserver und wartet, bis er weg ist; nie mit SIGKILL."""
    if not existing_state:
        print_message(translate("No own test server is registered on port {port}.").format(port=port), "WARNING")
        return 0
    pid = existing_state["pid"]
    os.kill(pid, signal.SIGTERM)
    deadline = time.monotonic() + 10
    while process_identity(pid) == existing_state["identity"] and time.monotonic() < deadline:
        time.sleep(0.1)
    if process_identity(pid) == existing_state["identity"]:
        parser.error(translate("The server is still stopping; run --stop again. It was not killed."))
    # Der Server räumt selbst auf; nur seinen unveränderten Rest entfernen.
    if state_path.exists() and json.loads(state_path.read_text()).get("pid") == pid:
        state_path.unlink()
    print_message(
        translate("Own test server on port {port} stopped (PID {pid}).").format(port=port, pid=pid), "SUCCESS"
    )
    return 0


def start_server(args: argparse.Namespace, script_path: Path, state_path: Path) -> int:
    """Startet StockInfos Testinstanz samt Fehler-Proxy und bleibt bis zum Ende im Vordergrund."""
    stockinfo_root = args.stockinfo_root.resolve()

    # Der Stack kann das Kind bereits während des Starts beenden. Dann ist
    # noch keine Zustandsdatei vorhanden, die das normale finally erreicht.
    def exit_on_termination(_signal_number: int, _frame: FrameType | None) -> None:
        raise SystemExit(0)

    termination_requested = False

    def request_termination(_signal_number: int, _frame: FrameType | None) -> None:
        nonlocal termination_requested
        termination_requested = True

    previous_sigterm = signal.signal(signal.SIGTERM, request_termination)
    data_dir = Path(tempfile.mkdtemp(prefix="stockportfolio-t39-server-"))
    atexit.register(shutil.rmtree, data_dir, ignore_errors=True)
    signal.signal(signal.SIGTERM, exit_on_termination)
    if termination_requested:
        raise SystemExit(0)
    origin = args.origin or "http://127.0.0.1:5189"

    from teststack.fault_proxy import create_server
    from teststack.stockinfo_instance import free_port, prepare_test_dir, seed_instance, start_instance, wait_ready

    data = prepare_test_dir(data_dir, args.demo_details)
    upstream = f"http://127.0.0.1:{free_port()}"
    instance = start_instance(stockinfo_root, data_dir, int(upstream.rsplit(":", 1)[1]), origin)
    owned_state = OwnedStateFile(state_path)
    try:
        wait_ready(upstream, instance)
        seed_instance(upstream, data)
        server = create_server(args.port, upstream, origin)
        print(json.dumps({"test_dir": str(data_dir), "symbols": data.symbols}), flush=True)
        # Exklusiv anlegen: ein zweiter Start darf die erste Prozesskennung nicht ersetzen.
        owned_state.publish(
            {
                "script": str(script_path),
                "port": args.port,
                "pid": os.getpid(),
                "identity": process_identity(os.getpid()),
            }
        )
        try:
            server.serve_forever()
        finally:
            server.server_close()
            owned_state.remove()
    finally:
        try:
            stop_instance(instance)
        finally:
            try:
                shutil.rmtree(data_dir)
            finally:
                signal.signal(signal.SIGTERM, previous_sigterm)

    return 0


def stop_instance(instance: subprocess.Popen[bytes]) -> None:
    """Beendet die eigene Testinstanz; sie ist ein Kind dieses Prozesses."""
    if instance.poll() is None:
        instance.terminate()
        try:
            instance.wait(timeout=10)
        except subprocess.TimeoutExpired:
            instance.kill()
            instance.wait()


def run_single_server(args: argparse.Namespace, script_path: Path, parser: argparse.ArgumentParser) -> int:
    """Startet oder verwaltet den isolierten StockInfo-Testserver."""
    state_path = Path(tempfile.gettempdir()) / f"stockportfolio-test-server-{args.port}.json"
    existing_state = read_owned_state(state_path, script_path, args.port, parser)
    if args.status:
        return report_server_status(existing_state, args.port)
    if args.stop:
        return stop_server(existing_state, state_path, args.port, parser)
    if existing_state:
        parser.error(
            translate("An own test server is already running on port {port}; run --stop first.").format(
                port=args.port,
            )
        )
    if not args.stockinfo_root:
        parser.error(translate("A single-server start requires --stockinfo-root."))
    return start_server(args, script_path, state_path)


def main(argv: list[str]) -> int:
    """Wählt Einzelserver oder den vollständigen lokalen Stack."""
    args, parser = parse_args(argv)
    script_path = Path(__file__).resolve()
    if args.stack:
        try:
            return run_stack_cli(args, script_path)
        except RuntimeError as error:
            parser.error(str(error))
    return run_single_server(args, script_path, parser)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
