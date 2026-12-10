r"""The homepage tests run with the morvi app repository's Python and code: its apppilot package (the skills and the
version) and its tests.helpers. The app repository is MORVI_APP_REPO, else the folder pc_app_control next to this one.

    D:\dev\pc_app_control\.venv\Scripts\python -m pytest tests -q -p no:cacheprovider
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

APP = Path(os.environ.get("MORVI_APP_REPO") or Path(__file__).resolve().parents[2] / "pc_app_control").resolve()
if not (APP / "apppilot").is_dir():
    raise RuntimeError(f"No morvi app repository at {APP}. Set MORVI_APP_REPO.")
sys.path.insert(0, str(APP))
