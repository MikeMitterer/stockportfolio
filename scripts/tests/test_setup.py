"""make setup: eine tote .venv gilt als veraltet und wird neu gebaut (T-153); make dev-up
holt eine veraltete Einrichtung vor dem Start nach (T-198).

Die Tests laufen gegen eine Kopie des Makefiles in einem leeren Ordner. Statt des echten
devtools steht ein Ersatz im PATH, der seine Aufrufe nur mitschreibt: Es geht um die
Entscheidung von make und den Neubau der .venv, nicht um die Paketinstallation über das Netz.
"""

import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
COPIED = ("Makefile", "pyproject.toml", "requirements-dev.txt", ".dev-tools.conf.sh")
STAMP = ".venv/.installed"
# Ein Zeitpunkt vor jedem Python auf dem Rechner: Die Quelldateien sind älter als Stempel und
# Interpreter, der Stempel gilt also nur dann als veraltet, wenn der Interpreter fehlt.
LONG_AGO = 946_684_800  # 2000-01-01


@pytest.fixture
def checkout(tmp_path: Path) -> Path:
    """Makefile samt Einrichtungsdateien und ein devtools-Ersatz, der Aufrufe mitschreibt."""
    for name in COPIED:
        shutil.copy2(PROJECT_ROOT / name, tmp_path / name)
        os.utime(tmp_path / name, (LONG_AGO, LONG_AGO))
    fake_bin = tmp_path / "fake-bin"
    fake_bin.mkdir()
    devtools = fake_bin / "devtools"
    devtools.write_text('#!/usr/bin/env bash\necho "$*" >> "${DEVTOOLS_LOG}"\n')
    devtools.chmod(0o755)
    return tmp_path


def make(checkout: Path, *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["make", "--no-print-directory", *args],
        capture_output=True,
        text=True,
        check=False,
        timeout=120,
        cwd=checkout,
        env={
            **os.environ,
            "PATH": f"{checkout / 'fake-bin'}:{os.environ['PATH']}",
            "DEVTOOLS_LOG": str(checkout / "devtools.log"),
            # Unabhängig von der PATH-Reihenfolge des Rechners (python3 von macOS ist 3.9).
            "PYTHON_BOOTSTRAP": sys.executable,
        },
    )


def stale_venv(checkout: Path, interpreter: str) -> None:
    """Eingerichtete .venv mit aktuellem Stempel, deren Interpreter tot oder weg ist."""
    venv_bin = checkout / ".venv/bin"
    venv_bin.mkdir(parents=True)
    if interpreter == "dead link":
        (venv_bin / "python").symlink_to("/nonexistent/python3.99")
    (checkout / STAMP).touch()


@pytest.mark.parametrize("interpreter", ["dead link", "missing"])
def test_dead_venv_is_stale_and_setup_rebuilds_it(checkout: Path, interpreter: str) -> None:
    """Toter oder fehlender .venv/bin/python bei aktuellem Stempel: veraltet, ein Lauf baut neu."""
    stale_venv(checkout, interpreter)

    # So fragt require-setup: Ein Exit ungleich 0 löst make setup aus.
    assert make(checkout, "--question", STAMP).returncode != 0

    result = make(checkout, STAMP)

    assert result.returncode == 0, result.stdout + result.stderr
    rebuilt = subprocess.run(
        [str(checkout / ".venv/bin/python"), "-c", "import sys; print(sys.prefix)"],
        capture_output=True,
        text=True,
        check=True,
    )
    assert Path(rebuilt.stdout.strip()) == (checkout / ".venv").resolve()
    assert "exec -- .venv/bin/python -m pip install" in (checkout / "devtools.log").read_text()
    assert make(checkout, "--question", STAMP).returncode == 0


def test_too_old_python_stops_setup_before_creating_a_venv(checkout: Path) -> None:
    """Erfüllt der Interpreter requires-python nicht, nennt setup Mindestversion und Fund."""
    pyproject = checkout / "pyproject.toml"
    pyproject.write_text(re.sub(r"(?m)^requires-python = .*$", 'requires-python = ">=99.0"', pyproject.read_text()))

    result = make(checkout, STAMP)

    assert result.returncode != 0
    found = f"{sys.version_info.major}.{sys.version_info.minor}"
    assert f"Python 99.0 oder neuer nötig, {sys.executable} ist {found}" in result.stderr
    assert not (checkout / ".venv").exists()


@pytest.fixture
def dev_checkout(checkout: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """Eingerichteter Checkout, in dem nur die npm-Pakete des Frontends veraltet sind.

    Die Programme des Dev-Stacks sind Ersatz und schreiben ihre Aufrufe nach calls.log;
    PORTS_BUSY lässt dev-ports --check scheitern, wie bei einem laufenden Dev-Stack.
    """
    subprocess.run(["git", "init", "-q"], cwd=checkout, check=True)
    subprocess.run(["git", "config", "core.hooksPath", ".githooks"], cwd=checkout, check=True)
    (checkout / "bash-libs").mkdir()
    (checkout / "bash-libs/version.lib.sh").touch()
    monkeypatch.setenv("BASH_LIBS", str(checkout / "bash-libs"))
    monkeypatch.setenv("CALLS", str(checkout / "calls.log"))

    (checkout / "scripts").mkdir()
    programs = [checkout / "fake-bin" / name for name in ("npm", "node", "overmind", "tmux", "dev-ports")]
    for program in [*programs, checkout / "scripts/dev-stack.sh"]:
        program.write_text(
            '#!/usr/bin/env bash\necho "${0##*/} $*" >> "${CALLS}"\n[[ "${0##*/} ${PORTS_BUSY:-}" != "dev-ports 1" ]]\n'
        )
        program.chmod(0o755)

    (checkout / ".venv/bin").mkdir(parents=True)
    (checkout / ".venv/bin/python").symlink_to(sys.executable)
    (checkout / ".tools").mkdir()
    (checkout / ".stamps").mkdir()
    for package in ("frontend", "api"):
        (checkout / package / "node_modules").mkdir(parents=True)
        (checkout / f".stamps/{package}.dependencies").touch()
    for stamp in (STAMP, ".tools/.installed", "api/node_modules/.installed", "frontend/node_modules/.installed"):
        (checkout / stamp).touch()
    os.utime(checkout / "frontend/node_modules/.installed", (LONG_AGO, LONG_AGO))
    return checkout


def dev_up_calls(checkout: Path) -> tuple[int, list[str]]:
    """Exit-Code von make dev-up und die dabei gestarteten Programme, der Reihe nach."""
    log = checkout / "calls.log"
    log.unlink(missing_ok=True)
    result = make(checkout, "dev-up")
    calls = log.read_text().splitlines()
    return result.returncode, [call for call in calls if call.startswith(("npm ci", "overmind start"))]


def test_dev_up_installs_stale_packages_before_the_start(dev_checkout: Path) -> None:
    """Veraltete npm-Pakete kommen vor dem Start neu, aktuelle bleiben unberührt."""
    code, calls = dev_up_calls(dev_checkout)
    assert code == 0
    assert [call.split(" --no-audit")[0] for call in calls] == [
        "npm ci --prefix frontend",
        "overmind start -D -N -f Procfile.dev",
    ]

    assert dev_up_calls(dev_checkout) == (0, ["overmind start -D -N -f Procfile.dev"])


def test_dev_up_leaves_packages_alone_while_the_stack_runs(dev_checkout: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """Belegte Ports brechen ab, bevor einem laufenden Vite die Pakete entzogen werden."""
    monkeypatch.setenv("PORTS_BUSY", "1")
    code, calls = dev_up_calls(dev_checkout)
    assert code != 0
    assert calls == []
