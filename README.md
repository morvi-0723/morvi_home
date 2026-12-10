# morvi 홈페이지

이 폴더는 morvi 소개·다운로드 홈페이지입니다.
AppPilot은 morvi의 개발 코드명입니다. 앱 창과 바로 가기는 morvi를 표시합니다. 코드 패키지(`apppilot`)와 설정·로그 폴더 이름에는 코드명이 남아 있습니다.
홈페이지는 정적 페이지입니다. 백엔드가 없습니다.

## 폴더 구조

```text
homepage/
├─ index.html                 페이지 본문(한국어)
├─ favicon.ico                16, 32, 48 px 아이콘
├─ assets/
│  ├─ css/style.css           디자인 토큰, 레이아웃, 반응형 규칙
│  ├─ js/main.js              스크롤 연출, 다운로드 정보 표시, 기본 스킬 카드와 SKILL.md 보기
│  ├─ brand/                  morvi 아이콘 SVG, 파비콘 PNG, OG 이미지
│  └─ fonts/                  Pretendard, Instrument Sans, JetBrains Mono (OFL)
├─ scripts/
│  ├─ build-release.ps1       다운로드 파일을 모두 만드는 스크립트(명령 하나)
│  └─ build_skills.py         build-release.ps1이 부르는 스크립트. 기본 스킬 ZIP과 스킬 안내 사본을 만듭니다.
├─ downloads/                 build-release.ps1의 출력. git이 무시합니다.
│  ├─ morvi-setup-<버전>.exe  설치 프로그램. 다운로드 카드의 첫 단추입니다.
│  ├─ morvi-windows.zip       개발자용 ZIP
│  ├─ release.js
│  ├─ skills/
│  │  ├─ index.json           기본 스킬 목록. 페이지가 읽습니다.
│  │  ├─ <이름>.zip           기본 스킬마다 하나. morvi의 "가져오기"가 읽는 ZIP입니다.
│  │  ├─ <이름>/SKILL.md      그 ZIP의 SKILL.md. 페이지의 "SKILL.md 보기"가 읽습니다.
│  │  └─ skill_template/SKILL.md   "새 스킬"이 쓰는 템플릿
│  └─ docs/skills-guide.html  docs/스킬안내.html의 사본
└─ design_handoff_morvi_brand.zip   디자인팀 핸드오프 원본. git이 무시합니다. 배포하지 않습니다.
```

## 로컬에서 보기

1. PowerShell을 엽니다.
2. 다운로드 파일을 만듭니다. "다운로드 파일 만들기"를 보세요.
3. 다음 명령을 실행합니다.

```powershell
cd <저장소 폴더>\homepage
python -m http.server 8080 --bind 127.0.0.1
```

4. 브라우저에서 `http://127.0.0.1:8080/`을 엽니다.

참고:

- `index.html`을 파일로 직접 열지 마세요. 브라우저가 글꼴 파일과 `downloads\skills\index.json`을 막을 수 있습니다.
- `downloads\release.js`가 없으면, 다운로드 카드는 ZIP의 카드입니다. 버전, 빌드, SHA-256은 "—"로 표시됩니다. 다운로드 버튼은 동작하지 않습니다. 복사 버튼은 보이지 않습니다.
- `release.js`에 `setup`이 없으면(설치 프로그램이 없는 릴리스), 다운로드 카드는 ZIP의 카드입니다.
- `downloads\skills\index.json`이 없으면, 기본 스킬 카드 대신 "기본 스킬 목록을 표시하지 못했습니다."가 보입니다.

## 다운로드 파일 만들기

1. PowerShell을 엽니다.
2. 저장소 폴더로 이동합니다.
3. 다음 명령을 실행합니다.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\homepage\scripts\build-release.ps1
```

`build-release.ps1`은 한 커밋에서 다음 파일을 모두 만듭니다.
3단계(설치 프로그램)에는 Inno Setup 6.7.4가 필요합니다. 설치 방법은 저장소의 `README.md`에서 "설치 프로그램 빌드"를 보세요.

1. 커밋(기본값: `master`)의 앱 파일을 `downloads\morvi-windows.zip`으로 묶습니다.
   - 묶는 파일: `apppilot`, `requirements.txt`, `setup.ps1`, `run.bat`, `README.md`, `docs`, `pyproject.toml`, `CHANGELOG.md`(0.2.0부터)
   - 이 목록은 `tools\install_local.ps1`이 설치하는 파일과 같습니다. `pyproject.toml`만 더 있습니다.
   - 커밋하지 않은 변경은 ZIP에 들어가지 않습니다.
2. `build_skills.py`를 실행합니다. 이 스크립트는 1의 ZIP 안에 있는 `apppilot` 패키지로 기본 스킬을 내보냅니다. 그래서 기본 스킬과 앱은 항상 같은 커밋입니다.
   - `downloads\skills\<이름>.zip`: 기본 스킬마다 하나입니다. morvi의 "내보내기…"와 같은 코드(`apppilot.skills.export_skill`)로 만듭니다. 그래서 morvi의 "가져오기"가 그대로 읽습니다. ZIP 안에는 `<이름>/SKILL.md`와 그 스킬의 다른 파일(`references/`)이 있습니다.
   - 스크립트는 ZIP마다 가져오기 창의 검사(`apppilot.skills.inspect_import`)를 실행합니다. 검사를 통과하지 못하거나 이름이 달라지면, 스크립트는 실패합니다.
   - `downloads\skills\<이름>\SKILL.md`: 그 ZIP의 `SKILL.md`입니다. 페이지의 "SKILL.md 보기"가 읽습니다.
   - `downloads\skills\skill_template\SKILL.md`: "새 스킬"이 쓰는 템플릿입니다. 페이지의 "템플릿 보기"가 읽습니다.
   - `downloads\skills\index.json`: 페이지가 읽는 목록입니다. 앱의 버전, 커밋, 커밋 날짜가 있습니다. 스킬마다 제목, 설명, 버전, 작성자, 언어, 라이선스, 불러오는 때(프로그램, 사이트, 창 제목, 요청의 낱말), 우선순위, 어림 토큰, `references/` 파일, ZIP의 경로, 크기, SHA-256이 있습니다. 어림 토큰은 morvi의 "스킬" 페이지와 같은 값(`Skill.tokens()`)입니다.
   - `downloads\docs\skills-guide.html`: 커밋의 `docs\스킬안내.html` 사본입니다. "스킬 안내 사본"을 보세요.
3. 커밋의 설치 프로그램 `downloads\morvi-setup-<버전>.exe`를 만듭니다. 스크립트는 `tools\build_installer.ps1 -FromCommit`을 실행합니다. 그래서 설치 프로그램의 앱, `installer` 폴더, 디자인은 모두 그 커밋의 파일입니다.
   - `installer\morvi.iss`가 없는 커밋(예: v0.4.2와 그 이전의 릴리스)이면, 스크립트는 경고를 출력하고 ZIP만 만듭니다.
   - 설치 프로그램의 빌드가 실패하면, 스크립트는 실패합니다. 이전 다운로드 파일은 모두 남습니다.
   - 빌드가 끝나면, 스크립트는 이전 설치 프로그램(`morvi-setup-*.exe`)을 지웁니다.
   - 설치 프로그램을 만들지 않으려면, `-NoInstaller`를 지정하세요. 이때 `release.js`에는 `setup`이 없습니다. 페이지는 ZIP의 카드를 표시합니다. 스크립트는 이전 설치 프로그램도 지웁니다.
   - 다른 빌드 스크립트를 쓰려면, `-InstallerScript <ps1>`를 지정하세요. 테스트가 이 옵션을 씁니다. 그 스크립트는 `-Commit <커밋> -FromCommit -OutDir <폴더>`를 받고, 그 폴더에 `morvi-setup-<버전>.exe`를 만들어야 합니다.
4. `downloads\release.js`를 만듭니다. 이 파일은 버전, 커밋, 커밋 날짜, ZIP의 크기와 SHA-256을 `window.MORVI_RELEASE`에 넣습니다.
   - 설치 프로그램이 있으면, `setup`(파일, 크기, SHA-256)도 넣습니다.
   - 버전은 커밋의 `apppilot\VERSION`입니다. 0.2.0보다 오래된 커밋에서는 `pyproject.toml`의 버전입니다.
5. 마지막 줄에 결과를 출력합니다. 예: `morvi 0.5.0 (b66a4d1) -> ...\morvi-windows.zip (… bytes, sha256 …); 13 skill(s) -> ...\skills; setup -> ...\morvi-setup-0.5.0.exe (… bytes, sha256 …)`. 설치 프로그램이 없으면, 끝은 `setup -> no installer`입니다.

참고:

- 버전을 올리면, 커밋한 뒤 이 스크립트를 다시 실행하세요. 그러면 다운로드 카드와 기본 스킬 카드가 새 버전을 표시합니다. 버전을 올리는 순서는 저장소의 `README.md`에서 "버전 관리"를 보세요.
- 다른 커밋을 묶으려면, `-Commit <커밋>`을 지정하세요.
- 다른 폴더에 만들려면, `-OutDir <폴더>`를 지정하세요. `release.js`의 파일 경로는 항상 `downloads/morvi-windows.zip`과 `downloads/morvi-setup-<버전>.exe`입니다. `index.json`의 경로도 항상 `downloads/`로 시작합니다.
- 다운로드 단추의 주소와 저장할 파일 이름은 `release.js`에서 옵니다.
  - 큰 다운로드 단추는 `setup.file`(설치 프로그램)을 씁니다. `setup`이 없으면, `file`(ZIP)을 씁니다.
  - "개발자용 ZIP"의 단추는 항상 `file`을 씁니다.
  - 내려받는 파일을 바꾸려면, 이 스크립트의 `file`과 파일 이름을 바꾸세요.
- `build_skills.py`에는 Python 3.11 이상이 필요합니다. 표준 라이브러리만 씁니다. 스크립트는 저장소의 `.venv`, `py -3`, `python`의 순서로 Python을 찾습니다. 다른 Python을 쓰려면, `-Python <python.exe>`를 지정하세요.
- 기본 스킬만 내보냅니다. 스크립트는 이 PC의 내 스킬(`%APPDATA%\AppPilot\skills`)을 읽지 않습니다. 기본 스킬이 아닌 스킬이 섞이면, 스크립트는 실패합니다.
- 스크립트는 모든 파일을 임시 파일과 임시 폴더(`downloads` 안)에 먼저 만듭니다. 그다음 이전 다운로드 파일을 바꿉니다. 스크립트가 실패하면, 이전 다운로드 파일이 모두 남습니다.
- 같은 커밋을 다시 빌드하면, 기본 스킬 ZIP은 바이트까지 같습니다. ZIP 안의 파일 시각은 앱 ZIP의 시각입니다. 설치 프로그램도 바이트까지 같습니다.
- 앱 스킬이 없는 커밋(0.4.0보다 오래된 커밋)을 빌드하면, `index.json`의 스킬 목록은 비어 있습니다. 스킬 안내 사본도 없습니다.
- `git archive`는 이 PC의 `core.autocrlf` 설정을 따릅니다. 그래서 다른 PC에서 만든 ZIP은 SHA-256이 다를 수 있습니다.
- 앱 코드나 기본 스킬을 바꾸면, 커밋한 뒤 이 스크립트를 다시 실행하세요.
- `tests\test_homepage_skills.py`는 `build_skills.py`를 시험합니다. 기본 스킬 ZIP은 가져오기 검사를 통과해야 합니다. 내 스킬은 섞이면 안 됩니다. 스킬 안내 사본의 링크는 홈페이지의 파일을 가리켜야 합니다.
- `tests\test_homepage_release.py`는 `build-release.ps1`과 다운로드 카드를 시험합니다. 설치 프로그램의 빌드는 대역 스크립트(`-InstallerScript`)가 맡습니다.
  - `release.js`의 `setup`, 실패한 빌드 뒤에 남는 이전 다운로드 파일, `-NoInstaller`
  - 화면 없는 Edge의 카드: 설치 프로그램이 먼저, 키보드 순서, `setup`이 없는 `release.js`와 `release.js`가 없을 때의 ZIP 카드, 설치 프로그램이 있을 때만 보이는 "새 소식" 상자

### 스킬 안내 사본

- 홈페이지는 앱 스킬의 전체 설명을 `downloads\docs\skills-guide.html`로 링크합니다.
- 이 파일은 빌드할 때 커밋의 `docs\스킬안내.html`을 복사한 것입니다. 원본은 `docs\스킬안내.html` 하나입니다. 사본을 고치지 마세요. 내용을 바꾸려면, `docs\스킬안내.md`와 `docs\스킬안내.html`을 고치고 커밋한 뒤 다시 빌드하세요.
- 복사할 때 링크만 바꿉니다.
  - 기본 스킬과 템플릿의 `SKILL.md` 링크(`../apppilot/skills/<이름>/SKILL.md`)는 홈페이지의 보기 창으로 갑니다: `../../index.html#skill-<이름>`, 템플릿은 `../../index.html#skills-template`. 이유: 정적 호스팅은 `.md` 파일을 화면에 보여 주지 않고 내려받게 할 수 있습니다. 예: `python -m http.server`는 `.md`를 `application/octet-stream`으로 보냅니다.
  - 홈페이지에 없는 저장소 파일의 링크(예: `README.md`, `architecture.md`, `스킬안내.md`)는 글자만 남습니다.
  - `#…` 링크와 웹 주소는 그대로입니다.
- 링크를 바꾼 뒤에도 홈페이지에 없는 파일을 가리키는 링크가 있으면, 스크립트는 실패합니다.
- 사본의 파일 이름은 영어(`skills-guide.html`)입니다. 이유: 정적 호스팅과 업로드 도구가 한글 파일 이름을 다르게 다룰 수 있습니다.
- `index.html`은 안내의 절 제목으로 바로 갑니다: `#3-기본-스킬`, `#7-토큰과-비용`, `#11-스킬-만들기`, `#13-스킬-나누기`. 안내의 절 제목을 바꾸면, `index.html`의 링크도 고치세요.

## 배포

정적 호스팅(예: Azure Static Web Apps, GitHub Pages)에 다음 파일을 올리세요.

- `index.html`
- `favicon.ico`
- `assets\` 폴더 전체
- `downloads\` 폴더 전체

다음 파일은 올리지 마세요.

- `design_handoff_morvi_brand.zip`. 이 파일에는 다른 회사의 앱 아이콘(비교용)이 있습니다. 디자인팀은 이 아이콘을 제품에 넣지 말라고 했습니다.
- `scripts\` 폴더

`index.html`의 `og:image`는 상대 경로입니다. 링크 미리보기(카카오톡, Slack, X 등)는 절대 URL이 필요합니다. 도메인을 정하면, `og:image`를 `https://<도메인>/assets/brand/og-image.png`로 바꾸고 `og:url`을 추가하세요.

## 브랜드

이 페이지는 디자인팀의 morvi 브랜드 아이덴티티 v4(`design_handoff_morvi_brand.zip`)를 따릅니다.

| 항목 | 값 |
|---|---|
| 슬로건 | 놓고, 말하면, 움직인다. |
| 워드마크 | 항상 소문자 `morvi`. Instrument Sans 600, 자간 −0.055em |
| Night | `#13211C`. 어두운 섹션, 대화 패널 |
| Paper | `#F3F1EA`. 어두운 배경 위의 글자, 영역 |
| Lamp | `#D4F25E`. 켜진 것에만 씁니다: 내 메시지, 선택된 앱의 링, 단계 화살표, 진행 표시 |
| Ink | `#0E1311`. 본문 글자 |
| 한글 글꼴 | Pretendard |
| 코드·라벨 글꼴 | JetBrains Mono |

규칙:

- 라임(Lamp)은 화면 면적의 5%를 넘지 않게 씁니다.
- 아이콘의 창 색과 창 폭을 바꾸지 않습니다. 라임은 항상 오른쪽 좁은 창입니다.
- 보라색·파란색 그라데이션 배경과 반짝이 장식을 쓰지 않습니다.
- `assets\brand\morvi-icon-*.svg`는 디자인팀의 최종 에셋입니다. 내용을 고치지 마세요.

## 페이지 구성

| 순서 | 섹션 | `id` | 내용 |
|---|---|---|---|
| 1 | 히어로와 작동 방식 | `top`, `how` | 아이콘의 두 창이 앱 창의 영역과 대화 패널로 커집니다. 그다음 "놓고, 말하면, 움직인다."를 Excel 예시로 보여 줍니다. |
| 2 | 지원 앱 | `apps` | 웹 브라우저, Office, 카카오톡, 그 밖의 Windows 앱 |
| 3 | 여러 앱 | `multi` | 탭 등록과 앱 전환. 스크롤에 맞춰 Excel에서 Word로 전환합니다. |
| 4 | 파일과 문서 | `files` | 파일 첨부(읽기), 문서 만들기, 파일 올리기, 첨부 한도. 영수증 PDF 예시 채팅의 단계가 차례로 나타납니다. |
| 5 | 앱 스킬 | `skills` | 스킬의 뜻과 안전, SKILL.md 예시, 기본 스킬 카드, SKILL.md 보기, 만들기(`skills-make`), 나누기, 비용, 스킬 안내 링크. "앱 스킬 섹션"을 보세요. |
| 6 | 가르치기 | `learn` | 작업 기록과 작업 스킬(`/learn start` → `/learn stop` → 초안 카드 → `/skill`), 측정 결과의 막대(단계 31.7 → 3.0, 입력 토큰 868,107 → 29,800), 앱과 사이트 학습, 기억 |
| 7 | 안전 | `safety` | 확인 카드와 안전 규칙 |
| 8 | 함께 쓰기 | `together` | 사용자와 AI가 화면을 함께 쓰는 방식. 스크롤에 맞춰 타임라인이 진행합니다. |
| 9 | 디테일 | `details` | 이미지 첨부, 작업 단계, 재개, 모델, 대화, 창 위치 유지, 작업 중 지시, 대화 기록함, 토큰 표시 |
| 10 | 데이터 | `privacy` | 보내는 데이터, 인증, 이 PC에 저장하는 대화 기록 |
| 11 | 시작하기 | `download` | 다운로드 카드(설치 프로그램, 개발자용 ZIP), 새 소식(설치 프로그램이 있을 때만), 설치 순서, 요구 사항, 업데이트와 제거. "다운로드 카드"를 보세요. |
| 12 | 자주 묻는 질문 | `faq` | 질문 9개. 설치 프로그램이 없는 릴리스에서는 8개입니다("Windows의 PC 보호"의 질문 없음). |

- 섹션의 번호(`kicker`)는 위 순서와 같습니다. 섹션을 옮기거나 더하면, 모든 번호, 메뉴와 바닥글의 링크, `style.css`의 섹션 주석을 함께 고치세요.

## 다운로드 카드

- 카드의 내용은 `release.js`가 정합니다. `main.js`는 `html`의 `data-dl`을 `setup`이나 `zip`으로 정합니다.
  - `data-dl`이 `setup`이면(`release.js`에 `setup`이 있음), 큰 단추는 "설치 파일 다운로드"입니다. 크기와 SHA-256은 설치 프로그램의 값입니다. 그 아래에 "개발자용 ZIP"(크기, SHA-256)이 있습니다.
  - 그 밖의 경우(`setup`이 없는 `release.js`, `release.js`가 없을 때, JavaScript가 꺼져 있을 때), 카드는 ZIP의 카드입니다. 큰 단추는 "ZIP 다운로드"입니다.
- `data-for="setup"`인 요소는 `data-dl`이 `setup`일 때만 보입니다. `data-for="zip"`인 요소는 `data-dl`이 `setup`일 때 숨습니다. 설치 순서, 요구 사항, 자주 묻는 질문의 문구와 "새 소식" 상자가 이 규칙을 씁니다.
- 설치 프로그램의 설치 순서: 설치 파일을 받아 실행("Windows의 PC 보호" 창이 열리면, "추가 정보" → "실행"), "설치", Azure 로그인, 모델 연결, 앱 놓기
- "업데이트와 제거" 상자: 새 설치 파일의 실행, 설정 → 앱 → 설치된 앱의 제거, 설정과 로그를 남기는 기본값
- 복사 단추는 화면 낭독기에 어느 SHA-256인지 알립니다(설치 파일, ZIP).
- "새 소식" 상자(`aside.news`)는 최신 버전(지금은 v0.9.1)의 주요 변경을 알립니다. 상자에는 `data-for="setup"`이 있습니다. 그래서 상자는 `release.js`에 `setup`이 있을 때만 보입니다.
  - `setup`이 없는 `release.js`, `release.js`가 없을 때, JavaScript가 꺼져 있을 때 상자는 숨습니다.
  - 이유: 페이지는 카드가 주지 않는 설치 파일을 알리지 않습니다.
- 설치 프로그램의 사용 방법은 저장소의 `README.md`에서 "설치 프로그램으로 설치"를 보세요.

## 앱 스킬 섹션

- 기본 스킬 카드는 `main.js`가 `downloads\skills\index.json`으로 만듭니다. `index.html`에는 카드가 없습니다. 그래서 기본 스킬이 바뀌어도 `index.html`을 고치지 않습니다. 다시 빌드만 하세요.
- `main.js`는 `index.json`을 `release.js`의 커밋으로 요청합니다(`?v=<커밋>`). 두 파일의 커밋이 다르면, 브라우저 콘솔에 경고를 씁니다. 이때는 `build-release.ps1`을 다시 실행하세요.
- 카드: 제목(`morvi-title`), 버전, 이름, 프로그램, 사이트, 언어, 크기(어림 토큰), "SKILL.md 보기", ZIP 다운로드
  - 프로그램과 사이트는 2개까지 보입니다. 나머지는 "외 N개"입니다. 전체는 "SKILL.md 보기"의 "불러오는 때"에 있습니다.
  - 크기는 morvi의 "스킬" 페이지와 같이 표시합니다. 100 토큰부터는 10 단위로 반올림합니다. 예: "약 520 토큰"
  - 순서: 프로그램이 있는 스킬, 그다음 사이트만 있는 스킬입니다. 각각 우선순위(`morvi-priority`)가 큰 순서, 그다음 이름의 순서입니다.
  - 마지막 줄의 빈칸은 "내 앱의 스킬" 칸이 채웁니다. 이 칸은 "만들기와 나누기"로 갑니다.
  - 휴대폰 폭(699px 이하)에서는 카드가 옆으로 넘어갑니다.
- "SKILL.md 보기"는 대화 상자(`<dialog>`)에 그 스킬의 `SKILL.md`를 글자 그대로 보여 줍니다. 불러오는 때, 크기, 한 줄 소개의 크기, `references/` 파일도 보여 줍니다.
  - Esc 키나 "닫기"로 닫습니다. 닫으면 키보드 포커스는 누른 단추로 돌아갑니다.
  - 대화 상자가 열려 있으면, 페이지는 스크롤되지 않습니다(`html:has(.skview[open])`). 스크롤 막대의 자리는 `scrollbar-gutter: stable`이 지킵니다.
- "템플릿 보기"는 같은 대화 상자에 템플릿(`skill_template/SKILL.md`)을 보여 줍니다.
- 주소 끝이 `#skill-<이름>`이면(예: `index.html#skill-excel`), 페이지는 그 스킬의 카드로 가서 보기 창을 엽니다. `#skills-template`은 템플릿을 엽니다. 스킬 안내 사본의 링크가 이 주소를 씁니다. 스킬 하나를 다른 사람에게 보여 줄 때도 이 주소를 쓰세요.
- `index.json`을 읽지 못하면(예: 다운로드 파일을 만들지 않았습니다, JavaScript가 꺼져 있습니다), 카드 대신 안내 문장과 스킬 안내 링크가 보입니다.
- SKILL.md 예시(사내 전자결재)는 `docs\스킬안내.md`의 "예: 한국어 스킬"을 줄인 것입니다. 이 예시도 검사를 통과합니다.
- 시작하기 섹션의 "새 소식"은 손으로 씁니다. 버전을 올리면, `CHANGELOG.md`의 새 항목으로 고치세요. 표시 규칙은 "다운로드 카드"를 보세요.

## 스크롤 연출

- 첫 섹션(`.story`)의 높이는 화면 높이의 680%입니다. 그 안의 화면(`.story__pin`)은 `position: sticky`로 고정됩니다.
- `main.js`는 스크롤 위치를 진행률(0–1)로 바꿉니다. 모든 장면은 진행률로만 정해집니다. 그래서 위로 스크롤하면, 장면이 거꾸로 돌아갑니다.
- 앱 창 목업은 설계 크기(데스크톱 1120×680, 태블릿 780×640, 모바일 380×700)로 그립니다. 그다음 화면에 맞게 배율을 정합니다.
- 운영 체제의 "동작 줄이기"가 켜져 있으면, 연출은 장면 다섯 개 사이를 바로 바꿉니다. 등장 애니메이션도 끕니다.
- 화면 높이가 520px 이하이면(예: 가로로 든 휴대폰, 200% 확대), 첫 섹션은 고정하지 않습니다. 히어로만 표시하고, 페이지는 보통처럼 스크롤됩니다. CSS와 `main.js`는 같은 조건(`max-height: 520px`)을 사용합니다.
- JavaScript가 꺼져 있으면, 첫 섹션은 히어로만 표시합니다. 나머지 내용은 그대로 보입니다.
- 연출 목업에는 `aria-hidden="true"`가 있습니다. 화면 낭독기는 목업 대신 숨긴 설명 목록을 읽습니다.

## 문구 기준

- 페이지의 기능 설명은 저장소의 `README.md`를 따릅니다. 기준 커밋은 `55eb6fe`(2026-11-11)입니다.
- 앱 스킬 섹션은 `docs\스킬안내.md`와 morvi의 "스킬" 페이지의 레이블을 따릅니다. 비용의 숫자(약 500–1,000 토큰, 작업 비용의 약 1–3%)는 `CHANGELOG.md`의 v0.4.0 항목에서 왔습니다. 기준 커밋은 `9a8b079`(2026-11-12)입니다.
- "새 소식 v0.9.1"의 문구는 `CHANGELOG.md`의 v0.6.0–v0.9.1 항목(파일 첨부, 작업 스킬, 앱 학습과 기억, 문서 만들기와 대화 기록함)을 따릅니다.
- 다운로드 카드의 설치 프로그램 문구(설치 순서, 업데이트와 제거, 자주 묻는 질문)는 저장소 `README.md`의 "설치 프로그램으로 설치"를 따릅니다. 기준 커밋은 `b66a4d1`(2026-11-12)입니다.
- 앱의 동작이나 문구가 바뀌면, `index.html`의 해당 문장도 고치세요.
- 연출의 단계 문구는 앱의 형식을 따릅니다. 예: `클릭: '3월' 시트`, `입력: =SUM(D2:D13)`, `키: Enter`, `앱 전환: Word · 보고서.docx`, `완료 · 4단계 · 22초`
- 예시 Excel의 3월 매출 합계(₩184,320,000)는 `main.js`의 `MAR` 값의 합입니다. 값을 바꾸면, `index.html`의 답변 문장도 고치세요.
