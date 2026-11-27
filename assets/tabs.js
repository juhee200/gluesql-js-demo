// 데모 2 · gluesql/opfs/shared. 여러 탭이 같은 namespace의 DB 하나를 쓴다.
import {
  $, el, sqlText, errorMessage, isLeaderLost, sessionSuffix, createQueryLog, createRunner, setStatus, setSteps,
  showMessage, showBlocker, checkEnvironment, mountConsole, clock, reloadOnRestore,
} from './common.js';

const suffix = sessionSuffix();
const namespace = suffix ? `foss2026-tabs-${suffix}` : 'foss2026-tabs';
const fileName = `${namespace}.db`;

// gluesql.opfs.shared.js가 리더 선출에 쓰는 Web Lock 이름. 이 잠금을 가진 탭이 리더다.
const LEADER_LOCK = `gluesql-opfs:${namespace}`;
// 이 데모가 탭마다 하나씩 잡는 표시용 잠금. 열려 있는 탭 목록과 리더 탭의 이름을 알아내는 데만 쓴다.
const MARKER_PREFIX = `foss-demo-tab:${namespace}:`;
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const POLL_MS = 400;

const SQL = {
  create: 'CREATE TABLE IF NOT EXISTS TabLog (id INTEGER, source TEXT, at TEXT);',
  read: 'SELECT * FROM TabLog ORDER BY id;',
  clear: 'DELETE FROM TabLog;',
};

let db = null;
let busy = false;
let me = '?';
let snapshot = null; // 직전에 관찰한 { letters, leader }
let lastLeader = null; // 마지막으로 관찰한 리더 탭
// 상단 순서 표시에 쓰는 관찰 기록: 탭이 둘 이상이었는지, 이 탭이 썼는지, 다시 조회했는지, 리더가 바뀌었는지.
const seen = { tabs: false, wrote: false, read: false, failover: false };
const updateSteps = () => setSteps([seen.tabs, seen.wrote, seen.read, seen.failover]);

const log = createQueryLog($('#log'));
const run = createRunner(() => db, log);

// A부터 차례로 표시용 잠금을 시도해 비어 있는 첫 글자를 이 탭의 이름으로 삼는다.
// 잠금은 탭이 닫힐 때 브라우저가 풀어 준다.
async function claimLetter() {
  const preferred = (new URLSearchParams(location.search).get('tab') ?? '').toUpperCase();
  const order = LETTERS.includes(preferred) ? [preferred, ...LETTERS.filter((letter) => letter !== preferred)] : LETTERS;
  for (const letter of order) {
    const claimed = await new Promise((resolve, reject) => {
      navigator.locks
        .request(MARKER_PREFIX + letter, { ifAvailable: true }, (lock) => {
          resolve(lock !== null);
          return lock === null ? undefined : new Promise(() => {});
        })
        .catch(reject);
    });
    if (claimed) return letter;
  }
  throw new Error('탭 이름으로 쓸 글자가 남아 있지 않습니다.');
}

function drawFavicon(letter, leading) {
  const canvas = el('canvas', { width: 64, height: 64 });
  const context = canvas.getContext('2d');
  context.fillStyle = leading ? '#7a40ed' : '#a9dbff';
  context.beginPath();
  // roundRect가 없는 브라우저에서는 사각형으로 그린다. 여기서 예외가 나면 아래의 탭 목록도 그려지지 않는다.
  if (context.roundRect) context.roundRect(0, 0, 64, 64, 18);
  else context.rect(0, 0, 64, 64);
  context.fill();
  context.fillStyle = leading ? '#fff' : '#19171c';
  context.font = '700 44px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(letter, 32, 35);
  $('#favicon').href = canvas.toDataURL('image/png');
}

function addEvent(text, strong = false) {
  $('#events').prepend(el('li', { class: strong ? 'strong' : '' }, el('time', { textContent: clock() }), el('span', { textContent: text })));
}

const ROLE = {
  leader: { label: '리더', desc: '이 탭이 DB 파일을 열고, 모든 탭의 쿼리를 실행합니다.' },
  follower: { label: '팔로워', desc: '이 탭의 쿼리는 리더 탭으로 전달되어 실행됩니다.' },
  waiting: { label: '승계 대기', desc: '리더가 없습니다. 남은 탭 중 하나가 잠금을 얻는 중입니다.' },
};

function renderRole({ letters, leader }) {
  const role = leader === me ? 'leader' : leader ? 'follower' : 'waiting';
  $('#banner').dataset.role = role;
  document.body.dataset.role = role;
  $('#me-role').textContent = `${me} 탭 · ${ROLE[role].label}`;
  $('#me-desc').textContent = ROLE[role].desc;
  document.title = `${me} ${ROLE[role].label} · GlueSQL.js 멀티탭`;
  drawFavicon(me, role === 'leader');

  $('#tab-map').replaceChildren(
    ...letters.map((letter) =>
      el(
        'span',
        { class: 'tab-chip', dataset: { leader: String(letter === leader), me: String(letter === me) } },
        el('i', { textContent: letter }),
        [letter === leader ? '리더' : '팔로워', letter === me ? '이 탭' : null].filter(Boolean).join(' · '),
      ),
    ),
  );

  const node = (text, className = '') => el('span', { class: className, textContent: text });
  const path = [node(`이 탭 ${me}`, 'me-node')];
  if (role === 'follower') path.push(node('BroadcastChannel'), node(`리더 ${leader}`));
  if (role !== 'waiting') path.push(node('Worker'), node(fileName, 'file'));
  else path.push(node('새 리더를 기다리는 중'));
  $('#route').replaceChildren(...path.flatMap((item, index) => (index ? ['→', item] : [item])));
}

function recordChanges(previous, current) {
  if (previous === null) {
    addEvent(current.leader ? `현재 리더는 ${current.leader} 탭입니다.` : '리더가 아직 없습니다.');
    return;
  }
  for (const letter of current.letters.filter((item) => !previous.letters.includes(item))) addEvent(`${letter} 탭이 열렸습니다.`);
  for (const letter of previous.letters.filter((item) => !current.letters.includes(item))) addEvent(`${letter} 탭이 닫혔습니다.`);
  if (previous.leader !== current.leader) {
    if (current.leader === null) addEvent(`리더 ${previous.leader} 탭이 사라졌습니다. 승계를 기다립니다.`, true);
    else addEvent(`리더: ${previous.leader ?? '없음'} → ${current.leader}`, true);
    // 리더였던 탭이 닫히고 다른 탭이 리더가 된 경우만 인계로 센다. 첫 리더 선출은 세지 않는다.
    if (current.leader !== null && lastLeader !== null && lastLeader !== current.leader) seen.failover = true;
  }
}

// Web Locks 상태에서 열려 있는 탭과 리더를 읽는다.
async function poll() {
  try {
    const { held } = await navigator.locks.query();
    const tabs = held.filter((lock) => lock.name.startsWith(MARKER_PREFIX)).map((lock) => ({ letter: lock.name.slice(MARKER_PREFIX.length), clientId: lock.clientId }));
    const leaderLock = held.find((lock) => lock.name === LEADER_LOCK);
    const current = {
      letters: tabs.map((tab) => tab.letter).sort(),
      leader: leaderLock ? (tabs.find((tab) => tab.clientId === leaderLock.clientId)?.letter ?? '?') : null,
    };
    if (snapshot === null || JSON.stringify(snapshot) !== JSON.stringify(current)) {
      recordChanges(snapshot, current);
      if (current.leader !== null) lastLeader = current.leader;
      if (current.letters.length >= 2) seen.tabs = true;
      snapshot = current;
      renderRole(current);
      updateSteps();
    }
  } catch {
    $('#me-role').textContent = `${me} 탭 · 역할 표시 불가`;
  }
}

function renderRows(rows) {
  $('#row-count').textContent = String(rows.length);
  $('#read-at').textContent = `마지막 조회 ${clock()}`;
  if (rows.length === 0) {
    $('#rows').replaceChildren(el('p', { class: 'result-note', textContent: '아직 행이 없습니다. 이 탭에서 한 행을 써 보세요.' }));
    return;
  }
  const table = el('table', { class: 'result-table' });
  const head = table.createTHead().insertRow();
  ['id', 'source', 'at'].forEach((column) => head.append(el('th', { scope: 'col', textContent: column })));
  const body = table.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    tr.append(
      el('td', { textContent: String(row.id) }),
      el('td', {}, el('span', { class: 'src', dataset: { me: String(row.source === me) }, textContent: row.source })),
      el('td', { textContent: row.at }),
    );
  }
  $('#rows').replaceChildren(table);
}

// 조회는 여러 번 실행해도 결과가 같으므로 leader lost일 때 다시 보낸다.
async function read() {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const [{ rows }] = await run(SQL.read, { tag: attempt ? `조회 재시도 ${attempt}` : '조회' });
      renderRows(rows);
      return;
    } catch (error) {
      if (attempt >= 4 || !isLeaderLost(error)) throw error;
      showMessage('리더가 바뀌는 중입니다. 조회만 다시 보냅니다.');
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    }
  }
}

// 쓰기는 다시 보내지 않는다. 번호는 리더의 Worker가 한 문장 안에서 정한다.
async function write() {
  const sql = `INSERT INTO TabLog\nSELECT COALESCE(MAX(id), 0) + 1, ${sqlText(me)}, ${sqlText(clock())}\nFROM TabLog;`;
  try {
    await run(sql, { tag: '쓰기' });
  } catch (error) {
    if (!isLeaderLost(error)) throw error;
    showMessage('leader lost: 이 쓰기가 반영됐는지 알 수 없습니다. 다시 보내지 않았습니다. "다시 조회"로 확인해 주세요.', true);
    return;
  }
  seen.wrote = true;
  await read();
  showMessage(`${me} 탭의 쓰기를 마쳤습니다. 다른 탭에서 "다시 조회"를 눌러 보세요.`);
}

async function act(work) {
  if (busy || !db) return;
  busy = true;
  setControls();
  showMessage('');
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

function setControls() {
  for (const id of ['write-button', 'read-button', 'clear-button', 'console-run']) $(`#${id}`).disabled = busy || !db;
}

async function connect() {
  $('#file-label').textContent = fileName;
  if (!checkEnvironment({ opfs: true, multiTab: true })) return;

  me = await claimLetter();
  const url = new URL(location.href);
  url.searchParams.set('tab', me);
  history.replaceState(null, '', url);
  // 새 탭 링크에는 tab 값을 넣지 않는다. 새 탭이 비어 있는 다음 글자를 스스로 고른다.
  url.searchParams.delete('tab');
  $('#open-tab').href = url.href;
  $('#me-letter').textContent = me;

  await poll();
  setInterval(poll, POLL_MS);
  // 브라우저는 가려진 탭의 타이머를 늦춘다. 탭으로 돌아오면 바로 다시 확인한다.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) poll();
  });

  const { gluesql } = await import('../vendor/gluesql/gluesql.opfs.shared.js');
  db = gluesql({ namespace });
  await run(SQL.create, { tag: '준비' });
  // 첫 쿼리가 끝났으면 리더가 정해진 상태다. 다음 확인 주기를 기다리지 않고 역할을 다시 그린다.
  await poll();
  await read();
  setStatus('ready', '연결됨');
  setControls();
  showMessage('위 순서대로 눌러 보세요. 1번으로 탭을 더 연 뒤 탭마다 한 행씩 씁니다.');
}

$('#write-button').addEventListener('click', () => act(write));
$('#read-button').addEventListener('click', () => act(async () => {
  await read();
  seen.read = true;
  showMessage('같은 DB 파일에서 다시 조회했습니다.');
}));
$('#clear-button').addEventListener('click', () => {
  if (!confirm('TabLog의 모든 행을 지웁니다. 계속할까요?')) return;
  act(async () => {
    await run(SQL.clear, { tag: '비우기' });
    await read();
  });
});
mountConsole({ input: $('#console-input'), button: $('#console-run'), output: $('#console-output'), run: (sql, options) => run(sql, options) });

reloadOnRestore();
connect().catch((error) => {
  setStatus('error', '연결 실패');
  showBlocker({
    title: '공유 DB에 연결하지 못했습니다',
    paragraphs: ['다른 탭을 모두 닫고 이 페이지를 새로고침해 주세요.'],
    detail: errorMessage(error),
    actions: [el('button', { class: 'btn', textContent: '다시 시도', onclick: () => location.reload() })],
  });
});
