// 데모 4(team.html) 흐름 확인. 연습 모드(원격 파일을 localStorage에 둠)에서 탭 두 개가 두 사람 역할을 한다.
//   PLAYWRIGHT_PATH=<playwright 모듈 경로> BASE=http://127.0.0.1:8766 node tests/team.e2e.cjs
// 임시 브라우저 프로필을 쓰므로 평소 쓰는 브라우저의 데이터는 바뀌지 않는다.
if (!process.env.PLAYWRIGHT_PATH) { console.error('PLAYWRIGHT_PATH 환경 변수에 playwright 모듈 경로를 지정해 주세요.'); process.exit(2); }
const { chromium, webkit, firefox } = require(process.env.PLAYWRIGHT_PATH);
const fs = require('fs'); const os = require('os'); const path = require('path');
const BASE = (process.env.BASE ?? 'http://127.0.0.1:8766').replace(/\/$/, '');
const ENGINE = { chromium, webkit, firefox }[process.env.BROWSER ?? 'chromium'];
const SESSION = 'e2e' + Date.now().toString(36);
const shots = fs.mkdtempSync(path.join(os.tmpdir(), 'glue-team-shots-'));
let failed = 0; const problems = []; let closing = false;
// 원격 파일이 아직 없을 때 첫 GET은 404다. 정상 흐름이다.
const expected404 = r => r.status() === 404 && r.url().startsWith('https://bucket.example/');
const ok = (cond, name, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  [' + extra + ']' : ''}`); if (!cond) failed++; };
const watch = (page, label) => {
  page.on('pageerror', e => problems.push(`${label} pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error' && !/status of 404/.test(m.text())) problems.push(`${label} console.error: ${m.text()}`); });
  // 페이지를 닫을 때 진행 중이던 자동 확인 요청은 취소된다. 그 밖의 실패만 문제로 본다.
  // S3 adapter는 404와 PUT 응답의 본문을 읽지 않는다. Chromium은 그런 요청을 ERR_ABORTED로 알리는데, 요청 자체는 성공한 것이다.
  const unreadBody = r => r.url().startsWith('https://bucket.example/') && /ERR_ABORTED/.test(r.failure()?.errorText ?? '');
  page.on('requestfailed', r => { if (!closing && !unreadBody(r)) problems.push(`${label} requestfailed: ${r.url()} ${r.failure()?.errorText ?? ''}`); });
  page.on('response', r => { if (r.status() >= 400 && !expected404(r)) problems.push(`${label} HTTP ${r.status()}: ${r.url()}`); });
};
const text = (page, sel) => page.locator(sel).innerText();
const titles = page => page.locator('#task-list .task').allInnerTexts();
const steps = page => page.locator('#steps .step').evaluateAll(ns => ns.map(n => n.dataset.state).join(','));
const shot = async (page, name) => { await page.mouse.move(0, 0); await page.screenshot({ path: path.join(shots, name), fullPage: true }); };
const waitTitles = (page, expected) => page.waitForFunction(want => JSON.stringify([...document.querySelectorAll('#task-list .task')].map(n => n.textContent)) === want, JSON.stringify(expected), { timeout: 15000 });
const idle = page => page.waitForSelector('#status[data-state="ready"]', { timeout: 15000 });
const add = async (page, title) => { await page.fill('#task-input', title); await page.press('#task-input', 'Enter'); };

(async () => {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'glue-team-e2e-'));
  const ctx = await ENGINE.launchPersistentContext(userDir, { viewport: { width: 1440, height: 900 } });
  const url = (who, lang = 'ko') => `${BASE}/team.html?lang=${lang}&as=${who}&session=${SESSION}`;

  // ---------- 첫 연결 ----------
  const A = await ctx.newPage(); watch(A, 'A');
  await A.goto(url('alice'));
  await A.waitForSelector('#setup:not([hidden])');
  ok(await steps(A) === 'current,todo,todo,todo', '첫 방문: 1번 단계 강조', await steps(A));
  ok(!(await A.locator('#workspace').isVisible()), '첫 방문: 연결 전에는 작업 영역 숨김');
  ok(!(await A.locator('#mode-shared').isVisible()), '첫 방문: 공용 테스트 버킷의 키가 없으면 그 선택지를 보이지 않음');
  await shot(A, 'team-0-setup.png');
  await A.click('#setup-form button[type=submit]');
  await idle(A);
  await A.waitForSelector('#workspace:not([hidden])');
  ok(await text(A, '#who') === 'alice', '연결: 이름 표시', await text(A, '#who'));
  ok(await text(A, '#file-label') === `team-demo-${SESSION}-alice.db`, '연결: OPFS 파일 이름', await text(A, '#file-label'));
  let log = await text(A, '#log');
  ok(log.includes('CREATE TABLE IF NOT EXISTS TeamTask') && log.includes('If-None-Match: *') && log.includes('받아들여짐'), '연결: 첫 기기가 테이블을 만들고 조건부로 올림');
  ok(await text(A, '#fact-version') === 'v1', '연결: 원격 버전 v1', await text(A, '#fact-version'));
  ok(await steps(A) === 'done,current,done,todo', '연결 후 순서 표시', await steps(A));

  // ---------- 쓰기 = 업로드 ----------
  const tricky = `it's a \\ test "q" 한글`;
  await add(A, tricky);
  await waitTitles(A, [tricky]);
  await idle(A);
  ok(await text(A, '#fact-version') === 'v2', '쓰기: 업로드 뒤 원격 버전 v2', await text(A, '#fact-version'));
  log = await text(A, '#log');
  ok(log.includes('If-Match: v1') && log.includes('INSERT INTO TeamTask'), '쓰기: 기록에 If-Match와 INSERT');
  ok(/\d+ B|KB/.test(await text(A, '#fact-upload')), '쓰기: 마지막 업로드의 크기와 시간 표시', await text(A, '#fact-upload'));

  // ---------- 두 번째 사람 ----------
  const B = await ctx.newPage(); watch(B, 'B');
  await B.goto(url('bob'));
  await idle(B);
  await waitTitles(B, [tricky]);
  ok(true, '두 번째 사람: 연결하면서 원격 파일을 받아 같은 할 일을 봄 (따옴표·역슬래시·한글 그대로)');
  ok((await B.locator('#task-list .tag').allInnerTexts()).join() === 'alice', '두 번째 사람: 작성자 표시', (await B.locator('#task-list .tag').allInnerTexts()).join());
  ok(await steps(B) === 'done,done,current,done', '두 번째 사람: 순서 표시(받기 완료, 쓰기 차례)', await steps(B));
  await add(B, 'from bob');
  await waitTitles(B, [tricky, 'from bob']);
  await waitTitles(A, [tricky, 'from bob']);
  ok(true, '자동 받아오기: bob이 쓴 것이 alice 화면에 나타남');
  await idle(A);
  ok(await steps(A) === 'done,done,done,done', 'alice: 순서 표시 모두 완료', await steps(A));
  await A.locator('#task-list li:nth-child(2) input[type=checkbox]').check();
  await B.waitForFunction(() => document.querySelectorAll('#task-list li.done').length === 1, null, { timeout: 15000 });
  ok(true, '완료 표시가 다른 사람에게 전달됨');
  await shot(A, 'team-1-two-people.png');

  // ---------- 충돌 ----------
  await idle(A); await idle(B);
  await A.uncheck('#auto-toggle'); await B.uncheck('#auto-toggle');
  await A.check('#slow-toggle');
  await add(A, 'slow one');
  await A.waitForSelector('#status[data-state="busy"]');
  await add(B, 'fast one');
  await waitTitles(B, [tricky, 'from bob', 'fast one']);
  await A.waitForFunction(() => document.querySelector('#message').textContent.includes('먼저 썼습니다'), null, { timeout: 15000 });
  ok(true, '충돌: 늦은 쪽에 conflict 안내');
  await waitTitles(A, [tricky, 'from bob', 'fast one']);
  ok(true, '충돌: 늦은 쓰기는 되돌려지고 최신 내용이 보임');
  ok(await A.locator('#retry-row').isVisible(), '충돌: 다시 실행 버튼 표시');
  log = await text(A, '#log');
  ok(log.includes('거부됨'), '충돌: 기록에 거부된 업로드');
  await shot(A, 'team-2-conflict.png');
  await A.uncheck('#slow-toggle');
  // 다시 실행하는 INSERT는 처음 입력한 시각을 그대로 쓰므로 'fast one'보다 앞에 놓인다.
  await A.click('#retry-button');
  await waitTitles(A, [tricky, 'from bob', 'slow one', 'fast one']);
  await idle(A);
  ok(!(await A.locator('#retry-row').isVisible()), '충돌: 다시 실행하면 성공하고 버튼이 사라짐');
  await B.click('#refresh-button');
  await waitTitles(B, [tricky, 'from bob', 'slow one', 'fast one']);
  ok(true, '충돌 뒤: 받아오기 버튼으로 두 사람이 같은 목록');

  // ---------- 오프라인 ----------
  await idle(A);
  await ctx.setOffline(true);
  await A.waitForFunction(() => document.querySelector('#status').dataset.state === 'error');
  ok((await text(A, '#status')).includes('오프라인'), '오프라인: 상태 표시', await text(A, '#status'));
  await A.fill('#console-input', 'SELECT COUNT(*) AS n FROM TeamTask;');
  await A.click('#console-run');
  await A.waitForSelector('#console-output table');
  ok((await text(A, '#console-output')).includes('4'), '오프라인: 읽기는 됨');
  await add(A, 'offline write');
  await A.waitForFunction(() => document.querySelector('#message').textContent.includes('오프라인이라'), null, { timeout: 15000 });
  ok((await titles(A)).length === 4, '오프라인: 쓰기는 거부되고 목록은 그대로', (await titles(A)).join(' | '));
  await ctx.setOffline(false);
  await A.waitForFunction(() => document.querySelector('#status').dataset.state === 'ready', null, { timeout: 15000 });
  await add(A, 'online again');
  await waitTitles(A, [tricky, 'from bob', 'slow one', 'fast one', 'online again']);
  ok(true, '다시 온라인: 쓰기 성공');

  // ---------- 콘솔과 거부되는 문장 ----------
  await idle(A);
  await A.fill('#console-input', 'SELECT author, COUNT(*) AS tasks FROM TeamTask GROUP BY author;');
  await A.click('#console-run');
  await A.waitForFunction(() => document.querySelector('#console-output').innerText.includes('alice'));
  ok((await text(A, '#console-output')).includes('bob'), '콘솔: GROUP BY 결과에 두 사람');
  await A.fill('#console-input', 'BEGIN;');
  await A.click('#console-run');
  await A.waitForFunction(() => document.querySelector('#console-output').innerText.includes('BEGIN, COMMIT and ROLLBACK'));
  ok(true, '콘솔: BEGIN은 거부');
  await idle(A);

  // ---------- 새로고침 뒤에도 남음 ----------
  await A.reload();
  await idle(A);
  await waitTitles(A, [tricky, 'from bob', 'slow one', 'fast one', 'online again']);
  ok(!(await A.locator('#setup').isVisible()), '새로고침: 연결 정보와 데이터가 남아 바로 열림');

  // ---------- 영어 화면, 좁은 화면 ----------
  const E = await ctx.newPage(); watch(E, 'en');
  await E.setViewportSize({ width: 390, height: 844 });
  await E.goto(url('carol', 'en'));
  await idle(E);
  await waitTitles(E, [tricky, 'from bob', 'slow one', 'fast one', 'online again']);
  ok((await text(E, 'h1')).includes('One database for a small team'), '영어: 제목', await text(E, 'h1'));
  ok((await text(E, '#refresh-button')).includes('refresh()'), '영어: 버튼 문구', await text(E, '#refresh-button'));
  const overflow = await E.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(overflow <= 1, '좁은 화면(390px): 가로로 넘치지 않음', `넘침 ${overflow}px`);
  await shot(E, 'team-3-mobile-en.png');

  // ---------- 연결 정보: S3 입력 검증, 초대 링크 ----------
  E.once('dialog', d => d.accept());
  await E.locator('#connection > summary').click();
  await E.click('#forget-button');
  await E.waitForSelector('#setup:not([hidden])');
  await E.check('#setup-form input[value="s3"]');
  await E.click('#setup-form button[type=submit]');
  await E.waitForFunction(() => document.querySelector('#message').textContent.includes('Fill in'));
  ok(true, 'S3 입력: 빈 값이면 안내하고 연결하지 않음');
  const invite = Buffer.from(JSON.stringify({ mode: 'local' })).toString('base64url');
  await E.goto(`${url('carol', 'en')}#join=${invite}`);
  await idle(E);
  ok(!(await E.evaluate(() => location.hash)), '초대 링크: 연결 정보를 저장한 뒤 주소에서 지움', await E.evaluate(() => location.href));
  await waitTitles(E, [tricky, 'from bob', 'slow one', 'fast one', 'online again']);
  ok(true, '초대 링크: 열면 바로 연결');

  closing = true;
  await ctx.close();
  closing = false;
  fs.rmSync(userDir, { recursive: true, force: true });

  // ---------- 기본 언어 ----------
  // 브라우저 언어가 한국어여도 기본 화면은 영어다. 「한국어」를 고르면 그 브라우저가 선택을 기억한다.
  const koDir = fs.mkdtempSync(path.join(os.tmpdir(), 'glue-team-lang-'));
  const koCtx = await ENGINE.launchPersistentContext(koDir, { viewport: { width: 1440, height: 900 }, locale: 'ko-KR' });
  const L = await koCtx.newPage(); watch(L, 'lang');
  const plain = `${BASE}/team.html?as=lang&session=${SESSION}`;
  await L.goto(plain);
  await L.waitForSelector('#setup:not([hidden])');
  ok(await L.evaluate(() => navigator.language) === 'ko-KR', '언어: 브라우저 언어는 한국어', await L.evaluate(() => navigator.language));
  ok((await text(L, 'h1')).includes('One database for a small team') && await L.evaluate(() => document.documentElement.lang) === 'en', '언어: 기본 화면은 영어', await text(L, 'h1'));
  ok(await text(L, '#lang-link') === '한국어', '언어: 상단에 한국어 선택 링크', await text(L, '#lang-link'));
  await L.click('#lang-link');
  await L.waitForFunction(() => document.querySelector('h1').textContent.includes('서버 없이'));
  ok(await L.evaluate(() => document.documentElement.lang) === 'ko' && await text(L, '#lang-link') === 'English', '언어: 한국어로 바뀌고 링크는 English', await text(L, 'h1'));
  ok(await L.getAttribute('#task-input', 'placeholder') === '할 일을 입력하세요', '언어: 입력 칸 안내도 한국어');
  await L.goto(plain);
  await L.waitForSelector('#setup:not([hidden])');
  ok((await text(L, 'h1')).includes('서버 없이'), '언어: 주소에 lang이 없어도 고른 한국어를 기억', await text(L, 'h1'));
  await L.click('#lang-link');
  await L.waitForFunction(() => document.querySelector('h1').textContent.includes('One database'));
  ok(true, '언어: 다시 English로 전환');
  closing = true;
  await koCtx.close();
  closing = false;
  fs.rmSync(koDir, { recursive: true, force: true });

  // ---------- S3 모드 ----------
  // 실제 버킷 대신 브라우저의 요청을 가로채 객체 하나와 조건부 쓰기를 흉내 낸다. 두 기기는 서로 다른 브라우저 프로필이다.
  const OBJECT = 'https://bucket.example/team/demo.sql.gz';
  const SECRET = 'not-a-real-secret-0123456789';
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, PUT', 'access-control-expose-headers': 'ETag' };
  const objects = new Map(); let etags = 0; const puts = [];
  const bucket = async (route) => {
    const request = route.request(); const headers = request.headers(); const object = objects.get(request.url());
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (request.method() === 'GET') {
      return object
        ? route.fulfill({ status: 200, headers: { ...cors, etag: object.etag }, body: object.body })
        : route.fulfill({ status: 404, headers: cors, body: '<Error><Code>NoSuchKey</Code></Error>' });
    }
    puts.push(headers);
    const current = object?.etag;
    if ((headers['if-none-match'] === '*' && current !== undefined) || (headers['if-match'] !== undefined && headers['if-match'] !== current)) {
      return route.fulfill({ status: 412, headers: cors, body: '<Error><Code>PreconditionFailed</Code></Error>' });
    }
    etags += 1;
    objects.set(request.url(), { body: request.postDataBuffer(), etag: `"etag-${etags}"` });
    return route.fulfill({ status: 200, headers: { ...cors, etag: `"etag-${etags}"` } });
  };
  const device = async (label) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glue-team-s3-'));
    const context = await ENGINE.launchPersistentContext(dir, { viewport: { width: 1440, height: 900 } });
    await context.route('https://bucket.example/**', bucket);
    const page = await context.newPage(); watch(page, label);
    return { dir, context, page };
  };

  const laptop = await device('laptop');
  await laptop.page.goto(url('dana', 'en'));
  await laptop.page.waitForSelector('#setup:not([hidden])');
  await laptop.page.check('#setup-form input[value="s3"]');
  await laptop.page.fill('#setup-form input[name="url"]', OBJECT);
  await laptop.page.fill('#setup-form input[name="region"]', 'auto');
  await laptop.page.fill('#setup-form input[name="accessKeyId"]', 'TESTKEY');
  await laptop.page.fill('#setup-form input[name="secretAccessKey"]', SECRET);
  await laptop.page.click('#setup-form button[type=submit]');
  await idle(laptop.page);
  await laptop.page.waitForSelector('#workspace:not([hidden])');
  ok(await text(laptop.page, '#fact-version') === '"etag-1"', 'S3: 첫 기기가 테이블을 올리고 ETag를 버전으로 표시', await text(laptop.page, '#fact-version'));
  await add(laptop.page, 'from the laptop');
  await waitTitles(laptop.page, ['from the laptop']);
  await idle(laptop.page);
  ok(puts[0]['if-none-match'] === '*' && puts[1]['if-match'] === '"etag-1"', 'S3: 첫 업로드는 If-None-Match, 다음은 If-Match', `${puts[0]['if-none-match']} / ${puts[1]['if-match']}`);
  ok(/^AWS4-HMAC-SHA256 Credential=TESTKEY\/\d{8}\/auto\/s3\/aws4_request,SignedHeaders=host;if-match;x-amz-content-sha256;x-amz-date,Signature=[0-9a-f]{64}$/.test(puts[1].authorization), 'S3: 요청에 조건 헤더까지 서명', puts[1].authorization.replace(/Signature=.*/, 'Signature=…'));
  ok((await text(laptop.page, '#remote-where')) === 'bucket.example', 'S3: 원격 위치 표시', await text(laptop.page, '#remote-where'));
  ok(/^team-demo-e2e\w+-dana-[0-9a-f]{8}\.db$/.test(await text(laptop.page, '#file-label')), 'S3: 기기의 DB 파일 이름에 원격 파일 구분값이 붙음', await text(laptop.page, '#file-label'));
  ok(!(await laptop.page.evaluate(() => document.body.innerText)).includes(SECRET), 'S3: 화면 글자에 secret이 나오지 않음');
  await laptop.page.locator('#connection > summary').click();
  const link = await laptop.page.inputValue('#invite-link');
  ok(link.includes('#join=') && !link.includes(SECRET), 'S3: 초대 링크 생성(키는 base64로 들어 있음)');

  const phone = await device('phone');
  await phone.page.setViewportSize({ width: 390, height: 844 });
  ok(new URL(link).searchParams.get('session') === SESSION, 'S3: 초대 링크가 session을 유지');
  await phone.page.goto(link.replace('team.html?', 'team.html?as=erin&'));
  await idle(phone.page);
  await waitTitles(phone.page, ['from the laptop']);
  ok(!(await phone.page.evaluate(() => location.hash)), 'S3: 다른 기기가 초대 링크로 연결하고 주소에서 키를 지움');
  await add(phone.page, 'from the phone');
  await waitTitles(phone.page, ['from the laptop', 'from the phone']);
  await waitTitles(laptop.page, ['from the laptop', 'from the phone']);
  ok(true, 'S3: 폰에서 쓴 것이 노트북 화면에 나타남');
  ok(await text(laptop.page, '#fact-version') === '"etag-3"' , 'S3: 노트북이 본 원격 버전', await text(laptop.page, '#fact-version'));
  await shot(phone.page, 'team-4-s3-phone.png');

  // ---------- 공용 테스트 버킷 ----------
  // 배포할 때 만들어지는 shared-bucket.json을 가로채 임시 키가 있는 상태와 기한이 지난 상태를 만든다.
  const SHARED = 'https://bucket.example/shared/team.sql.gz';
  const TOKEN = 'not-a-real-session-token';
  let sharedExpires = new Date(Date.now() + 3600e3).toISOString();
  const sharedDevice = async (label) => {
    const made = await device(label);
    await made.context.route('**/shared-bucket.json', route => route.fulfill({ json: { url: SHARED, region: 'auto', accessKeyId: 'TEMPKEY', secretAccessKey: SECRET, sessionToken: TOKEN, expires: sharedExpires } }));
    return made;
  };
  objects.clear(); etags = 0; puts.length = 0;
  const guest = await sharedDevice('guest');
  await guest.page.goto(url('gina', 'en'));
  await guest.page.waitForSelector('#setup:not([hidden])');
  ok(await guest.page.locator('#mode-shared').isVisible(), '공용: 임시 키가 있으면 선택지를 보임');
  await guest.page.check('#setup-form input[value="shared"]');
  ok(!(await guest.page.locator('#s3-fields').isVisible()), '공용: 키 입력 칸을 보이지 않음');
  await guest.page.click('#setup-form button[type=submit]');
  await idle(guest.page);
  await guest.page.waitForSelector('#workspace:not([hidden])');
  await add(guest.page, 'from a guest');
  await waitTitles(guest.page, ['from a guest']);
  await idle(guest.page);
  ok(puts.length === 2 && puts.every(h => h['x-amz-security-token'] === TOKEN) && /Credential=TEMPKEY\//.test(puts[1].authorization), '공용: 임시 키와 session token으로 서명', `PUT ${puts.length}건`);
  ok(await guest.page.locator('#shared-note').isVisible(), '공용: 누구나 고칠 수 있다는 안내를 보임');
  ok((await text(guest.page, '#remote-where')) === 'bucket.example', '공용: 원격 위치 표시', await text(guest.page, '#remote-where'));
  await guest.page.locator('#connection > summary').click();
  const sharedLink = await guest.page.inputValue('#invite-link');
  const joined = Buffer.from(new URL(sharedLink).hash.slice('#join='.length), 'base64url').toString();
  ok(joined === '{"mode":"shared"}' && !(await guest.page.locator('#invite-warning').isVisible()), '공용: 초대 링크에 키가 없고 키 경고도 보이지 않음', joined);
  ok(await guest.page.evaluate(key => !JSON.stringify(localStorage).includes(key), SECRET), '공용: 임시 키를 localStorage에 저장하지 않음');
  await shot(guest.page, 'team-5-shared.png');

  const other = await sharedDevice('other');
  await other.page.goto(sharedLink.replace('team.html?', 'team.html?as=hugo&'));
  await idle(other.page);
  await waitTitles(other.page, ['from a guest']);
  ok(true, '공용: 다른 기기가 초대 링크로 같은 목록에 연결');

  // ---------- 연결 바꾸기와 잘못된 초대 링크 ----------
  // 공용 버킷에 연결했던 기기가 다른 원격 파일의 초대 링크를 연다. 그 파일은 아직 없다.
  const FRESH = 'https://bucket.example/team/fresh.sql.gz';
  const joinLink = (config, tail = '') => `${url('gina', 'en')}#join=${Buffer.from(JSON.stringify(config)).toString('base64url')}${tail}`;
  const freshLink = joinLink({ mode: 's3', url: FRESH, region: 'auto', accessKeyId: 'TESTKEY', secretAccessKey: SECRET, sessionToken: '' });
  const sharedFile = await text(guest.page, '#file-label');
  await guest.page.goto('about:blank');
  await guest.page.goto(freshLink);
  await idle(guest.page);
  await guest.page.waitForSelector('#workspace:not([hidden])');
  ok((await titles(guest.page)).length === 0 && (await guest.page.locator('#fact-remote').textContent()) === FRESH, '연결 바꾸기: 새 원격 파일에 이전 연결의 할 일이 보이지 않음', (await titles(guest.page)).join());
  ok(await text(guest.page, '#file-label') !== sharedFile, '연결 바꾸기: 기기의 DB 파일을 원격 파일마다 따로 씀', `${sharedFile} → ${await text(guest.page, '#file-label')}`);
  await add(guest.page, 'in the fresh file');
  await waitTitles(guest.page, ['in the fresh file']);
  await idle(guest.page);

  // 공용 버킷에 연결된 탭을 둔 채 같은 브라우저의 새 탭이 다른 원격 파일에 연결한다.
  const stay = await sharedDevice('stay');
  await stay.page.goto(sharedLink.replace('team.html?', 'team.html?as=ivan&'));
  await idle(stay.page);
  await waitTitles(stay.page, ['from a guest']);
  const second = await stay.context.newPage(); watch(second, 'second');
  await second.goto(freshLink.replace('as=gina', 'as=ivan'));
  await idle(second);
  await waitTitles(second, ['in the fresh file']);
  ok((await titles(stay.page)).join() === 'from a guest', '연결 바꾸기: 열려 있던 탭과 새 탭이 서로 다른 원격 파일을 봄');

  await guest.page.goto('about:blank');
  await guest.page.goto(freshLink.slice(0, -40));
  await guest.page.waitForSelector('#blocker:not([hidden])');
  ok((await text(guest.page, '#blocker h2')) === 'This invite link is incomplete' && !(await guest.page.evaluate(() => location.hash)), '초대 링크: 잘린 링크는 연결하지 않고 안내함', await text(guest.page, '#blocker h2'));
  await guest.page.click('#blocker button');
  await idle(guest.page);
  await waitTitles(guest.page, ['in the fresh file']);
  ok(true, '초대 링크: 안내에서 링크 없이 열면 저장된 연결로 열림');
  await guest.page.evaluate(() => { location.hash = '#join=broken'; });
  await guest.page.waitForSelector('#blocker:not([hidden])');
  ok(true, '초대 링크: 열려 있는 탭에 잘린 링크를 붙여 넣어도 안내함');
  await guest.page.goto('about:blank');
  await guest.page.goto(joinLink({ mode: 'shared' }, '.'));
  await idle(guest.page);
  await waitTitles(guest.page, ['from a guest']);
  ok(await text(guest.page, '#file-label') === sharedFile, '초대 링크: 뒤에 마침표가 붙은 링크는 받아들임');

  sharedExpires = new Date(Date.now() - 1000).toISOString();
  await other.page.reload();
  await other.page.waitForSelector('#setup:not([hidden])');
  ok((await text(other.page, '#message')).includes('not available') && !(await other.page.locator('#mode-shared').isVisible()), '공용: 임시 키의 기한이 지나면 안내하고 선택지를 숨김', await text(other.page, '#message'));

  closing = true;
  for (const { context, dir } of [laptop, phone, guest, other, stay]) { await context.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  console.log('\n스크린샷:', shots);
  console.log('콘솔·네트워크 문제:', problems.length ? '\n  ' + problems.join('\n  ') : '없음');
  console.log(failed ? `\n실패 ${failed}건` : '\n모든 확인 통과');
  process.exit(failed || problems.length ? 1 : 0);
})().catch(e => { console.error('SCRIPT FAIL', e); process.exit(2); });
