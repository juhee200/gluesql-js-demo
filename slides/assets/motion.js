// Motion layer: staggered slide entrance, step-by-step highlights, and
// looping diagrams that show how query(), Worker and multi-tab failover behave.
// Runs only on the active slide; presentation.js owns navigation.
(() => {
  'use strict';
  const slides = [...document.querySelectorAll('.slide')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // ?still=1 skips entrance animations (used for screenshots and print checks).
  if (/[?&]still=1/.test(location.search)) document.documentElement.classList.add('still');
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  let runId = 0;
  const stopAll = () => { timers.forEach(clearTimeout); timers = []; runId += 1; };
  // Global motion pause (M key): CSS animations freeze via .motion-off, JS loops wait here.
  let paused = false;
  const whilePaused = (root) => new Promise(resolve => {
    const check = () => (paused || (root && root.classList.contains('is-paused'))) ? later(check, 150) : resolve();
    check();
  });

  // Children appear one after another when a slide becomes active.
  slides.forEach(slide => [...slide.children].forEach((child, i) => child.style.setProperty('--i', i)));

  // Highlight items in order: [container selector, item selector, step ms]
  const sequences = [
    ['.demo-sequence', ':scope>div:not(.actions)', 1500],
    ['.fact-row', ':scope>div', 1600],
    ['.protocol-rows', ':scope>div', 1700],
    ['.history-track', ':scope>div', 1600],
    ['.maintenance-questions', ':scope>p', 1400],
    ['.method-list', ':scope>div', 1200],
    ['.recap-list', ':scope>div', 1600],
    ['.engine-row', ':scope>span', 900],
    ['.joined-result', 'dl>div', 900],
    ['.verb-row', ':scope>span', 700],
    ['.storage-table', 'tbody tr', 1300],
    ['.flow', ':scope>div', 1500],
    ['.checklist', ':scope>div', 1400],
    ['.layers', ':scope>div', 1500],
    ['.callouts', ':scope>div', 1500],
    ['.bento', ':scope>div', 1300],
    ['.toc-list', ':scope>li', 1500],
  ];

  function runSequence(container, items, step, startDelay) {
    container.dataset.seq = '';
    delete container.dataset.manual;
    const reset = () => items.forEach(item => item.classList.remove('is-step', 'is-done'));
    const select = i => items.forEach((item, j) => {
      item.classList.toggle('is-step', j === i);
      item.classList.toggle('is-done', j < i);
    });
    const tick = i => {
      if (container.dataset.manual !== undefined) return;
      if (paused) { later(() => tick(i), 200); return; }
      if (i === items.length) { later(() => { reset(); tick(0); }, step * 1.6); return; }
      select(i);
      later(() => tick(i + 1), step);
    };
    // Clicking an item takes over: the auto loop stops for this slide visit.
    if (!container.dataset.clickBound) {
      container.dataset.clickBound = '1';
      items.forEach((item, i) => item.addEventListener('click', () => { container.dataset.manual = '1'; select(i); }));
    }
    reset();
    later(() => tick(0), startDelay);
  }

  // Phase timelines: the diagram gets data-phase, a caption narrates the step.
  function caption(after) {
    let el = after.nextElementSibling;
    if (!el || !el.classList.contains('phase-caption')) {
      el = document.createElement('p');
      el.className = 'phase-caption';
      el.setAttribute('aria-live', 'polite');
      after.after(el);
    }
    return el;
  }

  function runPhases(diagram, phases, apply) {
    const label = caption(diagram);
    const play = i => {
      const [name, ms, text] = phases[i % phases.length];
      diagram.dataset.phase = '';
      // Force a reflow so the same CSS animation restarts on every loop.
      void diagram.offsetWidth;
      diagram.dataset.phase = name;
      label.textContent = text;
      if (apply) apply(name);
      later(() => play(i + 1), ms);
    };
    play(0);
  }

  function setupRpc(diagram) {
    const lane = diagram.querySelector('.rpc-messages');
    if (!lane.querySelector('.packet')) {
      lane.insertAdjacentHTML('beforeend', '<i class="packet go">{ id: 7, sql }</i><i class="packet back">{ id: 7, result }</i>');
    }
    runPhases(diagram, [
      ['send', 1700, '① query()가 요청 id를 붙여 Worker로 postMessage 합니다'],
      ['work', 1900, '② Worker 안의 GlueSQL + redb가 OPFS 파일을 동기 API로 읽고 씁니다'],
      ['return', 1700, '③ 같은 id로 결과를 돌려보냅니다'],
      ['done', 1900, '④ id가 맞는 Promise가 resolve 됩니다 · UI 스레드는 멈추지 않음'],
    ]);
  }

  function setupShared(diagram) {
    const [a, b, c] = diagram.querySelectorAll('.tab-card');
    if (!diagram.querySelector('.packet')) {
      diagram.insertAdjacentHTML('beforeend', '<i class="packet p1">SQL</i><i class="packet p2">SQL</i>');
    }
    const roles = {
      query: [['is-leader'], [], []],
      close: [['is-closed'], [], []],
      elect: [['is-closed'], ['is-electing'], []],
      resume: [['is-closed'], ['is-leader'], []],
    };
    runPhases(diagram, [
      ['query', 2400, '팔로워 B·C의 요청은 리더 A가 모아서 실행합니다'],
      ['close', 1700, '리더 A를 닫으면 파일을 맡을 새 리더가 필요합니다'],
      ['elect', 1700, '남은 탭 중 B가 리더가 되어 같은 데이터베이스를 엽니다'],
      ['resume', 2600, '이제 팔로워 C의 요청은 새 리더 B가 실행합니다'],
    ], name => [a, b, c].forEach((card, i) => {
      card.classList.remove('is-leader', 'is-closed', 'is-electing');
      card.classList.add(...roles[name][i]);
    }));
  }


  // ── Demo replays: scripted playback of the three live demos ──────
  // Each replay rebuilds its DOM on activation and loops until the slide changes.
  // A recorded video can replace it: set data-video="assets/video/opfs.mp4".
  const esc = text => text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function player(root) {
    const id = runId;
    const alive = () => id === runId;
    const sleep = async ms => { await new Promise(resolve => later(resolve, ms)); await whilePaused(root); };
    async function type(editor, text, speed = 26) {
      editor.innerHTML = '<span class="cursor"></span>';
      for (let i = 1; i <= text.length; i += 1) {
        if (!alive()) return;
        editor.innerHTML = `${esc(text.slice(0, i))}<span class="cursor"></span>`;
        await sleep(text[i - 1] === '\n' ? speed * 6 : speed);
      }
    }
    async function press(button) {
      button.classList.add('is-pressed');
      await sleep(260);
      button.classList.remove('is-pressed');
    }
    const caption = root.querySelector('.phase-caption');
    const steps = [...root.closest('.slide').querySelectorAll('.replay-steps li')];
    const say = (text, step) => {
      caption.textContent = text;
      if (step !== undefined) steps.forEach((li, i) => li.classList.toggle('is-step', i === step));
    };
    return { alive, sleep, type, press, say };
  }

  const browserHtml = (url, tab, body) => `<div class="browser"><div class="browser-bar"><i></i><i></i><i></i><span class="browser-url">${url}</span>${tab}</div><div class="browser-body">${body}</div><div class="rp-overlay"><div><div class="rp-spin"></div><span class="rp-overlay-text"></span></div></div></div>`;
  const todoRows = [['1', '발표 슬라이드 만들기', 'FOSS', 'FALSE'], ['2', '데모 리허설하기', 'FOSS', 'FALSE'], ['3', '회의록 정리하기', '업무', 'TRUE']];

  async function replayOpfs(root) {
    root.innerHTML = `<span class="rec-badge">REPLAY</span><div class="desktop"><span class="desktop-note">브라우저 종료됨</span>${browserHtml('localhost:8766/demo.html?mode=opfs', '<span class="rp-file">.db foss-demo.db</span>',
      '<pre class="rp-editor"></pre><div class="rp-toolbar"><button class="rp-run" tabindex="-1">SQL 실행</button><span>GlueSQL 엔진 · OPFS</span></div><div class="rp-result"><p class="rp-empty">결과 없음</p></div>')}</div><p class="phase-caption"></p>`;
    const p = player(root);
    const desktop = root.querySelector('.desktop');
    const browser = root.querySelector('.browser');
    const editor = root.querySelector('.rp-editor');
    const result = root.querySelector('.rp-result');
    const run = root.querySelector('.rp-run');
    const file = root.querySelector('.rp-file');
    const overlay = root.querySelector('.rp-overlay');
    const showRows = async () => {
      result.innerHTML = '<table><thead><tr><th>id</th><th>task</th><th>tag</th><th>done</th></tr></thead><tbody></tbody></table>';
      for (const row of todoRows) {
        if (!p.alive()) return;
        result.querySelector('tbody').insertAdjacentHTML('beforeend', `<tr class="rp-row">${row.map(v => `<td>${v}</td>`).join('')}</tr>`);
        await p.sleep(280);
      }
    };
    const clear = () => { editor.innerHTML = ''; result.innerHTML = '<p class="rp-empty">결과 없음</p>'; };
    while (p.alive()) {
      clear(); file.classList.remove('is-on');
      p.say('① 테이블을 만들고 세 행을 넣습니다', 0);
      await p.sleep(500);
      await p.type(editor, "CREATE TABLE TalkTodo (id INTEGER, task TEXT, tag TEXT, done BOOLEAN);\nINSERT INTO TalkTodo VALUES (1, …), (2, …), (3, …);\nSELECT * FROM TalkTodo ORDER BY id;", 22);
      await p.press(run); file.classList.add('is-on');
      await showRows(); await p.sleep(1800);
      if (!p.alive()) return;
      p.say('② 새로고침합니다 · 페이지 메모리는 모두 사라집니다', 1);
      overlay.querySelector('.rp-overlay-text').textContent = '새로고침 중…';
      overlay.classList.add('is-on'); await p.sleep(1300); clear(); overlay.classList.remove('is-on');
      await p.sleep(400);
      p.say('② 같은 조회문만 다시 실행합니다', 1);
      await p.type(editor, 'SELECT * FROM TalkTodo ORDER BY id;', 30);
      await p.press(run); await showRows();
      p.say('② 세 행이 그대로 나옵니다', 1); await p.sleep(1800);
      if (!p.alive()) return;
      p.say('③ 브라우저를 완전히 종료합니다', 2);
      browser.classList.add('is-quit'); await p.sleep(500); desktop.classList.add('is-empty'); await p.sleep(1500);
      clear(); desktop.classList.remove('is-empty');
      p.say('③ 같은 프로필로 다시 열고 조회합니다', 2);
      browser.classList.remove('is-quit'); await p.sleep(800);
      await p.type(editor, 'SELECT * FROM TalkTodo ORDER BY id;', 30);
      await p.press(run); await showRows();
      p.say('④ 여전히 세 행 · OPFS의 foss-demo.db 파일에서 읽었습니다', 2);
      await p.sleep(3600);
    }
  }

  async function replayShared(root) {
    const tab = name => browserHtml(`localhost:8766/demo.html?mode=shared&amp;tab=${name}`, `<span class="role">팔로워</span>`, '<pre class="rp-editor"></pre><div class="rp-toolbar"><button class="rp-run" tabindex="-1">실행</button></div><div class="rp-result"><p class="rp-empty">결과 없음</p></div>');
    root.innerHTML = `<span class="rec-badge">REPLAY</span><div class="tabs-row">${['A', 'B', 'C'].map(tab).join('')}</div><p class="phase-caption"></p>`;
    const p = player(root);
    const tabs = [...root.querySelectorAll('.browser')].map((el, i) => ({
      el, name: 'ABC'[i], role: el.querySelector('.role'), editor: el.querySelector('.rp-editor'),
      result: el.querySelector('.rp-result'), run: el.querySelector('.rp-run'),
    }));
    const setRole = (t, cls, text) => { t.role.className = `role ${cls}`; t.role.textContent = text; };
    const focus = t => tabs.forEach(x => x.el.classList.toggle('is-active', x === t));
    const show = (t, rows) => {
      t.result.innerHTML = `<div class="src-chips">${rows.map(r => `<span>${r}</span>`).join('')}</div>`;
    };
    const write = async (t, sql, text) => {
      focus(t); p.say(text);
      await p.type(t.editor, sql, 24); await p.press(t.run);
      t.result.innerHTML = '<p class="rp-empty">1 row inserted</p>';
      await p.sleep(900);
    };
    const select = async (t, rows) => {
      focus(t);
      await p.type(t.editor, 'SELECT * FROM TabLog;', 18); await p.press(t.run);
      show(t, rows); await p.sleep(500);
    };
    while (p.alive()) {
      tabs.forEach(t => { t.el.classList.remove('is-closed', 'is-active'); t.editor.innerHTML = ''; t.result.innerHTML = '<p class="rp-empty">결과 없음</p>'; setRole(t, '', '팔로워'); });
      const [a, b, c] = tabs;
      setRole(a, 'is-leader', '리더 · Worker');
      p.say('A 탭이 먼저 연결해 리더가 됩니다'); await p.sleep(1300);
      await write(a, "CREATE TABLE TabLog (id INTEGER, source TEXT);\nINSERT INTO TabLog VALUES (1, 'A');", 'A 탭: 테이블을 만들고 첫 행을 씁니다');
      await write(b, "INSERT INTO TabLog VALUES (2, 'B');", 'B 탭: 쓰기 요청은 리더 A가 실행합니다');
      await write(c, "INSERT INTO TabLog VALUES (3, 'C');", 'C 탭: 마찬가지로 리더 A에게 전달됩니다');
      if (!p.alive()) return;
      p.say('각 탭에서 다시 조회하면 같은 세 행');
      const three = ['1 A', '2 B', '3 C'];
      for (const t of tabs) { await select(t, three); }
      await p.sleep(1200);
      if (!p.alive()) return;
      focus(null);
      p.say('리더 A 탭을 닫습니다 · Web Lock이 풀립니다');
      a.el.classList.add('is-closed'); setRole(a, 'is-closed', '탭 종료'); await p.sleep(1600);
      p.say('기다리던 B가 잠금을 얻고 Worker와 DB 파일을 엽니다');
      setRole(b, 'is-electing', '잠금 획득 중…'); await p.sleep(1500);
      setRole(b, 'is-leader', '새 리더 · Worker'); await p.sleep(1000);
      await write(b, "INSERT INTO TabLog VALUES (4, 'B after failover');", '승계 후 B에서 새 행을 씁니다');
      p.say('C에서 재조회하면 네 행 · 승계 후에도 같은 DB');
      await select(c, [...three, '4 B after failover']);
      await p.sleep(3600);
    }
  }

  async function replayMix(root) {
    root.innerHTML = `<span class="rec-badge">REPLAY</span>${browserHtml('localhost:8766/demo.html?mode=mix', '',
      '<div class="engine-chips"><span>memory</span><span>localStorage</span><span>sessionStorage</span></div><pre class="rp-editor"></pre><div class="rp-toolbar"><button class="rp-run" tabindex="-1">SQL 실행</button><span>기본 gluesql 엔트리 포인트</span></div><div class="rp-result"><p class="rp-empty">결과 없음</p></div>')}<p class="phase-caption"></p>`;
    const p = player(root);
    const editor = root.querySelector('.rp-editor');
    const result = root.querySelector('.rp-result');
    const run = root.querySelector('.rp-run');
    const chips = [...root.querySelectorAll('.engine-chips span')];
    const tables = [
      ["CREATE TABLE TalkCache (id INTEGER, task TEXT) ENGINE = memory;", 'TalkCache → memory'],
      ["CREATE TABLE TalkPref (id INTEGER, theme TEXT) ENGINE = localStorage;", 'TalkPref → localStorage'],
      ["CREATE TABLE TalkDraft (id INTEGER, body TEXT) ENGINE = sessionStorage;", 'TalkDraft → sessionStorage'],
    ];
    while (p.alive()) {
      chips.forEach(c => c.classList.remove('is-on'));
      editor.innerHTML = ''; result.innerHTML = '<p class="rp-empty">결과 없음</p>';
      for (const [i, [sql, label]] of tables.entries()) {
        p.say(`테이블마다 저장소 지정 · ${label}`);
        await p.type(editor, sql, 16); await p.press(run);
        chips[i].classList.add('is-on'); await p.sleep(700);
      }
      if (!p.alive()) return;
      p.say('각 테이블에 한 행씩 넣습니다');
      await p.type(editor, "INSERT INTO TalkCache VALUES (1, '발표 준비');\nINSERT INTO TalkPref VALUES (1, 'dark');\nINSERT INTO TalkDraft VALUES (1, '데모 메모');", 10);
      await p.press(run); await p.sleep(900);
      p.say('저장소가 다른 세 테이블을 한 쿼리로 JOIN 합니다');
      await p.type(editor, 'SELECT c.task, p.theme, d.body\nFROM TalkCache c\nJOIN TalkPref p ON c.id = p.id\nJOIN TalkDraft d ON c.id = d.id;', 26);
      await p.press(run);
      result.innerHTML = '<table><thead><tr><th>task · memory</th><th>theme · localStorage</th><th>body · sessionStorage</th></tr></thead><tbody><tr class="rp-row"><td>발표 준비</td><td>dark</td><td>데모 메모</td></tr></tbody></table>';
      p.say('세 저장소의 값이 한 행으로 · 자바스크립트로 합치는 코드 없음');
      await p.sleep(4000);
    }
  }

  const replays = { opfs: replayOpfs, shared: replayShared, mix: replayMix };
  function startReplay(root) {
    if (!root.dataset.pauseBound) {
      root.dataset.pauseBound = '1';
      root.addEventListener('click', event => { if (!event.target.closest('a,button')) root.classList.toggle('is-paused'); });
    }
    root.classList.remove('is-paused');
    const video = root.dataset.video;
    if (video) {
      root.innerHTML = `<video src="${video}" autoplay muted loop playsinline></video>`;
      root.querySelector('video').addEventListener('error', () => { root.dataset.video = ''; startReplay(root); }, { once: true });
      return;
    }
    const replay = replays[root.dataset.replay];
    if (replay) replay(root);
  }

  // Wrap code lines so CSS can reveal them one by one.
  function lineify(slide) {
    slide.querySelectorAll('.code-panel code:not([data-lined])').forEach(code => {
      code.dataset.lined = '1';
      const lines = code.innerHTML.split('\n');
      code.innerHTML = lines.map((line, i) => `<span class="ln" style="--n:${i}">${line || ' '}</span>`).join('');
    });
  }

  // Cards tilt toward the pointer; a soft-light sheen follows it.
  const tiltSelector = '.artifact, .flow>div, .bento>div, .checklist>div, .fact-row>div, .agenda>div, .mock, .callouts>div, .swap-card, .halves>div, .tab-card, .rpc-node, .plain-card, .lock-file, .arch-node, .layers>div, .win, .terminal';
  function bindTilt(slide) {
    slide.querySelectorAll(tiltSelector).forEach(el => {
      if (el.dataset.tilt) return;
      el.dataset.tilt = '1';
      el.classList.add('tilt');
      el.addEventListener('pointermove', event => {
        const r = el.getBoundingClientRect();
        const x = (event.clientX - r.left) / r.width, y = (event.clientY - r.top) / r.height;
        el.classList.add('is-tilting');
        el.style.setProperty('--sx', `${x * 100}%`); el.style.setProperty('--sy', `${y * 100}%`);
        el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 10}deg) rotateY(${(x - 0.5) * 12}deg) translateY(-4px)`;
      });
      el.addEventListener('pointerleave', () => { el.classList.remove('is-tilting'); el.style.transform = ''; });
    });
  }

  function activate(slide) {
    stopAll();
    lineify(slide);
    bindTilt(slide);
    if (reduced) { slide.querySelectorAll('.replay').forEach(startReplay); return; }
    sequences.forEach(([selector, itemSelector, step]) => {
      slide.querySelectorAll(selector).forEach(container => {
        const items = [...container.querySelectorAll(itemSelector)];
        if (items.length) runSequence(container, items, step, 900);
      });
    });
    slide.querySelectorAll('.rpc-diagram').forEach(setupRpc);
    slide.querySelectorAll('.shared-visual').forEach(setupShared);
    slide.querySelectorAll('.replay').forEach(startReplay);
  }

  // Pointer parallax: cover cards drift slightly against the pointer.
  document.addEventListener('pointermove', event => {
    const mx = (event.clientX / innerWidth - 0.5) * 2, my = (event.clientY / innerHeight - 0.5) * 2;
    document.documentElement.style.setProperty('--mx', mx.toFixed(3));
    document.documentElement.style.setProperty('--my', my.toFixed(3));
  }, { passive: true });

  // Footer counter bumps when the slide number changes.
  const counter = document.getElementById('slide-count');
  if (counter) new MutationObserver(() => {
    counter.classList.remove('bump'); void counter.offsetWidth; counter.classList.add('bump');
  }).observe(counter, { childList: true, characterData: true, subtree: true });

  // M: freeze / resume every motion (CSS animations and JS loops).
  if (!document.getElementById('motion-badge')) {
    document.body.insertAdjacentHTML('beforeend', '<div id="motion-badge" role="status">모션 일시정지 · M 키로 재개</div>');
  }
  document.addEventListener('keydown', event => {
    if (event.key.toLowerCase() !== 'm' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest('input,textarea,select') || document.querySelector('dialog[open]')) return;
    paused = !paused;
    document.documentElement.classList.toggle('motion-off', paused);
  });

  let active = null;
  const check = () => {
    const now = slides.find(slide => slide.classList.contains('is-active'));
    if (now && now !== active) { active = now; activate(now); }
  };
  const observer = new MutationObserver(check);
  slides.forEach(slide => observer.observe(slide, { attributes: true, attributeFilter: ['class'] }));
  check();
})();
