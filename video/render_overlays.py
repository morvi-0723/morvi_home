"""Render the video overlays (cards, subtitles, tags, request bubble, speed badge, safety card) to 1920x1080 PNGs.

Serves the homepage folder on a local port so the fonts load. Output: work/overlays/<lang>/*.png
Run: python video/render_overlays.py
"""
import base64
import functools
import http.server
import json
import os
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
WORK = Path(os.environ.get("MORVI_VIDEO_WORK", Path.home() / "Videos" / "morvi_video"))

TEXT = {
    "ko": {
        "title": "내 방식으로 일하는 Windows AI",
        "close": "쓰던 앱은 그대로, 할 일은 한 문장으로",
        "meta": "Windows 11 · <b>morvi-0723.github.io/morvi_home</b>",
        "tags": {"dock": "앱 놓기", "task": "한 문장 지시", "cad": "실제 사례 · AutoCAD 2027",
                 "bom": "실제 사례 · Excel 가구 목록 → AutoCAD",
                 "teach": "가르치기 · 시연 녹화", "repeat": "가르친 일 다시 시키기", "learn": "앱 학습"},
        "ask_label": "요청",
        "ask": ("Excel 탭의 가구 목록을 보고 AutoCAD에 사무실을 배치해 줘. "
                "크기와 수량을 정확히 맞추고, 지정된 구역과 도면층에 배치해 줘. "
                "각 가구에 태그를 붙이고, 가구의 실제 가로·세로와 전체·실별 치수도 넣어 줘. "
                "도면 안에 가구 목록표도 만들어 줘."),
        "ff": "{}배속",
        "apps_title": "AutoCAD는 <em>한 예</em>입니다.",
        "apps_text": "여러 앱을 오가는 반복 업무",
        "apps": [("excel", "ERP", "Excel 주문서를 보고 ERP에 주문 입력"),
                 ("excel", "powerpoint", "월간 실적표로 보고 슬라이드 작성"),
                 ("outlook", "CRM", "고객 메일 내용을 CRM에 기록"),
                 ("pdf", "excel", "PDF 청구서 금액을 Excel에 정리")],
        "teach_label": "가장 중요한 기능",
        "teach_title": "하던 일을 <em>가르치세요.</em>",
        "teach": [("한 번 보여 줍니다", "녹화를 켜고 평소처럼 작업합니다."),
                  ("morvi가 배웁니다", "단계를 정리해 작업 스킬로 만듭니다."),
                  ("한 문장으로 맡깁니다", "다음부터는 스킬 이름만 부릅니다.")],
        "safe_title": "보내기 전에는<br><em>먼저 묻습니다.</em>",
        "safe_text": "메일, 메시지, 삭제처럼 되돌릴 수 없는 일은 사용자가 허용해야 진행합니다.",
        "page": "",
    },
    "en": {
        "title": "The Windows AI that works your way",
        "close": "Keep your apps. Say the task in one sentence.",
        "meta": "Windows 11 · <b>morvi-0723.github.io/morvi_home</b>",
        "tags": {"dock": "Dock an app", "task": "One-sentence request", "cad": "Case study · AutoCAD 2027",
                 "bom": "Case study · Excel BOM → AutoCAD",
                 "teach": "Teach · demo recording", "repeat": "Run what you taught", "learn": "App learning"},
        "ask_label": "Request",
        "ask": ("Read the furniture BOM in the Excel tab and lay out the office in AutoCAD. Use the exact sizes and "
                "quantities, place each item in its zone, put furniture on the layer listed, label each item with its "
                "tag, add dimensions showing the real size of every item and the overall room dimensions, and add a "
                "BOM table to the drawing."),
        "ff": "{}× speed",
        "apps_title": "AutoCAD is <em>one example.</em>",
        "apps_text": "Repetitive work that moves between apps",
        "apps": [("excel", "ERP", "Enter orders from an Excel sheet into the ERP"),
                 ("excel", "powerpoint", "Turn monthly figures into report slides"),
                 ("outlook", "CRM", "Log customer emails in the CRM"),
                 ("pdf", "excel", "Copy invoice totals from PDFs into Excel")],
        "teach_label": "The most important part",
        "teach_title": "Teach it <em>the work you do.</em>",
        "teach": [("Show it once", "Turn on recording and work as usual."),
                  ("morvi learns it", "The steps become a reusable skill."),
                  ("Hand it over", "Next time, just call the skill.")],
        "safe_title": "It asks<br><em>before it sends.</em>",
        "safe_text": "Email, messages, deleting: anything you cannot undo waits for your OK.",
        "page": "en/",
    },
}


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    handler = functools.partial(Quiet, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}/"


def main():
    data = json.loads((HERE / "narration.json").read_text(encoding="utf-8"))
    srv, base = serve()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel="msedge")
            for lang, t in TEXT.items():
                out = WORK / "overlays" / lang
                out.mkdir(parents=True, exist_ok=True)
                # The confirm card exactly as the homepage draws it.
                site = browser.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=2,
                                        locale="ko-KR" if lang == "ko" else "en-US")
                site.goto(base + t["page"] + "#safety")
                site.wait_for_timeout(800)
                site.evaluate("document.querySelectorAll('#safety .rv').forEach(e => e.classList.add('in','is-in'))")
                site.wait_for_timeout(900)
                site.locator("#safety .confirm").screenshot(path=str(out / "confirm.png"), omit_background=True)
                site.close()

                page = browser.new_page(viewport={"width": 1920, "height": 1080})
                page.goto(base + "video/overlay.html")

                def shot(name, spec, opaque=False):
                    page.evaluate("s => window.render(s)", {**spec, "lang": lang})
                    page.screenshot(path=str(out / f"{name}.png"), omit_background=not opaque)

                shot("title", {"type": "card", "text": t["title"]}, opaque=True)
                shot("close", {"type": "card", "text": t["close"], "meta": t["meta"]}, opaque=True)
                for key, text in t["tags"].items():
                    shot(f"tag_{key}", {"type": "tag", "text": text})
                shot("ask", {"type": "ask", "label": t["ask_label"], "text": t["ask"]})
                for n in [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50]:  # build.SPEEDS
                    shot(f"ff_{n}", {"type": "ff", "text": t["ff"].format(n)})
                shot("dim", {"type": "dim"})
                # The other-workflows card, once per number of rows shown, so the rows can appear one by one.
                for n in range(len(t["apps"]) + 1):
                    shot(f"apps_{n}", {"type": "apps", "title": t["apps_title"], "text": t["apps_text"],
                                       "rows": t["apps"], "n": n}, opaque=True)
                for n in range(len(t["teach"]) + 1):
                    shot(f"teach_{n}", {"type": "teach", "label": t["teach_label"], "title": t["teach_title"],
                                        "steps": t["teach"], "n": n}, opaque=True)
                shot("safety", {"type": "safe", "title": t["safe_title"], "text": t["safe_text"],
                                "img": "data:image/png;base64," + base64.b64encode((out / "confirm.png").read_bytes()).decode()}, opaque=True)
                for scene in data["scenes"]:
                    for i, line in enumerate(scene.get(lang, [])):
                        shot(f"sub_{scene['id']}_{i}", {"type": "sub", "text": line["sub"]})
                page.close()
                print(lang, "overlays:", len(list(out.glob("*.png"))))
            browser.close()
    finally:
        srv.shutdown()


if __name__ == "__main__":
    main()
