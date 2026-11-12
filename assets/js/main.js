/* morvi homepage — scroll choreography. Vanilla JS, no dependencies. */
(() => {
  'use strict';

  const doc = document.documentElement;
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Very short screens (phone landscape, 200% zoom) get a static hero instead of the pinned story (CSS too).
  const mqStatic = window.matchMedia('(max-height: 520px)');
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  let RM = mqReduce.matches;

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
    const copies = $$('[data-copy]');
    if (!R || !SHA256.test(R.sha256 || '')) {
      doc.dataset.dl = 'zip';
      copies.forEach((b) => { b.hidden = true; });
      return;
    }
    // The big button downloads the installer; the ZIP stays for developers. An older release: the ZIP only.
    const setup = releaseSetup(R);
    const main = setup || R;
    doc.dataset.dl = setup ? 'setup' : 'zip';
    const set = (k, v) => $$(`[data-rel="${k}"]`).forEach((el) => setText(el, v));
    set('version', 'v' + R.version);
    set('commit', R.commit);
    set('date', R.commitDate);
    set('sha', main.sha256);
    set('size', formatBytes(main.bytes));
    set('zip-sha', R.sha256);
    set('zip-size', formatBytes(R.bytes));
    const point = (a, file) => {
      a.href = file + '?v=' + encodeURIComponent(R.commit);
      a.download = String(file).split('/').pop();
    };
    $$('[data-dl-link]').forEach((a) => point(a, main.file));
    $$('[data-dl-zip]').forEach((a) => point(a, R.file));
    copies.forEach((btn) => {
      const value = btn.dataset.copy === 'zip-sha' ? R.sha256 : main.sha256;
      const label = $('[data-copy-label]', btn);
      btn.addEventListener('click', async () => {
        let done = '복사됨';
        try {
          await navigator.clipboard.writeText(value);
        } catch (e) {
          const code = $(`[data-rel="${btn.dataset.copy}"]`, btn.parentElement);
          const range = document.createRange();
          range.selectNodeContents(code);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          done = '선택됨';
        }
        setText(label, done);
        setTimeout(() => { setText(label, '복사'); }, 1600);
      });
    });
  }

  /* ---------- app skills (downloads/skills/index.json, made with release.js by build-release.ps1) ---------- */
  const LANGS = { ko: '한국어', en: '영어', ja: '일본어', zh: '중국어', de: '독일어', fr: '프랑스어', es: '스페인어',
    it: '이탈리아어', pt: '포르투갈어', ru: '러시아어', vi: '베트남어', th: '태국어', id: '인도네시아어' };
  const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const SKILL_PATH = /^downloads\/skills\/[a-z0-9_-]+(?:\/SKILL\.md|\.zip)$/;
  const strings = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && x) : []);
  const count = (n) => (typeof n === 'number' && isFinite(n) && n >= 0 ? Math.round(n) : 0);
  const some = (items, max = 2) => items.slice(0, max).join(', ') + (items.length > max ? ` 외\u00a0${items.length - max}개` : '');
  const languageName = (code) => LANGS[String(code || '').split(/[-_]/)[0].toLowerCase()] || String(code || '');

  // "약 520 토큰" like the app's 스킬 page: tens from 100 up, halves to even (Python's round).
  function tokenText(n) {
    let v = count(n);
    if (v >= 100) {
      const f = Math.floor(v / 10);
      const d = v - f * 10;
      v = (d > 5 || (d === 5 && f % 2 === 1) ? f + 1 : f) * 10;
    }
    return '약 ' + fmt(v) + ' 토큰';
  }

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function cleanSkill(s) {
    if (!s || typeof s !== 'object' || !SKILL_NAME.test(s.name || '')) return null;
    if (!SKILL_PATH.test(s.file || '') || !SKILL_PATH.test(s.skillMd || '')) return null;
    const text = (v) => (typeof v === 'string' ? v : '');
    return {
      name: s.name, title: text(s.title) || s.name, version: text(s.version), author: text(s.author),
      language: text(s.language), license: text(s.license), processes: strings(s.processes), sites: strings(s.sites),
      titles: strings(s.titles), keywords: strings(s.keywords), priority: typeof s.priority === 'number' ? s.priority : 50,
      tokens: count(s.tokens), listTokens: count(s.listTokens), lineTokens: count(s.lineTokens), clipped: !!s.clipped,
      references: strings(s.references),
      file: s.file, bytes: count(s.bytes), skillMd: s.skillMd,
    };
  }

  // The app's "불러오는 때": "프로그램 EXCEL.EXE · 사이트 … · 창 제목 ‘…’ · 요청의 낱말 ‘…’ · 우선순위 60".
  function appliesText(s) {
    const parts = [];
    if (s.processes.length) parts.push('프로그램 ' + s.processes.join(', '));
    if (s.sites.length) parts.push('사이트 ' + s.sites.join(', '));
    if (s.titles.length) parts.push('창 제목 ' + s.titles.map((t) => `‘${t}’`).join(', '));
    if (s.keywords.length) parts.push('요청의 낱말 ' + s.keywords.map((k) => `‘${k}’`).join(', '));
    parts.push('우선순위 ' + s.priority);
    return parts.join(' · ');
  }

  const DL_ICON = 'M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14';
  function icon(d) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'i');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
    return svg;
  }

  function zipLink(s, ver, cls, label) {
    const a = node('a', cls);
    a.href = s.file + ver;
    a.download = s.name + '.zip';
    a.append(icon(DL_ICON), node('span', 'sr-only', s.title + ' 스킬 '), document.createTextNode(label),
      node('span', 'skc__size', formatBytes(s.bytes)));
    return a;
  }

  function skillCard(s, ver, open) {
    const li = node('li', 'skc');
    li.id = 'skill-' + s.name;  // index.html#skill-<name> opens its SKILL.md (the guide's links)
    const head = node('div', 'skc__head');
    head.append(node('h4', 'skc__t', s.title));
    if (s.version) head.append(node('span', 'skc__v', 'v' + s.version));
    const meta = node('dl', 'skc__meta');
    const row = (k, v) => {
      const d = node('div');
      d.append(node('dt', null, k), node('dd', null, v));
      meta.appendChild(d);
    };
    if (s.processes.length) row('프로그램', some(s.processes));
    if (s.sites.length) row('사이트', some(s.sites));
    if (!s.processes.length && !s.sites.length) row('창 제목', some(s.titles.concat(s.keywords)) || '—');
    row('언어', languageName(s.language) || '—');
    row('크기', tokenText(s.tokens));
    const act = node('div', 'skc__act');
    const view = node('button', 'skc__view');
    view.type = 'button';
    view.append(node('span', 'sr-only', s.title + ' '), document.createTextNode('SKILL.md 보기'));
    view.addEventListener('click', () => open(s, view));
    act.append(view, zipLink(s, ver, 'skc__zip', 'ZIP'));
    li.append(head, node('p', 'skc__name', s.name), meta, act);
    return li;
  }

  function initSkills() {
    const grid = $('[data-sk-grid]');
    if (!grid) return;
    const dlg = $('#skill-view');
    const V = {};
    if (dlg) $$('[data-v]', dlg).forEach((el) => { V[el.dataset.v] = el; });
    const R = window.MORVI_RELEASE;
    const texts = new Map();
    let opener = null;
    let showing = '';

    const fail = () => {
      const wrap = $('[data-sk-wrap]');
      if (wrap) wrap.hidden = true;
      $$('[data-sk-empty]').forEach((el) => el.classList.add('on'));
    };

    function view(info, ver, from) {
      if (!dlg || typeof dlg.showModal !== 'function') {
        window.location.href = info.path + ver;
        return;
      }
      setText(V.kicker, info.kicker);
      setText(V.title, info.title);
      setText(V.meta, info.meta);
      V.facts.replaceChildren(...info.facts.map(([k, v]) => {
        const d = node('div');
        d.append(node('dt', null, k), node('dd', null, v));
        return d;
      }));
      V.text.setAttribute('aria-label', info.title + ' SKILL.md');
      V.text.textContent = '불러오는 중…';
      V.foot.replaceChildren(...info.foot);
      V.foot.hidden = !info.foot.length;
      showing = info.path;
      opener = from;
      dlg.showModal();
      V.text.scrollTop = 0;
      if (!texts.has(info.path)) {
        texts.set(info.path, fetch(info.path + ver, { cache: 'no-cache' }).then((r) => {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.text();
        }));
      }
      texts.get(info.path).then(
        (t) => { if (showing === info.path) V.text.textContent = t.replace(/\r\n?/g, '\n'); },
        () => {
          texts.delete(info.path);
          if (showing === info.path) V.text.textContent = 'SKILL.md를 불러오지 못했습니다. 잠시 뒤에 다시 열어 보세요.';
        },
      );
    }

    if (dlg) {
      V.close.addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });  // the backdrop
      dlg.addEventListener('close', () => {
        showing = '';
        if (opener && document.contains(opener)) opener.focus();
        opener = null;
      });
    }

    fetch('downloads/skills/index.json' + (R && R.commit ? '?v=' + encodeURIComponent(R.commit) : ''), { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then((index) => {
        const all = (Array.isArray(index.skills) ? index.skills : []).map(cleanSkill).filter(Boolean);
        if (!all.length) throw new Error('no skills');
        if (R && R.commit && index.commit !== R.commit) {
          console.warn(`morvi: skills/index.json is of ${index.commit}, release.js of ${R.commit}; run build-release.ps1 again.`);
        }
        const ver = index.commit ? '?v=' + encodeURIComponent(index.commit) : '';
        const readsRefs = index.readsReferences ? '필요할 때만 읽음' : '모델에는 보내지 않음';
        const warnAt = count(index.warnTokens) || 800;
        const open = (s, from) => {
          const meta = [s.name, s.version && '버전 ' + s.version, s.author && '작성자 ' + s.author,
            languageName(s.language), s.license && '라이선스 ' + s.license].filter(Boolean).join(' · ');
          // the list of the reference files in the skill's section counts in its tokens, not against the size advice
          const when = s.clipped ? '길어서 앞부분만 들어감' : s.tokens - s.listTokens > warnAt ? '길어요'
            : '이 앱을 조작할 때 매 호출에 들어감';
          const facts = [['불러오는 때', appliesText(s)], ['크기', `${tokenText(s.tokens)} · ${when}`],
            ['한 줄 소개', `다른 앱을 조작할 때는 한 줄 소개만 들어감 · ${tokenText(s.lineTokens)}`]];
          if (s.references.length) {
            facts.push(['references/', `파일 ${s.references.length}개 · ${readsRefs}: `
              + s.references.map((p) => p.replace(/^references\//, '')).join(', ')]);
          }
          view({ kicker: 'SKILL.md', title: s.title, meta, facts, path: s.skillMd,
            foot: [zipLink(s, ver, 'btn btn--ink btn--sm', s.name + '.zip 다운로드')] }, ver, from);
        };
        all.sort((a, b) => (b.processes.length > 0) - (a.processes.length > 0) || b.priority - a.priority
          || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
        grid.replaceChildren(...all.map((s) => skillCard(s, ver, open)));
        // The "내 앱의 스킬" slot fills the last row: the columns it spans for 4, 3 and 2 columns (style.css).
        const wrap = $('[data-sk-wrap]');
        const yours = $('[data-sk-yours]');
        if (wrap && yours) {
          [4, 3, 2].forEach((c) => wrap.style.setProperty('--rest' + c, String(c - (all.length % c))));
          yours.hidden = false;
        }
        setText($('[data-sk-count]'), ` ${all.length}개`);
        const hint = $('[data-sk-hint]');
        if (hint) {
          hint.textContent = `옆으로 넘겨 ${all.length}개를 모두 보세요.`;
          hint.hidden = false;
        }
        setText($('[data-sk-ver]'), `morvi v${index.version} · ${index.commit} · ${index.commitDate}`);
        if (!index.guide) $$('[data-sk-guide]').forEach((a) => { a.hidden = true; });
        const tpl = $('[data-sk-template]');
        let openTemplate = null;
        if (tpl && typeof index.template === 'string' && SKILL_PATH.test(index.template)) {
          openTemplate = () => view({
            kicker: '템플릿', title: '스킬 템플릿', meta: 'skill_template/SKILL.md · "새 스킬"이 쓰는 템플릿',
            facts: [['새 스킬', 'morvi는 name과 morvi-title을 입력한 이름으로 바꿉니다.'],
              ['불러오는 때', '템플릿의 조건(myapp.exe, app.example.com)은 예시입니다. 그대로 두면, 스킬은 어느 앱에도 들어가지 않습니다.']],
            path: index.template, foot: [] }, ver, tpl);
          tpl.hidden = false;
          tpl.addEventListener('click', openTemplate);
        }
        // Deep links (the skills guide links here): #skill-<name> opens that skill, #skills-template the template.
        const fromHash = () => {
          if (dlg && dlg.open) return;
          if (location.hash === '#skills-template' && openTemplate) {
            tpl.scrollIntoView({ block: 'center', behavior: 'instant' });
            openTemplate();
            return;
          }
          const m = /^#skill-([a-z0-9-]+)$/.exec(location.hash);
          const s = m && all.find((x) => x.name === m[1]);
          const card = s && document.getElementById('skill-' + s.name);
          if (!card) return;
          card.scrollIntoView({ block: 'center', behavior: 'instant' });
          open(s, card.querySelector('.skc__view'));
        };
        fromHash();
        window.addEventListener('hashchange', fromHash);
      })
      .catch(fail);
  }

  /* ---------- the spreadsheet in the demo ---------- */
  const BRANCH = ['서울 본점', '강남점', '판교점', '부산점', '대구점', '인천점', '광주점', '대전점', '수원점', '울산점', '창원점', '제주점'];
  const OWNER = ['김민준', '이서연', '박지호', '최유진', '정하준', '강서윤', '조도윤', '윤지아', '장시우', '임하은', '한주원', '오채원'];
  const JAN = [22640000, 19870000, 17210000, 16950000, 14020000, 14310000, 12880000, 12470000, 15060000, 11540000, 9980000, 7920000];
  const MAR = [24180000, 21560000, 18940000, 17320000, 14870000, 15240000, 12630000, 13050000, 16480000, 11270000, 10140000, 8640000];
  const JAN_D = ['−3.1%', '+1.2%', '+2.4%', '−0.8%', '+3.3%', '+0.6%', '−1.9%', '+2.2%', '+1.1%', '−2.7%', '+0.4%', '+3.8%'];
  const MAR_D = ['+6.8%', '+8.5%', '+10.1%', '+2.2%', '+6.1%', '+6.5%', '−1.9%', '+4.7%', '+9.4%', '−2.3%', '+1.6%', '+9.1%'];
  const SUM = MAR.reduce((a, b) => a + b, 0); // 184,320,000 — the answer in the chat
  const MSG = '3월 시트 열고 매출 합계 내줘';
  const FORMULA = '=SUM(D2:D13)';

  function buildGrid() {
    const grid = $('[data-grid]');
    if (!grid) return;
    const cell = (cls, html, attr = '') => `<span class="${cls}"${attr}>${html}</span>`;
    const tone = (d) => (d.startsWith('+') ? 'up' : 'dn');
    let h = cell('hd', '');
    ['A', 'B', 'C', 'D', 'E'].forEach((c) => { h += cell(`hd c${c}`, c); });
    h += cell('hd', '1') + cell('th cA', '지점') + cell('th cB', '담당') + cell('th cC num', '전월 대비') + cell('th cD num', '매출(원)') + cell('cE', '');
    for (let i = 0; i < 12; i++) {
      const r = i + 2;
      const mid = r >= 5 && r <= 11 ? ' rmid' : '';
      const rng = ' rng' + (r === 2 ? ' rng-t' : '') + (r === 13 ? ' rng-b' : '');
      h += cell('hd' + mid, String(r)) + cell('cA' + mid, BRANCH[i]) + cell('cB' + mid, OWNER[i])
        + cell('cC num' + mid, `<span class="v1 ${tone(JAN_D[i])}">${JAN_D[i]}</span><span class="v3 ${tone(MAR_D[i])}">${MAR_D[i]}</span>`)
        + cell('cD num' + rng + mid, `<span class="v1">${fmt(JAN[i])}</span><span class="v3">${fmt(MAR[i])}</span>`)
        + cell('cE' + mid, '');
      if (r === 4) {
        h += cell('hd rowell', '⋮') + cell('cA rowell', '⋮') + cell('cB rowell', '') + cell('cC rowell', '') + cell('cD num rowell', '⋮') + cell('cE rowell', '');
      }
    }
    h += cell('hd', '14') + cell('th cA', '합계') + cell('cB', '') + cell('cC', '') + cell('cD num d14', '', ' data-d14') + cell('cE', '');
    grid.innerHTML = h;
  }

  /* ---------- story: hero → app window → 놓고, 말하면, 움직인다. ---------- */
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
    S.xl = $('.xl');
    S.tab3 = $('.xl__tab[data-tab="3"]');
    S.d14 = $('[data-d14]');
    S.name = $('[data-name]');
    S.formula = $('[data-formula]');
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
    const xo = offsetIn(S.xl, S.stage);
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
      xl: { x: xo.x, y: xo.y, w: S.xl.offsetWidth, h: S.xl.offsetHeight },
      tab3: center(S.tab3),
      d14: center(S.d14),
      regionC: center(S.region),
      storyTop,
      coverStart: sheetTop - vh,
      coverEnd: sheetTop,
    };
    M.span = Math.max(1, M.coverStart - M.storyTop);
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

    // Chapter 1 — 놓고: an Excel window is dragged in and snaps into the region.
    const c1 = seg(p, 0.25, 0.42);
    const docked = c1 >= 0.66;
    tog(S.stage, 'is-hover', c1 >= 0.42 && !docked);
    tog(S.stage, 'is-docked', docked);
    const X = M.xl;
    const from = M.compact ? { x: M.W * 0.26, y: M.H * 0.58, k: 0.6 } : { x: M.W * 0.58, y: M.H * 0.44, k: 0.6 };
    const hover = { x: X.x + X.w * 0.05, y: X.y + X.h * 0.05, k: 0.88 };
    const appear = seg(c1, 0, 0.06);
    let px;
    let py;
    let pk;
    if (!docked) {
      const d = ease(seg(c1, 0.1, 0.62));
      px = lerp(from.x, hover.x, d);
      py = lerp(from.y, hover.y, d) - Math.sin(Math.PI * d) * (M.compact ? 30 : 60) + (1 - appear) * 24;
      pk = lerp(from.k, hover.k, d);
    } else {
      const n = easeOut(seg(c1, 0.66, 0.8));
      px = lerp(hover.x, X.x, n);
      py = lerp(hover.y, X.y, n);
      pk = lerp(hover.k, 1, n);
    }
    setStyle(S.xl, 'opacity', appear.toFixed(3));
    const settled = docked && seg(c1, 0.66, 0.8) >= 1;
    setStyle(S.xl, 'transform', settled ? 'none' : `translate(${(px - X.x).toFixed(2)}px, ${(py - X.y).toFixed(2)}px) scale(${pk.toFixed(4)})`);
    setText(S.target, docked ? '매출.xlsx - Excel' : '없음');
    setText(S.targetP, docked ? 'EXCEL.EXE' : '');

    // Chapter 2 — 말하면: the request is typed and sent.
    const c2 = seg(p, 0.44, 0.58);
    const sent = c2 >= 0.74;
    const nChars = sent ? 0 : Math.round(seg(c2, 0.06, 0.62) * MSG.length);
    setText(S.typed, MSG.slice(0, nChars));
    tog(S.field, 'has-text', nChars > 0);
    tog(S.field, 'is-typing', !sent && c2 > 0.02 && !RM);
    tog(S.stage, 'is-sent', sent);
    tog(S.k.user, 'on', sent);

    // Chapter 3 — 움직인다: the AI clicks, types and answers.
    const c3 = seg(p, 0.6, 0.96);
    const busy = c3 >= 0.02 && c3 < 0.74;
    tog(S.stage, 'is-busy', busy);
    let status = '';
    if (sent && c3 < 0.02) status = '생각 중…';
    else if (busy) status = '실행 중…';
    if (status) setText(S.status, status);
    tog(S.k.status, 'on', !!status);

    const sheet3 = c3 >= 0.17;
    if (S.xl.dataset.sheet !== (sheet3 ? '3' : '1')) S.xl.dataset.sheet = sheet3 ? '3' : '1';
    tog(S.k.s1, 'on', sheet3);
    const sel = c3 >= 0.35;
    tog(S.xl, 'sel-d14', sel);
    setText(S.name, sel ? 'D14' : 'A1');
    tog(S.k.s2, 'on', sel);
    const fChars = Math.round(seg(c3, 0.38, 0.56) * FORMULA.length);
    const entered = c3 >= 0.62;
    const typing = !entered && fChars > 0;
    setText(S.d14, entered ? fmt(SUM) : typing ? FORMULA.slice(0, fChars) : '');
    setText(S.formula, entered ? FORMULA : typing ? FORMULA.slice(0, fChars) : '');
    tog(S.d14, 'edit', typing);
    tog(S.d14, 'sum', entered);
    tog(S.xl, 'show-rng', typing && fChars >= 5);
    tog(S.k.s3, 'on', c3 >= 0.58);
    tog(S.k.s4, 'on', entered);
    tog(S.k.answer, 'on', c3 >= 0.78);
    tog(S.k.result, 'on', c3 >= 0.86);

    // Keep the newest message in view, like a chat that scrolls itself.
    let lastBottom = 0;
    M.logItems.forEach((it) => { if (it.el.classList.contains('on')) lastBottom = Math.max(lastBottom, it.bottom); });
    const shift = Math.max(0, Math.ceil(lastBottom - M.logH + 4));
    setStyle(S.scroll, 'transform', shift ? `translate3d(0, ${-shift}px, 0)` : 'none');

    // The cursor: the user's drag in chapter 1, the AI's clicks in chapter 3.
    let cur = null;
    if (!RM && c1 > 0.04 && c1 < 0.9 && c3 === 0) {
      const gx = px + 120 * pk;
      const gy = py + 16 * pk;
      if (!docked) {
        cur = { x: gx, y: gy, o: seg(c1, 0.04, 0.12) };
      } else {
        const m = easeOut(seg(c1, 0.66, 0.9));
        cur = { x: gx + m * 40, y: gy + m * 70, o: 1 - seg(c1, 0.72, 0.9) };
      }
    } else if (!RM && c3 > 0 && c3 < 0.8) {
      const start = { x: M.regionC.x, y: M.regionC.y + 40 };
      let cx;
      let cy;
      if (c3 < 0.17) {
        const t = ease(seg(c3, 0.03, 0.16));
        cx = lerp(start.x, M.tab3.x, t);
        cy = lerp(start.y, M.tab3.y, t);
      } else if (c3 < 0.36) {
        const t = ease(seg(c3, 0.2, 0.34));
        cx = lerp(M.tab3.x, M.d14.x, t);
        cy = lerp(M.tab3.y, M.d14.y, t);
      } else {
        // After the click the pointer drifts out of the cell so the typing and the result stay visible.
        const t = easeOut(seg(c3, 0.37, 0.47));
        cx = M.d14.x + t * 46;
        cy = M.d14.y + t * 40;
      }
      cur = { x: cx, y: cy, o: Math.min(seg(c3, 0, 0.04), 1 - seg(c3, 0.66, 0.78)) };
    }
    if (cur) {
      setStyle(S.cursor, 'opacity', cur.o.toFixed(3));
      setStyle(S.cursor, 'transform', `translate3d(${(cur.x - 5).toFixed(1)}px, ${(cur.y - 3).toFixed(1)}px, 0)`);
    } else {
      setStyle(S.cursor, 'opacity', '0');
    }
    if (prevC3 < 0.17 && c3 >= 0.17) pulseCursor();
    if (prevC3 < 0.35 && c3 >= 0.35) pulseCursor();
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
    const switched = q >= 0.56;
    tog(tabs[0], 'on', !switched);
    tog(tabs[1], 'on', switched);
    tog(tabs[0], 'ai-on', q >= 0.06 && !switched);
    tog(tabs[1], 'ai-on', switched && q < 0.92);
    tog(el, 'app-2', switched);
    tog(el, 'sel-all', q >= 0.26 && !switched);
    tog(el, 'pasted', q >= 0.72);
    [0.12, 0.26, 0.4, 0.56, 0.72].forEach((t, i) => tog(steps[i], 'on', q >= t));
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
