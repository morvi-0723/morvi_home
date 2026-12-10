/* morvi homepage — scroll choreography. Vanilla JS, no dependencies. */
(() => {
  'use strict';

  const doc = document.documentElement;
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Very short screens (phone landscape, 200% zoom) get a static hero instead of the pinned story (CSS too).
  const mqStatic = window.matchMedia('(max-height: 520px)');
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  let RM = mqReduce.matches;
  // One script serves both pages: / (Korean) and /en/ (English). Site files resolve from the script's own folder.
  const EN = /^en/i.test(doc.lang);
  const ROOT = ((s) => (s ? s.replace(/assets\/js\/main\.js(?:\?.*)?$/, '') : ''))(document.currentScript && document.currentScript.getAttribute('src'));
  const L = (ko, en) => (EN ? en : ko);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t * t;
  const fmt = (n) => n.toLocaleString('ko-KR');

  // Write-through caches: skip DOM writes whose value did not change.
  const styleCache = new WeakMap();
  function setStyle(el, prop, val) {
    if (!el) return;
    let m = styleCache.get(el);
    if (!m) styleCache.set(el, (m = {}));
    if (m[prop] === val) return;
    m[prop] = val;
    el.style[prop] = val;
  }
  function forgetStyle(el, prop) {
    const m = styleCache.get(el);
    if (m) delete m[prop];
  }
  function setText(el, t) {
    if (el && el.textContent !== t) el.textContent = t;
  }
  function tog(el, cls, on) {
    if (el && el.classList.contains(cls) !== !!on) el.classList.toggle(cls, !!on);
  }

  /* ---------- release manifest (downloads/release.js) ---------- */
  function formatBytes(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '';
    if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
    return Math.max(1, Math.round(n / 1024)) + ' KB';
  }
  const SHA256 = /^[0-9a-f]{64}$/;
  const SETUP_FILE = /^downloads\/morvi-setup-[0-9A-Za-z.+-]+\.exe$/;
  // The installer of release.js (build-release.ps1 writes "setup" from 0.5.0 on); null for an older release.js.
  function releaseSetup(R) {
    const s = R && R.setup;
    if (!s || !SETUP_FILE.test(s.file || '') || !SHA256.test(s.sha256 || '')) return null;
    return typeof s.bytes === 'number' && s.bytes > 0 ? s : null;
  }
  function fillRelease() {
    const R = window.MORVI_RELEASE;
    // No release, or downloads not open yet (the Pages workflow marks release.js "closed"): no download link.
    if (!R || R.closed || !SHA256.test(R.sha256 || '')) {
      doc.dataset.dl = 'closed';
      if (R && R.version) $$('[data-rel="version"]').forEach((el) => setText(el, 'v' + R.version));
      $$('[data-dl-link]').forEach((a) => {
        a.removeAttribute('href');
        a.removeAttribute('download');
        a.setAttribute('aria-disabled', 'true');
        const label = a.querySelector('span:not(.btn__meta)');
        if (label) setText(label, L('곧 공개됩니다', 'Coming soon'));
      });
      return;
    }
    // The button downloads the installer. An older release (no installer): the ZIP.
    const setup = releaseSetup(R);
    const main = setup || R;
    doc.dataset.dl = setup ? 'setup' : 'zip';
    const set = (k, v) => $$(`[data-rel="${k}"]`).forEach((el) => setText(el, v));
    set('version', 'v' + R.version);
    set('size', formatBytes(main.bytes));
    $$('[data-dl-link]').forEach((a) => {
      a.href = ROOT + main.file + '?v=' + encodeURIComponent(R.commit);
      a.download = String(main.file).split('/').pop();
      a.removeAttribute('aria-disabled');
      const label = a.querySelector('span:not(.btn__meta)');
      if (label) setText(label, L('Windows용 다운로드', 'Download for Windows'));
    });
    $$('[data-dl-zip]').forEach((a) => {
      a.href = ROOT + R.file + '?v=' + encodeURIComponent(R.commit);
      a.download = String(R.file).split('/').pop();
    });
    $$('[data-rel="sha-short"]').forEach((el) => {
      setText(el, main.sha256.slice(0, 12) + '…');
      el.title = main.sha256;
    });
  }


  /* ---------- app skills (downloads/skills/index.json, made with release.js by build-release.ps1) ---------- */
  const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const strings = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && x) : []);

  // Line glyphs for the skill tiles without an app logo ('|' separates the paths).
  const GLYPH = {
    sheet: 'M4 5h16v14H4Z|M4 10h16M4 14.5h16M9.5 5v14',
    doc: 'M6.5 3.5h7.5l4 4v13h-11.5Z|M14 3.5v4h4|M9 12h6M9 15.5h6',
    slides: 'M3.5 5h17v11h-17Z|M12 16v3.5M8.5 19.5h7|m8 12.5 2.5-3 2 2 3-4',
    grid: 'M4 4h7v7H4Z|M13 4h7v7h-7Z|M4 13h7v7H4Z|M13 13h7v7h-7Z',
    mail: 'M3.5 6h17v12h-17Z|m4 7 8 6 8-6',
    people: 'M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z|M3.5 19c.6-3 2.6-5 5-5s4.4 2 5 5|M15.5 11a2.5 2.5 0 1 0 0-5|M17 14.2c1.8.5 3 2.2 3.4 4.8',
    bubble: 'M12 5c4.7 0 8.5 2.9 8.5 6.5S16.7 18 12 18c-.9 0-1.8-.1-2.6-.3L5.5 20l1-3.3c-1.9-1.2-3-3.1-3-5.2C3.5 7.9 7.3 5 12 5Z',
    search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z|m15.5 15.5 5 5',
    cart: 'M3 4.5h2.5l2 10.5h10.5l2-7.5H7|M9.5 19.5h.01M17 19.5h.01',
    chart: 'M4.5 19.5h15|M7.5 16v-5|M11.5 16V6.5|M15.5 16v-7',
    globe: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17Z|M3.5 12h17|M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5s1.1-6.1 3.4-8.5Z',
    pdf: 'M6.5 3.5h7.5l4 4v13h-11.5Z|M14 3.5v4h4|M9 11.5h2M9 14.5h6M9 17.5h4',
    skill: 'M6.5 3.5h7.5l4 4v13h-11.5Z|M14 3.5v4h4|m9.5 14 1.8 1.8 3.4-3.6',
  };
  // name: [title, one line, glyph, tile colour, light tile (dark glyph)]
  const SKILL_UI = {
    excel: ['Excel', '수식, 정렬, 피벗, 차트를 능숙하게.', 'sheet', '#2F7D52'],
    word: ['Word', '스타일, 목차, 표, 변경 내용 추적까지.', 'doc', '#2F5FA7'],
    powerpoint: ['PowerPoint', '슬라이드, 표, 차트, 애니메이션.', 'slides', '#C2553A'],
    office: ['Office 공통', '리본 명령을 단축키로 빠르게.', 'grid', '#13211C'],
    outlook: ['Outlook', '메일 정리와 검색, 일정, 답장 초안.', 'mail', '#2F6DB5'],
    'outlook-web': ['Outlook 웹', '브라우저에서 메일 읽고 쓰기.', 'mail', '#2F6DB5'],
    gmail: ['Gmail', '메일 찾기, 답장, 전달.', 'mail', '#B9463A'],
    teams: ['Teams', '채팅과 채널의 메시지 찾고 쓰기.', 'people', '#4E5BA6'],
    kakaotalk: ['카카오톡', '채팅방을 찾아 메시지를 정확히.', 'bubble', '#F2D64B', true],
    naver: ['네이버', '검색, 지도 길찾기, 쇼핑 가격 비교.', 'search', '#2E8B57'],
    coupang: ['쿠팡', '로켓배송 필터, 가격과 리뷰 비교.', 'cart', '#C2553A'],
    powerbi: ['Power BI', '보고서 서식과 테마 다루기.', 'chart', '#E2B23F', true],
    web: ['웹 브라우저', '어떤 사이트든 탭, 주소창, 팝업까지.', 'globe', '#13211C'],
    pdf: ['PDF', '읽기, 나누기, 합치기, 새로 만들기.', 'pdf', '#A8402F'],
    xlsx: ['Excel 파일 만들기', '대화 속 데이터를 표와 차트로.', 'sheet', '#2F7D52'],
    docx: ['Word 보고서 만들기', '작업 화면과 단계를 문서로.', 'doc', '#2F5FA7'],
    pptx: ['발표 자료 만들기', '내용을 PowerPoint 슬라이드로.', 'slides', '#C2553A'],
  };
  // English page: [title, one line] per skill.
  const SKILL_EN = {
    excel: ['Excel', 'Formulas, sorting, pivots and charts.'],
    word: ['Word', 'Styles, contents, tables and tracked changes.'],
    powerpoint: ['PowerPoint', 'Slides, tables, charts and animations.'],
    office: ['Office basics', 'Ribbon commands through shortcuts.'],
    outlook: ['Outlook', 'Sort and search mail, calendar, reply drafts.'],
    'outlook-web': ['Outlook on the web', 'Read and write mail in the browser.'],
    gmail: ['Gmail', 'Find, reply to and forward mail.'],
    teams: ['Teams', 'Find and write chat and channel messages.'],
    kakaotalk: ['KakaoTalk', 'Find the right chat and prepare the message.'],
    naver: ['Naver', 'Search, map directions, shopping prices.'],
    coupang: ['Coupang', 'Rocket Delivery filter, prices and reviews.'],
    powerbi: ['Power BI', 'Report formatting and themes.'],
    web: ['Web browser', 'Tabs, address bar and pop-ups on any site.'],
    pdf: ['PDF', 'Read, split, merge and create.'],
    xlsx: ['Make Excel files', 'Turn chat data into tables and charts.'],
    docx: ['Make Word reports', 'Turn screens and steps into a document.'],
    pptx: ['Make slide decks', 'Turn content into PowerPoint slides.'],
  };
  if (EN) Object.keys(SKILL_UI).forEach((k) => { if (SKILL_EN[k]) [SKILL_UI[k][0], SKILL_UI[k][1]] = SKILL_EN[k]; });
  // The app's own logo (assets/apps/<file>.svg) for the tile; sources and licenses: assets/apps/SOURCES.md.
  const LOGO = {
    excel: 'excel', xlsx: 'excel', word: 'word', docx: 'word', powerpoint: 'powerpoint', pptx: 'powerpoint',
    office: 'microsoft365', outlook: 'outlook', 'outlook-web': 'outlook', gmail: 'gmail', teams: 'teams',
    kakaotalk: 'kakaotalk', naver: 'naver', coupang: 'coupang', powerbi: 'powerbi', web: 'edge', pdf: 'pdf',
  };

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function glyph(key) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'i');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    (GLYPH[key] || GLYPH.skill).split('|').forEach((d) => {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
    });
    return svg;
  }

  function skillCard(s) {
    const ui = SKILL_UI[s.name] || [s.title || s.name, '', 'skill', '#13211C'];
    const li = node('li', 'skc');
    li.id = 'skill-' + s.name;  // the skills guide links here
    const logo = LOGO[s.name];
    const tile = node('span', 'ico-tile skc__ico' + (logo ? ' ico-tile--logo ico-tile--' + logo : ui[4] ? ' ico-tile--light' : ''));
    if (logo) {
      const img = node('img');
      img.src = ROOT + 'assets/apps/' + logo + '.svg';
      img.alt = '';
      img.width = img.height = 30;
      img.decoding = 'async';
      tile.appendChild(img);
    } else {
      tile.style.setProperty('--c', ui[3]);
      tile.appendChild(glyph(ui[2]));
    }
    li.append(tile, node('h4', 'skc__t', ui[0]));
    if (ui[1]) li.append(node('p', 'skc__d', ui[1]));
    return li;
  }

  function initSkills() {
    const grid = $('[data-sk-grid]');
    if (!grid) return;
    const R = window.MORVI_RELEASE;
    const fail = () => {
      const wrap = $('[data-sk-wrap]');
      if (wrap) wrap.hidden = true;
      $$('[data-sk-empty]').forEach((el) => el.classList.add('on'));
    };
    fetch(ROOT + 'downloads/skills/index.json' + (R && R.commit ? '?v=' + encodeURIComponent(R.commit) : ''), { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then((index) => {
        const all = (Array.isArray(index.skills) ? index.skills : [])
          .filter((s) => s && SKILL_NAME.test(s.name || ''))
          .map((s) => ({ name: s.name, title: typeof s.title === 'string' ? s.title : '', apps: strings(s.processes).length,
            priority: typeof s.priority === 'number' ? s.priority : 50 }));
        if (!all.length) throw new Error('no skills');
        // the skills with a look made for them first, in the order of SKILL_UI
        const order = Object.keys(SKILL_UI);
        const rank = (s) => (order.includes(s.name) ? order.indexOf(s.name) : order.length);
        all.sort((a, b) => rank(a) - rank(b) || b.priority - a.priority || (a.name < b.name ? -1 : 1));
        grid.replaceChildren(...all.map(skillCard));
        // The "내 앱의 스킬" slot fills the last row: the columns it spans for 4, 3 and 2 columns (style.css).
        const wrap = $('[data-sk-wrap]');
        const yours = $('[data-sk-yours]');
        if (wrap && yours) {
          [4, 3, 2].forEach((c) => wrap.style.setProperty('--rest' + c, String(c - (all.length % c))));
          yours.hidden = false;
        }
        const fromHash = () => {
          const m = /^#skill-([a-z0-9-]+)$/.exec(location.hash);
          const card = m ? document.getElementById('skill-' + m[1]) : location.hash === '#skills-template' && document.getElementById('skills');
          if (card) card.scrollIntoView({ block: 'center', behavior: 'instant' });
        };
        fromHash();
        window.addEventListener('hashchange', fromHash);
      })
      .catch(fail);
  }

  /* ---------- the demo: an order list in Excel goes into an SAP purchase order ---------- */
  // material, description, spec, quantity, unit price (KRW), delivery, status, material group
  const ORDER = [
    { m: 'RM-10021', d: L('알루미늄 프레임', 'Aluminum frame'), sp: 'AL6063 L1200', q: 120, p: 38500, due: '12/18', st: L('확정', 'Firm'), g: 'ALU' },
    { m: 'RM-10047', d: L('고정 브래킷', 'Mounting bracket'), sp: 'SUS304 t2.0', q: 400, p: 4200, due: '12/18', st: L('확정', 'Firm'), g: 'MET' },
    { m: 'EL-20310', d: L('전원 모듈', 'Power module'), sp: '24V 5A SMPS', q: 60, p: 92000, due: '12/20', st: L('확정', 'Firm'), g: 'ELE' },
    { m: 'PK-30005', d: L('포장 박스(대)', 'Shipping box (L)'), sp: '600×400×400', q: 300, p: 1150, due: '12/16', st: L('긴급', 'Urgent'), g: 'PKG', hot: true },
  ];
  const TOTAL = ORDER.reduce((a, o) => a + o.q * o.p, 0); // 12,165,000 — the answer in the chat
  const MSG = L('발주목록 엑셀 보고 SAP 구매 오더에 넣어줘', 'Put the order list in Excel into an SAP purchase order');
  const VENDOR = L('100245 (주)한빛부품', '100245 Hanbit Parts Co.');
  const GRID_ROWS = 16;
  const SAP_ROWS = 8;
  const FIRST = 5; // the order list sits in B5:I8
  // Excel's status bar for the selection B5:I8: numbers are quantity, unit price and amount.
  const NUMS = ORDER.flatMap((o) => [o.q, o.p, o.q * o.p]);
  const AGG = `${L('평균', 'Average')}: ${fmt(Math.floor(NUMS.reduce((a, n) => a + n, 0) / NUMS.length))}    ${L('개수', 'Count')}: ${ORDER.length * 8}    ${L('합계', 'Sum')}: ${fmt(NUMS.reduce((a, n) => a + n, 0))}`;
  const TOTAL_TXT = fmt(TOTAL);

  function buildGrid() {
    const grid = $('[data-grid]');
    if (!grid) return;
    const COLS = 'ABCDEFGHIJK'.split('');
    const last = FIRST + ORDER.length - 1;
    const maxAmt = Math.max(...ORDER.map((o) => o.q * o.p));
    let h = '<span class="hd r0"></span>';
    COLS.forEach((c) => { h += `<span class="hd r0 c${c}${'BCDEFGHI'.includes(c) ? ' hsel' : ''}">${c}</span>`; });
    for (let r = 1; r <= GRID_ROWS; r++) {
      const o = ORDER[r - FIRST];
      const band = o && (r - FIRST) % 2 === 1 ? ' band' : '';
      h += `<span class="hd r${r}${o ? ' hrsel' : ''}">${r}</span>`;
      COLS.forEach((c) => {
        let cls = `c${c} r${r}`;
        let v = '';
        if (r === 1 && c === 'B') { cls += ' ov ttl'; v = L('2026년 12월 원자재 발주 목록', 'Raw material orders — December 2026'); }
        if (r === 2 && c === 'B') { cls += ' ov sub'; v = L('공급업체: (주)한빛부품 (100245) · 작성: 구매팀 김민지 · 2026-12-11', 'Vendor: Hanbit Parts Co. (100245) · Prepared by: Purchasing, M. Kim · 2026-12-11'); }
        if (r === FIRST - 1 && c !== 'A') {
          cls += ' th';
          v = (EN ? { B: 'Material', C: 'Description', D: 'Spec', E: 'Qty', F: 'Unit', G: 'Price', H: 'Amount', I: 'Due', J: 'Status', K: 'Note' } : { B: '자재번호', C: '품명', D: '규격', E: '수량', F: '단위', G: '단가', H: '금액', I: '납기', J: '상태', K: '비고' })[c];
        }
        if (o && c !== 'A') {
          cls += band;
          const amt = o.q * o.p;
          v = {
            B: o.m, C: o.d, D: o.sp, E: fmt(o.q), F: 'EA', G: fmt(o.p), H: fmt(amt),
            I: '2026-' + o.due.replace('/', '-'), J: `<b>${o.st}</b>`, K: o.hot ? L('오전 입고', 'AM delivery') : '',
          }[c];
          if ('EGH'.includes(c)) cls += ' num';
          if (c === 'B') cls += ' code';
          if (c === 'H') cls += ' bar';
          if (c === 'J') cls += ' st' + (o.hot ? ' st--hot' : '');
          if ('BCDEFGHI'.includes(c)) {
            cls += ' rng';
            if (r === FIRST) cls += ' rng-t';
            if (r === last) cls += ' rng-b';
            if (c === 'B') cls += ' rng-l';
            if (c === 'I') cls += ' rng-r';
            if (c === 'B' && r === FIRST) cls += ' act r-first';
            if (c === 'I' && r === last) cls += ' r-last';
          }
          if (c === 'H') { h += `<span class="${cls}" style="--bar:${Math.round((amt / maxAmt) * 92)}%">${v}</span>`; return; }
        }
        if (r === last + 1 && c !== 'A') {
          cls += ' tot';
          if (c === 'C') v = L('합계', 'Total');
          if (c === 'E') { cls += ' num'; v = fmt(ORDER.reduce((a, x) => a + x.q, 0)); }
          if (c === 'H') { cls += ' num'; v = fmt(TOTAL); }
        }
        if (r === last + 3 && c === 'B') { cls += ' ov note'; v = L('※ 포장 박스(대)는 긴급 — 12/16 오전 입고 요청. 단가는 2026 하반기 계약 단가 기준.', '※ Shipping boxes are urgent — delivery on 12/16 morning. Prices follow the H2 2026 contract.'); }
        h += `<span class="${cls}">${v}</span>`;
      });
    }
    grid.innerHTML = h;
    $$('.hsel', grid).forEach((el) => el.classList.add('sel'));
    $$('.hrsel', grid).forEach((el) => el.classList.add('rsel'));

    const items = $('[data-items]');
    if (!items) return;
    const head = EN
      ? ['', 'S', 'Item', 'A', 'I', 'Material', 'Short Text', 'PO Quantity', 'OUn', 'C', 'Deliv. Date', 'Net Price', 'Curr.', 'Per', 'Matl Group', 'Plant']
      : ['', 'S', '품목', 'A', 'I', '자재', '내역', 'PO 수량', 'OUn', 'C', '납품일', '순가격', '통화', '가격단위', '자재그룹', '플랜트'];
    let s = '<div class="sap__row th">' + head.map((x, j) => `<span class="${j === 7 || j === 11 || j === 13 ? 'num' : ''}">${x}</span>`).join('') + '</div>';
    for (let i = 0; i < SAP_ROWS; i++) {
      const o = ORDER[i];
      const v = (x) => (o ? `<span class="v">${x}</span>` : '');
      s += `<div class="sap__row" data-row="${i}"><span class="sel"></span><span class="st"></span><span class="num">${v((i + 1) * 10)}</span><span></span><span></span>`
        + `<span>${v(o ? o.m : '')}</span><span>${v(o ? o.d : '')}</span>`
        + `<span class="num">${v(o ? fmt(o.q) : '')}</span><span>${v(o ? 'EA' : '')}</span><span class="dim">D</span>`
        + `<span>${v(o ? '2026.' + o.due.replace('/', '.') : '')}</span>`
        + `<span class="num">${v(o ? fmt(o.p) : '')}</span><span class="dim">KRW</span><span class="num">${v(o ? '1' : '')}</span>`
        + `<span>${v(o ? o.g : '')}</span><span>${v(o ? '1000' : '')}</span></div>`;
    }
    items.innerHTML = s;
    // Column classes (k0…k15) let narrow screens drop SAP columns.
    $$('.sap__row', items).forEach((r) => [...r.children].forEach((c, j) => c.classList.add('k' + j)));
  }  /* ---------- story: hero → app window → 놓고, 말하면, 움직인다. ---------- */
  const S = {};
  let M = null;

  function initStory() {
    S.story = $('.story');
    if (!S.story) return false;
    S.pin = $('.story__pin');
    S.hero = $('.hero');
    S.hint = $('.scrollhint');
    S.archL = $('.arch--l');
    S.archR = $('.arch--r');
    S.lFinal = $('.arch--l .arch__final');
    S.rFinal = $('.arch--r .arch__final');
    S.lShade = $('.arch--l .arch__shade');
    S.rShade = $('.arch--r .arch__shade');
    S.slotL = $('.slot--l');
    S.slotR = $('.slot--r');
    S.chap = $('.chap');
    S.words = $$('.chap__line .w');
    S.descs = $$('.chap__desc');
    S.num = $('[data-chap-num]');
    S.stage = $('.stage');
    S.win = $('.win');
    S.dock = $('.dock');
    S.chat = $('.chat');
    S.region = $('.region');
    S.sapw = $('.appwin--sap');
    S.xlw = $('.appwin--xl');
    S.tabSap = $('.apptab--sap');
    S.tabXl = $('.apptab--xl');
    S.regionApp = $('[data-region-app]');
    S.rFirst = $('.xl__grid .r-first');
    S.agg = $('[data-xl-agg]');
    S.itemSel = $('[data-item-sel]');
    S.name = $('[data-name]');
    S.formula = $('[data-formula]');
    S.vendor = $('[data-vendor]');
    S.rows = $$('[data-row]');
    S.sapStatus = $('[data-sap-status]');
    S.save = $('.sap__save');
    S.cursor = $('.cursor');
    S.target = $('[data-target]');
    S.targetP = $('[data-target-p]');
    S.status = $('[data-status]');
    S.field = $('.chat__field');
    S.typed = $('[data-typed]');
    S.sheet = $('.sheet');
    S.dim = $('.story__dim');
    S.log = $('.chat__log');
    S.scroll = $('.chat__scroll');
    S.k = {};
    $$('[data-k]', S.stage).forEach((el) => { S.k[el.dataset.k] = el; });
    return true;
  }

  function offsetIn(el, root) {
    let x = 0;
    let y = 0;
    let n = el;
    while (n && n !== root) {
      x += n.offsetLeft;
      y += n.offsetTop;
      n = n.offsetParent;
    }
    return { x, y };
  }

  function measureStory() {
    const cs = getComputedStyle(doc);
    const vw = doc.clientWidth;
    const vh = S.pin.clientHeight;
    const navH = parseFloat(cs.getPropertyValue('--nav-h')) || 72;
    const padX = parseFloat(cs.getPropertyValue('--pad-x')) || 64;
    const maxW = (parseFloat(cs.getPropertyValue('--maxw')) || 1360) - 2 * padX;
    const W = S.stage.offsetWidth;
    const H = S.stage.offsetHeight;
    const compact = W < 500;
    const top = navH + (compact ? 6 : 12);
    const gap = compact ? 14 : 22;
    const bottom = compact ? 14 : 30;
    const availW = Math.min(vw - 2 * (compact ? 14 : padX), maxW);
    const maxS = compact ? 1.25 : 1.1;

    // Undo the motion that would skew the measurement.
    setStyle(S.pin, 'transform', 'none');
    setStyle(S.hero, 'transform', 'none');

    // The header sits right above the window. It is as wide as the window, but never narrower than
    // ~520px (or the available width); a narrow header stacks its columns, a short screen drops the
    // description (the sr-only list keeps the text). Its height changes the scale, so iterate.
    tog(S.chap, 'chap--short', vh < 640);
    const minHeadW = Math.min(availW, 520);
    const fitScale = (chapH) => Math.min(availW / W, (vh - top - chapH - gap - bottom) / H, maxS);
    const layoutHead = (scale) => {
      const w = Math.round(Math.max(minHeadW, W * scale));
      S.chap.style.width = w + 'px';
      tog(S.chap, 'chap--stack', w < 720);
      return { w, h: S.chap.offsetHeight };
    };
    let s = Math.min(availW / W, maxS);
    let head = layoutHead(s);
    for (let i = 0; i < 6; i++) {
      const next = fitScale(head.h);
      const done = Math.abs(next - s) < 0.001;
      s = next;
      head = layoutHead(s);
      if (done) break;
    }
    s = Math.max(0.15, fitScale(head.h));
    const sw = W * s;
    const sh = H * s;
    const x = Math.round((vw - sw) / 2);
    const free = vh - top - head.h - gap - bottom - sh;
    const y = Math.round(top + head.h + gap + Math.max(0, free / 2));
    S.chap.style.left = Math.round((vw - head.w) / 2) + 'px';
    S.chap.style.top = Math.round(y - gap - head.h) + 'px';
    S.stage.style.transform = `translate(${x}px, ${y}px) scale(${s.toFixed(5)})`;

    const pinR = S.pin.getBoundingClientRect();
    const rel = (r) => ({ x: r.left - pinR.left, y: r.top - pinR.top, w: r.width, h: r.height });
    const toPin = (el) => {
      const o = offsetIn(el, S.stage);
      return { x: x + o.x * s, y: y + o.y * s, w: el.offsetWidth * s, h: el.offsetHeight * s };
    };
    const center = (el) => {
      const o = offsetIn(el, S.stage);
      return { x: o.x + el.offsetWidth / 2, y: o.y + el.offsetHeight / 2 };
    };
    const xo = offsetIn(S.xlw, S.stage);
    const sy = window.scrollY;
    const storyTop = S.story.getBoundingClientRect().top + sy;
    const sheetTop = S.sheet.getBoundingClientRect().top + sy;

    M = {
      vw, vh, W, H, s, x, y, compact,
      aL: rel(S.slotL.getBoundingClientRect()),
      aR: rel(S.slotR.getBoundingClientRect()),
      fL: toPin(S.region),
      fR: toPin(S.chat),
      rL: 14 * s,
      rR: 16 * s,
      // Both app windows dock into the same spot under the tab strip.
      xl: { x: xo.x, y: xo.y, w: S.xlw.offsetWidth, h: S.xlw.offsetHeight },
      regionC: center(S.region),
      storyTop,
      coverStart: sheetTop - vh,
      coverEnd: sheetTop,
    };
    M.span = Math.max(1, M.coverStart - M.storyTop);
    // The points the AI's pointer visits (hidden windows keep their layout, so they measure fine).
    // Narrow screens drop some columns: aim at the last bottom cell of the range that is still shown.
    const shown = $$('.xl__grid .rng-b').filter((el) => el.offsetParent);
    const r1 = center(S.rFirst);
    const r2 = center(shown[shown.length - 1] || S.rFirst);
    M.rng = { x: (r1.x + r2.x) / 2, y: (r1.y + r2.y) / 2 };
    M.tabSap = center(S.tabSap);
    M.vendor = center(S.vendor);
    M.row0 = center(S.rows[0]);
    M.rowH = S.rows[0].offsetHeight;
    // Chat log auto-scroll: where each message ends inside the scroller (layout px, before scaling).
    M.logH = S.log.clientHeight;
    M.logItems = ['user', 's1', 's2', 's3', 's4', 'answer', 'result'].map((k) => {
      const el = S.k[k];
      return { el, bottom: offsetIn(el, S.scroll).y + el.offsetHeight };
    });
    forgetStyle(S.pin, 'transform');
    forgetStyle(S.hero, 'transform');
    lastP = -1;
  }

  function drawArch(el, a, f, t, endR) {
    const x = lerp(a.x, f.x, t);
    const y = lerp(a.y, f.y, t);
    const w = lerp(a.w, f.w, t);
    const h = lerp(a.h, f.h, t);
    const r0 = a.w / 2;
    const r = [lerp(r0, endR[0], t), lerp(r0, endR[1], t), lerp(0, endR[2], t), lerp(0, endR[3], t)]
      .map((v) => Math.min(v, w / 2, h / 2).toFixed(2) + 'px');
    setStyle(el, 'transform', `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`);
    setStyle(el, 'width', w.toFixed(2) + 'px');
    setStyle(el, 'height', h.toFixed(2) + 'px');
    setStyle(el, 'borderRadius', r.join(' '));
  }

  // Reduced motion: jump between a few still frames instead of scrubbing.
  function quantize(p) {
    if (p < 0.1) return 0;
    if (p < 0.3) return 0.24;
    if (p < 0.44) return 0.43;
    if (p < 0.6) return 0.585;
    return 1;
  }

  function pulseCursor() {
    if (RM) return;
    S.cursor.classList.remove('is-click');
    void S.cursor.offsetWidth;
    S.cursor.classList.add('is-click');
  }

  let lastP = -1;
  let lastCover = -1;
  let chapIdx = 0;
  let prevC3 = 0;

  function renderStory(scroll) {
    const raw = clamp((scroll - M.storyTop) / M.span);
    const p = RM ? quantize(raw) : raw;
    const cover = clamp((scroll - M.coverStart) / Math.max(1, M.coverEnd - M.coverStart));
    if (p === lastP && cover === lastCover) return;
    lastP = p;
    lastCover = cover;

    // Hand-off to the light sheet that slides over the pinned story.
    setStyle(S.pin, 'transform', cover > 0 && !RM ? `scale(${(1 - 0.05 * cover).toFixed(4)})` : 'none');
    setStyle(S.dim, 'opacity', (cover * 0.6).toFixed(3));

    // 1. Hero copy leaves.
    const hp = seg(p, 0.015, 0.11);
    setStyle(S.hero, 'opacity', (1 - hp).toFixed(3));
    setStyle(S.hero, 'transform', hp > 0 ? `translate3d(0, ${(-80 * easeIn(hp)).toFixed(1)}px, 0) scale(${(1 - 0.04 * hp).toFixed(4)})` : 'none');
    setStyle(S.hero, 'visibility', hp >= 1 ? 'hidden' : 'visible');
    setStyle(S.hint, 'opacity', (1 - seg(p, 0, 0.02)).toFixed(3));

    // 2. The two lit windows of the icon grow into the region and the chat panel.
    const tL = ease(seg(p, 0.03, 0.19));
    const tR = ease(seg(p, 0.045, 0.2));
    drawArch(S.archL, M.aL, M.fL, tL, [M.rL, M.rL, M.rL, M.rL]);
    drawArch(S.archR, M.aR, M.fR, tR, M.compact ? [0, 0, M.rR, M.rR] : [0, 0, M.rR, 0]);
    setStyle(S.lShade, 'opacity', (1 - seg(tL, 0, 0.6)).toFixed(3));
    setStyle(S.rShade, 'opacity', (1 - seg(tR, 0, 0.6)).toFixed(3));
    setStyle(S.lFinal, 'opacity', seg(p, 0.14, 0.2).toFixed(3));
    // The lime window "switches off" with a blind sliding down, not a muddy crossfade.
    setStyle(S.rFinal, 'transform', `translate3d(0, ${(-101 + 101 * ease(seg(p, 0.17, 0.2))).toFixed(2)}%, 0)`);
    const archO = 1 - seg(p, 0.205, 0.232);
    setStyle(S.archL, 'opacity', archO.toFixed(3));
    setStyle(S.archR, 'opacity', archO.toFixed(3));
    setStyle(S.archL, 'visibility', archO > 0 ? 'visible' : 'hidden');
    setStyle(S.archR, 'visibility', archO > 0 ? 'visible' : 'hidden');

    // 3. The window frame forms around them (a clip that opens outward), then the real panes take over.
    const shell = seg(p, 0.15, 0.2);
    const open = easeOut(shell);
    setStyle(S.win, 'opacity', seg(shell, 0, 0.35).toFixed(3));
    setStyle(S.win, 'clipPath', shell < 1 ? `inset(${(9 * (1 - open)).toFixed(2)}% ${(7 * (1 - open)).toFixed(2)}% round ${(16 + 40 * (1 - open)).toFixed(1)}px)` : 'none');
    const swap = seg(p, 0.2, 0.225).toFixed(3);
    setStyle(S.dock, 'opacity', swap);
    setStyle(S.chat, 'opacity', swap);

    // Chapter header: the slogan lights up word by word.
    const ch = seg(p, 0.2, 0.24);
    setStyle(S.chap, 'opacity', ch.toFixed(3));
    setStyle(S.chap, 'transform', ch < 1 ? `translate3d(0, ${((1 - easeOut(ch)) * 14).toFixed(1)}px, 0)` : 'none');
    const idx = p < 0.43 ? 1 : p < 0.59 ? 2 : 3;
    if (idx !== chapIdx) {
      chapIdx = idx;
      S.words.forEach((w, i) => tog(w, 'on', i < idx));
      S.descs.forEach((d, i) => tog(d, 'on', i + 1 === idx));
      setText(S.num, '0' + idx);
    }

    // Chapter 1 — 놓고: the SAP window is dragged in and docks; then the Excel window joins it as a second tab.
    const c1 = seg(p, 0.25, 0.42);
    const c3 = seg(p, 0.6, 0.96);
    const X = M.xl;
    const drag = (t, from) => {
      const hover = { x: X.x + X.w * 0.05, y: X.y + X.h * 0.05, k: 0.88 };
      const appear = seg(t, 0, 0.08);
      const dk = t >= 0.66;
      let x;
      let y;
      let k;
      if (!dk) {
        const d = ease(seg(t, 0.1, 0.62));
        x = lerp(from.x, hover.x, d);
        y = lerp(from.y, hover.y, d) - Math.sin(Math.PI * d) * (M.compact ? 30 : 60) + (1 - appear) * 24;
        k = lerp(from.k, hover.k, d);
      } else {
        const n = easeOut(seg(t, 0.66, 0.8));
        x = lerp(hover.x, X.x, n);
        y = lerp(hover.y, X.y, n);
        k = lerp(hover.k, 1, n);
      }
      return { t, x, y, k, appear, docked: dk, hover: t >= 0.42 && !dk, settled: seg(t, 0.66, 0.8) >= 1 };
    };
    const A = drag(seg(c1, 0, 0.47), M.compact ? { x: M.W * 0.3, y: M.H * 0.6, k: 0.6 } : { x: M.W * 0.5, y: M.H * 0.5, k: 0.6 });
    const B = drag(seg(c1, 0.5, 0.97), M.compact ? { x: M.W * 0.18, y: M.H * 0.52, k: 0.6 } : { x: M.W * 0.6, y: M.H * 0.34, k: 0.6 });
    const docked = A.docked;
    const active = c3 >= 0.28 ? 'sap' : B.docked ? 'xl' : A.docked ? 'sap' : '';
    tog(S.stage, 'is-hover', A.hover);
    tog(S.dock, 'is-hover2', B.hover);
    tog(S.stage, 'is-docked', docked);
    tog(S.dock, 'd1', docked);
    tog(S.tabSap, 'on', A.docked);
    tog(S.tabXl, 'on', B.docked);
    tog(S.sapw, 'is-docked', A.settled);
    tog(S.xlw, 'is-docked', B.settled);
    setText(S.regionApp, B.docked ? L(' · 앱 2개', ' · 2 apps') : docked ? L(' · 앱 1개', ' · 1 app') : '');
    if (S.dock.dataset.app !== active) S.dock.dataset.app = active;
    const place = (el, w, on) => {
      setStyle(el, 'visibility', on ? 'visible' : 'hidden');
      setStyle(el, 'opacity', w.appear.toFixed(3));
      setStyle(el, 'transform', w.settled ? 'none' : `translate(${(w.x - X.x).toFixed(2)}px, ${(w.y - X.y).toFixed(2)}px) scale(${w.k.toFixed(4)})`);
    };
    // A docked app that is not the active tab hides, like a background tab.
    place(S.sapw, A, A.appear > 0 && (!A.settled || !B.settled || active === 'sap'));
    place(S.xlw, B, B.appear > 0 && (!B.settled || active === 'xl'));    // Chapter 2 — 말하면: the request is typed and sent.
    const c2 = seg(p, 0.44, 0.58);
    const sent = c2 >= 0.74;
    const nChars = sent ? 0 : Math.round(seg(c2, 0.06, 0.62) * MSG.length);
    setText(S.typed, MSG.slice(0, nChars));
    tog(S.field, 'has-text', nChars > 0);
    tog(S.field, 'is-typing', !sent && c2 > 0.02 && !RM);
    tog(S.stage, 'is-sent', sent);
    tog(S.k.user, 'on', sent);

    // Chapter 3 — 움직인다: the AI clicks, types and answers.
    const busy = c3 >= 0.02 && c3 < 0.74;
    tog(S.stage, 'is-busy', busy);
    let status = '';
    if (sent && c3 < 0.02) status = L('생각 중…', 'Thinking…');
    else if (busy) status = L('실행 중…', 'Working…');
    if (status) setText(S.status, status);
    tog(S.k.status, 'on', !!status);

    // Read the order list in Excel, switch to the SAP tab, fill in the vendor and the items. No save: the AI asks first.
    const onSap = active === 'sap';
    setText(S.target, !active ? L('없음', 'None') : onSap ? L('구매 오더 생성 - SAP', 'Create Purchase Order - SAP') : L('발주목록.xlsx - Excel', 'purchase-orders.xlsx - Excel'));
    setText(S.targetP, !active ? '' : onSap ? 'SAPLOGON.EXE' : 'EXCEL.EXE');
    const read = c3 >= 0.1;
    tog(S.xlw, 'show-rng', read);
    setText(S.name, read ? 'B5' : 'A1');
    setText(S.formula, read ? ORDER[0].m : '');
    setText(S.agg, read ? AGG : '');
    tog(S.k.s1, 'on', c3 >= 0.16);
    tog(S.k.s2, 'on', c3 >= 0.28);
    const vChars = Math.round(seg(c3, 0.37, 0.45) * 6);
    const vDone = c3 >= 0.46;
    setText(S.vendor, vDone ? VENDOR : VENDOR.slice(0, vChars));
    tog(S.vendor, 'focus', c3 >= 0.36 && !vDone);
    tog(S.vendor, 'filled', vDone);
    tog(S.k.s3, 'on', vDone);
    let filled = 0;
    S.rows.forEach((row, i) => {
      const on = i < ORDER.length && c3 >= 0.55 + 0.04 * i;
      if (on) filled = i + 1;
      tog(row, 'on', on);
      tog(row, 'new', on);
    });
    S.rows.forEach((row, i) => tog(row, 'focus', c3 >= 0.53 && c3 < 0.72 && i === Math.min(filled, ORDER.length - 1)));
    const cur0 = filled ? ORDER[filled - 1] : null;
    setText(S.itemSel, cur0 ? `${filled} [ ${filled * 10} ] ${cur0.m} , ${cur0.d}` : '');
    tog(S.k.s4, 'on', c3 >= 0.69);
    const checked = c3 >= 0.72;
    setText(S.sapStatus, checked ? L(`품목 ${ORDER.length}건 입력 · 합계 ${TOTAL_TXT} KRW · 저장 전`, `${ORDER.length} items entered · total ${TOTAL_TXT} KRW · not saved`) : '');
    tog(S.sapStatus, 'ok', checked);
    tog(S.k.answer, 'on', c3 >= 0.78);
    tog(S.k.result, 'on', c3 >= 0.86);
    // Keep the newest message in view, like a chat that scrolls itself.
    let lastBottom = 0;
    M.logItems.forEach((it) => { if (it.el.classList.contains('on')) lastBottom = Math.max(lastBottom, it.bottom); });
    const shift = Math.max(0, Math.ceil(lastBottom - M.logH + 4));
    setStyle(S.scroll, 'transform', shift ? `translate3d(0, ${-shift}px, 0)` : 'none');

    // The cursor: the user's drag in chapter 1, the AI's clicks in chapter 3.
    let cur = null;
    const G = c1 < 0.5 ? A : B;
    if (!RM && G.t > 0.04 && G.t < 0.9 && c3 === 0) {
      const gx = G.x + 120 * G.k;
      const gy = G.y + 13 * G.k;
      if (!G.docked) {
        cur = { x: gx, y: gy, o: seg(G.t, 0.04, 0.12) };
      } else {
        const m = easeOut(seg(G.t, 0.66, 0.9));
        cur = { x: gx + m * 40, y: gy + m * 70, o: 1 - seg(G.t, 0.72, 0.9) };
      }
    } else if (!RM && c3 > 0 && c3 < 0.8) {
      const start = { x: M.regionC.x, y: M.regionC.y + 40 };
      let cx;
      let cy;
      const path = [start, M.rng, M.tabSap, M.vendor, M.row0];
      const legs = [[0.03, 0.12], [0.18, 0.27], [0.3, 0.35], [0.48, 0.52]];
      let k = 0;
      while (k < legs.length - 1 && c3 >= legs[k + 1][0]) k++;
      const t = ease(seg(c3, legs[k][0], legs[k][1]));
      cx = lerp(path[k].x, path[k + 1].x, t);
      cy = lerp(path[k].y, path[k + 1].y, t);
      if (c3 >= 0.53) {
        // The pointer steps down the rows as they fill, then leaves the table in view.
        const d = Math.min(filled, ORDER.length) * (M.rowH || 0);
        cx += 40 * easeOut(seg(c3, 0.53, 0.6));
        cy += d;
      }
      cur = { x: cx, y: cy, o: Math.min(seg(c3, 0, 0.04), 1 - seg(c3, 0.66, 0.78)) };
    }
    if (cur) {
      setStyle(S.cursor, 'opacity', cur.o.toFixed(3));
      setStyle(S.cursor, 'transform', `translate3d(${(cur.x - 5).toFixed(1)}px, ${(cur.y - 3).toFixed(1)}px, 0)`);
    } else {
      setStyle(S.cursor, 'opacity', '0');
    }
    [0.28, 0.36, 0.53].forEach((at) => { if (prevC3 < at && c3 >= at) pulseCursor(); });
    prevC3 = c3;
  }

  /* ---------- word-by-word headline highlight ---------- */
  function splitWords(el) {
    const text = el.textContent.replace(/\s+/g, ' ').trim();
    el.textContent = '';
    const spans = [];
    text.split(' ').forEach((word, i) => {
      if (i) el.appendChild(document.createTextNode(' '));
      const s = document.createElement('span');
      s.className = 'wd';
      s.textContent = word;
      el.appendChild(s);
      spans.push(s);
    });
    return spans;
  }

  /* ---------- scrubbed demos ---------- */
  function renderMulti(el, q) {
    const tabs = el._tabs || (el._tabs = $$('.mtab', el));
    const steps = el._steps || (el._steps = $$('[data-ms]', el));
    const switched = q >= 0.3;
    tog(tabs[0], 'on', !switched);
    tog(tabs[1], 'on', switched);
    tog(tabs[0], 'ai-on', q >= 0.06 && !switched);
    tog(tabs[1], 'ai-on', switched && q < 0.92);
    tog(el, 'app-2', switched);
    tog(el, 'sel-all', q >= 0.12 && !switched);
    tog(el, 'picked', q >= 0.44);
    tog(el, 'attedit', q >= 0.56);
    tog(el, 'pasted', q >= 0.72);
    [0.12, 0.3, 0.44, 0.56, 0.72].forEach((t, i) => tog(steps[i], 'on', q >= t));
  }

  function renderTimeline(el, q) {
    if (!el._me) {
      const read = (b) => ({ el: b, x: parseFloat(b.style.getPropertyValue('--x')), w: parseFloat(b.style.getPropertyValue('--w')) });
      el._me = $$('.tl__lane--me .tl__track i', el).map(read);
      el._ai = $$('.tl__lane--ai .tl__track i', el).map(read);
      el._notes = $$('.tl__note', el).map((n) => ({ el: n, at: parseFloat(n.dataset.at) }));
    }
    el.style.setProperty('--p', q.toFixed(4));
    const x = q * 100;
    el._me.forEach((b) => tog(b.el, 'past', x >= b.x + b.w));
    el._ai.forEach((b) => {
      tog(b.el, 'now', x >= b.x && x < b.x + b.w);
      tog(b.el, 'past', x >= b.x + b.w);
    });
    el._notes.forEach((n) => tog(n.el, 'on', q >= n.at));
  }

  /* ---------- wiring ---------- */
  const nav = $('.nav');
  const themed = $$('[data-theme]').filter((el) => el !== nav);
  const kickers = $$('.kicker').map((k) => ({ k, sec: k.closest('section') }));
  const scrubs = $$('[data-scrub]');
  let words = [];

  let hasStory = false;
  let needMeasure = true;
  let ticking = false;
  let lastW = 0;
  let lastH = 0;

  function update() {
    const vh = window.innerHeight;
    const scroll = window.scrollY;
    const storyOn = hasStory && !mqStatic.matches;
    if (needMeasure && storyOn) {
      needMeasure = false;
      measureStory();
    }

    // Reads first …
    const navH = nav ? nav.offsetHeight : 0;
    const probe = navH / 2;
    let theme = 'dark';
    for (const el of themed) {
      const r = el.getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) theme = el.dataset.theme;
    }
    const kick = kickers.map(({ sec }) => {
      if (!sec) return false;
      const r = sec.getBoundingClientRect();
      return r.top < vh * 0.55 && r.bottom > vh * 0.45;
    });
    const wordRects = words.map((w) => w.el.getBoundingClientRect());
    const scrubRects = scrubs.map((el) => el.getBoundingClientRect());

    // … then writes.
    if (nav) {
      if (nav.dataset.theme !== theme) nav.dataset.theme = theme;
      tog(nav, 'is-scrolled', scroll > 8);
    }
    kickers.forEach(({ k }, i) => tog(k, 'lit', kick[i]));

    words.forEach((w, i) => {
      const r = wordRects[i];
      if (r.bottom < -80 || r.top > vh + 80) return;
      const prog = RM ? 1 : clamp((vh * 0.88 - r.top) / (vh * 0.48));
      const lit = prog * (w.spans.length + 1.5);
      if (Math.abs(lit - w.last) < 0.01) return;
      w.last = lit;
      w.spans.forEach((s, j) => setStyle(s, 'opacity', (0.16 + 0.84 * clamp(lit - j)).toFixed(3)));
    });

    scrubs.forEach((el, i) => {
      const r = scrubRects[i];
      if (r.bottom < -200 || r.top > vh + 200) return;
      const q = RM ? 1 : clamp((vh * 0.8 - r.top) / (r.height * 0.55 + vh * 0.35));
      if (q === el._q) return;
      el._q = q;
      if (el.dataset.scrub === 'multi') renderMulti(el, q);
      else if (el.dataset.scrub === 'timeline') renderTimeline(el, q);
    });

    if (storyOn && scroll < M.coverEnd + vh) renderStory(scroll);
  }

  function schedule() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      ticking = false;
      update();
    });
  }

  function remeasure() {
    needMeasure = true;
    words.forEach((w) => { w.last = -1; });
    scrubs.forEach((el) => { el._q = -1; });
    schedule();
  }

  function init() {
    fillRelease();
    initSkills();
    buildGrid();
    hasStory = initStory();

    words = $$('.words').map((el) => ({ el, spans: splitWords(el), last: -1 }));

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add('in');
          io.unobserve(e.target);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
      $$('.rv').forEach((el) => io.observe(el));
    } else {
      $$('.rv').forEach((el) => el.classList.add('in'));
    }

    lastW = window.innerWidth;
    lastH = window.innerHeight;
    update();
    if (hasStory) S.story.classList.add('is-ready');

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      // Mobile toolbars change the height while scrolling; the pin uses svh, so ignore those.
      if (coarse && w === lastW && Math.abs(h - lastH) < 160) { schedule(); return; }
      lastW = w;
      lastH = h;
      remeasure();
    });
    window.addEventListener('load', remeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
    const onReduce = (e) => {
      RM = e.matches;
      chapIdx = 0;
      remeasure();
    };
    if (mqReduce.addEventListener) mqReduce.addEventListener('change', onReduce);
    else if (mqReduce.addListener) mqReduce.addListener(onReduce);
    if (mqStatic.addEventListener) mqStatic.addEventListener('change', remeasure);
    else if (mqStatic.addListener) mqStatic.addListener(remeasure);
  }

  init();
})();
