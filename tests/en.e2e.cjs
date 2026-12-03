// 영어 화면 확인. 기본 언어가 영어인지, 각 데모의 흐름을 실행한 뒤 화면에 한국어가 남지 않는지 본다.
//   PLAYWRIGHT_PATH=<playwright 모듈 경로> BASE=http://127.0.0.1:8766 node tests/en.e2e.cjs
// 브라우저 언어를 한국어로 두고 실행한다. 그래도 영어로 열려야 한다. 한국어 화면의 문구는 tests/e2e.cjs가 확인한다.
if (!process.env.PLAYWRIGHT_PATH) { console.error('PLAYWRIGHT_PATH 환경 변수에 playwright 모듈 경로를 지정해 주세요.'); process.exit(2); }
const { chromium, webkit, firefox } = require(process.env.PLAYWRIGHT_PATH);
const fs = require('fs'); const os = require('os'); const path = require('path');
const BASE = (process.env.BASE ?? 'http://127.0.0.1:8766').replace(/\/$/, '');
const ENGINE = { chromium, webkit, firefox }[process.env.BROWSER ?? 'chromium'];
const SESSION = 'en' + Date.now().toString(36);
const shots = fs.mkdtempSync(path.join(os.tmpdir(), 'glue-en-shots-'));
let failed = 0; const problems = [];
const ok = (cond, name, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  [' + extra + ']' : ''}`); if (!cond) failed++; };
const watch = (page, label) => {
  page.on('pageerror', e => problems.push(`${label} pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') problems.push(`${label} console.error: ${m.text()}`); });
  page.on('response', r => { if (r.status() >= 400) problems.push(`${label} HTTP ${r.status()}: ${r.url()}`); });
};
const text = (page, sel) => page.locator(sel).innerText();
const shot = async (page, name) => { await page.mouse.move(0, 0); await page.waitForTimeout(1200); await page.screenshot({ path: path.join(shots, name), fullPage: true }); };
// 화면에 남은 한글을 찾는다. 숨겨진 영역, aria-label·placeholder·title, 입력값, 문서 제목까지 본다. 언어 링크의 「한국어」만 예외다.
const hangul = page => page.evaluate(() => {
  const HANGUL = /[가-힣]/; const found = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(parent.tagName) || parent.closest('#lang-link')) continue;
    if (HANGUL.test(node.nodeValue)) found.push(node.nodeValue.trim().slice(0, 70));
  }
  for (const node of document.querySelectorAll('[aria-label],[placeholder],[title]')) {
    for (const name of ['aria-label', 'placeholder', 'title']) { const value = node.getAttribute(name); if (value && HANGUL.test(value)) found.push(`${name}="${value}"`); }
  }
  for (const node of document.querySelectorAll('input,textarea,option')) if (HANGUL.test(node.value ?? '')) found.push(`value="${node.value}"`);
  if (HANGUL.test(document.title)) found.push(`title: ${document.title}`);
  return found;
});
const clean = async (page, name) => { const found = await hangul(page); ok(found.length === 0, `${name}: 한국어가 남지 않음`, found.slice(0, 4).join(' | ')); };
const ready = page => page.waitForSelector('#status[data-state="ready"]', { timeout: 20000 });

(async () => {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'glue-en-e2e-'));
  const ctx = await ENGINE.launchPersistentContext(userDir, { viewport: { width: 1440, height: 900 }, locale: 'ko-KR' });
  const open = async (label, url) => { const page = await ctx.newPage(); watch(page, label); await page.goto(url); return page; };

  // ---------- 홈 ----------
  const home = await open('home', `${BASE}/demos.html?session=${SESSION}`);
  await home.waitForSelector('#console-output table');
  ok(await home.evaluate(() => navigator.language) === 'ko-KR', '홈: 브라우저 언어는 한국어');
  ok(await home.evaluate(() => document.documentElement.lang) === 'en' && !(await home.evaluate(() => document.documentElement.classList.contains('i18n-pending'))), '홈: 기본 화면은 영어이고 숨김 상태가 풀림');
  ok((await text(home, 'h1')).replace(/\s+/g, ' ') === 'Front-end data in one line of SQL', '홈: 제목', (await text(home, 'h1')).replace(/\s+/g, ' '));
  ok(await home.title() === 'GlueSQL.js demos · Front-end data in one line of SQL', '홈: 문서 제목', await home.title());
  ok((await home.locator('.nav a').allInnerTexts()).join(' / ') === 'Home / 1 Persistence / 2 Tabs / 3 Mixed JOIN / 4 Team / 한국어', '홈: 상단 메뉴와 언어 링크', (await home.locator('.nav a').allInnerTexts()).join(' / '));
  ok((await home.locator('.chip').allInnerTexts()).join(' / ') === 'Arithmetic / Aggregate 1 to 10 / UUID and the current time', '홈: 예제 버튼', (await home.locator('.chip').allInnerTexts()).join(' / '));
  await home.locator('.chip').nth(1).click();
  await home.waitForFunction(() => document.querySelector('#console-output').innerText.includes('55'));
  ok(await home.locator('.check').count() === 6 && (await text(home, '#checks')).includes('Secure context'), '홈: 실행 조건 6개가 영어로 표시');
  await clean(home, '홈');
  await shot(home, 'en-home.png');

  // ---------- 데모 1 ----------
  const todoUrl = `${BASE}/todo.html?session=${SESSION}`;
  const todo = await open('todo', todoUrl);
  await ready(todo);
  ok((await text(todo, 'h1')) === 'Data that is still there when you come back', '데모1: 제목', await text(todo, 'h1'));
  await clean(todo, '데모1 첫 방문');
  await todo.click('#seed-button');
  await todo.waitForFunction(() => document.querySelectorAll('#todo-list li .task').length === 3);
  ok((await todo.locator('#todo-list .task').allInnerTexts()).join(' / ') === 'Give the talk without a hitch / Have a beer afterwards / Buy ice cream on the way home', '데모1: 예제 할 일이 영어', (await todo.locator('#todo-list .task').allInnerTexts()).join(' / '));
  const stats = (await todo.locator('#stats .stat').allInnerTexts()).map(s => s.replace(/\s+/g, ' ').trim()).sort().join(', ');
  ok(stats === 'FOSS 2, Personal 1', '데모1: 태그별 남은 일', stats);
  ok((await text(todo, '#log')).includes("'Give the talk without a hitch'") && (await text(todo, '#log')).includes('3 rows inserted'), '데모1: 기록의 SQL과 요약이 영어');
  await todo.fill('#task-input', 'Write the slides');
  await todo.fill('#tag-input', '');
  await todo.press('#task-input', 'Enter');
  await todo.waitForFunction(() => document.querySelectorAll('#todo-list li .task').length === 4);
  ok((await todo.locator('#todo-list .tag').allInnerTexts()).includes('Other'), '데모1: 태그를 비우면 Other');
  await todo.locator('#todo-list li:nth-child(1) input[type=checkbox]').check();
  await todo.waitForFunction(() => document.querySelectorAll('#todo-list li.done').length === 1);
  await clean(todo, '데모1 저장 후');
  await todo.click('#reload-button');
  await ready(todo);
  await todo.waitForSelector('#reload-notice:not([hidden])');
  ok((await text(todo, '#reload-notice')).includes('This page was reloaded.') && (await text(todo, '#reload-notice')).includes('Queries alone read 4 tasks.'), '데모1: 새로고침 안내', (await text(todo, '#reload-notice')).replace(/\s+/g, ' '));
  ok(/^In the log: \d+ SELECT · 0 CREATE · 0 INSERT$/.test(await text(todo, '#step-check')), '데모1: 순서 바의 기록 확인 문구', await text(todo, '#step-check'));
  await todo.locator('#dump-section > summary').click();
  await todo.click('#dump-button');
  await todo.waitForFunction(() => document.querySelector('#dump-message').textContent.includes('SQL text'));
  await todo.click('#restore-button');
  await todo.waitForFunction(() => document.querySelector('#dump-message').textContent.includes('Restored into'));
  ok((await text(todo, '#dump-message')).includes('TalkTodo 4 rows'), '데모1: restore 결과', await text(todo, '#dump-message'));
  await clean(todo, '데모1 새로고침·dump 후');
  await shot(todo, 'en-todo.png');
  const second = await open('todo-second', todoUrl);
  await second.waitForSelector('#blocker:not([hidden])', { timeout: 20000 });
  // 잠긴 파일인지는 오류 문구로 구분한다. WebKit은 문구가 달라 일반 안내가 나온다(한국어 화면도 같다).
  ok(['Another tab has this database file open', 'Could not open the database file'].includes(await text(second, '#blocker h2')), '데모1: 두 번째 탭 차단 안내', (await text(second, '#blocker h2')));
  await clean(second, '데모1 두 번째 탭');
  await second.close();
  todo.once('dialog', d => { ok(d.message().startsWith('This drops the TalkTodo table'), '데모1: 확인 창 문구', d.message()); d.accept(); });
  await todo.click('#reset-button');
  await todo.waitForFunction(() => document.querySelector('#message').textContent.includes('is dropped'));
  await clean(todo, '데모1 테이블 삭제 후');
  await todo.close();

  // ---------- 데모 2 ----------
  const tabsUrl = `${BASE}/tabs.html?session=${SESSION}`;
  const A = await open('tabA', tabsUrl);
  await ready(A);
  ok((await text(A, '#me-role')) === 'Tab A · leader', '데모2: 첫 탭은 A 리더', await text(A, '#me-role'));
  const B = await open('tabB', await A.locator('#open-tab').getAttribute('href'));
  await ready(B);
  await B.waitForFunction(() => document.querySelector('#me-role').textContent === 'Tab B · follower', null, { timeout: 20000 });
  ok(await B.title() === 'B follower · GlueSQL.js tabs', '데모2: 탭 제목', await B.title());
  await B.click('#write-button');
  await B.waitForFunction(() => document.querySelector('#message').textContent.includes('finished its write'), null, { timeout: 20000 });
  await A.click('#read-button');
  await A.waitForFunction(() => document.querySelector('#message').textContent.includes('Read again from the same database file'), null, { timeout: 20000 });
  ok(await text(A, '#row-count') === '1', '데모2: A에서 다시 조회하면 1행', await text(A, '#row-count'));
  await A.waitForFunction(() => document.querySelector('#events').textContent.includes('Tab B opened.'), null, { timeout: 20000 });
  ok((await text(A, '#events')).includes('Leader: none → A'), '데모2: 변화 기록이 영어', (await text(A, '#events')).replace(/\s+/g, ' ').slice(0, 120));
  await clean(A, '데모2 리더 탭');
  await clean(B, '데모2 팔로워 탭');
  await A.bringToFront(); await shot(A, 'en-tabs.png');
  await A.close();
  await B.waitForFunction(() => document.querySelector('#me-role').textContent === 'Tab B · leader', null, { timeout: 30000 });
  ok(/Leader: (A|none) → B/.test(await text(B, '#events')) && (await text(B, '#events')).includes('Tab A closed.'), '데모2: 리더 변경 기록', (await text(B, '#events')).replace(/\s+/g, ' ').slice(0, 120));
  await B.click('#console-run');
  await B.waitForSelector('#console-output table');
  await clean(B, '데모2 인계 후');
  B.once('dialog', d => d.accept());
  await B.click('#clear-button');
  await B.waitForFunction(() => document.querySelector('#row-count').textContent === '0');
  await clean(B, '데모2 행 비운 후');
  await B.close();

  // ---------- 데모 3 ----------
  const join = await open('join', `${BASE}/join.html?session=${SESSION}`);
  await ready(join);
  ok((await text(join, 'h1')) === 'Different storages, one JOIN', '데모3: 제목', await text(join, 'h1'));
  await clean(join, '데모3 첫 방문');
  await join.click('#prepare-button');
  await join.waitForFunction(() => document.querySelector('#message').textContent.includes('All three tables exist'));
  await join.click('#join-button');
  await join.waitForFunction(() => document.querySelector('#message').textContent.includes('The JOIN returned'));
  ok((await text(join, '#join-result')).replace(/\s+/g, ' ').includes('Talk prep') && (await text(join, '#join-result')).includes('Demo notes'), '데모3: JOIN 결과의 예제 값이 영어', (await text(join, '#join-result')).replace(/\s+/g, ' '));
  await clean(join, '데모3 JOIN 후');
  await shot(join, 'en-join.png');
  await join.click('#reload-button');
  await ready(join);
  ok((await text(join, '#message')).includes('Tables still here: TalkPref(localStorage), TalkDraft(sessionStorage). Missing: TalkCache(memory).'), '데모3: 새로고침 뒤 안내', await text(join, '#message'));
  await join.click('#join-button');
  await join.waitForFunction(() => document.querySelector('#join-note').textContent.includes('There is no TalkCache table'));
  await clean(join, '데모3 새로고침 후');
  await join.click('#prepare-button');
  await join.waitForFunction(() => document.querySelector('#message').textContent.includes('All three tables exist'));
  join.once('dialog', d => d.accept());
  await join.click('#drop-button');
  await join.waitForFunction(() => document.querySelector('#message').textContent.includes('There are no tables yet'));
  await clean(join, '데모3 삭제 후');
  await join.close();

  // ---------- 데모 4 ----------
  const team = await open('team', `${BASE}/team.html?session=${SESSION}&as=enya`);
  await team.waitForSelector('#setup:not([hidden])');
  ok((await team.locator('.nav a').allInnerTexts()).join(' / ') === 'Home / 1 Persistence / 2 Tabs / 3 Mixed JOIN / 4 Team / 한국어', '데모4: 상단 메뉴와 언어 링크', (await team.locator('.nav a').allInnerTexts()).join(' / '));
  await team.click('#setup-form button[type=submit]');
  await ready(team);
  await clean(team, '데모4');
  await team.close();

  // ---------- 언어 전환 ----------
  await home.bringToFront();
  await home.click('#lang-link');
  await home.waitForFunction(() => document.querySelector('h1').textContent.includes('프론트엔드 데이터를'));
  ok(await home.evaluate(() => document.documentElement.lang) === 'ko' && await text(home, '#lang-link') === 'English', '언어: 홈에서 한국어로 전환');
  ok(new URL(await home.locator('#lang-link').getAttribute('href')).searchParams.get('session') === SESSION, '언어: 언어 링크가 session을 유지');
  await home.locator('.nav a', { hasText: '1 영속 저장' }).click();
  await ready(home);
  ok((await text(home, 'h1')) === '다시 열어도 남는 데이터', '언어: 다른 페이지로 가도 한국어 유지', await text(home, 'h1'));
  await home.click('#lang-link');
  await home.waitForFunction(() => document.querySelector('h1').textContent.includes('Data that is still there'));
  ok(await home.evaluate(() => document.documentElement.lang) === 'en', '언어: English로 되돌림');
  await clean(home, '언어를 되돌린 뒤');

  await ctx.close();
  fs.rmSync(userDir, { recursive: true, force: true });
  console.log('\n스크린샷:', shots);
  console.log('콘솔·네트워크 문제:', problems.length ? '\n  ' + problems.join('\n  ') : '없음');
  console.log(failed ? `\n실패 ${failed}건` : '\n모든 확인 통과');
  process.exit(failed || problems.length ? 1 : 0);
})().catch(e => { console.error('SCRIPT FAIL', e); process.exit(2); });
