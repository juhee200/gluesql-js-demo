// 파일을 직접 열면(file://) 브라우저가 모듈 스크립트와 Worker를 막는다.
// 모듈이 실행되지 않으므로 이 일반 스크립트가 안내를 대신 띄운다.
if (location.protocol === 'file:') {
  addEventListener('DOMContentLoaded', function () {
    var app = document.getElementById('app');
    var box = document.getElementById('blocker');
    var status = document.getElementById('status');
    if (app) app.hidden = true;
    if (status) {
      status.dataset.state = 'error';
      status.textContent = '로컬 서버 필요';
    }
    if (!box) return;
    box.innerHTML =
      '<h2>localhost로 열어 주세요</h2>' +
      '<p>이 데모는 모듈 스크립트, Worker, OPFS를 사용합니다. 파일을 직접 열면 실행할 수 없습니다. ' +
      '이 사이트의 폴더에서 아래 명령을 실행한 뒤 http://127.0.0.1:8766/ 로 접속합니다.</p>' +
      '<pre>python3 -m http.server 8766 --bind 127.0.0.1</pre>';
    box.hidden = false;
  });
}
