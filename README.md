# GlueSQL.js 데모 사이트

작성일 2026-12-03 · 버전 1.11

FOSS for All 2026 발표 「프론트엔드 데이터를 SQL 한 줄로: OPFS 위에 만든 브라우저 데이터베이스」에서 소개하는 세 기능을 실제 [GlueSQL.js](https://github.com/gluesql/gluesql-js) 엔진으로 실행하는 정적 사이트입니다. 결과를 미리 만들어 두지 않으며, 화면의 모든 값은 `query()`가 돌려준 결과입니다.

바로 열기: <https://juhee200.github.io/gluesql-js-demo/>

데모 4(`team.html`)는 이 발표의 범위가 아닙니다. 2026-12-01에 GlueSQL.js `main`에 머지된 `gluesql/opfs/team`을 보여주는 페이지이며, 런타임은 npm의 `gluesql@0.21.1-rc.1`입니다.

모든 페이지의 기본 화면은 영어입니다. 상단 메뉴 끝의 「한국어」를 누르면 한국어로 바뀌고, 그 브라우저가 선택을 기억합니다.

서버는 HTML·JS·WASM 파일만 전달합니다. SQL 실행과 저장은 브라우저 안에서 하며, 페이지를 연 뒤 SQL을 실행하는 동안 서버 요청은 생기지 않습니다.

## 1. 구성

다섯 페이지가 있으며, 페이지마다 import 경로 하나를 사용합니다.

| 페이지 | import 경로 | 보여주는 내용 | 발표 장표(74장 기준) |
| --- | --- | --- | --- |
| `demos.html` 데모 홈 | `gluesql` | SQL 한 줄 실행, 실행 조건 6개 확인 | 5·7·39 |
| `todo.html` 데모 1 | `gluesql/opfs` | 할 일을 OPFS 파일에 저장, 새로고침·재시작 후 조회만으로 다시 읽기, 태그별 집계, 독점 접근, `dump()`·`restore()` | 8·9·10·18·35~39·55·71 |
| `tabs.html` 데모 2 | `gluesql/opfs/shared` | 탭 A·B·C가 DB 하나 사용, 리더 탭 종료 후 역할 인계 | 29·56~61 |
| `join.html` 데모 3 | `gluesql` | memory·localStorage·sessionStorage 테이블의 JOIN, 저장소별 남는 기간 | 28·62~67 |
| `team.html` 데모 4 | `gluesql/opfs/team` | 기기마다 DB를 따로 두고 원격 파일 하나로 맞추기. 쓰기 = 조건부 업로드, 충돌, 오프라인 읽기 | 해당 없음 |

사이트 루트(`index.html`)는 발표 자료와 데모를 고르는 페이지입니다.

| 경로 | 내용 |
| --- | --- |
| `index.html` | 「발표 자료」와 「발표 데모」 두 카드. 발표 자료는 `slides/`, 발표 데모는 데모 홈(`demos.html`)으로 갑니다. 모든 페이지의 「GlueSQL.js」 워드마크와 데모 홈 하단의 「FOSS for All 2026 발표 자료」 링크가 이 페이지로 옵니다. |
| `slides/` | 발표 슬라이드 52장. 한국어만 있으며 화면 언어 선택을 따르지 않습니다. |

⚠️ 발표 슬라이드의 QR과 「실제 데모 열기」 링크는 사이트 루트를 엽니다. 버전 1.8부터 루트가 고르는 페이지이므로, 「발표 데모」를 한 번 더 눌러야 데모 홈에 도착합니다.

모든 데모 페이지는 같은 구성을 씁니다.

- **순서 바**: 제목 아래에 누를 순서를 번호로 표시합니다. 지금 누를 단계는 보라색이고, 끝난 단계는 ✓로 바뀝니다. 조작 버튼은 순서 바에 있습니다.
- **실행한 SQL 기록**: 페이지를 연 뒤 이 페이지가 `query()`로 보낸 SQL을 최신순으로 보여줍니다. 방금 실행한 항목은 약 1초 동안 보라색으로 표시됩니다. 배지 색은 조회(`SELECT`·`SHOW`) 하늘색, 쓰기(`INSERT`·`UPDATE`·`DELETE`) 연두색, 테이블 생성·삭제(`CREATE`·`DROP`) 라벤더입니다.
- **SQL 직접 실행 콘솔**: 임의의 SQL을 같은 연결로 실행합니다.
- **접어 둔 보조 정보**: 페이지 아래의 「데이터가 있는 곳」, 「dump()와 restore()」, 「확인할 점」은 제목을 눌러야 펼쳐집니다.

## 2. 실행 방법

빌드와 패키지 설치가 없습니다. 저장소를 받은 폴더에서 정적 서버를 실행합니다.

```sh
python3 -m http.server 8766 --bind 127.0.0.1
```

접속 주소는 `http://127.0.0.1:8766/` 입니다. 인터넷 연결 없이 동작합니다. 이 폴더를 다른 폴더 아래에 두고 상위에서 서버를 실행하면 주소 뒤에 폴더 이름이 붙습니다(예: `/demo/`).

⚠️ 저장한 데이터를 다시 보려면 같은 호스트명·포트·브라우저 프로필을 유지합니다. `localhost`와 `127.0.0.1`은 서로 다른 Origin이므로 저장한 데이터가 보이지 않습니다.

## 3. 발표 중 진행 순서

각 데모에서 누를 버튼과 확인할 화면입니다.

### 3.1 데모 1 · 다시 열어도 남는 데이터

1. `todo.html`을 엽니다. 테이블이 없으면 순서 바의 1번 「테이블 만들고 예제 3건 넣기」를 누릅니다. 기록에 `CREATE`와 `INSERT` 배지가 남고, 「태그별 남은 일」에 FOSS 2, 개인 1이 나옵니다. 예제는 「발표 성공적으로 마무리 하기」(FOSS), 「끝나고 맥주 마시기」(FOSS), 「집가다가 아이스크림 사먹기」(개인)이며 모두 미완료입니다.
2. 2번 「새로고침」을 누릅니다. 순서 바 아래에 검은색 안내가 뜨고, 3번이 「기록 확인: SELECT 2개 · CREATE 0개 · INSERT 0개」로 바뀝니다. 기록에는 `SHOW TABLES`와 `SELECT` 두 개만 남습니다.
3. 브라우저를 완전히 종료한 뒤 같은 프로필·같은 주소로 다시 엽니다. 할 일이 그대로 나옵니다.
4. 선택: 같은 주소를 새 탭으로 하나 더 엽니다. 두 번째 탭은 「다른 탭이 이 DB 파일을 열고 있습니다」 안내를 띄웁니다. 데모 2로 넘어가는 연결 장면으로 쓸 수 있습니다.
5. 선택: 하단 「브라우저 밖으로 옮기기」를 펼친 뒤 「dump() 실행」 → 「메모리 DB에 restore()」로 SQL 텍스트 내보내기와 복원을 보여줍니다.

### 3.2 데모 2 · 탭 여러 개, 데이터베이스 하나

1. `tabs.html`을 엽니다. 첫 탭이 A·리더가 됩니다. 리더 탭은 역할 카드와 페이지 맨 위 띠가 보라색이고, 팔로워 탭은 하늘색입니다. 브라우저 탭 제목과 아이콘에도 글자와 역할이 표시됩니다.
2. 순서 바의 1번 「새 탭 열기」를 두 번 눌러 B·C를 엽니다. 각 탭에서 2번 「이 탭에서 한 행 쓰기」를 누릅니다.
3. 각 탭에서 3번 「다시 조회」를 누르면 같은 3행이 나옵니다. 다시 조회하기 전에는 그 탭이 마지막으로 조회한 결과가 그대로 있습니다.
4. 리더인 A 탭을 닫습니다. 남은 탭의 역할 카드 색과 「탭과 리더의 변화」에 리더 변경이 나타나고, 순서 바의 4번이 ✓로 바뀝니다.
5. 새 리더가 아닌 탭에서 「다시 조회」로 3행을 확인하고, 한 탭에서 한 행을 더 쓴 뒤 다른 탭에서 4행을 확인합니다.

⚠️ 쓰기 버튼을 연속으로 누르지 않습니다. `leader lost`가 나면 이 페이지는 조회만 다시 보내고 쓰기는 다시 보내지 않습니다.

### 3.3 데모 3 · 저장소가 달라도 하나의 JOIN

1. `join.html`에서 순서 바의 1번 「테이블 만들고 한 행씩 넣기」를 누릅니다. 카드 세 개에 저장소별 행이 나옵니다. 저장소 색은 memory 회색, localStorage 연보라, sessionStorage 파랑입니다.
2. 2번 「JOIN 실행」을 누릅니다. 발표 준비 · dark · 데모 메모가 한 행으로 나오고, 값마다 같은 색의 저장소 배지가 붙습니다.
3. 선택: 3번 「새로고침」을 누르면 memory 테이블만 사라집니다. 이 상태에서 2번을 누르면 `TalkCache`가 없어 JOIN할 수 없다는 안내가 나옵니다. 1번을 누르면 없는 테이블만 다시 만듭니다.
4. 선택: 4번 「새 탭에서 열기」로 연 탭에는 sessionStorage 테이블도 없습니다.

### 3.4 데모 4 · 서버 없이 팀이 같이 쓰는 DB

원격 파일을 둘 곳은 세 가지입니다. 처음 열면 고르는 화면이 나옵니다.

| 모드 | 원격 파일 위치 | 쓰는 경우 |
| --- | --- | --- |
| 연습 | 이 브라우저의 localStorage | 버킷 없이 한 기기에서 확인. 탭 두 개가 두 사람 역할 |
| 공용 테스트 버킷 | 이 사이트 운영자의 버킷에 있는 파일 하나 | 키를 입력하지 않고 실제 버킷으로 확인. 임시 키가 배포돼 있을 때만 선택지가 보임(8.2절) |
| S3 호환 버킷 | 입력한 객체 URL | 노트북·폰·태블릿이 같은 파일을 봄 |

연습 모드의 순서입니다.

1. `team.html`을 열고 「연습: 이 브라우저 안」을 고른 뒤 「저장하고 연결」을 누릅니다. 기록에 `CREATE TABLE`과 `PUT · If-None-Match: * → 받아들여짐`이 남습니다.
2. 순서 바의 2번 「다른 사람으로 새 탭 열기」를 누릅니다. 새 탭은 다른 이름과 다른 OPFS 파일로 열리고, 연결하면서 원격 파일을 받습니다.
3. 한 탭에서 할 일을 추가합니다. 기록에 `PUT · If-Match: <버전> → 받아들여짐`과 올린 크기가 남습니다. 다른 탭에는 4초 안에 나타납니다.
4. 충돌: 양쪽 탭에서 「4초마다 자동으로 받아오기」를 끕니다. 한 탭에서 「이 기기의 업로드를 3초 늦추기」를 켜고 할 일을 추가한 뒤, 3초 안에 다른 탭에서 할 일을 추가합니다. 늦은 탭에 conflict 안내와 「같은 쓰기 다시 실행」 버튼이 나오고, 목록은 먼저 쓴 쪽의 내용으로 바뀝니다.
5. 오프라인: DevTools의 Network에서 Offline을 켭니다. 목록과 콘솔의 `SELECT`는 그대로 되고, 추가는 「오프라인이라 쓰지 못했습니다」로 끝납니다.

S3 호환 버킷 모드는 8.1절의 버킷 준비가 끝난 뒤에 씁니다.

1. 첫 기기에서 「S3 호환 버킷」을 고르고 객체 URL, Region, Access key ID, Secret access key를 입력합니다.
2. 순서 바의 2번 「다른 기기에서 열기 (링크 복사)」를 누르고, 복사한 링크를 다른 기기에서 엽니다. 링크의 연결 정보는 그 기기의 브라우저에 저장되고 주소에서는 지워집니다.
3. 이후 순서는 연습 모드의 3~5번과 같습니다. 폰에서는 비행기 모드로 오프라인을 확인합니다.

⚠️ 초대 링크에는 저장소 키가 들어 있습니다. 화면 공유나 녹화 중에 주소창과 「연결 정보와 초대 링크」 칸이 보이지 않게 합니다.

공용 테스트 버킷은 「공용 테스트 버킷」을 고르고 「저장하고 연결」을 누르면 연결됩니다. 이후 순서는 연습 모드의 3~5번과 같고, 이 모드의 초대 링크에는 키가 없습니다.

⚠️ 공용 테스트 버킷의 목록은 이 사이트를 연 모든 사람이 읽고, 고치고, 지울 수 있습니다. 개인정보를 적지 않습니다.

## 4. 리허설 데이터 초기화

데이터는 접속한 Origin과 브라우저 프로필에 저장됩니다.

| 데모 | 저장 위치 | 초기화 방법 |
| --- | --- | --- |
| 데모 1 | OPFS 파일 `foss2026-todo.db` | 「테이블 지우기」 버튼 |
| 데모 2 | OPFS 파일 `foss2026-tabs.db` | 「행 비우기」 버튼 |
| 데모 3 | 이 탭의 메모리, localStorage, sessionStorage | 「세 테이블 지우기」 버튼 |
| 데모 4 | OPFS 파일 `team-demo-<이름>.db`(연습 모드)와 `team-demo-<이름>-<원격 파일 구분값 8자>.db`(S3·공용 모드), localStorage의 연결 정보(`gluesql-team-demo:storage`)와 연습용 원격 파일(`gluesql-team-demo:remote-file`), S3 모드에서는 버킷의 객체 | 「할 일 모두 지우기」(모든 기기에 반영), 「연결 정보 지우기」(이 브라우저만) |

- 주소에 `?session=이름`을 붙이면 데모 1·2가 다른 파일(`foss2026-todo-이름.db`, `foss2026-tabs-이름.db`)을 사용합니다. 리허설과 본 발표의 데이터를 나눌 때 씁니다. 이름은 영문·숫자·`_`·`-` 40자 이내입니다.
- 데모 4도 `?session=이름`을 받습니다. 연결 정보, 연습용 원격 파일, OPFS 파일(`team-demo-이름-<사람>.db`)이 따로 생깁니다. `?as=사람`은 이 탭에서 쓸 이름을 정합니다.
- 화면 언어는 상단의 「한국어」·「English」 링크나 주소의 `?lang=ko`·`?lang=en`으로 고릅니다. 선택은 localStorage의 `gluesql-demo:lang`에 저장되어 모든 페이지에 적용됩니다. 한국어로 발표할 때는 발표용 브라우저에서 한 번 「한국어」를 눌러 둡니다.
- 예제 데이터는 화면 언어를 따릅니다. 데모 1의 예제 할 일 3건과 태그, 데모 3의 예제 값이 영어 화면에서는 영어로 들어갑니다. 이미 저장한 데이터는 언어를 바꿔도 그대로이므로, 언어를 바꾼 뒤에는 「테이블 지우기」로 다시 만듭니다.
- 데모 4의 초대 링크는 보낸 사람의 화면 언어를 함께 전달합니다.
- 데모 4는 원격 파일마다 이 기기의 OPFS 파일을 따로 씁니다. 구분값은 원격 파일 주소로 계산합니다. 연결을 바꾸면 이전 연결의 OPFS 파일은 지워지지 않고 남습니다.
- 데모 4의 초대 링크가 중간에 잘려서 열리면 연결하지 않고 「초대 링크가 온전하지 않습니다」 안내를 보입니다. 링크 뒤에 마침표처럼 다른 글자가 붙은 경우는 그 글자를 버리고 연결합니다.
- 데모 3의 테이블 이름 `TalkCache`·`TalkPref`·`TalkDraft`는 고정입니다. 같은 Origin의 다른 페이지가 기본 `gluesql`로 같은 이름의 테이블을 만들면 서로 영향을 줍니다.

## 5. 확인한 범위

2026-11-28에 Playwright 1.62.0의 헤드리스 Chromium 151.0.7922.34로 89개 항목을 확인했고 모두 통과했습니다. 콘솔 오류와 실패한 요청은 없었습니다. 2026-12-02에 영어 기본 화면을 넣은 뒤 같은 89개 항목을 한국어 화면에서 다시 확인했고 모두 통과했습니다(`tests/e2e.cjs`는 한국어를 고른 상태로 시작합니다).

영어 화면은 2026-12-02에 Chromium과 WebKit 26.5로 46개 항목을 확인했고 두 엔진에서 모두 통과했습니다(`tests/en.e2e.cjs`). 브라우저 언어를 한국어로 둔 상태에서 영어로 열리는지, 홈과 데모 1~4의 흐름을 실행한 뒤 화면·`aria-label`·`placeholder`·문서 제목·입력값에 한글이 남지 않는지, 언어 전환이 다른 페이지에서도 유지되는지를 봅니다.

- 확인한 항목: 홈의 SQL 실행과 예제 칩, 페이지별 순서 바의 상태 변화, 기록의 종류 배지, 데모 1의 저장·추가·완료·삭제·새로고침·브라우저 재시작·두 번째 탭 차단·`dump()`·`restore()`, 데모 2의 세 탭 쓰기·조회·리더 탭 종료 후 인계·인계 후 쓰기, 데모 3의 준비·JOIN·새로고침·새 탭·삭제. 서버 루트(`/`)와 하위 경로(`/demo/`) 양쪽에서 실행했습니다.
- 확인하지 않은 항목: 실제 발표에 쓸 브라우저(일반 Chrome 창)와 프로젝터 해상도, Safari, Firefox, 탭 닫기가 아닌 브라우저 프로세스 강제 종료, `leader lost`가 실제로 발생하는 경우의 화면.

데모 4는 2026-12-02에 Playwright 1.62.0의 헤드리스 Chromium과 WebKit 26.5로 52개 항목을 확인했고 두 엔진에서 모두 통과했습니다(`tests/team.e2e.cjs`, `BROWSER=webkit`으로 엔진 선택). 2026-12-03에 런타임을 `gluesql@0.21.1-rc.1`로 바꾼 뒤 같은 52개 항목을 두 엔진에서 다시 확인했고 모두 통과했습니다.

- 확인한 항목: 첫 연결과 테이블 생성, 쓰기와 조건부 업로드 기록, 두 번째 사람의 연결과 자동 받아오기, 따옴표·역슬래시·한글이 든 할 일, 충돌과 다시 실행, 오프라인 읽기와 쓰기 거부, 콘솔, 새로고침 뒤 유지, 기본 언어(영어)와 한국어 전환, 폭 390px 화면, 초대 링크. S3 모드는 브라우저의 요청을 가로채는 가짜 버킷으로 설정 입력, 서명 헤더, 초대 링크, 두 브라우저 프로필 간 전달을 확인했습니다.
- 실제 버킷: 2026-12-03에 Cloudflare R2 버킷 1개로 11개 항목을 확인했고 Chromium과 WebKit에서 모두 통과했습니다. 페이지는 `http://127.0.0.1:8765`에서 열었고 브라우저 프로필 두 개가 두 기기 역할을 했습니다. 확인한 항목은 S3 설정 입력과 첫 업로드(`If-None-Match`), ETag를 버전으로 표시, 쓰기(`If-Match`), 초대 링크로 연결, 자동 받아오기, 늦은 쓰기의 412와 conflict 안내, 같은 쓰기 다시 실행, 새로고침 뒤 유지입니다. 이 확인에 쓴 스크립트는 저장소에 없습니다.
- 배포 주소: 2026-12-03에 `https://juhee200.github.io/gluesql-js-demo/team.html`에서 같은 11개 항목을 확인했고 두 엔진에서 모두 통과했습니다.
- 공용 테스트 버킷: 2026-12-03에 `tests/team.e2e.cjs`에 10개 항목을 더해 62개 항목을 확인했고 두 엔진에서 모두 통과했습니다. 추가한 항목은 임시 키가 없을 때와 기한이 지났을 때 선택지 숨김, 임시 키와 Session token으로 서명, 안내 문구, 키가 없는 초대 링크, 임시 키를 localStorage에 저장하지 않음입니다. 실제 R2 버킷으로는 `.github/scripts/shared-bucket.mjs`가 만든 임시 키로 14개 항목을 확인했고 두 엔진에서 모두 통과했습니다. 임시 키로 다른 파일 읽기·쓰기, 그 파일 삭제, 목록 조회를 시도하면 403으로 거부되는 것도 확인했습니다.
- 배포 주소: 2026-12-03에 GitHub Actions 배포 뒤 `https://juhee200.github.io/gluesql-js-demo/team.html`에서 공용 모드 16개 항목을 확인했고 두 엔진에서 모두 통과했습니다. 주기 실행으로 임시 키가 갱신되는지는 확인하지 못했습니다(첫 주기 실행 예정 2026-12-04 03:17 KST).
- 연결 바꾸기와 초대 링크: 2026-12-03에 `tests/team.e2e.cjs`에 8개 항목을 더해 70개 항목을 확인했고 두 엔진에서 모두 통과했습니다. 추가한 항목은 OPFS 파일 이름의 구분값, 다른 원격 파일로 바꿨을 때 이전 할 일이 보이지 않음, 열려 있던 탭과 새 탭이 서로 다른 원격 파일을 봄, 잘린 초대 링크 안내(새로 열 때와 열린 탭에 붙여 넣을 때), 안내에서 링크 없이 열기, 뒤에 마침표가 붙은 링크입니다. 안드로이드 기기에서는 확인하지 못했습니다.
- 확인하지 않은 항목: Amazon S3, 브라우저 여러 개가 같은 순간에 쓰는 경우, 실제 iPhone·iPad·Android 기기, Firefox.

다시 확인하려면 서버를 실행한 상태에서 아래 명령을 사용합니다. `PLAYWRIGHT_PATH`에는 Playwright가 설치된 경로(예: GlueSQL.js 체크아웃의 `node_modules/playwright`)를 넣고, `BASE`에는 확인할 주소를 넣습니다. 임시 브라우저 프로필을 쓰므로 평소 쓰는 브라우저의 데이터는 바뀌지 않습니다.

```sh
PLAYWRIGHT_PATH=<경로>/node_modules/playwright BASE=http://127.0.0.1:8766 node tests/e2e.cjs
```

## 6. 제약

- OPFS와 Worker는 HTTPS 또는 localhost에서만 동작합니다. 파일을 직접 열면(`file://`) 안내만 표시합니다.
- 데모 2의 탭 이름과 리더 표시는 이 사이트가 Web Locks 상태를 읽어서 그립니다. 리더 잠금 이름 `gluesql-opfs:<namespace>`는 `vendor/gluesql/gluesql.opfs.shared.js`의 구현에 따른 값이며 GlueSQL.js의 공개 API가 아닙니다. 런타임 버전을 바꾸면 이 이름이 유지되는지 확인해야 합니다.
- GlueSQL.js는 행을 객체로 돌려주며 키 순서는 이름순입니다. 콘솔 결과 표의 열 순서는 `SELECT`에 쓴 순서와 다를 수 있습니다.
- `query()`에는 값 바인딩이 없습니다. 사용자가 입력한 할 일과 태그는 작은따옴표를 두 번 써서 문자열 리터럴로 만듭니다(`assets/common.js`의 `sqlText`).

- 데모 4의 자동 받아오기는 페이지가 4초마다 `refresh()`를 부르는 것입니다. 부를 때마다 원격 파일 전체를 내려받습니다.
- 데모 4의 S3 연결 정보는 그 브라우저의 localStorage에 평문으로 저장됩니다. 그 객체 하나만 읽고 쓸 수 있는 키를 씁니다.
- 데모 4를 같은 이름으로 여러 탭에서 열면 리더 탭 하나가 업로드합니다. 원격 요청 기록은 리더 탭에만 남습니다.
- 데모 4의 공용 테스트 버킷은 임시 키가 페이지에 공개됩니다. 그 키로는 파일 하나의 읽기와 쓰기만 되지만, 방문자 누구나 그 파일을 덮어쓸 수 있습니다.
- 공용 테스트 버킷의 임시 키는 페이지를 열 때 받습니다. 탭을 3일 넘게 열어 두면 키가 만료되어 받아오기와 쓰기가 실패하며, 새로고침하면 새 키를 받습니다.

## 7. 파일 구성과 출처

| 경로 | 내용 |
| --- | --- |
| `demos.html`, `todo.html`, `tabs.html`, `join.html` | 데모 페이지 |
| `assets/common.js` | 결과 표, SQL 기록, 콘솔, 실행 조건 확인 |
| `assets/i18n.js` | 화면 언어. 한국어 문장을 키로 하는 영어 사전과 `t()`. HTML에 적힌 문장은 페이지를 열 때 바꾸고, 스크립트가 만드는 문장은 `t()`를 거칩니다. |
| `assets/home.js`, `todo.js`, `tabs.js`, `join.js` | 페이지별 동작 |
| `assets/file-guard.js` | 화면 언어 선택(모듈보다 먼저 실행), `file://`로 열었을 때의 안내 |
| `assets/site.css` | 스타일. 색·모서리·그림자는 발표자료의 디자인 기준을 따릅니다. |
| `assets/fonts/` | Ubuntu, 나눔스퀘어. 발표자료와 같은 폰트이며 라이선스 파일을 포함합니다. |
| `team.html`, `assets/team.js` | 데모 4. 화면 문구(한국어·영어)와 동작이 `team.js` 한 파일에 있습니다. |
| `shared-bucket.json` | 데모 4의 공용 테스트 버킷 연결 정보. 저장소에는 빈 객체(`{}`)로 두고, 배포할 때 임시 키가 든 파일로 바뀝니다(8.2절). |
| `.github/workflows/pages.yml`, `.github/scripts/shared-bucket.mjs` | GitHub Pages 배포와 임시 키 생성. 배포되는 사이트에는 포함되지 않습니다. |
| `index.html` | 사이트 첫 화면. 발표 자료와 발표 데모를 고르는 페이지. SQL을 실행하지 않으며 `assets/common.js`로 화면 언어와 `?session=` 링크만 처리합니다. |
| `slides/index.html`, `slides/assets/` | 발표 슬라이드와 슬라이드 전용 CSS·JS·이미지·폰트. 발표자료 원본을 수정하지 않고 복사한 것입니다. |
| `vendor/gluesql/` | GlueSQL.js 런타임 (데모 1~3, 홈) |
| `vendor/gluesql-rc/` | GlueSQL.js 런타임 (데모 4 전용) |
| `tests/e2e.cjs`, `tests/en.e2e.cjs`, `tests/team.e2e.cjs` | 5절의 확인 스크립트(한국어 화면, 영어 화면, 데모 4). 사이트 동작에는 필요하지 않습니다. |

`vendor/gluesql/`은 npm 패키지 `gluesql@0.21.0`에서 브라우저용 파일 8개와 `LICENSE`(Apache-2.0)만 복사한 것입니다. 2026-11-27에 npm 레지스트리에서 받았고 내용을 수정하지 않았습니다.

- 패키지 integrity: `sha512-S5wdwMVdwIuJPxmWRFqxpwgb6nnsH36PcMjgKK6IjtknLerd/0u4u3N2Wa0JoiSIYPk+Exmws3K6m0JGvgssmw==`
- 복사한 파일: `gluesql.js`, `gluesql.opfs.js`, `gluesql.opfs.worker.js`, `gluesql.opfs.shared.js`, `dist_web/gluesql_js.js`, `dist_web/gluesql_js_bg.wasm`, `dist_opfs/gluesql_js.js`, `dist_opfs/gluesql_js_bg.wasm`
- 0.21.0에는 `dump()`·`restore()`가 포함되어 있습니다.

`vendor/gluesql-rc/`는 `gluesql/opfs/team`을 쓰기 위해 따로 둔 런타임입니다. npm 패키지 `gluesql@0.21.1-rc.1`(dist-tag `rc`)에서 파일 7개와 `LICENSE`만 복사했습니다. 2026-12-03에 npm 레지스트리에서 받았고 내용을 수정하지 않았습니다. `vendor/gluesql/`은 바꾸지 않았으므로 데모 1~3은 이전과 같은 파일로 동작합니다.

- 패키지 integrity: `sha512-6PlutU/ZrqbDyflmBgczu7PsDIbvU3XjRF7noTifk6obLxZsU2Y+r2ycQe2Ff/bcnkaOUHereUwnZOKMuOqTTg==`
- 패키지의 `gitHead`: [gluesql/gluesql-js](https://github.com/gluesql/gluesql-js)의 커밋 `7fbd659`. `main`의 `9922880`(2026-12-02)에 버전 번호를 바꾼 커밋 2개를 더한 것입니다.
- 복사한 파일: `gluesql.opfs.js`, `gluesql.opfs.worker.js`, `gluesql.opfs.shared.js`, `gluesql.opfs.team.js`, `gluesql.opfs.team.s3.js`, `dist_opfs/gluesql_js.js`, `dist_opfs/gluesql_js_bg.wasm`(5,267,647 B), `LICENSE`
- 1.8까지는 `main`의 커밋 `e61dbee`를 직접 빌드한 `vendor/gluesql-main/`을 썼습니다.
- team이 포함된 정식 버전이 npm에 나오면 `vendor/gluesql/`을 그 버전으로 바꾸고 이 폴더를 지울 수 있습니다.

`slides/`는 2026-12-03에 발표자료 폴더(이 폴더의 상위)에서 복사했습니다. 원본은 `FOSS for All 2026 발표자료.html`과 `assets/`입니다. 원본을 고치면 상위 폴더에서 아래 명령으로 다시 복사합니다.

```sh
cp "FOSS for All 2026 발표자료.html" demo/slides/index.html
cp assets/presentation.css assets/presentation.js assets/motion.js demo/slides/assets/
```

- 이미지는 슬라이드가 쓰는 8개만 복사했습니다: `profile.jpg`, `maker-workspace.png`, `gluesql-js-demo-qr.png`, `gluesql-js-repo-qr.png`, `linkedin-juhee-qr.png`, `emoji/crab-database.png`, `emoji/crab-rocket.png`, `emoji/database-rust.png`. 슬라이드에 이미지를 추가하면 그 파일도 복사합니다.
- 슬라이드 수가 바뀌면 `index.html`의 「슬라이드 52장 · 한국어」와 `assets/i18n.js`의 같은 문장을 함께 고칩니다.
- ⚠️ 슬라이드에는 리허설 노트(`N` 키)가 들어 있어 공개 사이트에서도 보입니다.

## 8. 다른 곳에 올릴 때

이 폴더는 다른 폴더의 파일을 참조하지 않으므로 폴더째 정적 호스팅에 올릴 수 있습니다. 조건은 HTTPS 제공과 같은 Origin에서의 Worker·WASM 제공이며, COOP/COEP 응답 헤더는 필요하지 않습니다.

현재 GitHub Pages에 올려 두었습니다. GitHub Pages는 응답 헤더를 설정할 수 없는 정적 호스팅입니다. 배포는 GitHub Actions가 합니다(8.2절). 루트의 `.nojekyll`은 `main` 브랜치를 그대로 제공하던 1.9까지의 배포 방식에서 쓰던 파일이며, 지금 방식에서는 쓰이지 않습니다.

⚠️ `https://juhee200.github.io` 아래의 모든 페이지는 같은 Origin입니다. 데모 3의 localStorage 테이블과 데모 1·2의 OPFS 파일은 이 Origin의 다른 페이지와 저장 공간을 함께 씁니다.

### 8.1 데모 4의 버킷 준비

여러 기기에서 쓰려면 HTTPS로 접근하는 S3 호환 버킷이 필요합니다. 페이지가 HTTPS이면 브라우저가 `http://` 저장소로의 요청을 막기 때문입니다.

1. 조건부 쓰기(`PUT`의 `If-Match`, `If-None-Match`)를 지키는 저장소를 고릅니다. [Amazon S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html)와 [Cloudflare R2](https://developers.cloudflare.com/r2/api/s3/conditional-operations/)가 문서에서 지원한다고 밝히고 있습니다.
2. 버킷에 CORS 규칙을 넣습니다. `ExposeHeaders`에 `ETag`가 없으면 브라우저가 버전을 읽지 못합니다.

```json
[
  {
    "AllowedOrigins": ["https://juhee200.github.io"],
    "AllowedMethods": ["GET", "PUT"],
    "AllowedHeaders": [
      "authorization", "x-amz-content-sha256", "x-amz-date",
      "x-amz-security-token", "if-match", "if-none-match"
    ],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

3. 그 버킷(가능하면 그 객체 하나)의 읽기·쓰기만 되는 키를 만듭니다. 계정 전체 권한의 키는 쓰지 않습니다.
4. 객체 URL은 버킷과 파일 이름까지 적습니다. 예: `https://<계정>.r2.cloudflarestorage.com/<버킷>/team.sql.gz`, Region은 R2에서 `auto`입니다.

📌 위 CORS 규칙과 URL 형식은 2026-12-03에 Cloudflare R2 버킷에서 이 페이지로 확인했습니다(5절). `AllowedOrigins`에는 페이지를 여는 주소를 경로 없이 적습니다. Amazon S3에서는 확인하지 않았습니다.

### 8.2 공용 테스트 버킷과 배포

이 저장소는 GitHub Actions(`.github/workflows/pages.yml`)로 GitHub Pages에 배포합니다. 배포할 때 공용 테스트 버킷의 임시 키를 만들어 `shared-bucket.json`으로 함께 올립니다.

| 설정 위치 | 이름 | 값 |
| --- | --- | --- |
| Repository secret | `R2_ACCESS_KEY_ID` | 버킷 키의 Access key ID |
| Repository secret | `R2_SECRET_ACCESS_KEY` | 버킷 키의 Secret access key |
| Repository variable | `SHARED_BUCKET_URL` | 공용 파일의 객체 URL. 예: `https://<계정>.r2.cloudflarestorage.com/<버킷>/shared/team.sql.gz` |

- 원본 키는 workflow 안에서 서명에만 쓰이고 저장소와 배포된 사이트에는 들어가지 않습니다. 배포되는 것은 임시 키입니다.
- 임시 키는 `SHARED_BUCKET_URL`의 파일 하나에 대한 `GetObject`와 `PutObject`만 허용하고 3일 뒤 만료됩니다. 만드는 방식은 [Cloudflare R2의 임시 자격 증명](https://developers.cloudflare.com/r2/api/s3/temporary-credentials/)(로컬 서명)을 따릅니다.
- workflow는 `main`에 push할 때와 매일 03:17(KST)에 실행되어 키를 새로 만듭니다. 위 세 값 중 하나라도 없으면 키를 만들지 않고, 페이지는 「공용 테스트 버킷」 선택지를 보이지 않습니다.
- 버킷에는 8.1절의 CORS 규칙이 필요합니다.
- 공용 테스트 버킷을 닫으려면 `SHARED_BUCKET_URL`을 지우고 workflow를 다시 실행합니다. 이미 내보낸 임시 키까지 바로 막으려면 원본 키를 폐기합니다.

공용 목록이 엉뚱한 내용으로 바뀌었을 때의 조치입니다.

| 상태 | 조치 |
| --- | --- |
| 목록에 원하지 않는 할 일이 있음 | 페이지의 「할 일 모두 지우기」를 누릅니다. |
| 원격 파일이 망가져 연결되지 않음 | 버킷에서 그 파일을 지운 뒤, 주소에 `?session=새이름`을 붙여 열고 「공용 테스트 버킷」으로 연결합니다. 새 파일이 만들어집니다. |

📌 파일을 지운 뒤 새 파일이 만들어지기 전까지, 이전에 연결했던 브라우저의 쓰기는 conflict로 끝납니다. 새 파일이 만들어지면 다음 받아오기에서 그 내용을 받고 다시 쓸 수 있습니다. 2026-12-03에 Cloudflare R2에서 확인했습니다.

## 9. 변경 이력

| 버전 | 날짜 | 내용 |
| --- | --- | --- |
| 1.0 | 2026-11-27 | 첫 작성 |
| 1.1 | 2026-11-27 | 순서 바, 기록의 종류 배지와 실행 강조, 보조 정보 접기, 데모 2 역할별 색, 데모 3 저장소별 색, 홈의 키워드 배지와 예제 SQL 칩 추가 |
| 1.2 | 2026-11-28 | 데모 1의 예제 할 일 3건 교체 |
| 1.3 | 2026-11-28 | 공개 저장소와 GitHub Pages 배포에 맞춰 실행 안내 수정 |
| 1.4 | 2026-11-28 | 데모 3이 다른 탭의 테이블 삭제 뒤 복구되지 않던 문제, 데모 1의 남은 안내 문구와 입력 유실, 콘솔의 `SHOW COLUMNS` 표시 수정. 페이지 이동 시 `?session=` 유지 |
| 1.5 | 2026-12-02 | 데모 4(`team.html`) 추가. 기존 페이지와 `vendor/gluesql/`은 바꾸지 않음 |
| 1.6 | 2026-12-02 | 모든 페이지의 기본 화면을 영어로 바꾸고 한국어 선택을 추가(`assets/i18n.js`). 예제 데이터도 화면 언어를 따름. 상단 메뉴에 데모 4 링크 추가. `vendor/gluesql/`은 바꾸지 않음 |
| 1.7 | 2026-12-03 | 발표 자료와 데모를 고르는 `talk.html`, 발표 슬라이드 `slides/` 추가. 홈 하단에 `talk.html` 링크 추가. 루트와 기존 데모 페이지의 동작은 바꾸지 않음 |
| 1.8 | 2026-12-03 | 고르는 페이지를 사이트 첫 화면(`index.html`)으로 바꾸고 데모 홈을 `demos.html`로 옮김. 상단 메뉴의 「홈」은 `demos.html`, 워드마크는 첫 화면으로 감 |
| 1.9 | 2026-12-03 | 데모 4의 런타임을 npm `gluesql@0.21.1-rc.1`로 교체(`vendor/gluesql-main/` → `vendor/gluesql-rc/`). Cloudflare R2 버킷으로 S3 모드 확인. 8.1절의 CORS 규칙에서 `AllowedHeaders`를 실제로 보내는 헤더 6개로 바꿈. 데모 1~3과 `vendor/gluesql/`은 바꾸지 않음 |
| 1.10 | 2026-12-03 | 데모 4에 「공용 테스트 버킷」 선택지 추가. 배포를 GitHub Actions로 바꾸고, 배포할 때 파일 하나만 읽고 쓰는 3일짜리 임시 키를 만들어 올림(8.2절). 데모 1~3과 `vendor/`는 바꾸지 않음 |
| 1.11 | 2026-12-03 | 데모 4: 원격 파일마다 기기의 OPFS 파일을 따로 씀(이전에는 연결을 바꿔도 같은 파일을 써서 이전 원격 파일의 할 일이 보였음). 잘린 초대 링크는 저장된 연결로 열지 않고 안내를 보임 |

색은 발표자료의 팔레트 안에서만 골랐습니다. 팔레트에 초록과 빨강이 없어서 쓰기는 연두색(Volt), 새로고침 안내는 검은색 면에 연두색 점으로 표시합니다.

---

공개 범위: 공개(GitHub 공개 저장소). `vendor/gluesql/`의 GlueSQL.js 런타임은 Apache-2.0, `assets/fonts/`의 폰트는 Ubuntu Font Licence 1.0과 SIL Open Font License 1.1을 따르며 각 폴더에 라이선스 파일이 있습니다.
