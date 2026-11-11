"""Builds the homepage's skill downloads from the app ZIP that build-release.ps1 packs from a commit, so the skills,
their guide and the app always come from the same commit. build-release.ps1 runs it; it needs Python 3.11 or later
(standard library only) and imports apppilot.skills from the ZIP itself.

    python homepage\\scripts\\build_skills.py --app-zip <morvi-windows.zip> --out <new folder> --version 0.4.0
        --commit 9a8b079 --commit-full <40 hex digits> --commit-date 2026-11-12 [--built-at <ISO 8601 time>]

Writes into --out (made; it must not exist yet):
  skills/<name>.zip              each built-in skill, written by apppilot.skills.export_skill: the .zip that the 스킬
                                 page's "내보내기…" makes and its "가져오기" reads (<name>/SKILL.md and the skill's other
                                 files, e.g. references/). Each one is checked with inspect_import (the import
                                 preview): it must pass and keep its name.
  skills/<name>/SKILL.md         that .zip's SKILL.md, for the page's "SKILL.md 보기"
  skills/skill_template/SKILL.md the template that "새 스킬" starts from
  skills/index.json              what the page lists: the app's version and commit, and per skill its title, version,
                                 author, language, when it loads, estimated tokens (Skill.tokens(), as the 스킬 page
                                 shows them; listTokens: the part that lists its reference files), references and the
                                 .zip's path, size and SHA-256
  docs/skills-guide.html         docs/스킬안내.html of the ZIP. Links to a skill's SKILL.md open the homepage's viewer of
                                 that skill (index.html#skill-<name>; the template: #skills-template); links to other
                                 repository files (README.md, architecture.md, ...) keep their text only.
Paths in index.json are relative to index.html ("downloads/..."), like the "file" of release.js.

Only the built-in skills are published: APPDATA points at an empty folder while the skills are exported, so the
developer's own skills (%APPDATA%\\AppPilot\\skills) never mix in, and a skill that is not built in stops the build.
A commit without app skills (before 0.4.0) gets an index without skills, template and guide.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import sys
import time
import zipfile
from datetime import datetime
from pathlib import Path, PurePosixPath
from urllib.parse import unquote

SITE = "downloads"  # the site's path of the output folder (index.html links "downloads/...")
GUIDE = "docs/스킬안내.html"  # in the app ZIP
GUIDE_OUT = "docs/skills-guide.html"  # an ASCII name: static hosts and upload tools handle it everywhere
HOME = "../../index.html"  # the homepage, seen from GUIDE_OUT in the site's downloads/
TEMPLATE = "skill_template"
SKILL_FILE = "SKILL.md"
_NAME_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
_ANCHOR_RE = re.compile(r"<a\s([^>]*?)\bhref=\"([^\"]*)\"([^>]*)>(.*?)</a>", re.DOTALL)
_SKILL_LINK_RE = re.compile(r"\.\./apppilot/skills/([a-z0-9_-]+)/SKILL\.md")
_LINK_RE = re.compile(r"\b(?:href|src)=\"([^\"]*)\"")
_SCHEME_RE = re.compile(r"^[a-z][a-z0-9+.-]*:", re.IGNORECASE)


def fail(message: str) -> None:
    raise SystemExit(f"build_skills: {message}")


def extract(app_zip: Path, dest: Path) -> None:
    """Unpack apppilot/ and the guide from the app ZIP into `dest` with the entries' times, so that two builds of the
    same commit export byte-identical skill .zips (export_skill stores the files' times)."""
    with zipfile.ZipFile(app_zip) as archive:
        for info in archive.infolist():
            name = info.filename
            if info.is_dir() or not (name.startswith("apppilot/") or name == GUIDE):
                continue
            parts = PurePosixPath(name).parts
            if any(p in (".", "..") or ":" in p or "\\" in p for p in parts):
                fail(f"unsafe path in the app ZIP: {name!r}")
            target = dest.joinpath(*parts)
            target.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(info) as src, open(target, "wb") as out:
                shutil.copyfileobj(src, out)
            stamp = time.mktime(info.date_time + (0, 0, -1))
            os.utime(target, (stamp, stamp))


def import_skills(src: Path, appdata: Path):
    """apppilot.skills of the unpacked ZIP, with an empty user skills folder; None if the commit has no app skills."""
    if not (src / "apppilot" / "skills" / "__init__.py").is_file():
        return None
    appdata.mkdir(parents=True, exist_ok=True)
    os.environ["APPDATA"] = str(appdata)  # user_dir(): %APPDATA%\AppPilot\skills, here empty
    sys.path.insert(0, str(src))
    import apppilot.skills as skills  # noqa: PLC0415 (from the ZIP, not from this checkout)

    if Path(skills.__file__).resolve().parents[2] != src.resolve():
        fail(f"apppilot was imported from {skills.__file__}, not from the app ZIP")
    if not hasattr(skills, "export_skill"):
        return None
    return skills


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def original_processes(skill, front: dict) -> list[str]:
    """The skill's programs as its SKILL.md spells them ("EXCEL.EXE", "KakaoTalk.exe"); skills keeps them lower case."""
    raw = (front.get("metadata") or {}).get("morvi-processes")
    spelled = {}
    if isinstance(raw, str):
        for item in raw.split(","):
            base = re.split(r"[\\/]", item.strip())[-1]
            if base:
                spelled.setdefault(base.lower(), base)
    return [spelled.get(p, p) for p in skill.processes]


def export(skills, out: Path) -> list[dict]:
    """Every built-in skill as skills/<name>.zip (export_skill) and skills/<name>/SKILL.md; their index entries."""
    lib = skills.library()
    if lib.invalid:
        fail("built-in skills that cannot be used: " + ", ".join(f"{i.name} ({i.error})" for i in lib.invalid))
    others = [s.name for s in lib.skills if s.source != "builtin"]
    if others:
        fail("skills that are not built in would be published: " + ", ".join(others))
    folder = out / "skills"
    folder.mkdir(parents=True)
    entries = []
    for skill in lib.skills:
        name = skill.name
        if not _NAME_RE.match(name):
            fail(f"unexpected skill name {name!r}")
        dest = folder / f"{name}.zip"
        skills.export_skill(name, dest)
        with zipfile.ZipFile(dest) as archive:
            members = archive.namelist()
            if not members or any(not m.startswith(f"{name}/") for m in members):
                fail(f"{dest.name}: every member must be in the folder {name}/")
            text = archive.read(f"{name}/{SKILL_FILE}")
        preview = skills.inspect_import(dest)  # what the 스킬 page's 가져오기 shows before it installs
        if not preview["valid"] or preview["name"] != name:
            fail(f"{dest.name} does not import as {name}: {preview['error'] or preview['name']}")
        if preview["warnings"]:
            print(f"build_skills: {dest.name}: " + "; ".join(preview["warnings"]))
        (folder / name).mkdir()
        (folder / name / SKILL_FILE).write_bytes(text)  # the bytes of the .zip's SKILL.md
        front, _body = skills.split_file(text.decode("utf-8"))
        entries.append({
            "name": name,
            "title": skill.title or name,
            "description": skill.description,
            "version": skill.version,
            "author": skill.author,
            "language": skill.language,
            "license": skill.license,
            "processes": original_processes(skill, front),
            "sites": list(skill.sites),
            "titles": list(skill.titles),
            "keywords": list(skill.keywords),
            "priority": skill.priority,
            "tokens": skill.tokens(),
            "listTokens": skill.references_tokens() if hasattr(skill, "references_tokens") else 0,  # before 0.4.2: no list
            "lineTokens": skill.line_tokens(),
            "clipped": skill.clipped,
            "references": list(skill.references),
            "file": f"{SITE}/skills/{name}.zip",
            "bytes": dest.stat().st_size,
            "sha256": sha256(dest),
            "skillMd": f"{SITE}/skills/{name}/{SKILL_FILE}",
        })
    return entries


def copy_template(src: Path, out: Path) -> str | None:
    template = src / "apppilot" / "skills" / TEMPLATE / SKILL_FILE
    if not template.is_file():
        return None
    target = out / "skills" / TEMPLATE / SKILL_FILE
    target.parent.mkdir(parents=True)
    shutil.copyfile(template, target)
    return f"{SITE}/skills/{TEMPLATE}/{SKILL_FILE}"


def rewrite_guide(text: str, out: Path) -> str:
    """The guide's links for the site: a skill's SKILL.md -> the homepage's viewer of that skill (index.html#skill-<name>,
    the template: #skills-template), as a raw .md may be downloaded instead of shown; another relative link -> its text
    only (the site does not carry the repository's other files); "#..." and web links stay."""
    def fix(m: re.Match) -> str:
        href, inner = m.group(2), m.group(4)
        if not href or href.startswith("#") or _SCHEME_RE.match(href):
            return m.group(0)
        path = unquote(href.split("#", 1)[0])
        skill = _SKILL_LINK_RE.fullmatch(path)
        if skill and (out / "skills" / skill.group(1) / SKILL_FILE).is_file():
            target = "skills-template" if skill.group(1) == TEMPLATE else f"skill-{skill.group(1)}"
            return f'<a {m.group(1)}href="{HOME}#{target}"{m.group(3)}>{inner}</a>'
        return inner

    return _ANCHOR_RE.sub(fix, text)


def check_links(page: Path) -> None:
    """Every relative link and source of `page` must be a file of the site (or the homepage)."""
    for href in _LINK_RE.findall(page.read_text(encoding="utf-8")):
        if not href or href.startswith("#") or _SCHEME_RE.match(href) or href.split("#", 1)[0] == HOME:
            continue
        if not (page.parent / unquote(href.split("#", 1)[0])).is_file():
            fail(f"{page.name} links to {href}, which the site does not have")


def copy_guide(src: Path, out: Path) -> str | None:
    guide = src.joinpath(*GUIDE.split("/"))
    if not guide.is_file():
        return None
    target = out.joinpath(*GUIDE_OUT.split("/"))
    target.parent.mkdir(parents=True)
    text = guide.read_bytes().decode("utf-8")
    with open(target, "w", encoding="utf-8", newline="") as f:
        f.write(rewrite_guide(text, out))
    check_links(target)
    return f"{SITE}/{GUIDE_OUT}"


def build(app_zip: Path, out: Path, release: dict) -> dict:
    """The skill downloads of `app_zip` in `out` (see the module docstring); returns the index."""
    if out.exists():
        fail(f"{out} exists already")
    work = out / ".work"
    src = work / "src"
    try:
        extract(app_zip, src)
        version_file = src / "apppilot" / "VERSION"
        if version_file.is_file() and version_file.read_text(encoding="utf-8").strip() != release["version"]:
            fail(f"the app ZIP is not version {release['version']}")
        skills = import_skills(src, work / "appdata")
        entries = export(skills, out) if skills is not None else []
        template = copy_template(src, out) if skills is not None else None
        guide = copy_guide(src, out) if skills is not None else None  # after the SKILL.md copies it links to
        index = {"name": "morvi", **release, "guide": guide, "template": template,
                 "warnTokens": getattr(skills, "WARN_SKILL_TOKENS", None),
                 "readsReferences": bool(getattr(skills, "READS_REFERENCES", False)), "skills": entries}
    finally:
        shutil.rmtree(work, ignore_errors=True)
    (out / "skills").mkdir(parents=True, exist_ok=True)
    (out / "skills" / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n",
                                               encoding="utf-8")
    return index


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Build the homepage's skill downloads from the app ZIP.")
    ap.add_argument("--app-zip", required=True, type=Path, help="the app ZIP of the commit (git archive)")
    ap.add_argument("--out", required=True, type=Path, help="a new folder for skills/ and docs/")
    ap.add_argument("--version", required=True)
    ap.add_argument("--commit", required=True)
    ap.add_argument("--commit-full", required=True)
    ap.add_argument("--commit-date", required=True)
    ap.add_argument("--built-at", default="")
    args = ap.parse_args(argv)
    if sys.version_info < (3, 11):
        fail("Python 3.11 or later is needed")
    built_at = args.built_at or datetime.now().astimezone().isoformat(timespec="seconds")
    release = {"version": args.version, "commit": args.commit, "commitFull": args.commit_full,
               "commitDate": args.commit_date, "builtAt": built_at}
    index = build(args.app_zip, args.out, release)
    tokens = [s["tokens"] for s in index["skills"]]
    span = f", ~{min(tokens)}-{max(tokens)} tokens each" if tokens else ""
    print(f"build_skills: {len(index['skills'])} skill(s){span}; guide: {index['guide'] or 'none'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
