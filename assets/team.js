// 데모 4 · gluesql/opfs/team. 할 일 목록은 이 기기의 OPFS 파일을 조회한 결과이고, 쓰기는 원격 파일이 받아 줘야 끝난다.
import {
  $, el, sqlText, errorMessage, sqlBlock, formatBytes, clock, reloadOnRestore, isSubmitEnter, setSteps, setStatus,
  showMessage, showBlocker, printable, statementType, sessionSuffix, LANG,
} from './common.js';

const params = new URLSearchParams(location.search);
// 화면 언어(LANG)는 다른 페이지와 같이 assets/i18n.js가 정한다. 이 페이지의 문구는 아래 사전에 두 언어로 적는다.

const TEXT = {
  ko: {
    pageTitle: '데모 4 · 서버 없이 팀이 같이 쓰는 DB · GlueSQL.js',
    event: 'GlueSQL.js 데모', navHome: '홈', navTodo: '1 영속 저장', navTabs: '2 멀티탭', navJoin: '3 혼합 JOIN', navTeam: '4 팀 공유',
    otherLang: 'English',
    ariaNav: '데모 목록', ariaSteps: '순서', ariaLegend: '배지 색', ariaSql: '실행할 SQL', ariaInvite: '초대 링크',
    noscript: 'JavaScript를 켜 주세요',
    eyebrow: '데모 4 · 서버 없는 팀 공유',
    title: '서버 없이 팀이 같이 쓰는 DB',
    lead: '기기마다 DB를 따로 갖고, 버킷의 파일 하나로 맞춥니다. 읽기는 이 기기에서 하고, 쓰기는 버킷이 받아 줘야 끝납니다.',
    connecting: '연결 중', online: '연결됨', offlineStatus: '오프라인 · 읽기만', uploading: '올리는 중',
    stepConnect: '원격 파일 둘 곳 정하기', stepInvite: '다른 기기에서 열기 (링크 복사)', stepInviteLocal: '다른 사람으로 새 탭 열기',
    stepWrite: '여기서 쓰기 → 업로드', stepReceive: '다른 기기의 변경 받기',
    retry: '같은 쓰기 다시 실행',
    setupTitle: '원격 파일을 어디에 둘까요', setupHint: '이 기기의 브라우저에만 저장합니다',
    modeLocal: '연습: 이 브라우저 안', modeLocalHint: '버킷 없이 해 봅니다. 원격 파일을 이 브라우저의 localStorage에 두고, 탭 두 개가 두 사람 역할을 합니다.',
    modeS3: 'S3 호환 버킷', modeS3Hint: '노트북, 폰, 태블릿이 같은 파일을 봅니다. 조건부 쓰기(If-Match)를 지키는 저장소여야 합니다.',
    modeShared: '공용 테스트 버킷', modeSharedHint: '키를 입력하지 않고 실제 버킷에 연결합니다. 이 페이지를 연 모든 사람이 같은 목록을 보고 고칩니다.',
    sharedNote: '공용 테스트 버킷입니다. 이 페이지를 연 누구나 이 목록을 읽고, 고치고, 지울 수 있습니다. 개인정보는 적지 마세요.',
    sharedGone: '공용 테스트 버킷을 지금은 쓸 수 없습니다. 다른 방식을 골라 주세요.',
    fieldUrl: '객체 URL (버킷과 파일 이름까지)', fieldRegion: 'Region', fieldAccessKey: 'Access key ID', fieldSecret: 'Secret access key', fieldToken: 'Session token (임시 키일 때만)',
    keyWarning: '키는 이 브라우저의 localStorage에만 저장합니다. 이 파일 하나만 읽고 쓸 수 있는 키를 쓰세요.',
    setupSave: '저장하고 연결', setupMissing: 'URL, Region, Access key ID, Secret access key를 모두 입력해 주세요.',
    tasks: '할 일', you: '나', taskPlaceholder: '할 일을 입력하세요', add: '추가',
    refresh: '받아오기 · refresh()', auto: '4초마다 자동으로 받아오기', checkedAt: '마지막 확인 {time}',
    remoteTitle: '원격 파일', factVersion: '버전 (ETag)', factSize: '크기 (gzip)', factUpload: '마지막 업로드', factNetwork: '네트워크',
    slow: '이 기기의 업로드를 3초 늦추기 (충돌 만들기용)',
    logTitle: 'SQL과 원격 요청', legendRead: '조회·받기', legendWrite: '쓰기·올리기', legendSchema: '테이블 생성',
    logEmpty: '아직 실행한 SQL이 없습니다.',
    consoleTitle: 'SQL 직접 실행', consoleFoot: '쓰기 문장은 업로드가 끝나야 결과가 돌아옵니다.', run: '실행',
    connectionTitle: '연결 정보와 초대 링크', factLocalFile: '이 기기의 DB 파일 (OPFS)', factRemote: '원격 파일 위치',
    inviteHelp: '다른 기기에서 이 링크를 열면 같은 원격 파일에 연결됩니다.',
    inviteWarning: '이 링크에는 저장소 키가 들어 있습니다. 같이 쓸 사람에게만 보내세요.',
    copy: '초대 링크 복사', copied: '초대 링크를 복사했습니다. 다른 기기에서 열어 주세요.', copyFailed: '복사하지 못했습니다. 아래 「연결 정보와 초대 링크」의 링크를 직접 복사해 주세요.',
    forget: '연결 정보 지우기', forgetConfirm: '이 브라우저에 저장한 연결 정보를 지웁니다. 이 기기의 DB 파일과 원격 파일은 그대로 둡니다. 계속할까요?',
    clear: '할 일 모두 지우기', clearConfirm: '모든 기기의 할 일을 지웁니다. 계속할까요?',
    notesTitle: '확인할 점', notesHint: '이 방식이 맞는 곳과 아닌 곳',
    notes: [
      '쓰기 한 번마다 DB 전체를 압축해 올립니다. 수 MB 이하의 데이터와 가끔 쓰는 팀에 맞습니다.',
      '두 기기가 같은 순간에 쓰면 늦은 쪽은 conflict를 받습니다. 라이브러리는 자동으로 다시 쓰지 않습니다. 다시 쓸지는 앱이 정합니다.',
      '오프라인에서는 읽기만 됩니다. 쓰기는 연결이 필요합니다.',
      '자동으로 받아오는 것은 이 페이지가 4초마다 refresh()를 부르기 때문입니다. 라이브러리는 스스로 확인하지 않습니다.',
      '같은 이름으로 탭을 여러 개 열면 리더 탭 하나가 DB를 잡고 업로드합니다. 원격 요청 기록은 리더 탭에만 남습니다.',
      '연습 모드의 원격 파일은 이 브라우저의 localStorage에 있습니다. 다른 기기와는 공유되지 않습니다.',
      '공용 테스트 버킷의 키는 이 사이트를 배포할 때 만든 임시 키입니다. 파일 하나를 읽고 쓰는 것만 되고 며칠 뒤 만료됩니다.',
    ],
    local: '이 브라우저의 localStorage', practice: '연습 모드',
    empty: '할 일이 없습니다. 위에서 추가해 보세요.', notReady: '아직 테이블이 없습니다. 온라인에서 한 번 연결하면 만들어집니다.',
    done: '{title} 완료', remove: '{title} 삭제',
    conflict: '다른 기기가 먼저 썼습니다. 이 쓰기는 되돌렸고 최신 내용을 불러왔습니다. 목록을 확인한 뒤 다시 실행할 수 있습니다.',
    offline: '오프라인이라 쓰지 못했습니다. 읽기는 계속 됩니다.',
    uploadFailed: '업로드가 실패했습니다. 원격에 반영됐는지 알 수 없습니다. 「받아오기」로 확인해 주세요. ({detail})',
    refreshFailed: '원격 파일을 받아오지 못했습니다. ({detail})',
    firstOffline: '원격 파일에 닿지 못했습니다. 이 기기에 저장된 내용을 보여줍니다.',
    loaded: '새 버전을 받아 테이블을 교체했습니다', upToDate: '이미 최신입니다', noRemote: '원격 파일이 아직 없습니다',
    accepted: '받아들여짐', rejected: '거부됨 · 다른 쓰기가 먼저 들어옴', missing: '파일 없음',
    rows: '{n}행 조회', affected: '{n}행 {verb}', verbInsert: '추가', verbUpdate: '수정', verbDelete: '삭제',
    created: '테이블 생성', dropped: '테이블 삭제', tablesCount: '테이블 {n}개', finished: '완료', error: '오류: {detail}',
    noRows: '조회 결과가 0행입니다.',
    tagCheck: '확인', tagCreate: '만들기', tagList: '목록', tagAdd: '추가', tagToggle: '완료 표시', tagRemove: '삭제', tagClear: '비우기', tagConsole: '콘솔', tagRetry: '다시 실행',
    blockSecure: 'localhost 또는 HTTPS로 열어 주세요', blockSecureBody: '이 데모는 Worker와 OPFS를 사용합니다. HTTPS 또는 localhost 주소에서만 실행됩니다.',
    blockOpfs: '이 브라우저는 OPFS를 지원하지 않습니다', blockOpfsBody: '최신 Chrome, Edge, Firefox, Safari에서 열어 주세요.',
    blockGzip: '이 브라우저는 CompressionStream을 지원하지 않습니다', blockGzipBody: '원격 파일을 gzip으로 압축하는 데 필요합니다.',
    blockOpen: 'DB 파일을 열지 못했습니다', blockOpenBody: '같은 이름으로 다른 진입점(gluesql/opfs)이 이 파일을 열고 있는지 확인해 주세요.',
    tryAgain: '다시 시도',
    blockInvite: '초대 링크가 온전하지 않습니다', blockInviteBody: '링크가 중간에 잘렸거나 다른 글자가 섞였습니다. 링크 전체를 다시 받아 열어 주세요. 이 링크의 연결 정보는 저장하지 않았습니다.',
    inviteSkip: '링크 없이 열기',
  },
  en: {
    pageTitle: 'Demo 4 · One database for a small team, no sync server · GlueSQL.js',
    event: 'GlueSQL.js demos', navHome: 'Home', navTodo: '1 Persistence', navTabs: '2 Tabs', navJoin: '3 Mixed JOIN', navTeam: '4 Team',
    otherLang: '한국어',
    ariaNav: 'Demos', ariaSteps: 'Steps', ariaLegend: 'Badge colours', ariaSql: 'SQL to run', ariaInvite: 'Invite link',
    noscript: 'Please turn on JavaScript',
    eyebrow: 'Demo 4 · Team sharing without a server',
    title: 'One database for a small team, no sync server',
    lead: 'Every device keeps its own database, and one file in a bucket keeps them in step. Reads are local. A write is done when the bucket has accepted it.',
    connecting: 'Connecting', online: 'Connected', offlineStatus: 'Offline · read only', uploading: 'Uploading',
    stepConnect: 'Choose where the remote file lives', stepInvite: 'Open on another device (copy link)', stepInviteLocal: 'Open a tab as someone else',
    stepWrite: 'Write here → upload', stepReceive: 'Receive a change from the other device',
    retry: 'Run the same write again',
    setupTitle: 'Where should the remote file live?', setupHint: 'Saved in this browser only',
    modeLocal: 'Practice: inside this browser', modeLocalHint: 'Try it without a bucket. The remote file lives in this browser’s localStorage, and two tabs play two people.',
    modeS3: 'S3-compatible bucket', modeS3Hint: 'A laptop, a phone and a tablet see the same file. The store has to enforce conditional writes (If-Match).',
    modeShared: 'Shared test bucket', modeSharedHint: 'Connect to a real bucket without entering a key. Everyone who opens this page sees and edits the same list.',
    sharedNote: 'This is the shared test bucket. Anyone who opens this page can read, change and delete this list. Do not enter anything private.',
    sharedGone: 'The shared test bucket is not available right now. Choose another option.',
    fieldUrl: 'Object URL (bucket and file name included)', fieldRegion: 'Region', fieldAccessKey: 'Access key ID', fieldSecret: 'Secret access key', fieldToken: 'Session token (temporary keys only)',
    keyWarning: 'The key is saved in this browser’s localStorage only. Use a key that can read and write this one file and nothing else.',
    setupSave: 'Save and connect', setupMissing: 'Fill in the URL, the region, the access key ID and the secret access key.',
    tasks: 'Tasks', you: 'You are', taskPlaceholder: 'What needs doing?', add: 'Add',
    refresh: 'Check for changes · refresh()', auto: 'Check every 4 seconds', checkedAt: 'last checked {time}',
    remoteTitle: 'Remote file', factVersion: 'Version (ETag)', factSize: 'Size (gzip)', factUpload: 'Last upload', factNetwork: 'Network',
    slow: 'Hold this device’s uploads for 3 seconds (to make a conflict)',
    logTitle: 'SQL and remote requests', legendRead: 'read · download', legendWrite: 'write · upload', legendSchema: 'create table',
    logEmpty: 'No SQL has run yet.',
    consoleTitle: 'Run SQL', consoleFoot: 'A write returns once its upload is done.', run: 'Run',
    connectionTitle: 'Connection and invite link', factLocalFile: 'This device’s database file (OPFS)', factRemote: 'Remote file',
    inviteHelp: 'Open this link on another device to connect it to the same remote file.',
    inviteWarning: 'This link contains the storage key. Send it only to the people you share the database with.',
    copy: 'Copy invite link', copied: 'Invite link copied. Open it on another device.', copyFailed: 'Could not copy. Copy the link under “Connection and invite link” by hand.',
    forget: 'Forget this connection', forgetConfirm: 'This removes the connection saved in this browser. The database file on this device and the remote file stay. Continue?',
    clear: 'Delete all tasks', clearConfirm: 'This deletes the tasks on every device. Continue?',
    notesTitle: 'Good to know', notesHint: 'Where this fits and where it does not',
    notes: [
      'Every write uploads the whole database, compressed. It suits a few megabytes of data and a team that writes now and then.',
      'When two devices write at the same moment, the later one gets a conflict. The library does not write again by itself; the app decides.',
      'Offline, reads keep working. Writes need a connection.',
      'Changes arrive automatically because this page calls refresh() every 4 seconds. The library does not poll.',
      'Several tabs under one name share one database: the leader tab holds it and uploads. Remote requests are logged in the leader tab only.',
      'In practice mode the remote file is in this browser’s localStorage. Other devices do not see it.',
      'The key of the shared test bucket is a temporary one, issued when this site is deployed. It can read and write one file and expires after a few days.',
    ],
    local: 'this browser’s localStorage', practice: 'practice mode',
    empty: 'Nothing to do. Add a task above.', notReady: 'There is no table yet. It is created the first time this device connects online.',
    done: 'Mark {title} done', remove: 'Delete {title}',
    conflict: 'Another device wrote first. This write was undone and the latest data is loaded. Check the list, then run it again if it still makes sense.',
    offline: 'Offline, so the write was not made. Reads keep working.',
    uploadFailed: 'The upload failed, and the remote file may or may not have the write. Check for changes to find out. ({detail})',
    refreshFailed: 'Could not fetch the remote file. ({detail})',
    firstOffline: 'Could not reach the remote file. Showing what is stored on this device.',
    loaded: 'loaded a new version and replaced the tables', upToDate: 'already up to date', noRemote: 'no remote file yet',
    accepted: 'accepted', rejected: 'rejected · another write got in first', missing: 'no file',
    rows: '{n} rows', affected: '{n} rows {verb}', verbInsert: 'inserted', verbUpdate: 'updated', verbDelete: 'deleted',
    created: 'table created', dropped: 'table dropped', tablesCount: '{n} tables', finished: 'done', error: 'error: {detail}',
    noRows: '0 rows.',
    tagCheck: 'check', tagCreate: 'create', tagList: 'list', tagAdd: 'add', tagToggle: 'toggle', tagRemove: 'delete', tagClear: 'clear', tagConsole: 'console', tagRetry: 'retry',
    blockSecure: 'Open this page on localhost or HTTPS', blockSecureBody: 'This demo uses a Worker and OPFS, which need HTTPS or a localhost address.',
    blockOpfs: 'This browser has no OPFS', blockOpfsBody: 'Open the page in a current Chrome, Edge, Firefox or Safari.',
    blockGzip: 'This browser has no CompressionStream', blockGzipBody: 'It is needed to gzip the remote file.',
    blockOpen: 'Could not open the database file', blockOpenBody: 'Check that no other entry point (gluesql/opfs) has this file open under the same name.',
    tryAgain: 'Try again',
    blockInvite: 'This invite link is incomplete', blockInviteBody: 'The link was cut off or has other characters mixed in. Ask for the whole link again and open it. Nothing from this link was saved.',
    inviteSkip: 'Open without the link',
  },
};

const t = (key, vars = {}) => TEXT[LANG][key].replace(/\{(\w+)\}/g, (_, name) => vars[name]);

document.documentElement.lang = LANG;
document.title = t('pageTitle');
for (const node of document.querySelectorAll('[data-t]')) node.textContent = t(node.dataset.t);
for (const node of document.querySelectorAll('[data-t-placeholder]')) {
  node.placeholder = t(node.dataset.tPlaceholder);
  node.setAttribute('aria-label', t(node.dataset.tPlaceholder));
}
for (const node of document.querySelectorAll('[data-t-aria]')) node.setAttribute('aria-label', t(node.dataset.tAria));

// 주소에 ?session=이름 을 붙이면 연결 정보, 연습용 원격 파일, DB 파일을 따로 쓴다. 리허설과 본 발표의 데이터를 나눌 때 쓴다.
const session = sessionSuffix();
const scoped = (key) => (session ? `${key}:${session}` : key);
const STORE = { config: scoped('gluesql-team-demo:storage'), who: 'gluesql-team-demo:who', remote: scoped('gluesql-team-demo:remote-file') };
const NAME = /^[a-zA-Z0-9_-]{1,20}$/;
const AUTO_MS = 4000;
const SLOW_MS = 3000;

const newName = () => `user-${crypto.randomUUID().slice(0, 4)}`;

// 주소의 ?as=이름 이 있으면 그 이름으로 연다. 같은 브라우저의 탭 두 개가 두 사람 역할을 할 때 쓴다.
function whoAmI() {
  const asked = params.get('as') ?? '';
  if (NAME.test(asked)) return asked;
  const saved = localStorage.getItem(STORE.who) ?? '';
  if (NAME.test(saved)) return saved;
  const created = newName();
  localStorage.setItem(STORE.who, created);
  return created;
}

const who = whoAmI();
const localName = session ? `team-demo-${session}-${who}` : `team-demo-${who}`;
let fileName = `${localName}.db`;

const SQL = {
  tables: 'SHOW TABLES;',
  create: 'CREATE TABLE IF NOT EXISTS TeamTask (\n  id TEXT PRIMARY KEY, title TEXT, done BOOLEAN, author TEXT, created INTEGER\n);',
  list: 'SELECT id, title, done, author FROM TeamTask ORDER BY created, id;',
  clear: 'DELETE FROM TeamTask;',
};

// ---- 연결 정보 ----
const toBase64 = (bytes) => {
  let binary = '';
  for (let start = 0; start < bytes.length; start += 0x8000) binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  return btoa(binary);
};
const fromBase64 = (text) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
const toBase64Url = (text) => toBase64(new TextEncoder().encode(text)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const fromBase64Url = (text) => new TextDecoder().decode(fromBase64(text.replaceAll('-', '+').replaceAll('_', '/')));

const isText = (value) => typeof value === 'string' && value !== '';

function validConfig(config) {
  if (config?.mode === 'local' || config?.mode === 'shared') return true;
  return config?.mode === 's3' && ['url', 'region', 'accessKeyId', 'secretAccessKey'].every((name) => isText(config[name]));
}

// 공용 테스트 버킷의 임시 키는 배포할 때 만들어진다. 파일이 비었거나 기한이 지났으면 그 선택지를 보이지 않는다.
async function sharedBucket() {
  try {
    const response = await fetch(new URL('../shared-bucket.json', import.meta.url), { cache: 'no-store' });
    const bucket = await response.json();
    const complete = ['url', 'region', 'accessKeyId', 'secretAccessKey', 'sessionToken', 'expires'].every((name) => isText(bucket[name]));
    return complete && Date.parse(bucket.expires) > Date.now() ? bucket : null;
  } catch {
    return null;
  }
}

function readConfig() {
  try {
    const config = JSON.parse(localStorage.getItem(STORE.config));
    return validConfig(config) ? config : null;
  } catch {
    return null;
  }
}

// 초대 링크(#join=…)의 연결 정보를 저장하고 주소에서 지운다. 키가 주소창과 방문 기록에 남지 않게 한다.
// 링크가 잘렸으면 false를 돌려준다. 메신저가 링크 뒤에 붙인 마침표 같은 글자는 버린다.
function takeInvite() {
  if (!location.hash.startsWith('#join=')) return true;
  let taken = false;
  try {
    const config = JSON.parse(fromBase64Url(location.hash.match(/^#join=([A-Za-z0-9_-]+)/)[1]));
    taken = validConfig(config);
    if (taken) localStorage.setItem(STORE.config, JSON.stringify(config));
  } catch {
    taken = false;
  }
  history.replaceState(null, '', location.pathname + location.search);
  return taken;
}

// 원격 파일마다 이 기기의 DB 파일을 따로 둔다. 같은 파일을 쓰면 다른 원격 파일에서 받은 내용이 섞인다.
const remoteTag = (url) => {
  let hash = 0x811c9dc5;
  for (const char of url) hash = Math.imul(hash ^ char.codePointAt(0), 0x01000193);
  return (hash >>> 0).toString(16).padStart(8, '0');
};

function inviteLink(config) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('lang', LANG);
  if (session) url.searchParams.set('session', session);
  url.hash = `join=${toBase64Url(JSON.stringify(config))}`;
  return url.href;
}

// ---- 화면 상태 ----
let db = null;
let config = null;
let busy = false;
let tableReady = false;
let tasks = [];
let retry = null;
let quietRead = false;
let invited = false;
let uploaded = false;
let received = false;
let checkedAt = null;
const remote = { version: null, bytes: null, upload: null };

// ---- 기록 ----
const KINDS = { SELECT: 'read', SHOW: 'read', GET: 'read', INSERT: 'write', UPDATE: 'write', DELETE: 'write', PUT: 'write', CREATE: 'schema', DROP: 'schema' };
const logList = $('#log');
const logEmpty = el('li', { class: 'log-empty', textContent: t('logEmpty') });
logList.replaceChildren(logEmpty);

function addLog({ type, tag, summary, ms, sql, failed = false }) {
  logEmpty.remove();
  const meta = el('div', { class: 'log-meta' }, el('span', { class: 'log-type', dataset: { kind: KINDS[type] ?? 'other' }, textContent: type }));
  if (tag) meta.append(el('span', { class: 'log-tag', textContent: tag }));
  meta.append(el('span', { class: 'log-summary', textContent: summary }));
  if (ms !== undefined) meta.append(el('span', { class: 'log-ms', textContent: `${ms.toFixed(0)} ms` }));
  logList.prepend(el('li', { class: failed ? 'log-item error' : 'log-item' }, meta, sql ? sqlBlock(sql) : null));
  while (logList.children.length > 40) logList.lastElementChild.remove();
  logList.scrollTop = 0;
}

const VERBS = { INSERT: 'verbInsert', UPDATE: 'verbUpdate', DELETE: 'verbDelete' };

function summarize(payloads) {
  return payloads
    .map((payload) => {
      if (Array.isArray(payload.rows)) return t('rows', { n: payload.rows.length });
      if (payload.type in VERBS) return t('affected', { n: payload.affected, verb: t(VERBS[payload.type]) });
      if (payload.type === 'CREATE TABLE') return t('created');
      if (payload.type === 'DROP TABLE') return t('dropped');
      if (payload.type === 'SHOW TABLES') return t('tablesCount', { n: payload.tables.length });
      return payload.type ?? t('finished');
    })
    .join(' · ');
}

async function run(sql, tag) {
  const started = performance.now();
  try {
    const payloads = await db.query(sql);
    addLog({ type: statementType(sql), tag, summary: summarize(payloads), ms: performance.now() - started, sql });
    return payloads;
  } catch (error) {
    addLog({ type: statementType(sql), tag, summary: t('error', { detail: errorMessage(error) }), ms: performance.now() - started, sql, failed: true });
    throw error;
  }
}

// ---- 원격 저장소 ----
// 연습 모드: 원격 파일을 이 브라우저의 localStorage에 둔다. 버전이 같을 때만 바꾼다.
const practiceRemote = {
  async read() {
    const saved = JSON.parse(localStorage.getItem(STORE.remote));
    return saved && { file: fromBase64(saved.file), version: saved.version };
  },
  async writeIfUnchanged(file, version) {
    const saved = JSON.parse(localStorage.getItem(STORE.remote));
    if ((saved?.version ?? null) !== version) return null;
    const next = `v${Number((version ?? 'v0').slice(1)) + 1}`;
    localStorage.setItem(STORE.remote, JSON.stringify({ file: toBase64(file), version: next }));
    return next;
  },
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 라이브러리가 부르는 read()와 writeIfUnchanged()를 감싸 요청마다 크기·시간·결과를 기록한다.
function instrument(inner) {
  return {
    async read() {
      const started = performance.now();
      try {
        const latest = await inner.read();
        const ms = performance.now() - started;
        const changed = (latest?.version ?? null) !== remote.version;
        if (latest) Object.assign(remote, { version: latest.version, bytes: latest.file.length });
        // 자동 확인에서 바뀐 것이 없으면 기록을 남기지 않는다.
        if (!quietRead || changed) {
          addLog({ type: 'GET', tag: 'remote', ms, summary: latest ? `${latest.version} · ${formatBytes(latest.file.length)}` : t('missing') });
        }
        return latest;
      } catch (error) {
        addLog({ type: 'GET', tag: 'remote', ms: performance.now() - started, summary: t('error', { detail: errorMessage(error) }), failed: true });
        throw error;
      }
    },
    async writeIfUnchanged(file, version) {
      if ($('#slow-toggle').checked) await sleep(SLOW_MS);
      const condition = version === null ? 'If-None-Match: *' : `If-Match: ${version}`;
      const started = performance.now();
      try {
        const next = await inner.writeIfUnchanged(file, version);
        const ms = performance.now() - started;
        if (next === null) {
          addLog({ type: 'PUT', tag: 'remote', ms, summary: `${condition} → ${t('rejected')}`, failed: true });
        } else {
          uploaded = true;
          Object.assign(remote, { version: next, bytes: file.length, upload: { bytes: file.length, ms, at: new Date() } });
          addLog({ type: 'PUT', tag: 'remote', ms, summary: `${condition} → ${t('accepted')} · ${formatBytes(file.length)}` });
        }
        return next;
      } catch (error) {
        addLog({ type: 'PUT', tag: 'remote', ms: performance.now() - started, summary: t('error', { detail: errorMessage(error) }), failed: true });
        throw error;
      }
    },
  };
}

// ---- 화면 ----
function renderTasks() {
  const list = $('#task-list');
  if (!tableReady) {
    list.replaceChildren(el('li', { class: 'empty', textContent: t('notReady') }));
    return;
  }
  if (tasks.length === 0) {
    list.replaceChildren(el('li', { class: 'empty', textContent: t('empty') }));
    return;
  }
  list.replaceChildren(
    ...tasks.map((task) =>
      el(
        'li',
        { class: task.done ? 'done' : '' },
        el('input', { type: 'checkbox', checked: task.done === true, 'aria-label': t('done', { title: task.title }), onchange: () => act(() => toggle(task)) }),
        el('span', { class: 'task', textContent: task.title }),
        el('span', { class: 'tag', textContent: task.author }),
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': t('remove', { title: task.title }), textContent: '×', onclick: () => act(() => remove(task)) }),
      ),
    ),
  );
}

function renderRemote() {
  $('#fact-version').textContent = remote.version ?? '-';
  $('#fact-size').textContent = remote.bytes === null ? '-' : formatBytes(remote.bytes);
  $('#fact-upload').textContent = remote.upload ? `${formatBytes(remote.upload.bytes)} · ${remote.upload.ms.toFixed(0)} ms · ${clock(remote.upload.at)}` : '-';
  $('#fact-network').textContent = navigator.onLine ? 'online' : 'offline';
  $('#checked-at').textContent = checkedAt ? t('checkedAt', { time: clock(checkedAt) }) : '';
}

async function renderFile() {
  $('#fact-file').textContent = fileName;
  try {
    const root = await navigator.storage.getDirectory();
    const file = await (await root.getFileHandle(fileName)).getFile();
    $('#fact-file-detail').textContent = formatBytes(file.size);
  } catch {
    $('#fact-file-detail').textContent = '';
  }
}

function renderStatus() {
  if (busy) setStatus('busy', t('uploading'));
  else if (navigator.onLine) setStatus('ready', t('online'));
  else setStatus('error', t('offlineStatus'));
}

function render() {
  renderStatus();
  renderTasks();
  renderRemote();
  renderFile();
  $('#retry-row').hidden = retry === null;
  $('#retry-sql').textContent = retry?.sql ?? '';
  const othersHere = tasks.some((task) => task.author !== who);
  setSteps([db !== null, invited || othersHere, uploaded, received]);
}

// 화면 조작 하나를 실행한다. 실행 중에는 다른 조작을 받지 않는다.
async function act(work) {
  if (busy || !db) return;
  busy = true;
  showMessage('');
  renderStatus();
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
  if (!tableReady) return;
  [{ rows: tasks }] = await run(SQL.list, t('tagList'));
}

// 쓰기 하나를 실행하고, 실패하면 종류에 맞는 안내를 띄운다. 어느 경우든 목록을 다시 읽는다.
async function write(sql, tag) {
  retry = null;
  try {
    await run(sql, tag);
  } catch (error) {
    if (error.code === 'conflict') {
      retry = { sql };
      showMessage(t('conflict'), true);
    } else if (error.code === 'offline') {
      showMessage(t('offline'), true);
    } else if (error.code === 'upload-failed') {
      showMessage(t('uploadFailed', { detail: errorMessage(error.cause ?? error) }), true);
    } else {
      throw error;
    }
  }
  await readView();
}

const add = (title) => write(`INSERT INTO TeamTask VALUES (${sqlText(crypto.randomUUID())}, ${sqlText(title)}, FALSE, ${sqlText(who)}, ${Date.now()});`, t('tagAdd'));
const toggle = (task) => write(`UPDATE TeamTask SET done = ${task.done ? 'FALSE' : 'TRUE'} WHERE id = ${sqlText(task.id)};`, t('tagToggle'));
const remove = (task) => write(`DELETE FROM TeamTask WHERE id = ${sqlText(task.id)};`, t('tagRemove'));

// quiet: 자동 확인. 바뀐 것이 없으면 기록과 안내를 남기지 않는다.
async function refreshNow({ quiet = false } = {}) {
  quietRead = quiet;
  try {
    const changed = await db.refresh();
    checkedAt = new Date();
    if (changed) {
      received = true;
      addLog({ type: 'LOAD', tag: 'refresh()', summary: t('loaded') });
      await ensureTable();
      await readView();
    } else if (!quiet) {
      addLog({ type: 'LOAD', tag: 'refresh()', summary: remote.version === null ? t('noRemote') : t('upToDate') });
    }
  } catch (error) {
    if (!quiet) showMessage(t('refreshFailed', { detail: errorMessage(error) }), true);
  } finally {
    quietRead = false;
  }
}

// 테이블이 없으면 만든다. 다른 기기가 먼저 만들었으면 conflict가 나고, 그때 받은 최신 파일에 테이블이 있다.
async function ensureTable() {
  const check = async () => {
    const [{ tables }] = await run(SQL.tables, t('tagCheck'));
    tableReady = tables.includes('TeamTask');
  };
  await check();
  if (tableReady) return;
  try {
    await run(SQL.create, t('tagCreate'));
  } catch (error) {
    if (!['conflict', 'offline', 'upload-failed'].includes(error.code)) throw error;
    if (error.code !== 'conflict') showMessage(t('firstOffline'), true);
  }
  await check();
}

async function runConsole() {
  const sql = $('#console-input').value.trim();
  const output = $('#console-output');
  if (!sql) return;
  try {
    const payloads = await run(sql, t('tagConsole'));
    output.replaceChildren(
      ...payloads.map((payload) => {
        if (!Array.isArray(payload.rows)) return el('p', { class: 'result-note', textContent: summarize([payload]) });
        if (payload.rows.length === 0) return el('p', { class: 'result-note', textContent: t('noRows') });
        const columns = [...new Set(payload.rows.flatMap((row) => Object.keys(row)))];
        const table = el('table', { class: 'result-table' });
        const head = table.createTHead().insertRow();
        columns.forEach((column) => head.append(el('th', { scope: 'col', textContent: column })));
        const body = table.createTBody();
        for (const row of payload.rows) {
          const tr = body.insertRow();
          for (const column of columns) tr.append(el('td', { textContent: printable(row[column]) }));
        }
        return table;
      }),
    );
  } catch (error) {
    output.replaceChildren(el('p', { class: 'result-error', textContent: errorMessage(error) }));
  }
  await ensureTable();
  await readView();
}

// ---- 시작 ----
function checkEnvironment() {
  const block = (title, body) => {
    setStatus('error', title);
    showBlocker({ title, paragraphs: [body] });
    return false;
  };
  if (location.protocol === 'file:' || !isSecureContext) return block(t('blockSecure'), t('blockSecureBody'));
  if (!navigator.storage?.getDirectory) return block(t('blockOpfs'), t('blockOpfsBody'));
  if (typeof CompressionStream === 'undefined') return block(t('blockGzip'), t('blockGzipBody'));
  return true;
}

function showBrokenInvite() {
  setStatus('error', t('blockInvite'));
  showBlocker({
    title: t('blockInvite'),
    paragraphs: [t('blockInviteBody')],
    actions: [el('button', { class: 'btn', textContent: t('inviteSkip'), onclick: () => location.reload() })],
  });
}

function showSetup(shared) {
  setStatus('busy', t('stepConnect'));
  setSteps([false, false, false, false]);
  $('#mode-shared').hidden = shared === null;
  $('#setup').hidden = false;
}

// bucket: S3 연결 정보. 연습 모드에서는 null이다.
async function connect(bucket) {
  const { gluesql } = await import('../vendor/gluesql-rc/gluesql.opfs.team.js');
  let store = practiceRemote;
  if (bucket) {
    const { s3 } = await import('../vendor/gluesql-rc/gluesql.opfs.team.s3.js');
    const { url, region, accessKeyId, secretAccessKey, sessionToken } = bucket;
    store = s3({ url, region, accessKeyId, secretAccessKey, ...(isText(sessionToken) ? { sessionToken } : {}) });
  }

  const namespace = bucket ? `${localName}-${remoteTag(bucket.url)}` : localName;
  fileName = `${namespace}.db`;
  $('#file-label').textContent = fileName;
  const connection = gluesql({ namespace, remote: instrument(store) });
  db = connection;
  busy = true;
  try {
    await refreshNow();
    await ensureTable();
    await readView();
  } catch (error) {
    db = null;
    connection.terminate();
    setStatus('error', t('blockOpen'));
    showBlocker({
      title: t('blockOpen'),
      paragraphs: [t('blockOpenBody')],
      detail: errorMessage(error),
      actions: [el('button', { class: 'btn', textContent: t('tryAgain'), onclick: () => location.reload() })],
    });
    return;
  } finally {
    busy = false;
  }

  const where = bucket ? new URL(bucket.url).host : t('practice');
  $('#remote-where').textContent = where;
  $('#connection-summary').textContent = `${who} · ${where}`;
  $('#fact-remote').textContent = bucket?.url ?? t('local');
  $('#invite-box').hidden = !bucket;
  $('#copy-button').hidden = !bucket;
  $('#invite-warning').hidden = config.mode !== 's3';
  $('#shared-note').hidden = config.mode !== 'shared';
  if (bucket) $('#invite-link').value = inviteLink(config);
  else $('#invite-label').textContent = t('stepInviteLocal');
  $('#invite-step').disabled = false;
  $('#workspace').hidden = false;
  $('#more').hidden = false;
  render();

  setInterval(() => {
    if ($('#auto-toggle').checked && !busy && navigator.onLine && document.visibilityState === 'visible') auto();
  }, AUTO_MS);
}

async function auto() {
  if (busy || !db) return;
  busy = true;
  try {
    await refreshNow({ quiet: true });
  } finally {
    busy = false;
    render();
  }
}

async function copyInvite() {
  const link = $('#invite-link').value;
  try {
    await navigator.clipboard.writeText(link);
    showMessage(t('copied'));
  } catch {
    $('#connection').open = true;
    $('#invite-link').select();
    showMessage(t('copyFailed'), true);
  }
  invited = true;
  render();
}

function openAsSomeoneElse() {
  const url = new URL(location.href);
  url.searchParams.set('as', newName());
  url.searchParams.set('lang', LANG);
  window.open(url.href, '_blank');
  invited = true;
  render();
}

// ---- 이벤트 ----
$('#who').textContent = who;
$('#file-label').textContent = fileName;
$('#notes').replaceChildren(...TEXT[LANG].notes.map((note) => el('li', { textContent: note })));

const setupForm = $('#setup-form');
setupForm.addEventListener('change', () => {
  $('#s3-fields').hidden = new FormData(setupForm).get('mode') !== 's3';
});
setupForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = Object.fromEntries([...new FormData(setupForm)].map(([name, value]) => [name, String(value).trim()]));
  const next = form.mode === 's3' ? form : { mode: form.mode };
  if (!validConfig(next)) {
    showMessage(t('setupMissing'), true);
    return;
  }
  localStorage.setItem(STORE.config, JSON.stringify(next));
  location.reload();
});

$('#connect-step').addEventListener('click', () => {
  if (db === null) {
    $('#setup').scrollIntoView({ behavior: 'smooth' });
  } else {
    $('#connection').open = true;
    $('#connection').scrollIntoView({ behavior: 'smooth' });
  }
});
$('#invite-step').addEventListener('click', () => (config.mode === 'local' ? openAsSomeoneElse() : copyInvite()));
$('#copy-button').addEventListener('click', copyInvite);
$('#task-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const title = $('#task-input').value.trim();
  if (!title || busy || !db || !tableReady) return;
  $('#task-input').value = '';
  act(() => add(title));
});
$('#refresh-button').addEventListener('click', () => act(() => refreshNow()));
$('#retry-button').addEventListener('click', () => retry && act(() => write(retry.sql, t('tagRetry'))));
$('#clear-button').addEventListener('click', () => {
  if (confirm(t('clearConfirm'))) act(() => write(SQL.clear, t('tagClear')));
});
$('#forget-button').addEventListener('click', () => {
  if (!confirm(t('forgetConfirm'))) return;
  localStorage.removeItem(STORE.config);
  location.reload();
});
$('#console-run').addEventListener('click', () => act(runConsole));
$('#console-input').addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && isSubmitEnter(event)) {
    event.preventDefault();
    act(runConsole);
  }
});

addEventListener('online', () => (db && !busy ? act(async () => { await refreshNow(); await ensureTable(); await readView(); }) : renderStatus()));
addEventListener('offline', () => render());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && $('#auto-toggle').checked && navigator.onLine) auto();
});
addEventListener('pagehide', () => db?.terminate());
// 이미 열린 탭의 주소창에 초대 링크를 붙여 넣으면 페이지가 다시 로드되지 않는다. 그때도 연결 정보를 받는다.
addEventListener('hashchange', () => {
  if (!location.hash.startsWith('#join=')) return;
  if (takeInvite()) location.reload();
  else showBrokenInvite();
});
reloadOnRestore();

async function main() {
  if (!checkEnvironment()) return;
  if (!takeInvite()) {
    showBrokenInvite();
    return;
  }
  config = readConfig();
  const shared = config === null || config.mode === 'shared' ? await sharedBucket() : null;
  if (config === null || (config.mode === 'shared' && shared === null)) {
    if (config !== null) showMessage(t('sharedGone'), true);
    showSetup(shared);
    return;
  }
  await connect(config.mode === 'local' ? null : config.mode === 'shared' ? shared : config);
}

main().catch((error) => {
  setStatus('error', t('blockOpen'));
  showBlocker({ title: t('blockOpen'), detail: errorMessage(error) });
});
