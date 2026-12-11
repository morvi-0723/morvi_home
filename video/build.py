"""Build the morvi intro video (Korean and English) from timeline.json, narration.json, the narration WAVs and the
overlays. Each scene is encoded on its own, then the scenes are joined with cross-fades and the narration is laid
on top. Output: work/out/morvi-intro-<lang>.mp4 and .srt

Run order: python video/tts.py; python video/render_overlays.py; python video/build.py [ko|en]
"""
import json
import os
import subprocess
import sys
import wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
WORK = Path(os.environ.get("MORVI_VIDEO_WORK", Path.home() / "Videos" / "morvi_video"))
W, H = 1920, 1080
BG = "0x0D1814"
SPEEDS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50]  # badges made by render_overlays.py


def run(cmd):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, cmd)], check=True)


def seconds(path):
    with wave.open(str(path)) as w:
        return w.getnframes() / w.getframerate()


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout
    return float(out)


def trim_voice(lang, data):
    """Cut the silence before and after each sentence; return {name: seconds}."""
    src, dst = WORK / "tts" / lang, WORK / "build" / lang / "voice"
    dst.mkdir(parents=True, exist_ok=True)
    cut = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,"
           "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse")
    out = {}
    for scene in data["scenes"]:
        for i, _ in enumerate(scene.get(lang, [])):
            name = f"{scene['id']}_{i}"
            run(["-i", src / f"{name}.wav", "-af", cut, "-ar", 48000, "-ac", 1, dst / f"{name}.wav"])
            out[name] = seconds(dst / f"{name}.wav")
    return out


def source(path, lang):
    """captures/{cap} is captures/en/ for English when that capture exists, else captures/."""
    p = path.replace("{lang}", lang)
    if "{cap}" in p:
        en = WORK / p.replace("{cap}", "en/")
        p = str(en) if lang == "en" and en.exists() else p.replace("{cap}", "")
    return WORK / p


def privacy(i, shot, lang, cfg):
    """Blur the personal bits (e.g. the account photo in Excel's title bar) of morvi captures, before any zoom."""
    path = shot.get("image") or shot.get("video")
    rects = shot.get("blur") or (cfg.get("blur", {}).get(lang, []) if path.startswith("captures/") else [])
    head, last = "", "{IDX}:v"
    for j, (x, y, w, h) in enumerate(rects):
        head += (f"[{last}]split[p{i}{j}a][p{i}{j}b];[p{i}{j}b]crop={w}:{h}:{x}:{y},boxblur=6:2[p{i}{j}k];"
                 f"[p{i}{j}a][p{i}{j}k]overlay={x}:{y}[p{i}{j}]")
        head += ";"
        last = f"p{i}{j}"
    return head, f"[{last}]"


def shot_filter(i, shot, dur, fps, lang, inputs, cfg):
    """Add the input for one shot and return its filter chain producing [s<i>]."""
    head, pad = privacy(i, shot, lang, cfg)
    if "image" in shot:
        inputs += ["-loop", 1, "-framerate", fps, "-t", f"{dur:.3f}", "-i", source(shot["image"], lang)]
        z0, z1 = shot.get("zoom", [1.0, 1.0])
        n = max(1, round(dur * fps))
        # Upscale first so the slow zoom does not wobble.
        fx, fy = shot.get("focus", [0.5, 0.5])
        # Zoom toward the focus point; keep the view inside the picture.
        x = f"max(0,min(iw-iw/zoom,{fx}*iw-iw/zoom/2))"
        y = f"max(0,min(ih-ih/zoom,{fy}*ih-ih/zoom/2))"
        return head + (f"{pad}scale={W * 2}:{H * 2}:force_original_aspect_ratio=decrease,"
                f"pad={W * 2}:{H * 2}:(ow-iw)/2:(oh-ih)/2:color={BG},setsar=1,"
                f"zoompan=z='{z0}+({z1}-{z0})*on/{n}':x='{x}':y='{y}':d=1:s={W}x{H}:fps={fps},"
                f"trim=duration={dur:.3f},setpts=PTS-STARTPTS[s{i}]")
    src = source(shot["video"], lang)
    start = shot.get("in", 0)
    if shot.get("fit"):
        # Play [in, out] in the shot's time, at the nearest speed that has a badge, so the badge tells the truth.
        length = shot.get("out", probe(src)) - start
        speed = min(SPEEDS, key=lambda v: abs(v - length / dur))
        shot["_speed"] = speed
    else:
        speed = shot.get("speed", 1)
        shot["_speed"] = speed
    inputs += ["-ss", start, "-i", src]
    return head + (f"{pad}setpts=(PTS-STARTPTS)/{speed},fps={fps},"
            f"scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:color={BG},setsar=1,"
            f"tpad=stop_mode=clone:stop_duration={dur:.3f},trim=duration={dur:.3f},setpts=PTS-STARTPTS[s{i}]")


def build_scene(lang, scene, cfg, lines, dur, out):
    fps, xf = cfg["fps"], 0.4
    # A shot value can differ by language: {"ko": ..., "en": ...}; so can the whole shot list.
    shots = scene["shots"][lang] if isinstance(scene["shots"], dict) else scene["shots"]
    shots = [{k: (v[lang] if isinstance(v, dict) else v) for k, v in s.items()} for s in shots]
    # Shots inside a scene share its length by weight and cross-fade into each other.
    weights = [s.get("weight", 1) for s in shots]
    room = dur + xf * (len(shots) - 1)
    lengths = [room * w / sum(weights) for w in weights]
    starts = [sum(lengths[:i]) - xf * i for i in range(len(shots))]
    inputs, chains = [], []
    for i, shot in enumerate(shots):
        before = len(inputs)
        chain = shot_filter(i, shot, lengths[i], fps, lang, inputs, cfg)
        idx = sum(1 for a in inputs[:before] if a == "-i")
        chains.append(chain.replace("{IDX}", str(idx)))
    last = "s0"
    for i in range(1, len(shots)):
        chains.append(f"[{last}][s{i}]xfade=transition=fade:duration={xf}:offset={starts[i]:.3f}[x{i}]")
        last = f"x{i}"
    ov = WORK / "overlays" / lang
    layers = []  # (png, start, end)
    for o in scene.get("overlays", []):
        layers.append((ov / f"{o['png']}.png", o["from"], dur + o["to"] if o["to"] < 0 else o["to"]))
    if scene.get("tag"):
        layers.append((ov / f"tag_{scene['tag']}.png", 0.25, dur - 0.2))
    ff = scene.get("ff")
    ff = ff.get(lang) if isinstance(ff, dict) else ff
    if ff:
        layers.append((ov / f"ff_{ff}.png", 0.35, dur - 0.2))
    for i, shot in enumerate(shots):
        if shot.get("_speed", 1) in SPEEDS:
            layers.append((ov / f"ff_{shot['_speed']}.png", starts[i] + 0.3, min(dur - 0.2, starts[i] + lengths[i] - 0.2)))
    for i, (name, start, length) in enumerate(lines):
        nxt = lines[i + 1][1] if i + 1 < len(lines) else dur
        layers.append((ov / f"sub_{name}.png", max(0.05, start - 0.12), min(dur - 0.05, max(start + length + 0.25, nxt - 0.08))))
    for j, (png, a, b) in enumerate(layers):
        idx = sum(1 for x in inputs if x == "-i")
        inputs += ["-loop", 1, "-framerate", fps, "-t", f"{dur:.3f}", "-i", png]
        f = min(0.25, (b - a) / 3)
        chains.append(f"[{idx}:v]format=rgba,fade=in:st={a:.3f}:d={f:.3f}:alpha=1,fade=out:st={b - f:.3f}:d={f:.3f}:alpha=1[o{j}]")
        chains.append(f"[{last}][o{j}]overlay=0:0:enable='between(t,{a:.3f},{b:.3f})'[l{j}]")
        last = f"l{j}"
    chains.append(f"[{last}]format=yuv420p[v]")
    run([*inputs, "-filter_complex", ";".join(chains), "-map", "[v]", "-t", f"{dur:.3f}", "-r", fps,
         "-c:v", "libx264", "-crf", 17, "-preset", "medium", "-pix_fmt", "yuv420p", out])


def srt_time(t):
    ms = round(t * 1000)
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def build(lang):
    data = json.loads((HERE / "narration.json").read_text(encoding="utf-8"))
    cfg = json.loads((HERE / "timeline.json").read_text(encoding="utf-8"))
    text = {s["id"]: s.get(lang, []) for s in data["scenes"]}
    voice = trim_voice(lang, data)
    folder = WORK / "build" / lang
    out_dir = WORK / "out"
    out_dir.mkdir(parents=True, exist_ok=True)

    plan, t0 = [], 0.0
    # A scene can be limited to some languages: "langs": ["en"].
    scenes = [s for s in cfg["scenes"] if lang in s.get("langs", [lang])]
    for k, scene in enumerate(scenes):
        lead = scene.get("lead", cfg["lead"])
        tail = scene.get("tail", cfg["tail"])
        lines, t = [], lead
        for i, _ in enumerate(text[scene["id"]]):
            name = f"{scene['id']}_{i}"
            lines.append((name, t, voice[name]))
            t += voice[name] + cfg["gap"]
        low = scene["min"][lang] if isinstance(scene["min"], dict) else scene["min"]
        dur = max(low, t - cfg["gap"] + tail)
        plan.append((scene, lines, dur, t0))
        t0 += dur - cfg["xfade"]
    total = t0 + cfg["xfade"]
    print(lang, "length", round(total, 1), "s:", ", ".join(f"{s['id']} {d:.1f}" for s, _, d, _ in plan))

    clips = []
    for k, (scene, lines, dur, _) in enumerate(plan):
        clip = folder / f"{k:02}_{scene['id']}.mp4"
        build_scene(lang, scene, cfg, lines, dur, clip)
        clips.append((clip, dur))

    # Join the scenes with cross-fades.
    inputs, chains, last, offset = [], [], "0:v", 0.0
    for clip, _ in clips:
        inputs += ["-i", clip]
    for k in range(1, len(clips)):
        offset += clips[k - 1][1] - cfg["xfade"]
        chains.append(f"[{last}][{k}:v]xfade=transition=fade:duration={cfg['xfade']}:offset={offset:.3f}[j{k}]")
        last = f"j{k}"
    # Narration: every sentence at its place on the whole timeline.
    n = len(clips)
    voices, srt = [], []
    for scene, lines, dur, start in plan:
        for name, at, length in lines:
            inputs += ["-i", folder / "voice" / f"{name}.wav"]
            ms = round((start + at) * 1000)
            chains.append(f"[{n + len(voices)}:a]adelay={ms}:all=1[a{len(voices)}]")
            voices.append(f"[a{len(voices)}]")
            sub = next(l["sub"] for i, l in enumerate(text[scene["id"]]) if f"{scene['id']}_{i}" == name)
            srt.append((start + at, start + at + length + 0.25, sub))
    chains.append(f"{''.join(voices)}amix=inputs={len(voices)}:normalize=0:dropout_transition=0,"
                  f"apad,atrim=0:{total:.3f},loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000[a]")
    out = out_dir / f"morvi-intro-{lang}.mp4"
    run([*inputs, "-filter_complex", ";".join(chains), "-map", f"[{last}]", "-map", "[a]", "-t", f"{total:.3f}",
         "-c:v", "libx264", "-crf", 18, "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
         "-c:a", "aac", "-b:a", "192k", out])
    (out_dir / f"morvi-intro-{lang}.srt").write_text(
        "".join(f"{i + 1}\n{srt_time(a)} --> {srt_time(b)}\n{s}\n\n" for i, (a, b, s) in enumerate(srt)), encoding="utf-8")
    print(out, round(probe(out), 2), "s")


if __name__ == "__main__":
    for lang in sys.argv[1:] or ["ko", "en"]:
        build(lang)
