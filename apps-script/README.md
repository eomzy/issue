# 구글 시트 연동 배포 방법

1. [sheets.google.com](https://sheets.google.com)에서 새 스프레드시트를 만든다.
2. 메뉴에서 **확장 프로그램 > Apps Script**를 연다.
3. 편집기에 기본으로 있는 `Code.gs` 내용을 전부 지우고, 이 폴더의 [Code.gs](Code.gs) 내용을 그대로 붙여넣는다.
4. 저장(Ctrl+S) 후 우측 상단 **배포 > 새 배포**를 클릭한다.
5. 유형 선택에서 **웹 앱**을 선택한다.
6. 설정:
   - **실행할 사용자**: 나 (Me)
   - **액세스 권한이 있는 사용자**: **모든 사용자 (Anyone)** ← 이 설정이 "모든 사이트에서 API 호출 가능"의 핵심이다.
7. **배포**를 클릭하고 구글 계정 권한 승인(경고가 뜨면 "고급" > "안전하지 않음으로 이동")을 진행한다.
8. 발급된 **웹 앱 URL**(`https://script.google.com/macros/s/여기ID/exec` 형태)을 복사한다.
9. `index.html` 상단 스크립트의 `const SHEET_API_URL = '여기에 URL 붙여넣기';` 부분에 붙여넣는다.

## 왜 이렇게 동작하는가 (CORS 참고)

Apps Script 웹 앱은 브라우저의 preflight(OPTIONS) 요청에 응답하지 못한다. 그래서:

- `fetch`의 POST 요청은 `Content-Type: text/plain;charset=utf-8`로 보낸다 (JSON을 문자열로 담아서). `application/json`으로 보내면 브라우저가 preflight를 시도하다 실패한다.
- GET 요청은 쿼리 파라미터만 쓰고 커스텀 헤더를 넣지 않는다.

이렇게 "simple request" 조건을 지키면 preflight 자체가 발생하지 않아서, 배포 시 액세스 권한을 "모든 사용자"로 설정한 것만으로 어떤 사이트에서도 이 API를 호출할 수 있다.

## 데이터 구조

시트 이름 `todos`에 다음 컬럼으로 저장된다.

| ID | 할일내용 | 입력날짜 | 완료날짜 | 완료여부 |
|---|---|---|---|---|

## API

- `GET {URL}?action=list` → `{ ok: true, todos: [...] }`
- `POST {URL}` body `{"action":"create","text":"..."}` → 생성된 todo 반환
- `POST {URL}` body `{"action":"update","id":"...","completed":true}` → 완료 상태 갱신
- `POST {URL}` body `{"action":"delete","id":"..."}` → 삭제
