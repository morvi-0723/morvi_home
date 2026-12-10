"""scripts/build-release.ps1 and the download card: release.js names the installer ("setup": its file, size and
SHA-256) beside the ZIP; a failed installer build keeps the previous downloads; the card's one button downloads the
installer and falls back to the ZIP for an older release.js (no "setup") or none."""
from __future__ import annotations

import functools
import hashlib
import http.server
import json
import os
import re
import shutil
import subprocess
import sys
import threading
from pathlib import Path

import pytest

from apppilot import __version__
from tests.helpers import again_while_git_config_busy, end_browser

from conftest import APP as ROOT  # the morvi app repository

HOME = Path(__file__).resolve().parents[1]  # this repository: the site
SCRIPT = HOME / "scripts" / "build-release.ps1"
POWERSHELL = shutil.which("powershell")
EDGE = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
SETUP = f"morvi-setup-{__version__}.exe"

# A stand-in for tools\build_installer.ps1 (the same parameters): morvi-setup-<version>.exe of the commit, or a failure.
FAKE_BUILDER = r"""
param([string]$Commit, [switch]$FromCommit, [string]$OutDir)
if (-not $FromCommit) { exit 3 }
if ($env:FAKE_SETUP_FAIL) { Write-Host 'fake: ISCC failed'; exit 1 }
$v = (git -C '__ROOT__' show "${Commit}:apppilot/VERSION").Trim()
New-Item -ItemType Directory -Force $OutDir | Out-Null
[IO.File]::WriteAllText((Join-Path $OutDir "morvi-setup-$v.exe"), "setup of $Commit")
exit 0
"""


def _release(out: Path) -> dict:
    text = (out / "release.js").read_text(encoding="utf-8")
    return json.loads(re.search(r"window\.MORVI_RELEASE = (\{.*\});", text, re.S).group(1))


def _sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _snapshot(out: Path) -> dict[str, bytes]:
    return {p.relative_to(out).as_posix(): p.read_bytes() for p in sorted(out.rglob("*")) if p.is_file()}


@pytest.mark.skipif(not POWERSHELL, reason="no Windows PowerShell")
def test_the_release_names_the_installer_and_a_failed_build_keeps_the_downloads(tmp_path):
    fake = tmp_path / "fake_build_installer.ps1"
    fake.write_text(FAKE_BUILDER.replace("__ROOT__", str(ROOT)), encoding="ascii")
    out = tmp_path / "downloads"

    def build(*extra: str, fail: bool = False) -> subprocess.CompletedProcess:
        env = {k: v for k, v in os.environ.items() if k != "FAKE_SETUP_FAIL"}
        if fail:
            env["FAKE_SETUP_FAIL"] = "1"
        # (the script and the fake builder read the shared repository with git: again_while_git_config_busy)
        return again_while_git_config_busy(
            subprocess.run, [POWERSHELL, "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(SCRIPT), "-Commit",
                             "HEAD", "-OutDir", str(out), "-Python", sys.executable, "-InstallerScript", str(fake), "-AppRepo", str(ROOT),
                             *extra],
            capture_output=True, text=True, encoding="utf-8", errors="replace", env=env, timeout=300)

    first = build()
    assert first.returncode == 0, first.stdout + first.stderr
    rel = _release(out)
    exe = out / SETUP
    assert rel["version"] == __version__ and rel["file"] == "downloads/morvi-windows.zip"
    assert rel["bytes"] == (out / "morvi-windows.zip").stat().st_size and rel["sha256"] == _sha(out / "morvi-windows.zip")
    assert rel["setup"] == {"file": f"downloads/{SETUP}", "bytes": exe.stat().st_size, "sha256": _sha(exe)}
    assert exe.read_text(encoding="ascii") == f"setup of {rel['commitFull']}"  # built from the same commit

    # The installer build fails: the run fails and every previous download stays as it was (no temporary files).
    before = _snapshot(out)
    failed = build(fail=True)
    assert failed.returncode != 0 and "installer build failed" in failed.stdout + failed.stderr
    assert _snapshot(out) == before

    # -NoInstaller: the ZIP only; release.js has no "setup" and the installer of the earlier run is gone.
    zip_only = build("-NoInstaller")
    assert zip_only.returncode == 0, zip_only.stdout + zip_only.stderr
    assert "setup" not in _release(out) and not list(out.glob("morvi-setup-*.exe"))
    assert (out / "morvi-windows.zip").is_file() and (out / "skills" / "index.json").is_file()


# --- the download card -------------------------------------------------------------------------------------------------
class _Quiet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml",
                      ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json", ".ico": "image/x-icon",
                      "": "application/octet-stream"}

    def log_message(self, *args) -> None:
        pass


@pytest.fixture()
def page():
    """A headless Edge page on a local server of homepage\\ (release.js comes from each test): page.base is the site's
    address, page.errors its script errors."""
    sync_api = pytest.importorskip("playwright.sync_api")
    if not EDGE.exists() and not shutil.which("msedge"):
        pytest.skip("no Microsoft Edge")
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(_Quiet, directory=str(HOME)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_api.sync_playwright() as p:
            browser = p.chromium.launch(channel="msedge", headless=True,
                                        args=["--disable-features=msImplicitSignin"])  # no Windows-account sign-in
            try:
                pg = browser.new_page(viewport={"width": 1440, "height": 900}, locale="ko-KR")
                pg.errors = []
                pg.on("pageerror", lambda e: pg.errors.append(str(e)))
                pg.base = f"http://127.0.0.1:{server.server_address[1]}/"
                yield pg
            finally:
                end_browser(browser)
    finally:
        server.shutdown()


ZIP_SHA, SETUP_SHA = "a" * 64, "b" * 64
RELEASE = {"name": "morvi", "codename": "AppPilot", "version": "9.9.9", "commit": "abc1234",
           "commitFull": "abc1234" + "0" * 33, "commitDate": "2026-11-12", "builtAt": "2026-11-12T10:00:00+09:00",
           "file": "downloads/morvi-windows.zip", "bytes": 4113795, "sha256": ZIP_SHA}


def _open(page, release: dict | None) -> None:
    body = f"window.MORVI_RELEASE = {json.dumps(release)};" if release else None
    page.route("**/downloads/release.js", lambda route: route.fulfill(status=200, body=body,
                                                                      content_type="text/javascript")
               if body else route.fulfill(status=404, body=""))
    page.goto(page.base + "index.html#download")
    page.wait_for_function("document.documentElement.dataset.dl")


def _card(page) -> dict:
    return page.evaluate("""() => {
        const q = (s) => document.querySelector(s);
        const shown = (el) => !!el && el.getClientRects().length > 0;
        return {
            mode: document.documentElement.dataset.dl,
            main: q('[data-dl-link]').getAttribute('href'), mainName: q('[data-dl-link]').getAttribute('download'),
            mainText: q('[data-dl-link]').innerText.replace(/\\s+/g, ' ').trim(),
            version: q('[data-rel="version"]').textContent,
            news: shown(q('aside.news')),
        };
    }""")


def test_the_card_offers_the_installer(page):
    _open(page, {**RELEASE, "setup": {"file": "downloads/morvi-setup-9.9.9.exe", "bytes": 51211415,
                                      "sha256": SETUP_SHA}})
    card = _card(page)
    assert card["mode"] == "setup" and card["main"] == "downloads/morvi-setup-9.9.9.exe?v=abc1234"
    assert card["mainName"] == "morvi-setup-9.9.9.exe" and card["mainText"] == "Windows용 다운로드 48.8 MB"
    assert card["version"] == "v9.9.9" and card["news"]  # the news is about the installer's version
    assert not page.errors


@pytest.mark.parametrize("release", [RELEASE, {**RELEASE, "setup": {"file": "downloads/x.exe", "bytes": 1,
                                                                      "sha256": SETUP_SHA}}])
def test_an_older_release_offers_the_zip(page, release):
    """release.js before 0.5.0 has no "setup" (or one the page cannot trust): the button downloads the ZIP, and the
    news about the installer stays hidden."""
    _open(page, release)
    card = _card(page)
    assert card["mode"] == "zip" and card["main"] == "downloads/morvi-windows.zip?v=abc1234"
    assert card["mainName"] == "morvi-windows.zip" and card["mainText"] == "Windows용 다운로드 3.9 MB"
    assert not card["news"]
    assert not page.errors


@pytest.mark.parametrize("release", [None, {**RELEASE, "closed": True}])
def test_closed_downloads_offer_no_file(page, release):
    """No release.js, or release.js marked closed by the Pages workflow: the button links to nothing."""
    _open(page, release)
    card = _card(page)
    assert card["mode"] == "closed" and card["main"] is None and card["mainName"] is None
    assert card["mainText"] == "곧 공개됩니다" and not card["news"]
    if release:
        assert card["version"] == "v9.9.9"
    assert not page.errors
