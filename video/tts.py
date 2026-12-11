"""Synthesize the narration with Azure Speech in the Foundry resource aif-koce-001 (Entra ID sign-in, no key).

One WAV per sentence: work/tts/<lang>/<scene>_<n>.wav, and work/tts/<lang>/durations.json (seconds).
Run: python video/tts.py [ko] [en]   (needs `az login`; the work folder is MORVI_VIDEO_WORK or C:/Users/<you>/Videos/morvi_video)
"""
import json
import os
import subprocess
import sys
import urllib.request
import wave
from pathlib import Path
from xml.sax.saxutils import escape

HERE = Path(__file__).resolve().parent
WORK = Path(os.environ.get("MORVI_VIDEO_WORK", Path.home() / "Videos" / "morvi_video"))
SUB = "09ac54df-e4d8-490b-adba-3d44730a58a3"
RG, ACCOUNT, REGION = "rg-koce-001", "aif-koce-001", "koreacentral"
LOCALE = {"ko": "ko-KR", "en": "en-US"}


def az(*args):
    return subprocess.run(["az", *args, "-o", "tsv"], capture_output=True, text=True, check=True, shell=True).stdout.strip()


def auth():
    token = az("account", "get-access-token", "--subscription", SUB, "--resource",
               "https://cognitiveservices.azure.com", "--query", "accessToken")
    rid = az("cognitiveservices", "account", "show", "--subscription", SUB, "-g", RG, "-n", ACCOUNT, "--query", "id")
    return f"Bearer aad#{rid}#{token}"


def synth(header, voice, lang, text, out):
    ssml = (f"<speak version='1.0' xml:lang='{LOCALE[lang]}' xmlns='http://www.w3.org/2001/10/synthesis'>"
            f"<voice name='{voice}'>{escape(text)}</voice></speak>")
    req = urllib.request.Request(
        f"https://{REGION}.tts.speech.microsoft.com/cognitiveservices/v1", data=ssml.encode("utf-8"), method="POST",
        headers={"Authorization": header, "Content-Type": "application/ssml+xml; charset=utf-8",
                 "X-Microsoft-OutputFormat": "riff-48khz-16bit-mono-pcm", "User-Agent": "morvi-video"})
    with urllib.request.urlopen(req, timeout=120) as r:
        out.write_bytes(r.read())
    with wave.open(str(out)) as w:
        return w.getnframes() / w.getframerate()


def main():
    data = json.loads((HERE / "narration.json").read_text(encoding="utf-8"))
    header = auth()
    for lang in sys.argv[1:] or ("ko", "en"):
        folder = WORK / "tts" / lang
        folder.mkdir(parents=True, exist_ok=True)
        durations = {}
        for scene in data["scenes"]:
            for i, line in enumerate(scene.get(lang, [])):
                name = f"{scene['id']}_{i}"
                durations[name] = round(synth(header, data["voices"][lang], lang, line.get("say", line["sub"]),
                                              folder / f"{name}.wav"), 3)
                print(lang, name, durations[name])
        (folder / "durations.json").write_text(json.dumps(durations, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
