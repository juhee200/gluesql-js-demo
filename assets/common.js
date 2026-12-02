// 데모들이 함께 쓰는 화면 도구. GlueSQL 호출은 각 페이지 모듈이 한다.
import { t, LANG } from './i18n.js';

export { t, LANG };

export const $ = (selector, root = document) => root.querySelector(selector);

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter((child) => child !== null && child !== undefined));
  return node;
}

// GlueSQL.js의 query()는 SQL 문자열만 받는다. 사용자가 입력한 값은 작은따옴표를 두 번 써서 문자열 리터럴로 만든다.
export const sqlText = (value) => `'${String(value).replaceAll("'", "''")}'`;

// OPFS 엔트리는 Error를, 기본 엔트리는 문자열을 던진다.
export const errorMessage = (error) => String(error?.message ?? error);

export const isLeaderLost = (error) => errorMessage(error).includes('leader lost');

// 리허설마다 다른 DB 파일을 쓰려면 주소에 ?session=이름 을 붙인다.
export function sessionSuffix() {
  const requested = new URLSearchParams(location.search).get('session') ?? '';
  return /^[a-zA-Z0-9_-]{1,40}$/.test(requested) ? requested : '';
}

// 같은 사이트 안의 주소에 현재 ?session= 값을 붙인다. 붙이지 않으면 페이지를 옮길 때 기본 DB 파일로 바뀐다.
export function withSession(href) {
  const session = sessionSuffix();
  const url = new URL(href, location.href);
  if (!session || url.origin !== location.origin) return href;
  url.searchParams.set('session', session);
  return url.href;
}

const KEYWORDS = /\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|JOIN|ON|AS|INSERT INTO|VALUES|UPDATE|SET|DELETE|CREATE TABLE|DROP TABLE|SHOW TABLES|IF NOT EXISTS|IF EXISTS|ENGINE|COUNT|MAX|COALESCE|AND|OR|NOT|TRUE|FALSE|NULL|INTEGER|TEXT|BOOLEAN|DESC|ASC|LIMIT)\b/g;
const escapeHtml = (text) => text.replace(/[&<>]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char]);

// 문자열 리터럴 밖의 SQL 키워드만 굵게 표시한다. 모든 조각을 escape한 뒤 태그를 붙인다.
export function highlightSql(sql) {
  return sql
    .split(/('(?:[^']|'')*')/)
    .map((part, index) => (index % 2 ? `<span class="str">${escapeHtml(part)}</span>` : escapeHtml(part).replace(KEYWORDS, '<b>$1</b>')))
    .join('');
}

export function sqlBlock(sql) {
  const pre = el('pre', { class: 'sql' });
  pre.innerHTML = highlightSql(sql);
  return pre;
}

export function printable(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'object') return JSON.stringify(value, (_, v) => (typeof v === 'bigint' ? String(v) : v));
  return String(value);
}

const AFFECTED = { INSERT: '{n}행 추가', UPDATE: '{n}행 수정', DELETE: '{n}행 삭제' };

export function summarize(payloads) {
  return payloads
    .map((payload) => {
      if (Array.isArray(payload.rows)) return t('{n}행 조회', { n: payload.rows.length });
      if (Array.isArray(payload.columns)) return t('열 {n}개', { n: payload.columns.length });
      if (payload.type in AFFECTED) return t(AFFECTED[payload.type], { n: payload.affected });
      if (payload.type === 'CREATE TABLE') return t('테이블 생성');
      if (payload.type === 'DROP TABLE') return t('테이블 삭제');
      if (payload.type === 'SHOW TABLES') return t('테이블 {n}개', { n: payload.tables.length });
      return payload.type ?? t('완료');
    })
    .join(' · ');
}

// GlueSQL.js는 행을 객체로 돌려주며 키는 이름순이다. 열 순서를 정하려면 columns를 넘긴다.
export function renderPayloads(container, payloads, { columns: order } = {}) {
  container.replaceChildren();
  for (const source of payloads) {
    // SHOW COLUMNS는 rows 대신 columns([{ name, type }])를 돌려준다. 같은 표로 그린다.
    const payload = Array.isArray(source.columns) ? { ...source, rows: source.columns } : source;
    if (!Array.isArray(payload.rows)) {
      const text = payload.type === 'SHOW TABLES' ? t('테이블: {list}', { list: payload.tables.join(', ') || t('없음') }) : summarize([payload]);
      container.append(el('p', { class: 'result-note', textContent: text }));
      continue;
    }
    if (payload.rows.length === 0) {
      container.append(el('p', { class: 'result-note', textContent: t('조회 결과가 0행입니다.') }));
      continue;
    }
    const columns = order ?? [...new Set(payload.rows.flatMap((row) => Object.keys(row)))];
    const table = el('table', { class: 'result-table' });
    const head = table.createTHead().insertRow();
    columns.forEach((column) => head.append(el('th', { scope: 'col', textContent: column })));
    const body = table.createTBody();
    for (const row of payload.rows) {
      const tr = body.insertRow();
      for (const column of columns) {
        const text = printable(row[column]);
        tr.append(el('td', { textContent: text, title: text }));
      }
    }
    container.append(table);
  }
}

export function renderError(container, error) {
  container.replaceChildren(el('p', { class: 'result-error', textContent: errorMessage(error) }));
}

// SQL 문의 첫 단어(SELECT, INSERT, …)와 그 종류. 기록의 배지 색을 정한다.
const KINDS = { SELECT: 'read', SHOW: 'read', INSERT: 'write', UPDATE: 'write', DELETE: 'write', CREATE: 'schema', DROP: 'schema' };
export const statementType = (sql) => sql.trim().split(/\s+/, 1)[0].toUpperCase();

// 이 페이지가 GlueSQL에 보낸 SQL을 최신순으로 쌓는다. 성공한 문장은 종류별로 센다.
export function createQueryLog(list, { limit = 30 } = {}) {
  const empty = el('li', { class: 'log-empty', textContent: t('아직 실행한 SQL이 없습니다.') });
  const counts = {};
  list.replaceChildren(empty);
  return {
    // tag: 이 SQL을 보낸 이유(목록, 집계 등). mark: 태그 앞 점의 색을 고르는 값(데모 3의 저장소 이름).
    add({ sql, ms, payloads, error, tag, mark }) {
      empty.remove();
      const type = statementType(sql);
      if (!error) counts[type] = (counts[type] ?? 0) + 1;
      const meta = el('div', { class: 'log-meta' }, el('span', { class: 'log-type', dataset: { kind: KINDS[type] ?? 'other' }, textContent: type }));
      if (tag) meta.append(el('span', { class: 'log-tag', dataset: mark ? { mark } : {}, textContent: tag }));
      meta.append(
        el('span', { class: 'log-summary', textContent: error ? t('오류: {detail}', { detail: error }) : summarize(payloads) }),
        el('span', { class: 'log-ms', textContent: `${ms.toFixed(1)} ms` }),
      );
      list.prepend(el('li', { class: error ? 'log-item error' : 'log-item' }, meta, sqlBlock(sql)));
      while (list.children.length > limit) list.lastElementChild.remove();
      list.scrollTop = 0;
    },
    count: (type) => counts[type] ?? 0,
  };
}

// query()를 감싸 실행 시간과 결과를 기록한다. 재시도는 하지 않는다.
export function createRunner(getDb, log) {
  return async function run(sql, { tag, mark } = {}) {
    const started = performance.now();
    try {
      const payloads = await getDb().query(sql);
      log.add({ sql, ms: performance.now() - started, payloads, tag, mark });
      return payloads;
    } catch (error) {
      log.add({ sql, ms: performance.now() - started, error: errorMessage(error), tag, mark });
      throw error;
    }
  };
}

// 상단 「순서」 표시를 갱신한다. done은 단계별 완료 여부이며, 완료되지 않은 첫 단계를 현재 단계로 강조한다.
export function setSteps(done) {
  const current = done.indexOf(false);
  document.querySelectorAll('#steps .step').forEach((step, index) => {
    step.dataset.state = done[index] ? 'done' : index === current ? 'current' : 'todo';
    step.querySelector('.step-num').textContent = done[index] ? '✓' : String(index + 1);
  });
}

export function setStatus(state, label) {
  const node = $('#status');
  node.dataset.state = state;
  node.textContent = label;
}

export function showMessage(text, isError = false) {
  const node = $('#message');
  node.textContent = text;
  node.dataset.error = String(isError);
}

// 앱 영역을 숨기고 실행할 수 없는 이유를 보여준다.
export function showBlocker({ title, paragraphs = [], detail, actions = [] }) {
  $('#app').hidden = true;
  const box = $('#blocker');
  box.replaceChildren(el('h2', { textContent: title }), ...paragraphs.map((text) => el('p', { textContent: text })));
  if (detail) box.append(el('pre', { textContent: detail }));
  if (actions.length) box.append(el('div', { class: 'actions' }, ...actions));
  box.hidden = false;
}

const SERVE_COMMAND = 'python3 -m http.server 8766 --bind 127.0.0.1';

// OPFS와 Worker는 HTTPS 또는 localhost에서만 동작한다. 조건이 맞지 않으면 안내를 띄우고 false를 돌려준다.
export function checkEnvironment({ opfs = false, multiTab = false } = {}) {
  if (location.protocol === 'file:' || !isSecureContext) {
    setStatus('error', t('로컬 서버 필요'));
    showBlocker({
      title: t('localhost 또는 HTTPS로 열어 주세요'),
      paragraphs: [t('이 데모는 Worker와 OPFS를 사용합니다. HTTPS 또는 localhost 주소에서만 실행됩니다. 이 사이트의 폴더에서 아래 명령을 실행한 뒤 http://127.0.0.1:8766/ 로 접속합니다.')],
      detail: SERVE_COMMAND,
    });
    return false;
  }
  if (opfs && !navigator.storage?.getDirectory) {
    setStatus('error', t('OPFS 미지원'));
    showBlocker({ title: t('이 브라우저는 OPFS를 지원하지 않습니다'), paragraphs: [t('최신 Chrome, Edge, Firefox, Safari에서 열어 주세요.')] });
    return false;
  }
  if (multiTab && (!navigator.locks?.query || typeof BroadcastChannel === 'undefined')) {
    setStatus('error', t('멀티탭 미지원'));
    showBlocker({ title: t('멀티탭 데모에는 Web Locks와 BroadcastChannel이 필요합니다'), paragraphs: [t('두 API가 없는 브라우저에서 gluesql/opfs/shared는 한 탭 전용으로 동작합니다.')] });
    return false;
  }
  return true;
}

// 한글처럼 조합 중인 글자를 확정하는 Enter는 실행 키로 보지 않는다. 그대로 받으면 SQL이 두 번 실행될 수 있다.
export const isSubmitEnter = (event) => event.key === 'Enter' && !event.isComposing && event.keyCode !== 229;

// 자유 입력 SQL 콘솔. ⌘/Ctrl+Enter로도 실행한다.
export function mountConsole({ input, button, output, run, after }) {
  let busy = false;
  const execute = async () => {
    const sql = input.value.trim();
    if (!sql || busy) return;
    busy = true;
    button.disabled = true;
    try {
      renderPayloads(output, await run(sql, { tag: t('콘솔') }));
    } catch (error) {
      renderError(output, error);
    } finally {
      busy = false;
      button.disabled = false;
    }
    await after?.();
  };
  button.addEventListener('click', execute);
  input.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && isSubmitEnter(event)) {
      event.preventDefault();
      execute();
    }
  });
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return '-';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 100 || unit === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[unit]}`;
}

// 22:12:43 형식의 시각.
export const clock = (date = new Date()) => [date.getHours(), date.getMinutes(), date.getSeconds()].map((part) => String(part).padStart(2, '0')).join(':');

// 뒤로 가기 캐시에서 복원된 페이지는 연결이 끊긴 상태이므로 다시 불러온다.
export function reloadOnRestore() {
  addEventListener('pageshow', (event) => {
    if (event.persisted) location.reload();
  });
}

// 상단 메뉴와 홈의 데모 카드처럼 HTML에 적힌 사이트 내부 링크에 ?session= 값을 이어 붙인다.
for (const link of document.querySelectorAll('a[href]')) link.href = withSession(link.getAttribute('href'));
