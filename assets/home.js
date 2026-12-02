// 홈 · 기본 gluesql(메모리)로 SQL 한 줄을 실행하고, 데모에 필요한 브라우저 조건을 표시한다.
import { $, el, t, errorMessage, setStatus, checkEnvironment, renderPayloads, renderError, formatBytes, isSubmitEnter } from './common.js';

let db = null;

async function execute() {
  const sql = $('#console-input').value.trim();
  if (!sql || !db) return;
  const started = performance.now();
  try {
    renderPayloads($('#console-output'), await db.query(sql));
    setStatus('ready', `${(performance.now() - started).toFixed(1)} ms`);
  } catch (error) {
    renderError($('#console-output'), error);
    setStatus('ready', t('오류'));
  }
}

async function renderChecks() {
  let quota = null;
  try {
    ({ quota } = await navigator.storage.estimate());
  } catch {
    // 쿼터를 알려 주지 않는 브라우저에서는 항목만 표시한다.
  }
  const checks = [
    { ok: isSecureContext, name: t('보안 컨텍스트'), detail: t('{origin} · HTTPS 또는 localhost', { origin: location.origin }) },
    { ok: Boolean(navigator.storage?.getDirectory), name: 'OPFS', detail: t('데모 1·2의 DB 파일을 저장합니다.') },
    { ok: typeof Worker !== 'undefined', name: 'Worker', detail: t('파일 작업과 SQL 실행을 화면 스레드 밖에서 합니다.') },
    { ok: Boolean(navigator.locks) && typeof BroadcastChannel !== 'undefined', name: 'Web Locks · BroadcastChannel', detail: t('데모 2의 리더 선출과 쿼리 전달에 씁니다.') },
    { ok: !self.crossOriginIsolated, name: t('COOP/COEP 헤더 없이 실행'), detail: `crossOriginIsolated = ${self.crossOriginIsolated}` },
    { ok: quota !== null, name: t('Origin 저장소 쿼터'), detail: quota === null ? t('확인하지 못했습니다.') : t('{size} · 브라우저와 기기 상태에 따라 달라집니다.', { size: formatBytes(quota) }) },
  ];
  $('#checks').replaceChildren(
    ...checks.map((check) =>
      el(
        'div',
        { class: 'check', dataset: { ok: String(check.ok) } },
        el('span', { class: 'mark', textContent: check.ok ? '✓' : '!' }),
        el('div', {}, el('strong', { textContent: check.name }), el('span', { textContent: check.detail })),
      ),
    ),
  );
}

async function start() {
  if (!checkEnvironment()) return;
  renderChecks();
  const { gluesql } = await import('../vendor/gluesql/gluesql.js');
  db = await gluesql();
  $('#console-run').disabled = false;
  await execute();
}

$('#console-run').addEventListener('click', execute);
// 예제 칩을 누르면 입력창에 SQL을 넣고 바로 실행한다.
$('#examples').addEventListener('click', (event) => {
  const chip = event.target.closest('.chip');
  if (!chip) return;
  $('#console-input').value = chip.dataset.sql;
  execute();
});
$('#console-input').addEventListener('keydown', (event) => {
  if (isSubmitEnter(event)) execute();
});

start().catch((error) => {
  setStatus('error', t('엔진을 불러오지 못했습니다'));
  renderError($('#console-output'), errorMessage(error));
});
