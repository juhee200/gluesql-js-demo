// 데모 3 · 기본 gluesql. 테이블마다 ENGINE으로 저장소를 고르고 한 쿼리로 JOIN한다.
import {
  $, el, t, sqlText, errorMessage, sqlBlock, createQueryLog, createRunner, setStatus, setSteps, showMessage, showBlocker,
  checkEnvironment, mountConsole, renderPayloads, reloadOnRestore,
} from './common.js';

const ENGINES = [
  { table: 'TalkCache', engine: 'memory', column: 'task', value: t('발표 준비'), title: t('잠깐 쓸 캐시'), life: t('새로고침하면 사라집니다.'), storage: null },
  { table: 'TalkPref', engine: 'localStorage', column: 'theme', value: 'dark', title: t('다음에도 남길 설정'), life: t('브라우저를 다시 열어도 남습니다.'), storage: () => localStorage },
  { table: 'TalkDraft', engine: 'sessionStorage', column: 'body', value: t('데모 메모'), title: t('탭 안의 초안'), life: t('새로고침해도 남습니다. 새 탭에는 없습니다.'), storage: () => sessionStorage },
];

const createSql = (item) => `CREATE TABLE ${item.table} (id INTEGER, ${item.column} TEXT) ENGINE = ${item.engine};`;
const insertSql = (item) => `INSERT INTO ${item.table} VALUES (1, ${sqlText(item.value)});`;
const JOIN_SQL = 'SELECT c.task, p.theme, d.body\nFROM TalkCache c\nJOIN TalkPref p ON c.id = p.id\nJOIN TalkDraft d ON c.id = d.id;';

let db = null;
let busy = false;
const rowsByTable = new Map(); // 있는 테이블만 들어 있다
// 상단 순서 표시에 쓰는 관찰 기록: 이번 로드에서 JOIN에 성공했는지, 새로고침으로 memory만 사라진 것을 봤는지, 새 탭에서 sessionStorage 테이블이 없는 것을 봤는지.
const seen = { joined: false, reloaded: false, newTab: false };
const updateSteps = () => setSteps([ENGINES.every((item) => rowsByTable.has(item.table)), seen.joined, seen.reloaded, seen.newTab]);
const cards = new Map();

const log = createQueryLog($('#log'));
const run = createRunner(() => db, log);

function buildCards() {
  for (const item of ENGINES) {
    const state = el('div', { class: 'state result' });
    const keyList = el('ul');
    const keySummary = el('summary');
    const keys = item.storage ? el('details', { class: 'keys' }, keySummary, keyList) : el('p', { class: 'keys', textContent: t('이 페이지의 메모리에만 있습니다. Web Storage 키를 만들지 않습니다.') });
    const card = el(
      'section',
      { class: 'card float engine', dataset: { engine: item.engine } },
      el('span', { class: 'engine-name', textContent: `ENGINE = ${item.engine}` }),
      el('h2', { textContent: item.title }),
      el('p', { class: 'life', textContent: item.life }),
      el('div', { class: 'code-block' }, sqlBlock(createSql(item))),
      state,
      keys,
    );
    cards.set(item.table, { card, state, keyList, keySummary });
    $('#engines').append(card);
  }
}

function renderCards() {
  for (const item of ENGINES) {
    const { card, state, keyList, keySummary } = cards.get(item.table);
    const rows = rowsByTable.get(item.table);
    card.dataset.exists = String(rows !== undefined);
    if (rows === undefined) state.replaceChildren(t('{table} 테이블 없음', { table: item.table }));
    else renderPayloads(state, [{ type: 'SELECT', rows }], { columns: ['id', item.column] });

    if (!item.storage) continue;
    // GlueSQL이 이 저장소에 실제로 만든 키: 스키마 하나와 테이블 전체 행 하나.
    const storage = item.storage();
    const names = [`gluesql-schema/${item.table}`, `gluesql-data/${item.table}`].filter((name) => storage.getItem(name) !== null);
    keySummary.textContent = t('실제 {engine} 키 {n}개', { engine: item.engine, n: names.length });
    keyList.replaceChildren(...names.map((name) => el('li', {}, el('code', { textContent: name }), el('span', { textContent: storage.getItem(name) }))));
  }
}

// 어떤 테이블이 있는지 확인하고, 있는 테이블의 행을 읽는다.
async function sync() {
  const [{ tables }] = await run('SHOW TABLES;', { tag: t('확인') });
  rowsByTable.clear();
  for (const item of ENGINES.filter((engine) => tables.includes(engine.table))) {
    const [{ rows }] = await run(`SELECT * FROM ${item.table};`, { tag: item.engine, mark: item.engine });
    rowsByTable.set(item.table, rows);
  }
  renderCards();
  updateSteps();
}

function describeState() {
  const label = (item) => `${item.table}(${item.engine})`;
  const present = ENGINES.filter((item) => rowsByTable.has(item.table));
  const missing = ENGINES.filter((item) => !rowsByTable.has(item.table));
  if (present.length === 0) return t('아직 테이블이 없습니다. 1번을 눌러 세 저장소에 테이블을 만들어 주세요.');
  if (missing.length === 0) return t('세 테이블이 모두 있습니다. 2번을 눌러 JOIN해 보세요.');
  return t('남아 있는 테이블: {present}. 없는 테이블: {missing}.', { present: present.map(label).join(', '), missing: missing.map(label).join(', ') });
}

// 없는 테이블만 만들고, 비어 있는 테이블에만 한 행을 넣는다.
// localStorage 테이블은 다른 탭이 지우거나 만들 수 있으므로, 화면에 남아 있는 상태를 믿지 않고 먼저 다시 확인한다.
async function prepare() {
  await sync();
  for (const item of ENGINES) {
    const rows = rowsByTable.get(item.table);
    if (rows === undefined) await run(createSql(item), { tag: item.engine, mark: item.engine });
    if (rows === undefined || rows.length === 0) await run(insertSql(item), { tag: item.engine, mark: item.engine });
  }
  await sync();
  showMessage(describeState());
}

async function join() {
  const result = $('#join-result');
  const note = $('#join-note');
  try {
    const [{ rows }] = await run(JOIN_SQL, { tag: 'JOIN' });
    $('#join-meta').textContent = t('{n}행', { n: rows.length });
    result.replaceChildren(
      ...rows.flatMap((row) =>
        ENGINES.map((item) =>
          el(
            'div',
            { class: 'join-cell' },
            el('span', { class: 'engine-name', dataset: { engine: item.engine }, textContent: item.engine }),
            el('small', { textContent: `${item.table}.${item.column}` }),
            el('b', { textContent: String(row[item.column]) }),
          ),
        ),
      ),
    );
    note.textContent = rows.length ? t('저장소가 다른 세 테이블의 값이 한 행으로 나왔습니다.') : t('조건에 맞는 행이 없습니다. 세 테이블에 같은 id의 행이 있어야 합니다.');
    seen.joined = rows.length > 0;
    if (seen.joined) showMessage(t('JOIN 결과가 나왔습니다. 3번 새로고침을 누르면 memory 테이블만 사라집니다.'));
  } catch (error) {
    const missing = errorMessage(error).match(/table not found: (\w+)/)?.[1];
    $('#join-meta').textContent = t('실패');
    result.replaceChildren();
    note.textContent = missing ? t('{table} 테이블이 없어서 JOIN할 수 없습니다. 1번을 눌러 없는 테이블을 다시 만들어 주세요.', { table: missing }) : t('오류: {detail}', { detail: errorMessage(error) });
    seen.joined = false;
    // 테이블이 없다는 오류라면 카드가 실제 상태와 다를 수 있다. 다시 확인해 카드를 맞춘다.
    if (missing) await sync();
  }
  // 낮은 화면에서는 결과 카드가 첫 화면 아래에 있다. 결과가 보이도록 옮긴다.
  result.closest('section').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function dropAll() {
  for (const item of ENGINES.filter((engine) => rowsByTable.has(engine.table))) await run(`DROP TABLE ${item.table};`, { tag: item.engine, mark: item.engine });
  seen.joined = false;
  await sync();
  $('#join-result').replaceChildren();
  $('#join-meta').textContent = '';
  showMessage(describeState());
}

function setControls() {
  for (const id of ['prepare-button', 'join-button', 'drop-button', 'console-run']) $(`#${id}`).disabled = busy || !db;
}

async function act(work) {
  if (busy || !db) return;
  busy = true;
  setControls();
  try {
    await work();
  } catch (error) {
    showMessage(errorMessage(error), true);
  } finally {
    busy = false;
    setControls();
    updateSteps();
  }
}

async function connect() {
  buildCards();
  $('#join-sql').replaceChildren(sqlBlock(JOIN_SQL));
  if (!checkEnvironment()) return;

  const { gluesql } = await import('../vendor/gluesql/gluesql.js');
  db = await gluesql();
  await sync();
  // 페이지를 연 직후의 상태로 3·4번을 판단한다. memory만 없으면 새로고침, sessionStorage까지 없으면 새 탭이다.
  const has = (table) => rowsByTable.has(table);
  const [navigation] = performance.getEntriesByType('navigation');
  seen.reloaded = navigation?.type === 'reload' && !has('TalkCache') && has('TalkPref') && has('TalkDraft');
  seen.newTab = navigation?.type !== 'reload' && !has('TalkCache') && has('TalkPref') && !has('TalkDraft');
  updateSteps();
  setStatus('ready', t('연결됨'));
  setControls();
  showMessage(describeState());
}

$('#prepare-button').addEventListener('click', () => act(prepare));
$('#join-button').addEventListener('click', () => act(join));
$('#reload-button').addEventListener('click', () => location.reload());
$('#drop-button').addEventListener('click', () => {
  if (confirm(t('TalkCache, TalkPref, TalkDraft 테이블을 지웁니다. 계속할까요?'))) act(dropAll);
});
mountConsole({
  input: $('#console-input'),
  button: $('#console-run'),
  output: $('#console-output'),
  run: (sql, options) => run(sql, options),
  after: () => act(async () => {
    await sync();
    showMessage(describeState());
  }),
});

reloadOnRestore();
connect().catch((error) => {
  setStatus('error', t('연결 실패'));
  showBlocker({ title: t('데모를 시작하지 못했습니다'), detail: errorMessage(error) });
});
