// 데모 1 · gluesql/opfs. 할 일 화면의 모든 값은 OPFS 파일을 SQL로 조회한 결과다.
import {
  $, el, t, sqlText, errorMessage, sessionSuffix, sqlBlock, createQueryLog, createRunner, setStatus, setSteps,
  showMessage, showBlocker, checkEnvironment, mountConsole, formatBytes, clock, reloadOnRestore, withSession,
} from './common.js';

const suffix = sessionSuffix();
const namespace = suffix ? `foss2026-todo-${suffix}` : 'foss2026-todo';
const fileName = `${namespace}.db`;

const SQL = {
  tables: 'SHOW TABLES;',
  create: 'CREATE TABLE TalkTodo (id INTEGER, task TEXT, tag TEXT, done BOOLEAN);',
  seed: `INSERT INTO TalkTodo VALUES\n  (1, ${sqlText(t('발표 성공적으로 마무리 하기'))}, 'FOSS', FALSE),\n  (2, ${sqlText(t('끝나고 맥주 마시기'))}, 'FOSS', FALSE),\n  (3, ${sqlText(t('집가다가 아이스크림 사먹기'))}, ${sqlText(t('개인'))}, FALSE);`,
  list: 'SELECT * FROM TalkTodo ORDER BY id;',
  stats: 'SELECT tag, COUNT(*) AS remaining\nFROM TalkTodo\nWHERE done = FALSE\nGROUP BY tag;',
  drop: 'DROP TABLE TalkTodo;',
};

// 발표 18번 장표의 자바스크립트 코드. 아래 countRemaining()이 같은 일을 한다.
const JS_CODE = `const remaining = {};
for (const todo of todos) {
  if (todo.done) continue;
  remaining[todo.tag] =
    (remaining[todo.tag] ?? 0) + 1;
}`;

const STEP_CHECK = t('오른쪽 기록에 SELECT만 남는지 확인');

let db = null;
let busy = false;
let tableExists = false;
let reopened = false; // 저장된 테이블을 다시 열어 조회만으로 읽었는지
let todos = [];
let stats = [];
let dumpText = '';

const log = createQueryLog($('#log'));
const run = createRunner(() => db, log);

function countRemaining(rows) {
  const remaining = {};
  for (const todo of rows) {
    if (todo.done) continue;
    remaining[todo.tag] = (remaining[todo.tag] ?? 0) + 1;
  }
  return remaining;
}

// 화면 조작 하나를 실행한다. 실행 중에는 다른 조작을 받지 않는다.
async function act(work) {
  if (busy || !db) return;
  busy = true;
  showMessage('');
  try {
    await work();
  } catch (error) {
    showMessage(errorMessage(error), true);
  } finally {
    busy = false;
    render();
  }
}

async function readView() {
  [{ rows: todos }] = await run(SQL.list, { tag: t('목록') });
  [{ rows: stats }] = await run(SQL.stats, { tag: t('집계') });
}

// 테이블이 있는지부터 확인한다. 있으면 CREATE·INSERT 없이 조회만 한다.
async function sync() {
  const [{ tables }] = await run(SQL.tables, { tag: t('확인') });
  tableExists = tables.includes('TalkTodo');
  if (tableExists) {
    await readView();
  } else {
    todos = [];
    stats = [];
  }
}

function renderTodos() {
  const list = $('#todo-list');
  if (todos.length === 0) {
    list.replaceChildren(el('li', { class: 'empty', textContent: t('할 일이 없습니다. 위에서 추가해 보세요.') }));
    return;
  }
  list.replaceChildren(
    ...todos.map((todo) =>
      el(
        'li',
        { class: todo.done ? 'done' : '' },
        el('input', {
          type: 'checkbox',
          checked: todo.done === true,
          'aria-label': t('{task} 완료', { task: todo.task }),
          onchange: () => act(() => toggle(todo)),
        }),
        el('span', { class: 'id', textContent: String(todo.id) }),
        el('span', { class: 'task', textContent: todo.task }),
        el('span', { class: 'tag', textContent: todo.tag }),
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': t('{task} 삭제', { task: todo.task }), textContent: '×', onclick: () => act(() => remove(todo)) }),
      ),
    ),
  );
}

function renderStats() {
  const box = $('#stats');
  if (!tableExists) {
    box.replaceChildren(el('p', { class: 'empty', textContent: t('테이블을 만들면 집계 결과가 여기에 나옵니다.') }));
  } else if (stats.length === 0) {
    box.replaceChildren(el('p', { class: 'empty', textContent: t('남은 일이 없습니다. 조회 결과 0행.') }));
  } else {
    box.replaceChildren(...stats.map((row) => el('div', { class: 'stat' }, el('span', { textContent: row.tag }), el('b', { textContent: String(row.remaining) }))));
  }

  const byJs = countRemaining(todos);
  const bySql = Object.fromEntries(stats.map((row) => [row.tag, Number(row.remaining)]));
  const same = JSON.stringify(Object.entries(byJs).sort()) === JSON.stringify(Object.entries(bySql).sort());
  $('#js-verdict').textContent = tableExists
    ? t(same ? '자바스크립트 결과 {result} · SQL 결과와 같습니다.' : '자바스크립트 결과 {result} · SQL 결과와 다릅니다.', { result: JSON.stringify(byJs) })
    : '';
}

async function renderStorage() {
  $('#fact-file').textContent = fileName;
  $('#fact-origin').textContent = location.origin;
  try {
    const root = await navigator.storage.getDirectory();
    const file = await (await root.getFileHandle(fileName)).getFile();
    $('#fact-file-detail').textContent = t('{size} · 마지막 수정 {time}', { size: formatBytes(file.size), time: clock(new Date(file.lastModified)) });
    $('#storage-summary').textContent = t('OPFS 파일 {file} · {size} · DB 서버 없음', { file: fileName, size: formatBytes(file.size) });
  } catch {
    $('#fact-file-detail').textContent = t('파일 크기는 이 브라우저에서 읽지 못했습니다.');
  }
  try {
    const { usage, quota } = await navigator.storage.estimate();
    $('#fact-quota').replaceChildren(`${formatBytes(quota)}`, el('small', { textContent: t('현재 사용 {usage} · 브라우저와 기기 상태에 따라 달라집니다.', { usage: formatBytes(usage) }) }));
  } catch {
    $('#fact-quota').textContent = t('확인하지 못했습니다');
  }
  $('#fact-headers').replaceChildren(
    self.crossOriginIsolated ? t('설정됨') : t('없음'),
    el('small', { textContent: `crossOriginIsolated = ${self.crossOriginIsolated}` }),
  );
}

function render() {
  // 테이블이 없으면 '조회만으로 다시 읽었다'는 안내도 더는 사실이 아니다. 콘솔에서 DROP한 경우도 여기서 정리된다.
  if (!tableExists) {
    reopened = false;
    $('#reload-notice').hidden = true;
    $('#step-check').textContent = STEP_CHECK;
  }
  $('#setup').hidden = tableExists;
  $('#todo-ui').hidden = !tableExists;
  $('#seed-button').disabled = tableExists;
  $('#reload-button').disabled = !tableExists;
  setSteps([tableExists, tableExists && reopened, tableExists && reopened]);
  if (tableExists) renderTodos();
  renderStats();
  renderStorage();
}

async function seed() {
  await run(SQL.create, { tag: t('만들기') });
  await run(SQL.seed, { tag: t('넣기') });
  tableExists = true;
  await readView();
  showMessage(t('테이블을 만들고 세 건을 저장했습니다. 이제 2번 새로고침을 눌러 보세요.'));
}

async function add(task, tag) {
  const id = todos.reduce((max, todo) => Math.max(max, Number(todo.id)), 0) + 1;
  await run(`INSERT INTO TalkTodo VALUES (${id}, ${sqlText(task)}, ${sqlText(tag)}, FALSE);`, { tag: t('추가') });
  await readView();
}

async function toggle(todo) {
  await run(`UPDATE TalkTodo SET done = ${todo.done ? 'FALSE' : 'TRUE'} WHERE id = ${Number(todo.id)};`, { tag: t('완료 표시') });
  await readView();
}

async function remove(todo) {
  await run(`DELETE FROM TalkTodo WHERE id = ${Number(todo.id)};`, { tag: t('삭제') });
  await readView();
}

async function reset() {
  await run(SQL.drop, { tag: t('지우기') });
  await sync();
  showMessage(t('TalkTodo 테이블을 지웠습니다.'));
}

// 페이지를 열 때 테이블이 이미 있었다면 조회만으로 읽은 것이다. 그 사실을 기록의 횟수와 함께 알린다.
function showReloadNotice() {
  reopened = tableExists;
  if (!reopened) return;
  const [navigation] = performance.getEntriesByType('navigation');
  const opening = navigation?.type === 'reload' ? t('새로고침한 페이지입니다.') : t('이전에 저장한 파일을 다시 열었습니다.');
  const notice = $('#reload-notice');
  notice.replaceChildren(
    el('b', { textContent: opening }),
    el('span', { textContent: t('CREATE TABLE과 INSERT를 실행하지 않았습니다. 조회만으로 할 일 {n}건을 읽었습니다.', { n: todos.length }) }),
  );
  notice.hidden = false;
  $('#step-check').textContent = t('기록 확인: SELECT {select}개 · CREATE {create}개 · INSERT {insert}개', { select: log.count('SELECT'), create: log.count('CREATE'), insert: log.count('INSERT') });
}

// ---- dump() / restore() ----
async function runDump() {
  dumpText = await db.dump();
  const output = $('#dump-output');
  output.replaceChildren(sqlBlock(dumpText || t('-- 내보낼 테이블이 없습니다.')));
  output.hidden = false;
  $('#download-button').disabled = !dumpText;
  $('#restore-button').disabled = !dumpText;
  $('#dump-message').textContent = dumpText ? t('SQL 텍스트 {size}', { size: formatBytes(new Blob([dumpText]).size) }) : '';
}

function download() {
  const url = URL.createObjectURL(new Blob([dumpText], { type: 'application/sql' }));
  el('a', { href: url, download: `${namespace}.sql` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// 받은 SQL 텍스트를 저장소가 다른 새 연결(기본 gluesql의 메모리)에 복원해 같은 행이 나오는지 확인한다.
async function restoreIntoMemory() {
  const { gluesql } = await import('../vendor/gluesql/gluesql.js');
  const memory = await gluesql();
  await memory.restore(dumpText);
  const [{ tables }] = await memory.query('SHOW TABLES;');
  const counts = [];
  for (const table of tables) {
    const [{ rows }] = await memory.query(`SELECT COUNT(*) AS n FROM ${table};`);
    counts.push(t('{table} {n}행', { table, n: rows[0].n }));
  }
  $('#dump-message').textContent = t('메모리 저장소의 새 연결에 복원했습니다: {counts}', { counts: counts.join(', ') });
}

async function guarded(button, work) {
  button.disabled = true;
  try {
    await work();
  } catch (error) {
    $('#dump-message').textContent = t('오류: {detail}', { detail: errorMessage(error) });
  } finally {
    button.disabled = false;
  }
}

// ---- 연결 ----
function explainOpenFailure(error) {
  const detail = errorMessage(error);
  const locked = /NoModificationAllowedError|Access Handle/i.test(detail);
  setStatus('error', t('연결 실패'));
  showBlocker({
    title: locked ? t('다른 탭이 이 DB 파일을 열고 있습니다') : t('DB 파일을 열지 못했습니다'),
    paragraphs: locked
      ? [
          t('gluesql/opfs는 파일 하나를 한 곳에서만 엽니다. 이미 다른 탭이 {file}의 파일 핸들을 잡고 있어서 이 탭은 열 수 없습니다.', { file: fileName }),
          t('여러 탭에서 함께 쓰려면 import 경로를 gluesql/opfs/shared로 바꿉니다. 데모 2에서 확인할 수 있습니다.'),
        ]
      : [t('같은 페이지를 다른 탭에서 열어 두었다면 그 탭을 닫고 새로고침해 주세요.')],
    detail,
    actions: [
      el('a', { class: 'btn violet', href: withSession('tabs.html'), textContent: t('데모 2 · 멀티탭으로 가기') }),
      el('button', { class: 'btn', textContent: t('다시 시도'), onclick: () => location.reload() }),
    ],
  });
}

async function connect() {
  $('#file-label').textContent = fileName;
  $('#setup-sql').replaceChildren(sqlBlock(`${SQL.create}\n${SQL.seed}`));
  $('#stats-sql').replaceChildren(sqlBlock(SQL.stats));
  $('#js-code').textContent = JS_CODE;
  if (!checkEnvironment({ opfs: true })) return;

  const { gluesql } = await import('../vendor/gluesql/gluesql.opfs.js');
  const connection = gluesql({ namespace });
  db = connection;
  try {
    await sync();
  } catch (error) {
    db = null;
    connection.terminate();
    explainOpenFailure(error);
    return;
  }
  setStatus('ready', t('연결됨'));
  showReloadNotice();
  render();
}

$('#seed-button').addEventListener('click', () => act(seed));
$('#todo-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const task = $('#task-input').value.trim();
  const tag = $('#tag-input').value.trim() || t('기타');
  // 다른 조작이 실행 중이면 act()가 받지 않는다. 그때 입력을 지우면 내용만 사라지므로 그대로 둔다.
  if (!task || busy || !db) return;
  $('#task-input').value = '';
  act(() => add(task, tag));
});
$('#reload-button').addEventListener('click', () => location.reload());
$('#reset-button').addEventListener('click', () => {
  if (confirm(t('TalkTodo 테이블과 저장한 할 일을 모두 지웁니다. 계속할까요?'))) act(reset);
});
$('#dump-button').addEventListener('click', (event) => db && guarded(event.currentTarget, runDump));
$('#download-button').addEventListener('click', download);
$('#restore-button').addEventListener('click', (event) => guarded(event.currentTarget, restoreIntoMemory));
mountConsole({
  input: $('#console-input'),
  button: $('#console-run'),
  output: $('#console-output'),
  run: (sql, options) => run(sql, options),
  // 콘솔에서 테이블을 바꿨을 수 있으므로 화면을 다시 맞춘다.
  after: () => act(sync),
});

addEventListener('pagehide', () => db?.terminate());
reloadOnRestore();
connect().catch((error) => {
  setStatus('error', t('연결 실패'));
  showBlocker({ title: t('데모를 시작하지 못했습니다'), detail: errorMessage(error) });
});
