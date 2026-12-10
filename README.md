## 🚀 프로젝트 개요

본 레포지토리는 Unicorn Pro 서비스의 고급 기능 테스트를 위해 개발되었습니다. 주요 기능은 다음과 같습니다.

- 확장 CSS 규칙의 정상 작동 여부 테스트
- Scriptlet 규칙 테스트

## 🔗 데모 사이트

[테스트 페이지로 이동](https://unicorn-soft.github.io/unicorn-pro-rules-test/)

## 📝 테스트 방법

### 기본 테스트 절차

1. [데모 사이트](https://unicorn-soft.github.io/unicorn-pro-rules-test/) 또는 로컬 홈에 접속
2. 홈에서 유형을 선택하고 테스트 페이지에서 확인할 규칙을 복사. 상단의 `테스트 규칙 전체 복사`는 현재 유형의 규칙을, Scriptlet 카드의 `규칙 복사`는 해당 케이스의 규칙을 복사
3. 복사한 규칙을 Unicorn Pro 사용자 규칙에 저장하고 활성화
4. 테스트 페이지를 새로고침한 뒤 결과 확인. 쿠키·저장소 테스트는 사이드바에서 같은 항목을 다시 선택하고, 실행 버튼이 있는 케이스는 카드 안내에 따라 실행

### 테스트 성공 기준

- 두 유형 모두 카드의 `번호. 케이스 제목` 옆에서 판정을 확인합니다.
- 확장 CSS는 테스트 대상이 기대한 대로 숨겨지거나 제거되거나 지정한 스타일로 바뀌고, 대조 요소는 계속 보여야 성공입니다.
- Scriptlet은 카드의 관찰 항목별 기대값과 실제값을 비교합니다. 모든 검증이 완료되고 각 항목이 기대 동작을 만족하면 성공입니다.

### 공통 결과와 JSON 내보내기

Scriptlet 페이지 상단에서 상태별 개수를 확인하고 `실패만 보기`로 실패한 케이스를 모아볼 수 있습니다. 카드의 `결과 상세`를 펼치면 해당 케이스의 JSON을 확인할 수 있고, 콘솔 확인 명령이 있는 경우 `복사` 버튼으로 복사할 수 있습니다.

`JSON 결과 내보내기`는 현재 유형의 전체 결과를 JSON 파일로 저장합니다. `window.getTestResults()`도 동일한 결과의 복사본을 반환합니다. JSON의 `before`는 테스트 케이스에 정의된 원본 값입니다. Scriptlet 규칙은 제품에 적용한 규칙으로 검사합니다.

- `schemaVersion`: 결과 형식 버전(현재 1)
- `category`, `id`, `title`: 카테고리와 항목 식별자
- `executionStatus`: `pending`(실행 대기), `running`(검증 중), `completed`(판정 완료), `manual`(수동 확인 필요)
- `verdict`: 판정 완료일 때만 `pass` 또는 `fail`. 나머지는 `null`
- `actual`, `expected`, `reason`: 실제값, 기대값, 판정 또는 대기 사유
- `checks`: 좌우 비교 등 항목을 구성하는 개별 검증 결과
- `knownException`: 공지된 예외의 사유·플랫폼·현재 환경 적용 여부. 예외여도 원래 판정을 성공으로 덮어쓰지 않음

페이지에 들어가면 자동 항목이 실행됩니다. 요청·검사용 버튼이 있는 항목은 버튼을 누르기 전까지 대기로 표시됩니다. 쿠키 속성을 공개하지 않는 브라우저와 수동 검사 항목은 수동 확인 필요로 남습니다. JSON으로 표현할 수 없는 값은 `{"type":"undefined"}`, `{"type":"ArrayBuffer","byteLength":0}` 등으로 구분합니다. JSON 함수 자체를 수정하는 테스트 규칙이 내보낸 데이터를 바꾸지 않도록 결과 직렬화는 별도 환경에서 수행합니다.

공지된 플랫폼별 예외는 판정 상세와 JSON에 표시합니다. 실제 성공·실패 결과를 따로 남깁니다.

## ✅ 테스트 항목

### 확장 CSS 테스트

- `:has(...)`
    - 역할: 현재 요소가 괄호 안 selector에 매칭되는 요소를 하나라도 포함하면 현재 요소를 매칭한다.
    - 검증: 매칭 결과로 `.target`에 `display: none`이 적용됐는지 확인한다.
- `:upward(...)`
    - 역할: 현재 매칭된 요소 기준으로 상위 요소를 적용 대상으로 올린다.
    - 검증: 최종 대상에 `display: none`이 적용됐는지 확인한다.
- `:matches-css(...)`
    - 역할: 요소의 CSS 값이 조건과 일치하면 매칭한다.
    - 검증: 요소 숨김 4번에서는 두 `Blue text` 항목 중 글자색이 `rgb(0, 0, 255)`인 왼쪽 항목만 숨겨지고, `rgb(0, 1, 255)`인 오른쪽 대조 요소는 계속 보여야 한다.
- `:has-text(...)`
    - 역할: 요소의 텍스트가 조건(문자열/정규식)에 매칭되면 매칭한다.
    - 검증: 매칭 결과로 `.target`에 `display: none`이 적용됐는지 확인한다.
- `:not(...)`
    - 역할: 괄호 안 selector에 매칭되지 않는 요소만 매칭한다.
    - 검증: 매칭 결과로 `.target`에 `display: none`이 적용됐는지 확인한다.
- `:style(...)`
    - 역할: 매칭된 요소에 지정한 스타일을 적용한다.
    - 검증: computedStyle이 케이스의 `checkStyle`과 일치하는지 확인한다.
- `:remove()`
    - 역할: 매칭된 요소를 DOM에서 제거한다.
    - 검증: 테스트 대상이 DOM에서 제거되고 대조 요소는 계속 보이는지 확인한다.

### Scriptlet 테스트

- `set-constant` (alias: `set`)
    - 역할: 지정된 property를 읽을 때(getter) 지정된 값으로 고정해 반환한다.
    - 검증: `window.xxx` 값을 `equals`/`functionCall` 등으로 폴링 비교한다.
- `json-prune`
    - 역할: `JSON.parse`로 string → JSON 변환 시 지정 경로의 property를 삭제한다.
    - 검증: `window.xxx`를 `jsonEquals`로 확인한다.
- `json-prune-xhr-response`
    - 역할: XHR로 받은 JSON 응답에서 지정 경로의 property를 삭제한다.
    - 검증: XHR이 다시 재정의된 뒤에도 JSON 응답 정리가 유지되는지 확인한다(MSW mock).
- `json-prune-fetch-response`
    - 역할: fetch로 받은 JSON 응답에서 지정 경로의 property를 삭제한다.
    - 검증: fetch 결과를 `jsonEquals`로 확인한다(MSW mock).
- `trusted-replace-fetch-response`
    - 역할: fetch 응답 텍스트를 정규식/문자열(param1) 기준으로 param2로 치환한다.
    - 검증: 결과 텍스트를 `textEquals` 등으로 확인한다.
- `trusted-replace-node-text` (alias: `trusted-rpnt`, `rpnt`)
    - 역할: 특정 DOM 노드의 특정 텍스트를 다른 텍스트로 치환한다.
    - 검증: MutationObserver 반영값을 `textEquals`로 확인한다.
- `remove-node-text` (alias: `rmnt`)
    - 역할: 특정 DOM 노드에 지정 텍스트가 있으면 해당 노드의 텍스트를 제거한다.
    - 검증: 결과 텍스트/실행 여부를 `textEquals`/`equals`로 확인한다.
- `trusted-replace-outbound-text` (alias: `trusted-rpot`)
    - 역할: 지정 함수의 반환값에서 특정 텍스트를 다른 텍스트로 치환한다.
    - 검증: 반환 결과를 `textEquals`로 확인한다.
- `abort-current-inline-script` (alias: `acis`)
    - 역할: 지정 property 접근 시 오류를 발생시켜 인라인 스크립트 실행을 중지시킨다.
    - 검증: 실행 결과가 미설정(`undefined`) 등으로 남는지 확인한다.
- `no-xhr-if`
    - 역할: XHR 요청을 차단하고 responseType에 맞는 빈 응답을 반환한다.
    - 검증: XHR이 다시 재정의된 뒤에도 요청 차단이 유지되는지 확인한다.
- `no-fetch-if`
    - 역할: fetch 요청을 차단하고 빈 응답을 반환한다.
    - 검증: 차단 여부를 `textBlocked`/`jsonEquals` 등으로 확인한다.
- `hide-in-shadow-dom`
    - 역할: open Shadow DOM 안에서 selector와 일치하는 요소를 숨긴다. `baseSelector`로 탐색할 host를 제한할 수 있다.
    - 검증: 기본(일치 대상 숨김·비일치 대상 유지)·host 제한·중첩·동적 생성·일반 DOM 비대상 케이스에서 `display: none` 적용 여부를 폴링 확인한다.
- `inject-css-in-shadow-dom`
    - 역할: Shadow Root에 CSS를 주입한다. `hostSelector`와 `adoptedStyleSheets`/`styleTag` 주입 방식을 지원한다.
    - 검증: 기본 주입 방식과 computedStyle·host 제한·styleTag·여러 Root·중첩 신규 Root 케이스를 폴링 확인한다.
- `remove-in-shadow-dom`
    - 역할: open Shadow DOM 안에서 selector와 일치하는 요소를 제거한다. `baseSelector`로 탐색할 host를 제한할 수 있다.
    - 검증: 기본(일치 대상 제거·비일치 대상 유지)·host 제한·중첩·동적 생성·일반 DOM 비대상 케이스에서 생성된 대상 요소의 제거 여부를 폴링 확인한다.
- `trusted-json-edit-fetch-request`
    - 역할: fetch 요청 body(JSON)에서 지정 경로의 key를 삭제·수정한다.
    - 검증: echo된 요청 JSON을 `jsonEquals`로 확인한다(deepEqual).
- `trusted-json-edit-xhr-request`
    - 역할: XHR 요청 body(JSON)에서 지정 경로의 key를 삭제·수정한다.
    - 검증: echo된 요청 JSON을 `jsonEquals`로 확인한다(deepEqual).
- `set-cookie`, `trusted-set-cookie`
    - 역할: 지정한 이름과 값으로 쿠키를 설정한다.
    - 검증: 저장된 값과 경로, 기존 값 유지, 새로고침 등 케이스별 옵션을 확인한다.
- `set-local-storage-item`, `trusted-set-local-storage-item`
    - 역할: localStorage 항목을 설정하거나 삭제한다.
    - 검증: 저장된 값, 정규표현식에 맞는 키의 삭제, 새로고침 동작을 확인한다.

## 📌 테스트 케이스 추가 방법

`src/filter/extend-css` 또는 `src/filter/scriptlet/*.json`에 해당하는 유형의 다른 규칙과 동일한 형태의 JSON data를 추가하면 케이스가 추가됩니다.

### 1) 케이스 JSON 추가 위치

- Extend-CSS 케이스
    - `src/filter/extend-css/basic.json`
    - `src/filter/extend-css/style.json`
    - `src/filter/extend-css/remove.json`
- Scriptlet 케이스
    - `src/filter/scriptlet/*.json`
    - 예: `src/filter/scriptlet/json-prune.json`, `src/filter/scriptlet/no-xhr-if.json`, `src/filter/scriptlet/trusted-replace-node-text.json`

### 2) “새 유형(type)”을 추가하려면

JSON만 추가하는 게 아니라 `src/test-cases.js`에 해당 JSON을 import 하고 `testCase` 맵에 등록해야 Home/테스트 페이지에서 인식됩니다.

- 예: `src/filter/scriptlet/my-new-type.json`을 만들었다면
- `src/test-cases.js`에 import 추가
- `testCase['my-new-type'] = myNewTypeCases` 등록
- 홈과 사이드바의 테스트 링크는 `testCase`에서 생성됩니다.

### 3) 케이스별 검증 방식

각 케이스는 테스트 페이지(`src/test-page.js`)에서 렌더링되고 아래 방식으로 판정합니다.

- 확장 CSS: `src/cosmetic-test-cases.js`에서 테스트 대상의 표시 상태·계산된 스타일과 대조 요소의 표시 여부를 주기적으로 확인
- Scriptlet 계열: 케이스의 `verification` 값에 따라 `src/scriptlet-verifiers/*`의 검증 로직으로 판정

### 4) 네트워크 기반 케이스를 추가한다면(MSW)

fetch/xhr 응답/요청을 건드리는 테스트는 브라우저에서 실제 API가 필요하므로, `src/mocks/handlers.js`에 mock 응답(엔드포인트)을 함께 추가해야 테스트가 재현됩니다.

## 🛠️ 개발 가이드

### 로컬 실행

처음 실행할 때는 저장소 루트에서 `npm install`로 개발 의존성을 설치합니다. 개발 서버는 다음 명령으로 실행합니다.

```bash
npm run dev
```

[로컬 홈](http://localhost:3000/)에서 테스트 유형을 선택합니다. 요소 숨김은 `/extend-css-test.html?type=basic`, 일반 Scriptlet은 `/scriptlet-test.html?type=no-xhr-if`처럼 열립니다. 쿠키·저장소 테스트는 홈이나 사이드바에서 선택하면 초기값을 준비하고 `/cookie-scope/scriptlet-test.html`로 이동합니다.

자동 테스트는 `npm test`, 배포용 파일 생성은 `npm run build`로 실행합니다. 빌드 결과는 `dist/`에 생성됩니다.

### 코드 포맷팅

프로젝트 전체의 포맷을 맞출 때는 먼저 작업 중인 파일을 확인하고, 실행 후 변경 내용을 검토합니다.

```bash
git status --short
npm run format
git diff
```

`npm run format`은 `prettier --write .`을 실행해 변경 여부와 관계없이 Prettier가 지원하는 파일을 제자리에서 포맷팅합니다. `.prettierignore`에 지정된 `dist`와 `node_modules`는 제외합니다. README 한 파일의 형식만 확인할 때는 `npx prettier --check README.md`를 사용합니다.

## 📈 향후 계획

1. 테스트 케이스 정교화
2. 사용자 피드백 기반 개선

## 📌 주의사항

- 홈의 `테스트 규칙 전체 복사`는 모든 유형의 규칙을 복사합니다. Scriptlet 테스트는 한 번에 한 유형만 켜세요.
- `no-xhr-if`와 `trusted-json-edit-xhr-request`를 함께 켜면 `no-xhr-if`의 모든 케이스가 실패할 수 있습니다. `no-xhr-if`를 검사할 때는 `trusted-json-edit-xhr-request`를 끄고 새로고침하세요.

## 🤝 기여 방법

이슈나 개선사항이 있다면 GitHub Issues에 등록해주세요.

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 배포됩니다.
