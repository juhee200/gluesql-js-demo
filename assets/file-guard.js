// 모듈보다 먼저 실행되는 일반 스크립트. 두 가지를 한다.
// 1. 화면 언어를 정한다. 기본은 영어이고, 주소의 ?lang=ko|en 으로 고르면 이 브라우저에 기억한다.
//    문서에 적힌 언어와 다르면 문장을 바꿔 그릴 때까지 본문을 숨겨, 다른 언어가 잠깐 보이지 않게 한다.
// 2. 파일을 직접 열면(file://) 브라우저가 모듈 스크립트와 Worker를 막는다. 모듈이 실행되지 않으므로 여기서 안내를 띄운다.
(function () {
  var KEY = 'gluesql-demo:lang';
  var asked = new URLSearchParams(location.search).get('lang');
  var lang = asked === 'ko' ? 'ko' : 'en';
  try {
    if (asked === 'ko' || asked === 'en') localStorage.setItem(KEY, asked);
    lang = localStorage.getItem(KEY) === 'ko' ? 'ko' : 'en';
  } catch (error) {
    // 저장소를 쓸 수 없는 브라우저에서는 주소의 값만 따른다.
  }
  var root = document.documentElement;
  root.dataset.lang = lang;

  if (location.protocol === 'file:') {
    addEventListener('DOMContentLoaded', function () {
      var app = document.getElementById('app');
      var box = document.getElementById('blocker');
      var status = document.getElementById('status');
      var korean = lang === 'ko';
      if (app) app.hidden = true;
      if (status) {
        status.dataset.state = 'error';
        status.textContent = korean ? '로컬 서버 필요' : 'Local server needed';
      }
      if (!box) return;
      box.innerHTML = korean
        ? '<h2>localhost로 열어 주세요</h2>' +
          '<p>이 데모는 모듈 스크립트, Worker, OPFS를 사용합니다. 파일을 직접 열면 실행할 수 없습니다. ' +
          '이 사이트의 폴더에서 아래 명령을 실행한 뒤 http://127.0.0.1:8766/ 로 접속합니다.</p>' +
          '<pre>python3 -m http.server 8766 --bind 127.0.0.1</pre>'
        : '<h2>Open this page on localhost</h2>' +
          '<p>This demo uses module scripts, a Worker and OPFS, and none of them run from a file opened directly. ' +
          'Run the command below in the folder of this site, then open http://127.0.0.1:8766/.</p>' +
          '<pre>python3 -m http.server 8766 --bind 127.0.0.1</pre>';
      box.hidden = false;
    });
    return;
  }

  if (root.lang !== lang) {
    root.classList.add('i18n-pending');
    var style = document.createElement('style');
    style.textContent = 'html.i18n-pending body { visibility: hidden; }';
    document.head.appendChild(style);
    // 모듈을 불러오지 못해도 화면이 계속 비어 있지 않게 한다.
    setTimeout(function () { root.classList.remove('i18n-pending'); }, 3000);
  }
})();
