// 데모 사이트 전체 흐름 확인. 실행 방법은 ../README.md 5절을 본다.
//   PLAYWRIGHT_PATH=<playwright 모듈 경로> BASE=http://127.0.0.1:8766/demo node tests/e2e.cjs
// 임시 브라우저 프로필과 ?session= 전용 DB 파일을 쓰므로 발표용 브라우저의 데이터는 건드리지 않는다.
// 데모 3은 Web Storage의 TalkCache·TalkPref·TalkDraft를 쓰지만, 임시 프로필 안에서만 만들고 지운다.
if (!process.env.PLAYWRIGHT_PATH) { console.error('PLAYWRIGHT_PATH 환경 변수에 playwright 모듈 경로를 지정해 주세요.'); process.exit(2); }
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const fs = require('fs'); const os = require('os'); const path = require('path');
const BASE = (process.env.BASE ?? 'http://127.0.0.1:8766/demo').replace(/\/$/, '');
const SESSION = 'e2e' + Date.now().toString(36);
const shots = fs.mkdtempSync(path.join(os.tmpdir(), 'glue-demo-shots-'));
let failed = 0; const problems = [];
const ok = (cond, name, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  [' + extra + ']' : ''}`); if (!cond) failed++; };
const watch = (page, label) => {
  page.on('pageerror', e => problems.push(`${label} pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') problems.push(`${label} console.error: ${m.text()}`); });
  page.on('requestfailed', r => problems.push(`${label} requestfailed: ${r.url()}`));
  page.on('response', r => { if (r.status() >= 400) problems.push(`${label} HTTP ${r.status()}: ${r.url()}`); });
};
const text = (page, sel) => page.locator(sel).innerText();
const logText = page => page.locator('#log').innerText();
// 태그별 남은 일 칩을 '개인 1, FOSS 2'처럼 이름순 문자열로 읽는다. GROUP BY 결과의 행 순서에 의존하지 않는다.
const statsOf = async page => (await page.locator('#stats .stat').allInnerTexts()).map(s => s.replace(/\s+/g, ' ').trim()).sort().join(', ');
const shot = async (page, name) => { await page.mouse.move(0, 0); await page.evaluate(() => document.activeElement?.blur()); await page.waitForTimeout(1700); await page.screenshot({ path: path.join(shots, name), fullPage: true }); };
const steps = page => page.locator('#steps .step').evaluateAll(ns => ns.map(n => n.dataset.state).join(','));

(async () => {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'glue-e2e-'));
  // 기본 화면은 영어다. 이 스크립트는 한국어 화면의 문구로 확인하므로 한국어를 고른 상태로 시작한다. 영어 화면은 tests/en.e2e.cjs가 확인한다.
  const launch = async () => {
    const context = await chromium.launchPersistentContext(userDir, { viewport: { width: 1440, height: 900 } });
    await context.addInitScript(() => { try { localStorage.setItem('gluesql-demo:lang', 'ko'); } catch {} });
    return context;
  };
  let ctx = await launch();

  // ---------- 홈 ----------
  let home = await ctx.newPage(); watch(home, 'home');
  await home.goto(BASE + '/demos.html');
  await home.waitForSelector('#console-output table');
  const homeOut = await text(home, '#console-output');
  ok(homeOut.includes('FOSS for All 2026') && /\b2\b/.test(homeOut), '홈: 한 줄 SQL 실행 결과', homeOut.replace(/\s+/g, ' '));
  ok(await home.locator('.check').count() === 6, '홈: 실행 조건 6개 표시');
  ok(await home.locator('.check[data-ok="false"]').count() === 0, '홈: 실행 조건 모두 충족');
  await home.locator('.chip').nth(1).click();
  await home.waitForFunction(() => document.querySelector('#console-output').innerText.includes('55'));
  ok(await home.inputValue('#console-input') === 'SELECT COUNT(*) AS n, SUM(N) AS total FROM SERIES(10);', '홈: 예제 칩이 SQL을 넣고 실행(합계 55)');
  await home.locator('.chip').nth(2).click();
  await home.waitForFunction(() => /[0-9a-f]{8}-[0-9a-f]{4}/.test(document.querySelector('#console-output').innerText));
  ok(true, '홈: UUID 예제 실행');
  ok(await home.locator('.demo-card .kw').count() === 3, '홈: 데모 카드 키워드 배지 3개');
  await home.fill('#console-input', 'SELECT 7 AS seven;');
  await home.evaluate(() => document.querySelector('#console-input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })));
  await home.waitForTimeout(200);
  ok(!(await text(home, '#console-output')).includes('seven'), '홈: 글자 조합 중의 Enter는 실행하지 않음');
  await home.press('#console-input', 'Enter');
  await home.waitForFunction(() => document.querySelector('#console-output').innerText.includes('seven'));
  ok(true, '홈: 일반 Enter는 실행');
  ok(await home.locator('.nav a[href*="session="]').count() === 0, '홈: session이 없으면 링크에 붙이지 않음');
  await home.locator('.chip').nth(0).click();
  await home.waitForFunction(() => document.querySelector('#console-output').innerText.includes('FOSS for All 2026'));
  await shot(home, 'home.png');
  await home.close();

  // ---------- 데모 1 ----------
  const todoUrl = `${BASE}/todo.html?session=${SESSION}`;
  let todo = await ctx.newPage(); watch(todo, 'todo');
  await todo.goto(todoUrl);
  await todo.waitForSelector('#status[data-state="ready"]');
  ok(await todo.locator('#setup').isVisible(), '데모1: 첫 방문에는 테이블 없음 안내');
  ok(!(await todo.locator('#reload-notice').isVisible()), '데모1: 첫 방문에는 다시 읽기 안내 없음');
  ok(await steps(todo) === 'current,todo,todo', '데모1: 첫 방문 순서 표시(1번 강조)', await steps(todo));
  const navHrefs = await todo.locator('.topbar a').evaluateAll(ns => ns.map(n => new URL(n.href).searchParams.get('session')));
  ok(navHrefs.length === 7 && navHrefs.every(s => s === SESSION), '데모1: 상단 링크(데모 4와 언어 링크 포함 7개)가 session을 유지', navHrefs.join(','));
  ok(await todo.locator('#reload-button').isDisabled(), '데모1: 테이블이 없으면 새로고침 버튼 비활성');
  await shot(todo, 'todo-0-empty.png');
  await todo.click('#seed-button');
  await todo.waitForFunction(() => document.querySelectorAll('#todo-list li .task').length === 3);
  ok((await todo.locator('#todo-list .task').allInnerTexts()).join(' / ') === '발표 성공적으로 마무리 하기 / 끝나고 맥주 마시기 / 집가다가 아이스크림 사먹기', '데모1: 예제 3건 표시');
  ok(await todo.locator('#todo-list li.done').count() === 0, '데모1: 예제는 모두 미완료');
  ok(await steps(todo) === 'done,current,todo', '데모1: 저장 후 순서 표시(2번 새로고침 강조)', await steps(todo));
  const kinds = await todo.locator('#log .log-type').evaluateAll(ns => ns.map(n => n.textContent + ':' + n.dataset.kind).join(' '));
  ok(kinds.includes('CREATE:schema') && kinds.includes('INSERT:write') && kinds.includes('SELECT:read'), '데모1: 기록에 종류 배지', kinds);
  ok(await statsOf(todo) === 'FOSS 2, 개인 1', '데모1: 태그별 남은 일 FOSS 2 · 개인 1', await statsOf(todo));
  let lg = await logText(todo);
  ok(lg.includes('CREATE TABLE TalkTodo') && lg.includes('INSERT INTO TalkTodo'), '데모1: 기록에 CREATE·INSERT');
  await todo.fill('#task-input', `it's "quoted" \\ ; -- 끝`);
  await todo.fill('#tag-input', 'FOSS');
  await todo.click('#todo-form button[type=submit]');
  await todo.waitForFunction(() => document.querySelectorAll('#todo-list li').length === 4);
  ok((await text(todo, '#todo-list li:nth-child(4) .task')) === `it's "quoted" \\ ; -- 끝`, '데모1: 따옴표·역슬래시 포함 입력이 그대로 저장', await text(todo, '#todo-list li:nth-child(4) .task'));
  ok(await statsOf(todo) === 'FOSS 3, 개인 1', '데모1: 추가 후 FOSS 3 · 개인 1', await statsOf(todo));
  // 실행 중에 들어온 두 번째 추가는 받지 않되, 입력한 내용은 지우지 않는다.
  await todo.evaluate(() => { const f = document.querySelector('#todo-form'); const i = document.querySelector('#task-input'); i.value = '첫째'; f.requestSubmit(); i.value = '둘째'; f.requestSubmit(); });
  await todo.waitForFunction(() => document.querySelectorAll('#todo-list li').length === 5);
  ok(await todo.inputValue('#task-input') === '둘째', '데모1: 실행 중 들어온 추가는 입력을 지우지 않음', await todo.inputValue('#task-input'));
  await todo.fill('#task-input', '');
  await todo.locator('#todo-list li:nth-child(5) .icon-btn').click();
  await todo.waitForFunction(() => document.querySelectorAll('#todo-list li').length === 4);
  await todo.locator('#todo-list li:nth-child(1) input[type=checkbox]').check();
  await todo.waitForFunction(() => document.querySelectorAll('#todo-list li.done').length === 1 && document.querySelector('#stats').innerText.includes('2'));
  ok(await statsOf(todo) === 'FOSS 2, 개인 1', '데모1: 1번 완료 표시 후 FOSS 2 · 개인 1', await statsOf(todo));
  await todo.locator('details.compare summary').click();
  ok((await text(todo, '#js-verdict')).includes('같습니다'), '데모1: JS 결과와 SQL 결과 일치', await text(todo, '#js-verdict'));
  await todo.locator('details.more').first().locator('summary').click();
  ok((await text(todo, '#fact-file')).includes(`foss2026-todo-${SESSION}.db`) && /마지막 수정/.test(await text(todo, '#fact-file-detail')), '데모1: OPFS 파일 정보', await text(todo, '#fact-file-detail'));
  ok((await text(todo, '#fact-headers')).includes('없음'), '데모1: COOP/COEP 없음 표시');
  await shot(todo, 'todo-1-seeded.png');

  // 새로고침
  await todo.click('#reload-button');
  await todo.waitForSelector('#reload-notice:not([hidden])');
  ok(await todo.locator('#todo-list li').count() === 4, '데모1: 새로고침 후 4건 유지');
  const notice = await text(todo, '#reload-notice');
  ok(notice.includes('새로고침한 페이지') && notice.includes('4건'), '데모1: 새로고침 안내', notice);
  ok(await steps(todo) === 'done,done,done', '데모1: 새로고침 후 순서 표시 모두 완료', await steps(todo));
  ok((await text(todo, '#step-check')) === '기록 확인: SELECT 2개 · CREATE 0개 · INSERT 0개', '데모1: 3번에 기록 횟수 표시', await text(todo, '#step-check'));
  ok((await text(todo, '#storage-summary')).includes('.db'), '데모1: 접힌 보조 정보 제목에 파일 요약', await text(todo, '#storage-summary'));
  lg = await logText(todo);
  ok(!lg.includes('CREATE TABLE') && !lg.includes('INSERT INTO') && lg.includes('SELECT * FROM TalkTodo'), '데모1: 새로고침 후 기록에 조회만');
  ok(await todo.locator('#todo-list li.done').count() === 1, '데모1: 완료 상태도 유지(1번)');
  await shot(todo, 'todo-2-reloaded.png');

  // 같은 파일을 두 번째 탭에서 열기 → 독점 잠금 안내
  const second = await ctx.newPage(); watch(second, 'todo-second');
  await second.goto(todoUrl);
  await second.waitForSelector('#blocker:not([hidden])');
  const blockerText = await text(second, '#blocker');
  ok(blockerText.includes('다른 탭이 이 DB 파일을 열고 있습니다') && blockerText.includes('gluesql/opfs/shared'), '데모1: 두 번째 탭은 독점 잠금 안내');
  ok(!(await second.locator('#app').isVisible()), '데모1: 두 번째 탭은 앱 영역 숨김');
  await shot(second, 'todo-3-locked.png');
  await second.close();
  // 첫 탭은 계속 동작
  await todo.fill('#console-input', 'SELECT COUNT(*) AS n FROM TalkTodo;');
  await todo.click('#console-run');
  await todo.waitForSelector('#console-output table');
  ok((await text(todo, '#console-output')).replace(/\s+/g, ' ').trim() === 'n 4', '데모1: 콘솔 실행 결과', await text(todo, '#console-output'));
  await todo.fill('#console-input', 'SHOW COLUMNS FROM TalkTodo;');
  await todo.click('#console-run');
  await todo.waitForFunction(() => document.querySelector('#console-output').innerText.includes('BOOLEAN'));
  ok((await todo.locator('#console-output tbody tr').count()) === 4, '데모1: SHOW COLUMNS 결과를 표로 표시', (await text(todo, '#console-output')).replace(/\s+/g, ' '));

  // dump / restore
  await todo.locator('#dump-section summary').click();
  await todo.click('#dump-button');
  await todo.waitForSelector('#dump-output:not([hidden])');
  const dump = await text(todo, '#dump-output');
  ok(dump.includes('CREATE TABLE "TalkTodo"') && dump.includes(`'it''s "quoted"`), '데모1: dump()가 SQL 텍스트 출력');
  await todo.click('#restore-button');
  await todo.waitForFunction(() => document.querySelector('#dump-message').textContent.includes('복원'));
  ok((await text(todo, '#dump-message')).includes('TalkTodo 4행'), '데모1: 메모리 DB에 restore() 후 4행', await text(todo, '#dump-message'));
  const [download] = await Promise.all([todo.waitForEvent('download'), todo.click('#download-button')]);
  ok(download.suggestedFilename() === `foss2026-todo-${SESSION}.sql`, '데모1: .sql 다운로드 파일명', download.suggestedFilename());

  // 브라우저 완전 종료 후 재시작
  await ctx.close();
  ctx = await launch();
  todo = await ctx.newPage(); watch(todo, 'todo-restart');
  await todo.goto(todoUrl);
  await todo.waitForSelector('#reload-notice:not([hidden])');
  ok(await todo.locator('#todo-list li').count() === 4, '데모1: 브라우저 재시작 후 4건 유지');
  ok((await text(todo, '#reload-notice')).includes('이전에 저장한 파일'), '데모1: 재시작 안내', await text(todo, '#reload-notice'));
  lg = await logText(todo);
  ok(!lg.includes('CREATE TABLE') && !lg.includes('INSERT INTO'), '데모1: 재시작 후 기록에 조회만');
  // 삭제, 테이블 지우기
  await todo.locator('#todo-list li:nth-child(4) .icon-btn').click();
  await todo.waitForFunction(() => document.querySelectorAll('#todo-list li').length === 3);
  ok(true, '데모1: 삭제 후 3건');
  todo.once('dialog', d => d.accept());
  await todo.click('#reset-button');
  await todo.waitForSelector('#setup:not([hidden])');
  ok(!(await todo.locator('#todo-ui').isVisible()), '데모1: 테이블 지우기 후 초기 상태');
  ok(await steps(todo) === 'current,todo,todo', '데모1: 테이블 지우기 후 순서 표시 초기화', await steps(todo));
  await todo.click('#seed-button');
  await todo.waitForFunction(() => document.querySelectorAll('#todo-list li .task').length === 3);
  await todo.click('#reload-button');
  await todo.waitForSelector('#reload-notice:not([hidden])');
  await todo.fill('#console-input', 'DROP TABLE TalkTodo;');
  await todo.click('#console-run');
  await todo.waitForSelector('#setup:not([hidden])');
  ok(!(await todo.locator('#reload-notice').isVisible()) && (await text(todo, '#step-check')) === '오른쪽 기록에 SELECT만 남는지 확인', '데모1: 콘솔에서 DROP하면 다시 읽기 안내와 3번 문구가 초기화', await text(todo, '#step-check'));
  await todo.close();

  // ---------- 데모 3 ----------
  const join = await ctx.newPage(); watch(join, 'join');
  await join.goto(`${BASE}/join.html`);
  await join.waitForSelector('#status[data-state="ready"]');
  ok((await text(join, '#message')).includes('아직 테이블이 없습니다'), '데모3: 첫 방문 안내', await text(join, '#message'));
  ok(await steps(join) === 'current,todo,todo,todo', '데모3: 첫 방문 순서 표시', await steps(join));
  await shot(join, 'join-0-empty.png');
  await join.click('#prepare-button');
  await join.waitForFunction(() => document.querySelectorAll('.engine[data-exists="true"]').length === 3);
  ok((await text(join, '#message')).includes('세 테이블이 모두 있습니다'), '데모3: 준비 후 세 테이블');
  lg = await logText(join);
  ok(lg.includes('ENGINE = memory') && lg.includes('ENGINE = localStorage') && lg.includes('ENGINE = sessionStorage'), '데모3: 기록에 ENGINE별 CREATE');
  ok((await text(join, '.engine:nth-child(2) .keys summary')).includes('키 2개'), '데모3: localStorage 실제 키 2개', await text(join, '.engine:nth-child(2) .keys summary'));
  await join.click('#join-button');
  await join.waitForSelector('.join-cell');
  const cells = (await join.locator('.join-cell b').allInnerTexts()).join('|');
  ok(cells === '발표 준비|dark|데모 메모', '데모3: JOIN 결과 한 행', cells);
  await join.waitForFunction(() => document.querySelector('#steps .step:nth-child(2)').dataset.state === 'done');
  ok(await steps(join) === 'done,done,current,todo', '데모3: JOIN 후 순서 표시(3번 새로고침 강조)', await steps(join));
  const tags = (await join.locator('.join-cell .engine-name').allInnerTexts()).join('|');
  ok(tags === 'memory|localStorage|sessionStorage', '데모3: JOIN 결과에 저장소 배지', tags);
  await shot(join, 'join-1-joined.png');
  // 콘솔로 값 변경 후 JOIN
  await join.click('#console-run');
  await join.waitForFunction(() => document.querySelector('.engine:nth-child(2) .state').innerText.includes('light'));
  await join.click('#join-button');
  await join.waitForFunction(() => [...document.querySelectorAll('.join-cell b')].map(n => n.textContent).join('|') === '발표 준비|light|데모 메모');
  ok(true, '데모3: UPDATE 후 JOIN 결과에 light 반영');
  // 새로고침 → memory 사라짐
  await join.click('#reload-button');
  await join.waitForSelector('#status[data-state="ready"]');
  await join.waitForFunction(() => document.querySelectorAll('.engine').length === 3 && document.querySelector('#message').textContent.length > 0);
  const exists = await join.locator('.engine').evaluateAll(ns => ns.map(n => n.dataset.exists).join(','));
  ok(exists === 'false,true,true', '데모3: 새로고침 후 memory만 사라짐', exists);
  ok(await steps(join) === 'current,todo,done,todo', '데모3: 새로고침 후 순서 표시(3번 완료, 1번 다시 강조)', await steps(join));
  ok((await text(join, '#message')).includes('없는 테이블: TalkCache(memory)'), '데모3: 새로고침 후 안내', await text(join, '#message'));
  await join.click('#join-button');
  await join.waitForFunction(() => document.querySelector('#join-note').textContent.includes('TalkCache 테이블이 없어서'));
  ok(true, '데모3: memory 없이 JOIN하면 원인 안내');
  await shot(join, 'join-2-reloaded.png');
  // 새 탭 → sessionStorage도 없음
  const join2 = await ctx.newPage(); watch(join2, 'join-newtab');
  await join2.goto(`${BASE}/join.html`);
  await join2.waitForSelector('#status[data-state="ready"]');
  const exists2 = await join2.locator('.engine').evaluateAll(ns => ns.map(n => n.dataset.exists).join(','));
  ok(exists2 === 'false,true,false', '데모3: 새 탭에서는 localStorage 테이블만 있음', exists2);
  ok(await steps(join2) === 'current,todo,todo,done', '데모3: 새 탭의 순서 표시(4번 완료)', await steps(join2));
  await join2.close();
  await join.click('#prepare-button');
  await join.waitForFunction(() => document.querySelectorAll('.engine[data-exists="true"]').length === 3);
  await join.click('#join-button');
  await join.waitForFunction(() => [...document.querySelectorAll('.join-cell b')].map(n => n.textContent).join('|') === '발표 준비|light|데모 메모');
  ok(true, '데모3: 없는 테이블만 다시 만들고 JOIN 성공(기존 light 유지)');
  const join3 = await ctx.newPage(); watch(join3, 'join-other');
  await join3.goto(`${BASE}/join.html`);
  await join3.waitForSelector('#status[data-state="ready"]');
  join3.once('dialog', d => d.accept());
  await join3.click('#drop-button');
  await join3.waitForFunction(() => document.querySelectorAll('.engine[data-exists="false"]').length === 3);
  await join3.close();
  await join.click('#join-button');
  await join.waitForFunction(() => document.querySelector('#join-note').textContent.includes('TalkPref 테이블이 없어서'));
  await join.waitForFunction(() => [...document.querySelectorAll('.engine')].map(n => n.dataset.exists).join(',') === 'true,false,true');
  ok(true, '데모3: 다른 탭이 localStorage 테이블을 지우면 JOIN 실패 후 카드가 실제 상태로 갱신');
  await join.click('#prepare-button');
  await join.waitForFunction(() => document.querySelectorAll('.engine[data-exists="true"]').length === 3);
  await join.click('#join-button');
  await join.waitForFunction(() => [...document.querySelectorAll('.join-cell b')].map(n => n.textContent).join('|') === '발표 준비|dark|데모 메모');
  ok(true, '데모3: 그 뒤 1번 한 번으로 복구하고 JOIN 성공');
  join.once('dialog', d => d.accept());
  await join.click('#drop-button');
  await join.waitForFunction(() => document.querySelectorAll('.engine[data-exists="false"]').length === 3);
  const left = await join.evaluate(() => Object.keys(localStorage).concat(Object.keys(sessionStorage)).filter(k => k.includes('Talk')));
  ok(left.length === 0, '데모3: 지우기 후 Web Storage에 Talk* 키 없음', left.join(','));
  await join.close();

  // ---------- 데모 2 ----------
  const tabsUrl = `${BASE}/tabs.html?session=${SESSION}`;
  const open = async (label, url = tabsUrl) => { const p = await ctx.newPage(); watch(p, label); await p.goto(url); await p.waitForSelector('#status[data-state="ready"]'); return p; };
  const role = p => p.locator('#banner').getAttribute('data-role');
  const letter = p => text(p, '#me-letter');
  const count = p => text(p, '#row-count');
  const A = await open('tabA');
  ok(await letter(A) === 'A' && await role(A) === 'leader', '데모2: 첫 탭은 A·리더', `${await letter(A)} ${await role(A)}`);
  ok(new URL(A.url()).searchParams.get('tab') === 'A', '데모2: 주소에 tab=A 기록');
  ok(await steps(A) === 'current,todo,todo,todo', '데모2: 탭이 하나일 때 1번 새 탭 열기 강조', await steps(A));
  ok(await A.evaluate(() => document.body.dataset.role) === 'leader', '데모2: 리더 탭의 페이지 상단 색 표시');
  const B = await open('tabB', await A.locator('#open-tab').getAttribute('href'));
  const C = await open('tabC', A.url()); // tab=A가 붙은 주소를 복제해도 다른 글자를 받는지
  await B.waitForFunction(() => document.querySelector('#banner').dataset.role === 'follower');
  await C.waitForFunction(() => document.querySelector('#banner').dataset.role === 'follower');
  ok(await letter(B) === 'B' && await letter(C) === 'C', '데모2: 둘째·셋째 탭은 B·C 팔로워', `${await letter(B)} ${await letter(C)}`);
  ok((await B.title()).startsWith('B 팔로워') && (await A.title()).startsWith('A 리더'), '데모2: 탭 제목에 역할', `${await A.title()} / ${await B.title()}`);
  await A.waitForFunction(() => document.querySelectorAll('.tab-chip').length === 3);
  ok((await text(A, '#tab-map')).replace(/\s+/g, ' ').includes('A 리더 · 이 탭'), '데모2: 탭 지도', (await text(A, '#tab-map')).replace(/\s+/g, ' '));
  ok((await text(B, '#route')).replace(/\s+/g, ' ').includes('BroadcastChannel → 리더 A → Worker'), '데모2: 팔로워의 요청 경로', (await text(B, '#route')).replace(/\s+/g, ' '));
  for (const p of [A, B, C]) { await p.click('#write-button'); await p.waitForFunction(() => document.querySelector('#message').textContent.includes('쓰기를 마쳤습니다')); }
  ok(await count(A) === '1' && await count(B) === '2' && await count(C) === '3', '데모2: 다시 조회 전에는 각 탭의 마지막 조회 결과 유지', `${await count(A)},${await count(B)},${await count(C)}`);
  for (const p of [A, B]) { await p.click('#read-button'); await p.waitForFunction(() => document.querySelector('#row-count').textContent === '3'); }
  ok(true, '데모2: 세 탭 모두 3행 조회');
  const srcs = (await C.locator('#rows .src').allInnerTexts()).join('');
  ok(await steps(B) === 'done,done,done,current', '데모2: 쓰기·조회 후 4번 리더 탭 닫기 강조', await steps(B));
  ok(await B.evaluate(() => document.body.dataset.role) === 'follower', '데모2: 팔로워 탭의 색 표시');
  ok(srcs === 'ABC', '데모2: 행의 source가 A·B·C, id 1~3', srcs + ' / ' + (await C.locator('#rows td:first-child').allInnerTexts()).join(''));
  await A.bringToFront(); await shot(A, 'tabs-1-leader.png');
  await B.bringToFront(); await shot(B, 'tabs-2-follower.png');

  // 리더 종료 → 승계
  const t0 = Date.now();
  await A.close();
  await Promise.race([
    B.waitForFunction(() => document.querySelector('#banner').dataset.role === 'leader', null, { timeout: 20000 }),
    C.waitForFunction(() => document.querySelector('#banner').dataset.role === 'leader', null, { timeout: 20000 }),
  ]);
  const roles = `${await role(B)},${await role(C)}`;
  ok(roles === 'leader,follower' || roles === 'follower,leader', '데모2: 리더 종료 후 남은 탭 하나가 리더', `${roles} (${Date.now() - t0} ms 안에 표시)`);
  await C.click('#read-button');
  await C.waitForFunction(() => document.querySelector('#message').textContent.includes('다시 조회했습니다'), null, { timeout: 20000 });
  ok(await count(C) === '3', '데모2: 승계 후 조회 성공, 3행 유지', await count(C));
  await B.click('#write-button');
  await B.waitForFunction(() => document.querySelector('#message').textContent.includes('쓰기를 마쳤습니다'), null, { timeout: 20000 });
  await C.click('#read-button');
  await C.waitForFunction(() => document.querySelector('#row-count').textContent === '4', null, { timeout: 20000 });
  ok(true, '데모2: 승계 후 B가 쓰고 C에서 4행 조회');
  const ev = await text(B, '#events');
  await B.waitForFunction(() => document.querySelector('#steps .step:nth-child(4)').dataset.state === 'done');
  ok(await steps(B) === 'done,done,done,done', '데모2: 인계 관찰 후 순서 표시 모두 완료', await steps(B));
  ok(/리더: (A|없음) → [BC]/.test(ev) && ev.includes('A 탭이 닫혔습니다'), '데모2: 변화 기록에 리더 변경', ev.replace(/\s+/g, ' ').slice(0, 200));
  await B.bringToFront(); await shot(B, 'tabs-3-failover.png');
  // 콘솔
  await C.click('#console-run');
  await C.waitForSelector('#console-output table');
  ok((await text(C, '#console-output')).includes('writes'), '데모2: 콘솔 GROUP BY 실행');
  // 새 탭이 비어 있는 A를 받는지
  const D = await open('tabD', await B.locator('#open-tab').getAttribute('href'));
  ok(await letter(D) === 'A' && await role(D) === 'follower', '데모2: 새 탭은 비어 있는 A를 받고 팔로워', `${await letter(D)} ${await role(D)}`);
  const old = await ctx.newPage(); watch(old, 'tab-no-roundRect');
  await old.addInitScript(() => { delete CanvasRenderingContext2D.prototype.roundRect; });
  await old.goto(tabsUrl);
  await old.waitForSelector('#status[data-state="ready"]');
  ok(await old.locator('.tab-chip').count() >= 3 && (await text(old, '#me-role')).includes('팔로워'), '데모2: roundRect가 없는 브라우저에서도 탭 목록과 역할 표시', await text(old, '#me-role'));
  await old.close();
  D.once('dialog', d => d.accept());
  await D.click('#clear-button');
  await D.waitForFunction(() => document.querySelector('#row-count').textContent === '0');
  ok(true, '데모2: 행 비우기');

  await ctx.close();
  fs.rmSync(userDir, { recursive: true, force: true });
  console.log('\n스크린샷:', shots);
  console.log('콘솔·네트워크 문제:', problems.length ? '\n  ' + problems.join('\n  ') : '없음');
  console.log(failed ? `\n실패 ${failed}건` : '\n모든 확인 통과');
  process.exit(failed || problems.length ? 1 : 0);
})().catch(e => { console.error('SCRIPT FAIL', e); process.exit(2); });
