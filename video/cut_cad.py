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
        "blur": [(2155, 105, 150, 38)],            # the AutoCAD account name in the title bar
        "clips": {
            "cad_ask": (0, 9, 1),
            "cad_run": (8, 786, 30),
            "cad_end": (780, None, 5),
            "cad_log": (400, 414, 1, "crop=1100:619:2734:120"),  # the activity log, enlarged
        },
    },
    "en": {
        # AutoCAD (tab 1) + Excel BOM (tab 2): morvi reads the BOM and lays out the office. 2560x1440, 11:15.
        "src": WORK / "scenario" / "run2" / "bom_raw.mp4",
        "frame": "null",
        "blur": [(1335, 80, 120, 22),              # AutoCAD account name
                 (1596, 80, 44, 38)],              # Excel account photo (0:34-0:44)
        "clips": {
            "bom_ask": (15, 29, 1),                # the request typed, Enter
            "bom_read": (29, 46, 1),               # Excel tab: the BOM is read
            "bom_run": (46, 530, 50),              # back to AutoCAD → furniture, dimensions, BOM table
            "bom_table": (452, 462, 1),            # the BOM table in the drawing
            "bom_final": (548, 560, 1),            # finished plan + morvi's summary
            "bom_log": (657, 666, 1, "crop=768:432:1792:690"),   # step log: typed commands, keys
            "bom_log2": (666, 675, 1, "crop=768:432:1792:950"),  # verification + result
        },
        # Docking AutoCAD, then Excel. Blur boxes as (x, y, w, h, from, to) in clip time: floating, then docked.
        # During the drags the windows shrink to small previews and the name is not readable.
        "extra": {
            "dock_bom": {"src": WORK / "scenario" / "run2" / "dock_bom.mp4", "range": (3.5, None, 1),
                         "blur": [(2000, 134, 122, 44, 0, 1.3), (1345, 72, 112, 32, 4.0, 99),
                                  (2294, 878, 58, 52, 0, 5.8), (1590, 72, 56, 48, 8.4, 99)]},
            # Teaching by demonstration (Excel + PowerPoint, 2560x1440): /learn-rec start → the user's demo →
            # stop → draft skill card → /skill on week 50 → result. Cut at 1x; timeline.json fits them ("fit").
            **{name: {"src": WORK / "scenario" / "teach" / "teach_raw.mp4", "range": (a, b, 1), "vf": vf,
                      "blur": [(1596, 76, 44, 38)]}                     # Excel/PowerPoint account photo
               for name, a, b, vf in [
                   ("teach_start", 3, 10, None),     # /learn-rec start, "Recording demonstration" banner
                   ("teach_demo", 12, 49, None),     # the user copies the Summary into the slide
                   ("teach_wait", 49, 77, None),     # /learn-rec stop, analysis
                   # The draft card's steps, enlarged. The inputs above (with a "(필수)" label bug) stay out.
                   ("teach_card", 77, 85, "crop=768:432:1796:520"),
                   ("teach_call", 138, 143, None),   # /skill Weekly sales report, Excel on week 50
                   ("teach_run", 701, 748, None),    # morvi runs the skill
                   ("teach_result", 748, 756, None),  # the slide with the week 50 figures
               ]},
        },
    },
}


def cut(src, start, end, speed, vf, blur, out):
    args = ["ffmpeg", "-v", "error", "-y", "-ss", str(start)]
    if end is not None:
        args += ["-to", str(end)]
    chain, last = "", "0:v"
    for j, (x, y, w, h, *when) in enumerate(blur):
        gate = f":enable='between(t,{when[0]},{when[1]})'" if when else ""
        chain += (f"[{last}]split[a{j}][b{j}];[b{j}]crop={w}:{h}:{x}:{y},boxblur={min(8, h // 5)}:2[k{j}];"
                  f"[a{j}][k{j}]overlay={x}:{y}{gate}[m{j}];")
        last = f"m{j}"
    chain += (f"[{last}]" + (f"setpts=PTS/{speed}," if speed != 1 else "")
              + f"fps=30,{vf},scale=1920:1080:flags=lanczos[v]")
    args += ["-i", str(src), "-filter_complex", chain, "-map", "[v]", "-an", "-c:v", "libx264", "-crf", "17",
             "-preset", "medium", "-pix_fmt", "yuv420p", str(out)]
    subprocess.run(args, check=True)


def main(lang):
    c = CUTS[lang]
    out = WORK / "cad" / lang
    out.mkdir(parents=True, exist_ok=True)
    for name, (start, end, speed, *vf) in c["clips"].items():
        cut(c["src"], start, end, speed, vf[0] if vf else c["frame"], c["blur"], out / f"{name}.mp4")
    for name, x in c.get("extra", {}).items():
        start, end, speed = x["range"]
        cut(x["src"], start, end, speed, x.get("vf") or c["frame"], x["blur"], out / f"{name}.mp4")
    print(lang, "done:", ", ".join(p.name for p in sorted(out.glob("*.mp4"))))


if __name__ == "__main__":
    for lang in sys.argv[1:] or ["ko"]:
        main(lang)
