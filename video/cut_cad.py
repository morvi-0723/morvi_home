"""Cut the AutoCAD case clips for the video: work/cad/<lang>/cad_ask|cad_run|cad_end|cad_log.mp4 (1920x1080, 30 fps).

The ranges are in CUTS (seconds in the source recording). "speed" > 1 is fast-forward; timeline.json shows the badge.
Run: python video/cut_cad.py [ko|en]
"""
import os
import subprocess
import sys
from pathlib import Path

WORK = Path(os.environ.get("MORVI_VIDEO_WORK", Path.home() / "Videos" / "morvi_video"))
VIDEOS = Path.home() / "Videos"

CUTS = {
    "ko": {
        "src": VIDEOS / "morvi_cad.mp4",           # 3834x2082, morvi with AutoCAD docked, 13:48
        "frame": "crop=3701:2082:133:0",           # 16:9 without the left edge
        "blur": (2155, 105, 150, 38),              # the AutoCAD account name in the title bar
        "ask": (0, 9, 1),
        "run": (8, 786, 30),
        "end": (780, None, 5),
        "log": (400, 414, 1, "crop=1100:619:2734:120"),  # the activity log, enlarged
    },
    "en": {
        "src": WORK / "captures" / "en" / "cad_raw.mp4",  # 2560x1440, 12:48
        "frame": "null",
        "blur": (1350, 68, 112, 26),
        "ask": (57, 66, 1),                        # the request typed
        "run": (76, 701, 25),                      # Enter → the drawing is finished
        "end": (690, None, 10),                    # check, save, final message
        "log": (690, 704, 1, "crop=780:439:1785:420"),
    },
}


def cut(src, start, end, speed, vf, blur, out):
    args = ["ffmpeg", "-v", "error", "-y", "-ss", str(start)]
    if end is not None:
        args += ["-to", str(end)]
    x, y, w, h = blur
    chain = (f"[0:v]split[a][b];[b]crop={w}:{h}:{x}:{y},boxblur={min(8, h // 5)}:2[k];[a][k]overlay={x}:{y},"
             + (f"setpts=PTS/{speed}," if speed != 1 else "") + f"fps=30,{vf},scale=1920:1080:flags=lanczos[v]")
    args += ["-i", str(src), "-filter_complex", chain, "-map", "[v]", "-an", "-c:v", "libx264", "-crf", "17",
             "-preset", "medium", "-pix_fmt", "yuv420p", str(out)]
    subprocess.run(args, check=True)


def main(lang):
    c = CUTS[lang]
    out = WORK / "cad" / lang
    out.mkdir(parents=True, exist_ok=True)
    for name in ("ask", "run", "end"):
        start, end, speed = c[name]
        cut(c["src"], start, end, speed, c["frame"], c["blur"], out / f"cad_{name}.mp4")
    start, end, speed, vf = c["log"]
    cut(c["src"], start, end, speed, vf, c["blur"], out / "cad_log.mp4")
    print(lang, "done:", ", ".join(p.name for p in sorted(out.glob("*.mp4"))))


if __name__ == "__main__":
    for lang in sys.argv[1:] or ["ko"]:
        main(lang)
