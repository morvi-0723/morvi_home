# morvi 홈페이지

이 저장소는 morvi 소개·다운로드 홈페이지입니다. (https://github.com/morvi-0723/morvi_home)
앱 저장소(D:\dev\pc_app_control, 이 문서에서 "앱 저장소")와 따로 관리합니다. 다운로드 파일은 앱 저장소의 커밋으로 만듭니다.
AppPilot은 morvi의 개발 코드명입니다. 앱 창과 바로 가기는 morvi를 표시합니다. 코드 패키지(`apppilot`)와 설정·로그 폴더 이름에는 코드명이 남아 있습니다.
홈페이지는 정적 페이지입니다. 백엔드가 없습니다.

## 폴더 구조

```text
morvi_home/
├─ .github/workflows/pages.yml   GitHub Pages 배포. "배포"를 보세요.
├─ index.html                 페이지 본문(한국어)
├─ favicon.ico                16, 32, 48 px 아이콘
├─ assets/
│  ├─ css/style.css           디자인 토큰, 레이아웃, 반응형 규칙
│  ├─ js/main.js              스크롤 연출, 다운로드 정보 표시, 기본 스킬 카드
│  ├─ brand/                  morvi 아이콘 SVG, 파비콘 PNG, OG 이미지
│  └─ fonts/                  Pretendard, Instrument Sans, JetBrains Mono (OFL)
├─ tests/                     홈페이지 테스트. 앱 저장소의 Python으로 실행합니다.
├─ scripts/
│  ├─ build-release.ps1       다운로드 파일을 모두 만드는 스크립트(명령 하나)
│  ├─ build_skills.py         build-release.ps1이 부르는 스크립트. 기본 스킬 ZIP과 스킬 안내 사본을 만듭니다.
│  ├─ publish-release.ps1     사이트 데이터를 GitHub Release에 올립니다. -Public: 프로그램도 올립니다.
│  └─ make_case_en.py         영문 페이지의 사례 이미지(*-en.webp)를 만듭니다.
├─ video/                     2분 소개 영상(한국어, 영어)의 대본과 빌드 스크립트. 배포하지 않습니다. "소개 영상"을 보세요.
├─ downloads/                 build-release.ps1의 출력. git이 무시합니다.
│  ├─ morvi-setup-<버전>.exe  설치 프로그램. 다운로드 카드의 첫 단추입니다.
│  ├─ morvi-windows.zip       개발자용 ZIP
│  ├─ release.js
│  ├─ skills/
│  │  ├─ index.json           기본 스킬 목록. 페이지가 읽습니다.
│  │  ├─ <이름>.zip           기본 스킬마다 하나. morvi의 "가져오기"가 읽는 ZIP입니다.
│  │  ├─ <이름>/SKILL.md      그 ZIP의 SKILL.md. 스킬 안내 사본이 씁니다.
│  │  └─ skill_template/SKILL.md   "새 스킬"이 쓰는 템플릿
│  └─ docs/skills-guide.html  docs/스킬안내.html의 사본
└─ design_handoff_morvi_brand.zip   디자인팀 핸드오프 원본. git이 무시합니다. 배포하지 않습니다.
```

## 로컬에서 보기

1. PowerShell을 엽니다.
2. 다운로드 파일을 만듭니다. "다운로드 파일 만들기"를 보세요.
3. 다음 명령을 실행합니다.

```powershell
cd D:\dev\pc_app_control_intro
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
2. 이 저장소 폴더로 이동합니다.
3. 다음 명령을 실행합니다. `-AppRepo`는 앱 저장소입니다.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\build-release.ps1 -AppRepo D:\dev\pc_app_control
```

- `-AppRepo`를 생략하면, 스크립트는 환경 변수 `MORVI_APP_REPO`를 씁니다. 그것도 없으면, 이 저장소 옆의 `pc_app_control` 폴더를 씁니다.

`build-release.ps1`은 한 커밋에서 다음 파일을 모두 만듭니다.
3단계(설치 프로그램)에는 Inno Setup 6.7.4가 필요합니다. 설치 방법은 앱 저장소의 `README.md`에서 "설치 프로그램 빌드"를 보세요.

1. 커밋(기본값: `master`)의 앱 파일을 `downloads\morvi-windows.zip`으로 묶습니다.
   - 묶는 파일: `apppilot`, `requirements.txt`, `setup.ps1`, `run.bat`, `README.md`, `docs`, `pyproject.toml`, `CHANGELOG.md`(0.2.0부터)
   - 이 목록은 `tools\install_local.ps1`이 설치하는 파일과 같습니다. `pyproject.toml`만 더 있습니다.
   - 커밋하지 않은 변경은 ZIP에 들어가지 않습니다.
2. `build_skills.py`를 실행합니다. 이 스크립트는 1의 ZIP 안에 있는 `apppilot` 패키지로 기본 스킬을 내보냅니다. 그래서 기본 스킬과 앱은 항상 같은 커밋입니다.
   - `downloads\skills\<이름>.zip`: 기본 스킬마다 하나입니다. morvi의 "내보내기…"와 같은 코드(`apppilot.skills.export_skill`)로 만듭니다. 그래서 morvi의 "가져오기"가 그대로 읽습니다. ZIP 안에는 `<이름>/SKILL.md`와 그 스킬의 다른 파일(`references/`)이 있습니다.
   - 스크립트는 ZIP마다 가져오기 창의 검사(`apppilot.skills.inspect_import`)를 실행합니다. 검사를 통과하지 못하거나 이름이 달라지면, 스크립트는 실패합니다.
   - `downloads\skills\<이름>\SKILL.md`: 그 ZIP의 `SKILL.md`입니다.
   - `downloads\skills\skill_template\SKILL.md`: "새 스킬"이 쓰는 템플릿입니다.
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

- 버전을 올리면, 커밋한 뒤 이 스크립트를 다시 실행하세요. 그러면 다운로드 카드와 기본 스킬 카드가 새 버전을 표시합니다. 버전을 올리는 순서는 앱 저장소의 `README.md`에서 "버전 관리"를 보세요.
- 다른 커밋을 묶으려면, `-Commit <커밋>`을 지정하세요.
- 다른 폴더에 만들려면, `-OutDir <폴더>`를 지정하세요. `release.js`의 파일 경로는 항상 `downloads/morvi-windows.zip`과 `downloads/morvi-setup-<버전>.exe`입니다. `index.json`의 경로도 항상 `downloads/`로 시작합니다.
- 다운로드 단추의 주소와 저장할 파일 이름은 `release.js`에서 옵니다.
  - 큰 다운로드 단추는 `setup.file`(설치 프로그램)을 씁니다. `setup`이 없으면, `file`(ZIP)을 씁니다.
  - "개발자용 ZIP"의 단추는 항상 `file`을 씁니다.
  - 내려받는 파일을 바꾸려면, 이 스크립트의 `file`과 파일 이름을 바꾸세요.
- `build_skills.py`에는 Python 3.11 이상이 필요합니다. 표준 라이브러리만 씁니다. 스크립트는 앱 저장소의 `.venv`, `py -3`, `python`의 순서로 Python을 찾습니다. 다른 Python을 쓰려면, `-Python <python.exe>`를 지정하세요.
- 기본 스킬만 내보냅니다. 스크립트는 이 PC의 내 스킬(`%APPDATA%\AppPilot\skills`)을 읽지 않습니다. 기본 스킬이 아닌 스킬이 섞이면, 스크립트는 실패합니다.
- 스크립트는 모든 파일을 임시 파일과 임시 폴더(`downloads` 안)에 먼저 만듭니다. 그다음 이전 다운로드 파일을 바꿉니다. 스크립트가 실패하면, 이전 다운로드 파일이 모두 남습니다.
- 같은 커밋을 다시 빌드하면, 기본 스킬 ZIP은 바이트까지 같습니다. ZIP 안의 파일 시각은 앱 ZIP의 시각입니다. 설치 프로그램도 바이트까지 같습니다.
- 앱 스킬이 없는 커밋(0.4.0보다 오래된 커밋)을 빌드하면, `index.json`의 스킬 목록은 비어 있습니다. 스킬 안내 사본도 없습니다.
- `git archive`는 이 PC의 `core.autocrlf` 설정을 따릅니다. 그래서 다른 PC에서 만든 ZIP은 SHA-256이 다를 수 있습니다.
- 앱 코드나 기본 스킬을 바꾸면, 커밋한 뒤 이 스크립트를 다시 실행하세요.
- 테스트는 앱 저장소의 Python으로 실행합니다: `D:\dev\pc_app_control\.venv\Scripts\python -m pytest tests -q -p no:cacheprovider`. `tests\conftest.py`가 앱 저장소(`MORVI_APP_REPO` 또는 옆 폴더)를 찾습니다.
- `tests\test_homepage_skills.py`는 `build_skills.py`를 시험합니다. 기본 스킬 ZIP은 가져오기 검사를 통과해야 합니다. 내 스킬은 섞이면 안 됩니다. 스킬 안내 사본의 링크는 홈페이지의 파일을 가리켜야 합니다.
- `tests\test_homepage_release.py`는 `build-release.ps1`과 다운로드 카드를 시험합니다. 설치 프로그램의 빌드는 대역 스크립트(`-InstallerScript`)가 맡습니다.
  - `release.js`의 `setup`, 실패한 빌드 뒤에 남는 이전 다운로드 파일, `-NoInstaller`
  - 화면 없는 Edge의 카드: 설치 프로그램이 먼저, 키보드 순서, `setup`이 없는 `release.js`와 `release.js`가 없을 때의 ZIP 카드, 설치 프로그램이 있을 때만 보이는 "새 소식" 상자

### 스킬 안내 사본

- 홈페이지는 앱 스킬의 전체 설명을 `downloads\docs\skills-guide.html`로 링크합니다.
- 이 파일은 빌드할 때 커밋의 `docs\스킬안내.html`을 복사한 것입니다. 원본은 `docs\스킬안내.html` 하나입니다. 사본을 고치지 마세요. 내용을 바꾸려면, `docs\스킬안내.md`와 `docs\스킬안내.html`을 고치고 커밋한 뒤 다시 빌드하세요.
- 복사할 때 링크만 바꿉니다.
  - 기본 스킬과 템플릿의 `SKILL.md` 링크(`../apppilot/skills/<이름>/SKILL.md`)는 홈페이지의 스킬 카드로 갑니다: `../../index.html#skill-<이름>`, 템플릿은 `../../index.html#skills-template`(앱 스킬 섹션). 이유: 정적 호스팅은 `.md` 파일을 화면에 보여 주지 않고 내려받게 할 수 있습니다. 예: `python -m http.server`는 `.md`를 `application/octet-stream`으로 보냅니다.
  - 홈페이지에 없는 앱 저장소 파일의 링크(예: `README.md`, `architecture.md`, `스킬안내.md`)는 글자만 남습니다.
  - `#…` 링크와 웹 주소는 그대로입니다.
- 링크를 바꾼 뒤에도 홈페이지에 없는 파일을 가리키는 링크가 있으면, 스크립트는 실패합니다.
- 사본의 파일 이름은 영어(`skills-guide.html`)입니다. 이유: 정적 호스팅과 업로드 도구가 한글 파일 이름을 다르게 다룰 수 있습니다.
- `index.html`은 안내의 절 제목으로 바로 갑니다: `#3-기본-스킬`, `#7-토큰과-비용`, `#11-스킬-만들기`, `#13-스킬-나누기`. 안내의 절 제목을 바꾸면, `index.html`의 링크도 고치세요.

## 배포

사이트 주소는 https://morvi-0723.github.io/morvi_home/ 입니다. GitHub Pages가 사이트를 제공합니다. GitHub Actions(`.github\workflows\pages.yml`)가 배포합니다.

- 다운로드 파일(`downloads\`)은 git에 넣지 않습니다. 설치 프로그램만 약 65 MB입니다. 다운로드 파일은 GitHub Release에 둡니다.
- 워크플로는 이 저장소의 `index.html`, `favicon.ico`, `assets\`와 최신 Release의 파일로 사이트를 만듭니다. Release의 파일은 사이트의 `downloads\`에 들어갑니다.
- 워크플로는 다음 때에 실행됩니다: `main`에 푸시할 때, Release를 게시할 때, Actions 탭에서 "Run workflow"를 클릭할 때.
- 사이트에는 `tests\`, `scripts\`, `README.md`, `design_handoff_morvi_brand.zip`이 들어가지 않습니다. 디자인 zip에는 다른 회사의 앱 아이콘(비교용)이 있습니다. 디자인팀은 이 아이콘을 제품에 넣지 말라고 했습니다.

새 버전을 배포하려면, 다음 순서로 합니다.

1. 다운로드 파일을 만듭니다("다운로드 파일 만들기"를 보세요).
2. 다음 명령을 실행합니다.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\publish-release.ps1
```

- 이 스크립트는 Release `v<버전>`(`release.js`의 버전)을 만듭니다. 그 Release에 `site-downloads.zip`(`release.js`, `skills\`, `docs\`)을 올립니다.
- 기본으로 프로그램은 공개하지 않습니다. 스크립트는 설치 프로그램과 ZIP을 올리지 않고, 전에 올린 설치 프로그램과 ZIP을 Release에서 지웁니다. 사이트의 다운로드 버튼은 "곧 공개됩니다"를 보여 주고, 동작하지 않습니다.
- Release가 이미 있으면, 같은 이름의 파일을 바꿉니다.
- 스크립트는 Release를 초안으로 만들고, 파일을 모두 올린 뒤에 게시합니다. 게시가 워크플로를 실행합니다.
- 토큰은 환경 변수 `GITHUB_TOKEN`에서 읽습니다. 이 변수가 없으면, git이 저장한 `morvi-0723`의 GitHub 로그인을 씁니다.

프로그램 다운로드를 공개하려면, 다음 두 가지를 모두 합니다.

1. GitHub 저장소의 Settings > Secrets and variables > Actions > Variables에서 변수 `MORVI_DOWNLOADS_OPEN`을 `true`로 만듭니다.
2. `publish-release.ps1`을 `-Public`과 함께 실행합니다. 스크립트는 `morvi-setup-<버전>.exe`와 `morvi-windows.zip`도 올립니다.

다운로드를 다시 닫으려면, 변수를 지우거나 `true`가 아닌 값으로 바꾸고, `publish-release.ps1`을 `-Public` 없이 실행합니다.

`index.html`의 `og:url`과 `og:image`는 사이트의 절대 주소입니다. 링크 미리보기(카카오톡, Slack, X 등)가 이 주소를 씁니다. 사이트 주소가 바뀌면, 두 값도 고치세요.

## 소개 영상

`video\`는 2분 소개 영상(한국어판, 영어판)을 만듭니다. 결과는 `%USERPROFILE%\Videos\morvi_video\out\morvi-intro-<ko|en>.mp4`와 자막 `.srt`입니다. 작업 폴더는 환경 변수 `MORVI_VIDEO_WORK`로 바꿀 수 있습니다.

| 파일 | 내용 |
|---|---|
| `narration.json` | 장면별 문장. `sub`는 자막, `say`는 읽는 글입니다(예: "morvi" → "모르비"). 음성 이름도 여기 있습니다. |
| `timeline.json` | 장면 순서, 장면마다 쓰는 화면(영상·스틸), 최소 길이, 확대, 배속, 장면 태그. |
| `tts.py` | Foundry 리소스 `aif-koce-001`의 Azure Speech(HD 음성)로 문장마다 WAV를 만듭니다. Entra ID로 로그인합니다(`az login`). 키를 쓰지 않습니다. |
| `overlay.html`, `render_overlays.py` | 타이틀·마무리 카드, 자막, 장면 태그, 요청 말풍선, 배속 표시, 가르치기 카드, 다른 업무 카드, 안전 카드를 홈페이지 폰트와 색으로 그려 PNG로 만듭니다. 안전 카드의 확인 창은 홈페이지의 것을 그대로 찍습니다. |
| `build.py` | 장면마다 영상을 만들고, 장면을 교차 페이드로 잇고, 문장 음성을 제자리에 넣습니다. 장면 길이는 내레이션에 맞춰 정해집니다. |
| `cut_cad.py` | 사례 원본에서 요청, Excel 읽기, 빨리 감기, 결과 구간과 가르치기 시연 구간을 언어별로 자릅니다(`cad\<ko|en>\`). 구간과 배속은 파일 안의 `CUTS`에 있습니다. 제목 표시줄의 계정 이름과 사진은 흐리게 처리합니다. 흐림 상자에 시간 구간을 줄 수 있습니다(`(x, y, w, h, 시작, 끝)`). |
| `make_bom_demo.py` | 영어판 사례의 입력 파일을 만듭니다: 빈 사무실 평면(`office_shell.dxf`)과 가구 BOM(`office_bom.xlsx`). ezdxf, openpyxl이 필요합니다. 제조사 이름은 가상입니다. |

만드는 순서:

```powershell
$py = "D:\dev\pc_app_control\.venv\Scripts\python.exe"
& $py video\cut_cad.py ko en
& $py video\tts.py          # ko en 둘 다. 하나만: tts.py en
& $py video\render_overlays.py
& $py video\build.py        # ko en 둘 다. 하나만: build.py ko
```

- 화면 소스는 작업 폴더에 있습니다. `cad\`: 사례 원본에서 자른 구간. `captures\`: morvi를 실행해 찍은 화면(`manifest.md`에 파일과 시각이 있습니다). `scenario\run2\`: 영어판 사례 녹화. `scenario\teach\`: 가르치기 시연 녹화. 모두 git에 넣지 않습니다.
- 빨리 감은 화면에는 항상 실제 배속을 표시합니다. `fit` 장면의 배속은 표시할 수 있는 값(`build.py`의 `SPEEDS`) 중 가장 가까운 값으로 맞춥니다.
- 한국어판도 승인된 영어판의 AutoCAD + Excel BOM 녹화(`cad\en\`)를 재사용합니다. 앱을 하나씩 놓는 장면, 가구 배치, 치수, 목록표, 가르치기 시연은 같은 화면이고 내레이션·자막·요청 번역·안내 카드는 한국어입니다. 빈 화면과 앱 학습 화면은 기존 한국어 캡처를 씁니다. 한국어판만 만들 때는 기존 영어 컷을 유지하고 `tts.py ko`, `render_overlays.py`, `build.py ko`를 실행합니다.
- 영어판 사례: AutoCAD와 Excel을 탭 두 개로 놓고, Excel의 가구 BOM을 읽어 AutoCAD에 사무실을 배치합니다(실제 크기, 구역, 레이어, 태그, 치수, 도면 안 BOM 표). 녹화는 `scenario\run2\bom_raw.mp4`(11분 15초, morvi 8분 37초), 앱 놓기는 `dock_bom.mp4`입니다. morvi, AutoCAD(영어 언어 팩), Excel 모두 영어입니다. 결과 검증은 `scenario\run2\manifest.md`에 있습니다.
- `timeline.json`의 값은 언어별로 다를 수 있습니다: `{"ko": …, "en": …}`(예: 녹화마다 다른 시작 시각, 배속). 장면의 `shots`와 `min`도 언어별로 줄 수 있습니다. `"langs": ["en"]`인 장면은 그 언어에만 들어갑니다. 문장이 없는 언어의 장면은 내레이션 없이 쓰입니다.
- `timeline.json`의 `blur`는 morvi 캡처에서 가릴 곳(Excel 제목 표시줄의 계정 사진)입니다. 언어별 좌표이고, 1920x1080 캡처 기준입니다. 샷에 `blur`를 주면 그 값을 씁니다.
- 요청 말풍선의 글이 160자를 넘으면 작은 글꼴로 그립니다.
- AutoCAD 사례 뒤의 `more` 장면은 다른 반복 업무 예(Excel→ERP, Excel→PowerPoint, Outlook→CRM, PDF→Excel)를 한 줄씩 보여 줍니다. 문구와 아이콘은 `render_overlays.py`의 `apps`에 있습니다. 아이콘은 `assets\apps\`의 파일 이름이고, 아이콘이 없는 앱(ERP, CRM)은 글자 타일로 그립니다.
- `more` 다음은 가장 중요한 기능인 가르치기입니다. 순서: `teach`(카드: 한 번 보여 줍니다 → morvi가 배웁니다 → 한 문장으로 맡깁니다), `teach_show`(`/learn-rec start`, 사용자가 Excel 주간 실적을 PowerPoint 보고서로 옮기는 시연), `teach_draft`(`/learn-rec stop`, 작업 스킬 초안 카드, 저장), `teach_repeat`(다음 주 파일로 `/skill Weekly sales report` 실행, 새 실적이 채워진 슬라이드), `learn`(처음 보는 앱을 혼자 둘러보고 배우는 앱 학습). 녹화는 `scenario\teach\teach_raw.mp4`(12분 41초, 기다린 구간은 자릅니다)이고, 시각과 초안 문구는 `scenario\teach\manifest.md`에 있습니다.
- 초안 카드 컷(`teach_card`)은 단계 부분만 확대합니다. 그 위의 입력 줄에는 영어 화면에서도 "(필수)"가 한국어로 나오는 morvi 문제가 있어 화면에서 뺍니다.
- 작업 기록 장면과 Esc 안내는 넣지 않습니다. 영상은 큰 특징(여러 앱을 오가는 일, 가르치기, 보내기 전 확인)만 다룹니다.
- 사례 녹화는 영문 화면 하나를 두 언어가 같이 씁니다. AutoCAD 작업은 50배속으로 약 10초입니다.
- 문구는 담백하게 씁니다. 과장, 감탄, 질문형 문장을 쓰지 않습니다.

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
| 1 | 히어로와 작동 방식 | `top`, `how` | 사용자가 일하는 방식을 가르칠 수 있다고 소개합니다. 스크롤하면 "놓고, 말하면, 움직인다."를 Excel 예시로 보여 줍니다. |
| 2 | 가르치기 | `learn` | 가르치는 방법 네 가지(대화로 가르치기, 직접 보여 주기, 앱과 사이트 배우기, 스킬 직접 쓰기)를 아이콘 카드로 소개합니다. 월말 정산 예시, 작업 스킬의 시험 결과, 선호를 기억하는 기능도 보여 줍니다. |
| 3 | 지원 앱 | `apps` | 웹 브라우저, Office, 카카오톡, 그 밖의 Windows 앱 |
| 4 | 여러 앱 | `multi` | 탭 등록과 앱 전환. 스크롤에 맞춰 Excel에서 Word로 전환합니다. |
| 5 | 파일과 문서 | `files` | 읽기, 만들기, 올리기를 아이콘과 한 줄로 소개합니다. 영수증 PDF 예시 채팅의 단계가 차례로 나타납니다. |
| 6 | 앱 스킬 | `skills` | 기본 스킬 카드(아이콘, 이름, 한 줄), "내 앱도 가르치세요" 칸, 스킬의 장점 네 가지. "앱 스킬 섹션"을 보세요. |
| 7 | 안전 | `safety` | 확인 카드와 안전 규칙 |
| 8 | 함께 쓰기 | `together` | 사용자와 AI가 화면을 함께 쓰는 방식. 스크롤에 맞춰 타임라인이 진행합니다. |
| 9 | 디테일 | `details` | 이미지 첨부, 작업 단계, 재개, 모델, 대화, 창 위치 유지, 작업 중 지시, 대화 기록함, 토큰 표시 |
| 10 | 데이터 | `privacy` | 보내는 곳, 회사 계정 로그인, 가리는 화면, 이 PC의 기록. 아이콘과 한 줄로 소개합니다. |
| 11 | 시작하기 | `download` | 다운로드 카드, 새 소식(설치 프로그램이 있을 때만), 시작 세 단계, 요구 사항. "다운로드 카드"를 보세요. |
| 12 | 자주 묻는 질문 | `faq` | 짧은 질문 7개. 설치 프로그램이 없는 릴리스에서는 6개입니다("Windows의 PC 보호"의 질문 없음). |

- 섹션의 번호(`kicker`)는 위 순서와 같습니다. 섹션을 옮기거나 더하면, 모든 번호, 메뉴와 바닥글의 링크, `style.css`의 섹션 주석을 함께 고치세요.
- 이 페이지는 제품 소개입니다. 사용법, 경로, 설정, 파일 형식, 해시 같은 설명은 넣지 않습니다. 기능은 아이콘과 한 줄의 장점으로 씁니다. 사용법은 앱 저장소의 `README.md`와 `docs\`가 맡습니다.
- "직접 보여 주기"는 시연 녹화(`/learn-rec`)를 소개합니다.

## 다운로드 카드

- 카드의 내용은 `release.js`가 정합니다. `main.js`는 `html`의 `data-dl`을 `setup`이나 `zip`으로 정합니다.
  - `data-dl`이 `setup`이면(`release.js`에 `setup`이 있음), 단추는 설치 프로그램을 받습니다. 크기는 설치 프로그램의 값입니다.
  - 그 밖의 경우(`setup`이 없는 `release.js`, `release.js`가 없을 때, JavaScript가 꺼져 있을 때), 단추는 ZIP을 받습니다.
- 카드는 버전과 크기만 보여 줍니다. 해시, 빌드, ZIP 링크는 넣지 않습니다.
- `data-for="setup"`인 요소는 `data-dl`이 `setup`일 때만 보입니다. `data-for="zip"`인 요소는 `data-dl`이 `setup`일 때 숨습니다. 설치 안내 문장, 자주 묻는 질문, "새 소식" 상자가 이 규칙을 씁니다.
- "새 소식" 상자(`aside.news`)는 최신 버전(지금은 v0.9.1)의 주요 기능 세 가지를 한 줄씩 알립니다. 상자는 `release.js`에 `setup`이 있을 때만 보입니다.
- 설치 방법은 앱 저장소의 `README.md`에서 "설치 프로그램으로 설치"를 보세요.

## 앱 스킬 섹션

- 기본 스킬 카드는 `main.js`가 `downloads\skills\index.json`으로 만듭니다. `index.html`에는 카드가 없습니다.
- 카드: 아이콘 타일, 이름, 한 줄 소개. 단추와 기술 정보(버전, 토큰, ZIP)는 없습니다.
  - 아이콘, 이름, 한 줄은 `main.js`의 `SKILL_UI`가 정합니다. 그림은 `GLYPH`의 선 아이콘입니다. 다른 회사의 로고는 쓰지 않습니다(브랜드 규칙).
  - 기본 스킬을 더하면, `SKILL_UI`에 한 줄을 더하세요. 없으면 `index.json`의 제목과 기본 아이콘을 씁니다.
  - 순서는 `SKILL_UI`의 순서입니다. 그 밖의 스킬은 뒤에 우선순위 순서로 옵니다.
  - 마지막 줄의 빈칸은 "내 앱도 가르치세요" 칸이 채웁니다. 이 칸은 가르치기 섹션으로 갑니다.
- 주소 끝이 `#skill-<이름>`이면(예: `index.html#skill-excel`), 페이지는 그 스킬의 카드로 갑니다. 스킬 안내 사본의 링크가 이 주소를 씁니다.
- `index.json`을 읽지 못하면, 카드 대신 짧은 안내 문장이 보입니다.
- 시작하기 섹션의 "새 소식"은 손으로 씁니다. 버전을 올리면, `CHANGELOG.md`의 새 항목으로 고치세요.

## 스크롤 연출

- 첫 섹션(`.story`)의 높이는 화면 높이의 680%입니다. 그 안의 화면(`.story__pin`)은 `position: sticky`로 고정됩니다.
- `main.js`는 스크롤 위치를 진행률(0–1)로 바꿉니다. 모든 장면은 진행률로만 정해집니다. 그래서 위로 스크롤하면, 장면이 거꾸로 돌아갑니다.
- 앱 창 목업은 설계 크기(데스크톱 1120×680, 태블릿 780×640, 모바일 380×700)로 그립니다. 그다음 화면에 맞게 배율을 정합니다.
- 운영 체제의 "동작 줄이기"가 켜져 있으면, 연출은 장면 다섯 개 사이를 바로 바꿉니다. 등장 애니메이션도 끕니다.
- 화면 높이가 520px 이하이면(예: 가로로 든 휴대폰, 200% 확대), 첫 섹션은 고정하지 않습니다. 히어로만 표시하고, 페이지는 보통처럼 스크롤됩니다. CSS와 `main.js`는 같은 조건(`max-height: 520px`)을 사용합니다.
- JavaScript가 꺼져 있으면, 첫 섹션은 히어로만 표시합니다. 나머지 내용은 그대로 보입니다.
- 연출 목업에는 `aria-hidden="true"`가 있습니다. 화면 낭독기는 목업 대신 숨긴 설명 목록을 읽습니다.

## 문구 기준

- 페이지의 기능 설명은 앱 저장소의 `README.md`를 따릅니다. 기준 커밋은 `55eb6fe`(2026-11-11)입니다.
- 앱 스킬 섹션은 `docs\스킬안내.md`와 morvi의 "스킬" 페이지의 레이블을 따릅니다. 비용의 숫자(약 500–1,000 토큰, 작업 비용의 약 1–3%)는 `CHANGELOG.md`의 v0.4.0 항목에서 왔습니다. 기준 커밋은 `9a8b079`(2026-11-12)입니다.
- "새 소식 v0.9.1"의 문구는 `CHANGELOG.md`의 v0.6.0–v0.9.1 항목(파일 첨부, 작업 스킬, 앱 학습과 기억, 문서 만들기와 대화 기록함)을 따릅니다.
- 다운로드 카드의 설치 프로그램 문구(시작 세 단계, 자주 묻는 질문)는 앱 저장소 `README.md`의 "설치 프로그램으로 설치"를 따릅니다. 기준 커밋은 `b66a4d1`(2026-11-12)입니다.
- 앱의 동작이나 문구가 바뀌면, `index.html`의 해당 문장도 고치세요.
- 연출의 단계 문구는 앱의 형식을 따릅니다. 예: `읽기: 발주목록.xlsx B5:I8`, `탭 전환: SAP · 구매 오더 생성`, `입력: 공급업체 100245`, `명령: ATTEDIT`, `완료 · 4단계 · 앱 2개 · 46초`
- 첫 화면의 예시는 Excel의 발주 목록을 SAP 구매 오더(ME21N)에 넣는 일입니다. 품목과 합계(₩12,165,000)는 `main.js`의 `ORDER` 값에서 나옵니다. 값을 바꾸면, `index.html`의 답변 문장도 고치세요.
- 1장(놓고)에서 앱 창은 하나씩 도킹됩니다. SAP 창을 먼저 놓고, Excel 창을 다음에 놓습니다. 놓은 앱은 morvi의 탭이 됩니다. 두 창은 `index.html`의 `.appwin--sap`, `.appwin--xl`입니다.
- SAP 화면은 SAP GUI for Windows 8(Belize 테마)의 ME21N(구매 오더 생성) 화면을 본떴습니다: 메뉴 막대, 표준 도구 모음, 제목, 응용 도구 모음, 헤더(조직 데이터 탭), 품목 개요(16열), 표 도구 모음, 품목 상세, 상태 표시줄.
- Excel 화면은 Microsoft 365 Excel을 본떴습니다: 제목 표시줄(자동 저장, 검색), 리본(홈 탭), 수식 입력줄, 표 서식이 있는 시트, 시트 탭, 상태 표시줄(선택 범위의 평균·개수·합계). 리본은 창 너비에 맞는 그룹만 보입니다.
- 아이콘은 `index.html`의 SVG 스프라이트(`#si-*`: SAP, `#xi-*`: Excel)에 있습니다.
- 스크롤 연출의 길이는 `style.css`의 `--story-h`입니다(기본 470vh, 터치 화면 400vh).
- "04 실제 사례"는 AutoCAD 실제 작업 화면입니다. 이미지는 `assets/cases/`에 있습니다(WebP). 사례를 더하면 섹션 번호(kicker)와 HTML 주석 번호를 모두 다시 맞추세요.
- 사례의 체크 항목과 요약은 morvi의 큰 특징(연동 없이 화면을 그대로 조작, 한 문장에서 계획·확인, 작업 기록)을 씁니다. 도면층 이름이나 치수 같은 세부 결과는 쓰지 않습니다.
- 영문 페이지는 영어 라벨의 이미지(`*-en.webp`)를 씁니다. 한국어 이미지를 바꾸면, `python scripts\make_case_en.py`로 영어 이미지를 다시 만드세요. 이 스크립트는 한글 라벨의 위치를 좌표로 가지고 있습니다. 다른 화면이면 좌표를 고치세요.
- 영어 페이지는 `en/index.html`입니다. 구조(클래스, data-* 속성)는 `index.html`과 같고 글만 다릅니다. 한국어 문구를 바꾸면 영어 페이지도 같이 고치세요.
- JS가 쓰는 글(데모의 Excel·SAP 값, 채팅 상태, 스킬 설명)은 `main.js`의 `L('한국어', 'English')`와 `SKILL_EN`에 있습니다. 페이지 언어는 `<html lang>`으로 정합니다.
- 언어 선택: 저장된 선택(`localStorage`의 `morvi-lang`)이 먼저입니다. 저장된 선택이 없으면 단말의 첫 번째 언어가 한국어일 때 한국어, 그 밖에는 영어 페이지로 갑니다. 머리글의 `한국어 | EN` 버튼으로 바꾸면 선택이 저장됩니다.
- "여러 앱" 섹션의 예시는 Excel 사양서의 값을 AutoCAD 도면의 블록 속성에 넣는 일입니다.
