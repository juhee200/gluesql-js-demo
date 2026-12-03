// 화면 언어. 기본은 영어이고, 상단의 「한국어」나 주소의 ?lang=ko 로 바꾸면 이 브라우저가 기억한다.
// 한국어 문장이 그대로 키다. 영어 화면에서만 아래 사전으로 바꾸므로 한국어 화면의 문장은 소스에 적힌 그대로 나온다.
// 언어를 고르는 일은 file-guard.js가 먼저 한다(첫 화면이 다른 언어로 잠깐 보이지 않게 하기 위해서다).

const EN = {
  // ---- 공통 ----
  'FOSS for All 2026 데모': 'FOSS for All 2026 demos',
  '데모 목록': 'Demos',
  홈: 'Home',
  '1 영속 저장': '1 Persistence',
  '2 멀티탭': '2 Tabs',
  '3 혼합 JOIN': '3 Mixed JOIN',
  '4 팀 공유': '4 Team',
  순서: 'Steps',
  '배지 색': 'Badge colours',
  조회: 'read',
  쓰기: 'write',
  '테이블 생성·삭제': 'create · drop table',
  'SQL 직접 실행': 'Run SQL',
  '실행할 SQL': 'SQL to run',
  실행: 'Run',
  '연결 중': 'Connecting',
  연결됨: 'Connected',
  '연결 실패': 'Connection failed',
  '확인할 점': 'Good to know',
  '이 페이지가 실행한 SQL': 'SQL this page ran',
  '다시 시도': 'Try again',
  '데모를 시작하지 못했습니다': 'The demo could not start',
  새로고침: 'Reload',
  '오류: {detail}': 'Error: {detail}',
  콘솔: 'console',
  확인: 'check',

  // ---- common.js ----
  '{n}행 조회': '{n} rows',
  '열 {n}개': '{n} columns',
  '{n}행 추가': '{n} rows inserted',
  '{n}행 수정': '{n} rows updated',
  '{n}행 삭제': '{n} rows deleted',
  '테이블 생성': 'table created',
  '테이블 삭제': 'table dropped',
  '테이블 {n}개': '{n} tables',
  완료: 'done',
  '테이블: {list}': 'Tables: {list}',
  없음: 'none',
  '조회 결과가 0행입니다.': 'The query returned 0 rows.',
  '아직 실행한 SQL이 없습니다.': 'No SQL has run yet.',
  '로컬 서버 필요': 'Local server needed',
  'localhost 또는 HTTPS로 열어 주세요': 'Open this page on localhost or HTTPS',
  '이 데모는 Worker와 OPFS를 사용합니다. HTTPS 또는 localhost 주소에서만 실행됩니다. 이 사이트의 폴더에서 아래 명령을 실행한 뒤 http://127.0.0.1:8766/ 로 접속합니다.':
    'This demo uses a Worker and OPFS, which need HTTPS or a localhost address. Run the command below in the folder of this site, then open http://127.0.0.1:8766/.',
  'OPFS 미지원': 'No OPFS',
  '이 브라우저는 OPFS를 지원하지 않습니다': 'This browser has no OPFS',
  '최신 Chrome, Edge, Firefox, Safari에서 열어 주세요.': 'Open the page in a current Chrome, Edge, Firefox or Safari.',
  '멀티탭 미지원': 'No multi-tab support',
  '멀티탭 데모에는 Web Locks와 BroadcastChannel이 필요합니다': 'The tabs demo needs Web Locks and BroadcastChannel',
  '두 API가 없는 브라우저에서 gluesql/opfs/shared는 한 탭 전용으로 동작합니다.':
    'Without those two APIs, gluesql/opfs/shared works in one tab only.',

  // ---- 홈 ----
  'GlueSQL.js 데모 · 프론트엔드 데이터를 SQL 한 줄로': 'GlueSQL.js demos · Front-end data in one line of SQL',
  'FOSS for All 2026 · 브라우저에서 실행하는 SQL': 'FOSS for All 2026 · SQL that runs in the browser',
  '프론트엔드 데이터를': 'Front-end data',
  'SQL 한 줄로': 'in one line of SQL',
  '이 사이트의 서버는 정적 파일만 전달합니다. 데이터 저장과 SQL 실행은 지금 보고 있는 브라우저 안에서 합니다.':
    'The server behind this site hands out static files only. The data is stored and the SQL runs in the browser you are looking at.',
  '한 줄 실행해 보기': 'Run one line',
  '엔진 불러오는 중': 'Loading the engine',
  'Enter로 실행 · 메모리 저장소': 'Enter to run · memory storage',
  '예제 SQL': 'Example SQL',
  계산: 'Arithmetic',
  '1부터 10까지 집계': 'Aggregate 1 to 10',
  'UUID와 현재 시각': 'UUID and the current time',
  '데모 1': 'Demo 1',
  '데모 2': 'Demo 2',
  '데모 3': 'Demo 3',
  'OPFS 영속': 'OPFS persistence',
  '멀티탭 · 실험적': 'Tabs · experimental',
  '3종 저장소 JOIN': 'JOIN across 3 storages',
  '브라우저를 다시 열어도 남는 데이터': 'Data that is still there after a restart',
  '할 일을 OPFS 파일에 저장합니다. 새로고침한 뒤에는 조회만으로 다시 읽습니다.':
    'Tasks are saved to an OPFS file. After a reload they are read back with queries alone.',
  '탭 여러 개가 함께 쓰는 하나의 DB': 'One database shared by several tabs',
  '탭마다 한 행씩 쓰고, 리더 탭을 닫은 뒤 남은 탭에서 이어서 씁니다. 실험적 기능입니다.':
    'Write a row from each tab, close the leader tab, and carry on in the tabs that are left. Experimental.',
  '저장소가 다른 테이블의 JOIN': 'A JOIN of tables in different storages',
  'memory, localStorage, sessionStorage에 둔 세 테이블을 SQL 하나로 합칩니다.':
    'Three tables kept in memory, localStorage and sessionStorage, joined by one SQL statement.',
  '열기 →': 'Open →',
  '이 브라우저의 실행 조건': 'What this browser supports',
  'GlueSQL.js 저장소': 'GlueSQL.js repository',
  '이 데모의 소스': 'Source of these demos',
  오류: 'error',
  '보안 컨텍스트': 'Secure context',
  '{origin} · HTTPS 또는 localhost': '{origin} · HTTPS or localhost',
  '데모 1·2의 DB 파일을 저장합니다.': 'Holds the database files of demos 1 and 2.',
  '파일 작업과 SQL 실행을 화면 스레드 밖에서 합니다.': 'Keeps file work and SQL off the UI thread.',
  '데모 2의 리더 선출과 쿼리 전달에 씁니다.': 'Used by demo 2 to elect a leader and to pass queries.',
  'COOP/COEP 헤더 없이 실행': 'Runs without COOP/COEP headers',
  'Origin 저장소 쿼터': 'Origin storage quota',
  '확인하지 못했습니다.': 'Could not be read.',
  '{size} · 브라우저와 기기 상태에 따라 달라집니다.': '{size} · depends on the browser and the device.',
  '엔진을 불러오지 못했습니다': 'Could not load the engine',

  // ---- 발표 자료와 데모를 고르는 페이지(index.html) ----
  'GlueSQL.js · FOSS for All 2026 발표 자료와 데모': 'GlueSQL.js · FOSS for All 2026 slides and demos',
  '발표 자료와 데모': 'Slides and demos',
  '발표 자료': 'Slides',
  '발표 데모': 'Demos',
  'OPFS 위에 만든 브라우저 데이터베이스, GlueSQL.js 발표의 슬라이드와 실행 데모입니다.':
    'The slides and the live demos of the talk on GlueSQL.js, a browser database built on OPFS.',
  '슬라이드 52장 · 한국어': '52 slides · in Korean',
  'GlueSQL.js 소개, 만든 이유, 기존 브라우저 DB와의 비교, OPFS 딥다이브 순서로 이어집니다.':
    'What GlueSQL.js is, why it was built, how it compares with existing browser databases, and a deep dive into OPFS.',
  '← → 키로 넘기기 · G 목차 · F 전체 화면': '← → to move · G for the outline · F for full screen',
  '발표 자료 열기 →': 'Open the slides →',
  '브라우저에서 실행': 'Runs in the browser',
  '발표에서 보여준 기능을 실제 GlueSQL.js 엔진으로 실행합니다. 데이터 저장과 SQL 실행은 브라우저 안에서 합니다.':
    'The features shown in the talk, run by the real GlueSQL.js engine. The data is stored and the SQL runs inside the browser.',
  '발표 데모 열기 →': 'Open the demos →',
  'FOSS for All 2026 발표 자료': 'FOSS for All 2026 slides',

  // ---- 데모 1 ----
  '데모 1 · 다시 열어도 남는 데이터 · GlueSQL.js': 'Demo 1 · Data that is still there when you come back · GlueSQL.js',
  '데모 1 · OPFS 영속성': 'Demo 1 · OPFS persistence',
  '다시 열어도 남는 데이터': 'Data that is still there when you come back',
  '할 일을 브라우저 안의 파일에 저장합니다. 새로고침하거나 브라우저를 다시 열면 테이블을 다시 만들지 않고 조회만 합니다.':
    'Tasks are saved to a file inside the browser. After a reload or a restart, the page creates nothing again; it only queries.',
  '테이블 만들고 예제 3건 넣기': 'Create the table and add 3 examples',
  '오른쪽 기록에 SELECT만 남는지 확인': 'Check that the log on the right shows SELECT only',
  '할 일': 'Tasks',
  '테이블 TalkTodo': 'table TalkTodo',
  '아직 TalkTodo 테이블이 없습니다. 위의 1번을 누르면 아래 SQL을 실행합니다.':
    'There is no TalkTodo table yet. Step 1 above runs the SQL below.',
  '할 일을 입력하세요': 'What needs doing?',
  태그: 'Tag',
  개인: 'Personal',
  업무: 'Work',
  기타: 'Other',
  추가: 'Add',
  '테이블 지우기': 'Drop the table',
  '태그별 남은 일': 'Open tasks by tag',
  '조회 결과를 화면에 그대로 사용': 'The query result goes straight to the screen',
  '같은 질문을 자바스크립트로 쓰면': 'The same question in JavaScript',
  '같은 OPFS 연결의 query()로 실행합니다.': 'Runs through query() on the same OPFS connection.',
  '데이터가 있는 곳': 'Where the data lives',
  'DB 서버 없음 · 정적 파일 서버만 사용': 'No database server · a static file server only',
  'OPFS 파일': 'OPFS file',
  '같은 Origin·같은 브라우저 프로필에서 다시 읽습니다.': 'Read back on the same origin and the same browser profile.',
  'COOP/COEP 응답 헤더': 'COOP/COEP response headers',
  '브라우저 밖으로 옮기기 · dump()와 restore()': 'Taking it out of the browser · dump() and restore()',
  '스키마와 데이터를 SQL 텍스트로': 'Schema and data as SQL text',
  'dump() 실행': 'Run dump()',
  '.sql 파일로 받기': 'Download as .sql',
  '메모리 DB에 restore()': 'restore() into a memory database',
  '발표 성공적으로 마무리 하기': 'Give the talk without a hitch',
  '끝나고 맥주 마시기': 'Have a beer afterwards',
  '집가다가 아이스크림 사먹기': 'Buy ice cream on the way home',
  '할 일이 없습니다. 위에서 추가해 보세요.': 'Nothing to do. Add a task above.',
  '{task} 완료': 'Mark {task} done',
  '{task} 삭제': 'Delete {task}',
  '테이블을 만들면 집계 결과가 여기에 나옵니다.': 'The counts appear here once the table exists.',
  '남은 일이 없습니다. 조회 결과 0행.': 'Nothing left to do. The query returned 0 rows.',
  '자바스크립트 결과 {result} · SQL 결과와 같습니다.': 'JavaScript result {result} · the same as the SQL result.',
  '자바스크립트 결과 {result} · SQL 결과와 다릅니다.': 'JavaScript result {result} · different from the SQL result.',
  '{size} · 마지막 수정 {time}': '{size} · last modified {time}',
  'OPFS 파일 {file} · {size} · DB 서버 없음': 'OPFS file {file} · {size} · no database server',
  '파일 크기는 이 브라우저에서 읽지 못했습니다.': 'This browser did not give the file size.',
  '현재 사용 {usage} · 브라우저와 기기 상태에 따라 달라집니다.': '{usage} in use · depends on the browser and the device.',
  '확인하지 못했습니다': 'Could not be read',
  설정됨: 'Set',
  '테이블을 만들고 세 건을 저장했습니다. 이제 2번 새로고침을 눌러 보세요.': 'The table is created and three rows are saved. Now press step 2, Reload.',
  만들기: 'create',
  넣기: 'seed',
  '완료 표시': 'toggle',
  삭제: 'delete',
  지우기: 'drop',
  목록: 'list',
  집계: 'count',
  'TalkTodo 테이블을 지웠습니다.': 'The TalkTodo table is dropped.',
  '새로고침한 페이지입니다.': 'This page was reloaded.',
  '이전에 저장한 파일을 다시 열었습니다.': 'The file saved earlier was opened again.',
  'CREATE TABLE과 INSERT를 실행하지 않았습니다. 조회만으로 할 일 {n}건을 읽었습니다.':
    'No CREATE TABLE and no INSERT ran. Queries alone read {n} tasks.',
  '기록 확인: SELECT {select}개 · CREATE {create}개 · INSERT {insert}개': 'In the log: {select} SELECT · {create} CREATE · {insert} INSERT',
  '-- 내보낼 테이블이 없습니다.': '-- There are no tables to dump.',
  'SQL 텍스트 {size}': 'SQL text, {size}',
  '{table} {n}행': '{table} {n} rows',
  '메모리 저장소의 새 연결에 복원했습니다: {counts}': 'Restored into a new connection on memory storage: {counts}',
  '다른 탭이 이 DB 파일을 열고 있습니다': 'Another tab has this database file open',
  'DB 파일을 열지 못했습니다': 'Could not open the database file',
  'gluesql/opfs는 파일 하나를 한 곳에서만 엽니다. 이미 다른 탭이 {file}의 파일 핸들을 잡고 있어서 이 탭은 열 수 없습니다.':
    'gluesql/opfs opens a file in one place only. Another tab already holds the handle of {file}, so this tab cannot open it.',
  '여러 탭에서 함께 쓰려면 import 경로를 gluesql/opfs/shared로 바꿉니다. 데모 2에서 확인할 수 있습니다.':
    'To use it from several tabs, change the import path to gluesql/opfs/shared. Demo 2 shows that.',
  '같은 페이지를 다른 탭에서 열어 두었다면 그 탭을 닫고 새로고침해 주세요.': 'If this page is open in another tab, close that tab and reload.',
  '데모 2 · 멀티탭으로 가기': 'Go to demo 2 · Tabs',
  'TalkTodo 테이블과 저장한 할 일을 모두 지웁니다. 계속할까요?': 'This drops the TalkTodo table with every saved task. Continue?',

  // ---- 데모 2 ----
  '데모 2 · 멀티탭 · GlueSQL.js': 'Demo 2 · Tabs · GlueSQL.js',
  '데모 2 · 멀티탭 failover · 실험적 기능': 'Demo 2 · Multi-tab failover · experimental',
  '탭 여러 개, 데이터베이스 하나': 'Several tabs, one database',
  '모든 탭이 같은 query()를 호출합니다. 리더 탭만 파일을 열고 다른 탭의 쿼리도 실행합니다. 리더 탭을 닫으면 남은 탭이 역할을 이어받습니다.':
    'Every tab calls the same query(). Only the leader tab opens the file, and it runs the other tabs’ queries too. Close the leader tab and one of the others takes over.',
  '새 탭 열기 ↗': 'Open a new tab ↗',
  '이 탭에서 한 행 쓰기': 'Write a row from this tab',
  '다시 조회': 'Read again',
  '리더 탭 닫기': 'Close the leader tab',
  '남은 탭이 이어받는지 확인': 'see another tab take over',
  '탭 역할': 'Role of this tab',
  '확인 중': 'Checking',
  '지금 열려 있는 탭': 'Tabs open right now',
  'Web Locks 상태를 0.4초마다 확인': 'Web Locks state, checked every 0.4 s',
  '이 탭의 쿼리가 지나는 경로': 'The path a query from this tab takes',
  '공유 테이블 TabLog': 'Shared table TabLog',
  '행 · 이 탭이 마지막으로 조회한 결과': 'rows · as this tab last read them',
  '행 비우기': 'Delete the rows',
  '탭과 리더의 변화': 'Tabs and leaders over time',
  '이 탭이 관찰한 순서': 'in the order this tab saw them',
  '이 탭이 보낸 SQL': 'SQL this tab sent',
  '콘솔의 SQL은 자동으로 다시 보내지 않습니다.': 'SQL from the console is never resent automatically.',
  '화면 갱신 · leader lost · 리더 표시': 'Refreshing the screen · leader lost · the leader badge',
  '다른 탭이 쓴 행은 이 탭에서 다시 조회해야 보입니다. 화면 갱신은 앱이 구현합니다.':
    'A row another tab wrote shows up here only after this tab reads again. Refreshing the screen is up to the app.',
  'SQL은 리더 탭의 Worker가 실행합니다. 리더가 닫히는 순간 처리 중이던 쿼리는':
    'The Worker of the leader tab runs the SQL. A query in flight at the moment the leader closes can fail with',
  '로 실패할 수 있습니다. 반영 여부를 알 수 없으므로 이 페이지는 조회만 다시 보내고 쓰기는 다시 보내지 않습니다.':
    '. Nobody can tell whether it was applied, so this page resends reads and never writes.',
  '리더 표시는 이 데모가 Web Locks 상태를 읽어서 그린 것입니다. GlueSQL.js의 공개 API는 아닙니다.':
    'The leader badge is drawn by this demo from the Web Locks state. It is not a public API of GlueSQL.js.',
  '탭 이름으로 쓸 글자가 남아 있지 않습니다.': 'No letter is left to name this tab.',
  리더: 'leader',
  팔로워: 'follower',
  '승계 대기': 'waiting for a leader',
  '이 탭이 DB 파일을 열고, 모든 탭의 쿼리를 실행합니다.': 'This tab holds the database file and runs every tab’s queries.',
  '이 탭의 쿼리는 리더 탭으로 전달되어 실행됩니다.': 'Queries from this tab are passed to the leader tab and run there.',
  '리더가 없습니다. 남은 탭 중 하나가 잠금을 얻는 중입니다.': 'There is no leader. One of the remaining tabs is taking the lock.',
  '{me} 탭 · {role}': 'Tab {me} · {role}',
  '{me} {role} · GlueSQL.js 멀티탭': '{me} {role} · GlueSQL.js tabs',
  '이 탭': 'this tab',
  '이 탭 {me}': 'this tab {me}',
  '리더 {leader}': 'leader {leader}',
  '새 리더를 기다리는 중': 'waiting for a new leader',
  '현재 리더는 {leader} 탭입니다.': 'The leader is tab {leader}.',
  '리더가 아직 없습니다.': 'There is no leader yet.',
  '{letter} 탭이 열렸습니다.': 'Tab {letter} opened.',
  '{letter} 탭이 닫혔습니다.': 'Tab {letter} closed.',
  '리더 {leader} 탭이 사라졌습니다. 승계를 기다립니다.': 'Leader tab {leader} is gone. Waiting for a successor.',
  '리더: {from} → {to}': 'Leader: {from} → {to}',
  '{me} 탭 · 역할 표시 불가': 'Tab {me} · role unavailable',
  '마지막 조회 {time}': 'last read {time}',
  '아직 행이 없습니다. 이 탭에서 한 행을 써 보세요.': 'No rows yet. Write one from this tab.',
  '조회 재시도 {n}': 'read retry {n}',
  '리더가 바뀌는 중입니다. 조회만 다시 보냅니다.': 'The leader is changing. Only the read is sent again.',
  'leader lost: 이 쓰기가 반영됐는지 알 수 없습니다. 다시 보내지 않았습니다. "다시 조회"로 확인해 주세요.':
    'leader lost: nobody can tell whether this write was applied. It was not sent again. Use “Read again” to check.',
  '{me} 탭의 쓰기를 마쳤습니다. 다른 탭에서 "다시 조회"를 눌러 보세요.': 'Tab {me} finished its write. Press “Read again” in another tab.',
  준비: 'prepare',
  비우기: 'clear',
  '위 순서대로 눌러 보세요. 1번으로 탭을 더 연 뒤 탭마다 한 행씩 씁니다.': 'Follow the steps above: open more tabs with step 1, then write a row from each.',
  '같은 DB 파일에서 다시 조회했습니다.': 'Read again from the same database file.',
  'TabLog의 모든 행을 지웁니다. 계속할까요?': 'This deletes every row of TabLog. Continue?',
  '공유 DB에 연결하지 못했습니다': 'Could not connect to the shared database',
  '다른 탭을 모두 닫고 이 페이지를 새로고침해 주세요.': 'Close every other tab and reload this page.',

  // ---- 데모 3 ----
  '데모 3 · 저장소가 달라도 JOIN · GlueSQL.js': 'Demo 3 · Different storages, one JOIN · GlueSQL.js',
  '데모 3 · 혼합 저장소 JOIN': 'Demo 3 · JOIN across storages',
  '저장소가 달라도 하나의 JOIN': 'Different storages, one JOIN',
  '테이블을 만들 때 ENGINE으로 저장소를 고릅니다. 남는 기간이 다른 세 테이블을 SQL 하나로 합칩니다.':
    'ENGINE picks a storage when a table is created. Three tables that live for different lengths of time are joined by one SQL statement.',
  '테이블 만들고 한 행씩 넣기': 'Create the tables with one row each',
  'JOIN 실행': 'Run the JOIN',
  'memory만 사라짐': 'only memory is gone',
  '새 탭에서 열기 ↗': 'Open in a new tab ↗',
  'sessionStorage도 없음': 'sessionStorage is gone too',
  '세 테이블 지우기': 'Drop the three tables',
  '세 테이블을 합치는 쿼리': 'The query that joins the three tables',
  '2번을 누르면 세 저장소의 행을 id로 연결한 결과가 나옵니다.': 'Step 2 shows the rows of the three storages joined on id.',
  '값을 바꾼 뒤 2번을 다시 눌러 보세요.': 'Change a value, then press step 2 again.',
  '혼합 범위 · 남는 기간 · 용량': 'What can be mixed · lifetimes · capacity',
  '섞어 쓴 저장소는 기본': 'The storages mixed here are those of the default',
  '의 memory·localStorage·sessionStorage입니다. OPFS는 별도 연결이며 이 JOIN에 포함되지 않습니다.':
    ': memory, localStorage and sessionStorage. OPFS is a separate connection and is not part of this JOIN.',
  '새로고침하면 memory 테이블이 사라집니다. 새 탭에서는 sessionStorage 테이블도 없습니다. 1번을 누르면 없는 테이블만 다시 만듭니다.':
    'A reload drops the memory table. A new tab has no sessionStorage table either. Step 1 creates only the tables that are missing.',
  'localStorage와 sessionStorage의 용량 한도와 삭제 정책은 그대로 적용됩니다.':
    'The size limits and eviction rules of localStorage and sessionStorage still apply.',
  '발표 준비': 'Talk prep',
  '데모 메모': 'Demo notes',
  '잠깐 쓸 캐시': 'A cache for now',
  '새로고침하면 사라집니다.': 'Gone after a reload.',
  '다음에도 남길 설정': 'Settings to keep',
  '브라우저를 다시 열어도 남습니다.': 'Still there after the browser restarts.',
  '탭 안의 초안': 'A draft in this tab',
  '새로고침해도 남습니다. 새 탭에는 없습니다.': 'Survives a reload. A new tab does not have it.',
  '이 페이지의 메모리에만 있습니다. Web Storage 키를 만들지 않습니다.': 'Lives in this page’s memory only. No Web Storage key is created.',
  '{table} 테이블 없음': 'no {table} table',
  '실제 {engine} 키 {n}개': '{n} actual {engine} keys',
  '아직 테이블이 없습니다. 1번을 눌러 세 저장소에 테이블을 만들어 주세요.': 'There are no tables yet. Press step 1 to create one in each storage.',
  '세 테이블이 모두 있습니다. 2번을 눌러 JOIN해 보세요.': 'All three tables exist. Press step 2 to join them.',
  '남아 있는 테이블: {present}. 없는 테이블: {missing}.': 'Tables still here: {present}. Missing: {missing}.',
  '{n}행': '{n} rows',
  '저장소가 다른 세 테이블의 값이 한 행으로 나왔습니다.': 'Values from three tables in different storages came out as one row.',
  '조건에 맞는 행이 없습니다. 세 테이블에 같은 id의 행이 있어야 합니다.': 'No row matched. The three tables need rows with the same id.',
  'JOIN 결과가 나왔습니다. 3번 새로고침을 누르면 memory 테이블만 사라집니다.': 'The JOIN returned. Press step 3, Reload, and only the memory table disappears.',
  실패: 'failed',
  '{table} 테이블이 없어서 JOIN할 수 없습니다. 1번을 눌러 없는 테이블을 다시 만들어 주세요.':
    'There is no {table} table, so the JOIN cannot run. Press step 1 to create the missing tables again.',
  'TalkCache, TalkPref, TalkDraft 테이블을 지웁니다. 계속할까요?': 'This drops the TalkCache, TalkPref and TalkDraft tables. Continue?',
};

export const LANG = document.documentElement.dataset.lang === 'ko' ? 'ko' : 'en';

// 한국어 문장을 받아 화면 언어의 문장으로 돌려준다. {이름} 자리에는 vars의 값을 넣는다.
export function t(message, vars = {}) {
  const text = LANG === 'en' && Object.hasOwn(EN, message) ? EN[message] : message;
  return text.replace(/\{(\w+)\}/g, (match, name) => (Object.hasOwn(vars, name) ? String(vars[name]) : match));
}

const ATTRIBUTES = ['aria-label', 'placeholder', 'title'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT']);
const squeeze = (text) => text.replace(/\s+/g, ' ').trim();

// HTML에 적힌 한국어 문장을 영어로 바꾼다. 사전에 있는 문장만 바꾸고 앞뒤 공백은 그대로 둔다.
function translateStatic(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => (node.nodeType === Node.ELEMENT_NODE && SKIP.has(node.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let node = walker.currentNode; node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) {
      // textarea 안의 글자는 실행할 SQL이다. 바꾸지 않는다.
      if (node.parentElement?.tagName === 'TEXTAREA') continue;
      const key = squeeze(node.nodeValue);
      if (key && Object.hasOwn(EN, key)) node.nodeValue = node.nodeValue.replace(node.nodeValue.trim(), EN[key]);
      continue;
    }
    for (const name of ATTRIBUTES) {
      const key = squeeze(node.getAttribute?.(name) ?? '');
      if (key && Object.hasOwn(EN, key)) node.setAttribute(name, EN[key]);
    }
    if (node.tagName === 'OPTION' && Object.hasOwn(EN, node.value)) node.value = EN[node.value];
  }
}

// 상단 메뉴 끝에 다른 언어로 가는 링크를 둔다. 이미 있으면(#lang-link) 그 링크를 쓴다.
function mountLanguageLink() {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  const link = document.querySelector('#lang-link') ?? nav.appendChild(Object.assign(document.createElement('a'), { id: 'lang-link' }));
  const other = LANG === 'ko' ? 'en' : 'ko';
  const url = new URL(location.href);
  url.searchParams.set('lang', other);
  link.href = url.href;
  link.lang = other;
  link.textContent = other === 'ko' ? '한국어' : 'English';
  link.style.marginLeft = '8px';
}

if (LANG === 'en' && document.documentElement.lang !== 'en') {
  document.title = t(document.title);
  translateStatic(document.body);
}
document.documentElement.lang = LANG;
mountLanguageLink();
document.documentElement.classList.remove('i18n-pending');
