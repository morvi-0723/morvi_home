"""scripts/build_skills.py: the homepage publishes each built-in skill as the .zip that the 스킬 page imports,
never the PC's own skills, with an index for the page and the skills guide's links made to work on the site."""
from __future__ import annotations

import json
import os
import subprocess
import sys
import zipfile
from pathlib import Path

from apppilot import __version__, skills

from conftest import APP as ROOT  # the morvi app repository

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "build_skills.py"
GUIDE = "docs/스킬안내.html"


def _app_zip(tmp_path: Path) -> Path:
    """What build-release.ps1 packs for the script to read: apppilot/ and the guide of this checkout."""
    path = tmp_path / "morvi-windows.zip"
    with zipfile.ZipFile(path, "w") as archive:
        for file in sorted((ROOT / "apppilot").rglob("*")):
            if file.is_file() and "__pycache__" not in file.parts:
                archive.write(file, file.relative_to(ROOT).as_posix())
        archive.write(ROOT / GUIDE, GUIDE)
    return path


def test_build_publishes_the_builtin_skills_as_importable_zips(tmp_path):
    # The PC's own skills: one of a new name and one in place of the built-in excel skill. Neither is published.
    mine = tmp_path / "appdata" / "AppPilot" / "skills"
    for name in ("mine", "excel"):
        (mine / name).mkdir(parents=True)
        (mine / name / "SKILL.md").write_text(
            f"---\nname: {name}\ndescription: A private skill of this PC, never published.\nmetadata:\n"
            f'  morvi-processes: "{name}.exe"\n---\n- private\n', encoding="utf-8")
    out = tmp_path / "out"
    result = subprocess.run(
        [sys.executable, str(SCRIPT), "--app-zip", str(_app_zip(tmp_path)), "--out", str(out), "--version", __version__,
         "--commit", "abc1234", "--commit-full", "abc1234" + "0" * 33, "--commit-date", "2026-11-12",
         "--built-at", "2026-11-12T06:00:00+09:00"],
        env={**os.environ, "APPDATA": str(tmp_path / "appdata")}, capture_output=True, text=True, timeout=120)
    assert result.returncode == 0, result.stderr

    index = json.loads((out / "skills" / "index.json").read_text(encoding="utf-8"))
    builtin = skills.library(None).skills
    assert (index["version"], index["commit"]) == (__version__, "abc1234")
    assert [s["name"] for s in index["skills"]] == [s.name for s in builtin]
    assert index["template"] == "downloads/skills/skill_template/SKILL.md"
    assert (out / "skills" / "skill_template" / "SKILL.md").read_bytes() == \
        (skills.TEMPLATE_DIR / "SKILL.md").read_bytes()
    for entry, skill in zip(index["skills"], builtin):
        name = skill.name
        package = out / "skills" / f"{name}.zip"
        assert entry["file"] == f"downloads/skills/{name}.zip" and entry["bytes"] == package.stat().st_size
        preview = skills.inspect_import(package)  # what the 스킬 page's 가져오기 shows: it passes, as this skill
        assert preview["valid"] and preview["name"] == name and not preview["warnings"]
        assert entry["tokens"] == preview["tokens"] == skill.tokens()
        assert entry["listTokens"] == preview["references_tokens"] == skill.references_tokens()  # not a size warning
        with zipfile.ZipFile(package) as archive:
            assert all(m.startswith(f"{name}/") for m in archive.namelist())
            text = archive.read(f"{name}/SKILL.md")
        assert text == Path(skill.path).read_bytes() == (out / "skills" / name / "SKILL.md").read_bytes()

    guide = (out / "docs" / "skills-guide.html").read_text(encoding="utf-8")
    assert index["guide"] == "downloads/docs/skills-guide.html"
    # a skill's SKILL.md opens the homepage's viewer (a raw .md may be downloaded); repository files lose the link
    assert 'href="../../index.html#skill-excel"' in guide and 'href="../../index.html#skills-template"' in guide
    assert "../apppilot/" not in guide and 'href="../README.md"' not in guide and 'href="architecture.md"' not in guide
    assert 'href="https://agentskills.io/specification"' in guide
