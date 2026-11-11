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
│  ├─ js/main.js              스크롤 연출, 다운로드 정보 표시
│  ├─ brand/                  morvi 아이콘 SVG, 파비콘 PNG, OG 이미지
│  └─ fonts/                  Pretendard, Instrument Sans, JetBrains Mono (OFL)
├─ scripts/build-release.ps1  다운로드 ZIP과 release.js를 만드는 스크립트
├─ downloads/                 build-release.ps1의 출력. git이 무시합니다.
│  ├─ morvi-windows.zip
│  └─ release.js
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

- `index.html`을 파일로 직접 열지 마세요. 브라우저가 글꼴 파일을 막을 수 있습니다.
- `downloads\release.js`가 없으면, 다운로드 카드의 버전, 빌드, SHA-256이 "—"로 표시됩니다. 다운로드 버튼도 동작하지 않습니다.

## 다운로드 파일 만들기

1. PowerShell을 엽니다.
2. 저장소 폴더로 이동합니다.
3. 다음 명령을 실행합니다.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\homepage\scripts\build-release.ps1
```

`build-release.ps1`은 다음 작업을 합니다.

1. 커밋(기본값: `master`)의 앱 파일을 `downloads\morvi-windows.zip`으로 묶습니다.
   - 묶는 파일: `apppilot`, `requirements.txt`, `setup.ps1`, `run.bat`, `README.md`, `docs`, `pyproject.toml`, `CHANGELOG.md`(0.2.0부터)
   - 이 목록은 `tools\install_local.ps1`이 설치하는 파일과 같습니다. `pyproject.toml`만 더 있습니다.
   - 커밋하지 않은 변경은 ZIP에 들어가지 않습니다.
2. `downloads\release.js`를 만듭니다. 이 파일은 버전, 커밋, 커밋 날짜, ZIP 크기, SHA-256을 `window.MORVI_RELEASE`에 넣습니다.
   - 버전은 커밋의 `apppilot\VERSION`입니다. 0.2.0보다 오래된 커밋에서는 `pyproject.toml`의 버전입니다.
3. 마지막 줄에 결과를 출력합니다. 예: `morvi 0.2.0 (caa3d1f) -> ...\morvi-windows.zip (3625314 bytes, sha256 ...)`

참고:

- 버전을 올리면, 커밋한 뒤 이 스크립트를 다시 실행하세요. 그러면 다운로드 카드가 새 버전을 표시합니다. 버전을 올리는 순서는 저장소의 `README.md`에서 "버전 관리"를 보세요.
- 다른 커밋을 묶으려면, `-Commit <커밋>`을 지정하세요.
- 다른 폴더에 만들려면, `-OutDir <폴더>`를 지정하세요. `release.js`의 파일 경로는 항상 `downloads/morvi-windows.zip`입니다.
- 스크립트는 ZIP을 임시 파일에 먼저 씁니다. 스크립트가 실패하면, 이전 ZIP이 남습니다.
- `git archive`는 이 PC의 `core.autocrlf` 설정을 따릅니다. 그래서 다른 PC에서 만든 ZIP은 SHA-256이 다를 수 있습니다.
- 앱 코드를 바꾸면, 커밋한 뒤 이 스크립트를 다시 실행하세요.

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
| 4 | 안전 | `safety` | 확인 카드와 안전 규칙 |
| 5 | 함께 쓰기 | `together` | 사용자와 AI가 화면을 함께 쓰는 방식. 스크롤에 맞춰 타임라인이 진행합니다. |
| 6 | 디테일 | `details` | 이미지 첨부, 작업 단계, 재개, 모델, 대화, 창 위치 유지 |
| 7 | 데이터 | `privacy` | 보내는 데이터, 인증, 저장하지 않는 데이터 |
| 8 | 시작하기 | `download` | 다운로드 카드, 설치 순서, 요구 사항 |
| 9 | 자주 묻는 질문 | `faq` | 질문 6개 |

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
- 앱의 동작이나 문구가 바뀌면, `index.html`의 해당 문장도 고치세요.
- 연출의 단계 문구는 앱의 형식을 따릅니다. 예: `클릭: '3월' 시트`, `입력: =SUM(D2:D13)`, `키: Enter`, `앱 전환: Word · 보고서.docx`, `완료 · 4단계 · 22초`
- 예시 Excel의 3월 매출 합계(₩184,320,000)는 `main.js`의 `MAR` 값의 합입니다. 값을 바꾸면, `index.html`의 답변 문장도 고치세요.
