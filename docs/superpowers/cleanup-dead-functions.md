# 죽은 함수 제거 작업 대장 (Dead Function Removal Ledger)

> ROADMAP §5 페이즈 1-3.

> ⚠️ **2026-06-11 사고 & 수습 (중요):** 자동 제거 도구가 `/* ... */` **주석 블록 안의 `function`까지** 잘라
> 주석 균형을 깨, `htp-module.js`·`teacher/t-relationship.js`·`student-dashboard.js` 3개가 **브라우저 문법 오류**
> 발생(로그인 화면에 Vite 파싱 에러 오버레이). 원인 미검출 이유: `npm run build`는 클래식 `<script>` JS를 파싱하지 않음.
> **수습:** 3개 파일을 baseline(962c825)로 복원(이들의 죽은코드 정리는 되돌려짐), student-dashboard는 formatDate만 재제거.
> 검증: `tools/check-syntax.mjs`(sloppy) 전체 통과 + dangling 참조 0 + dev 로드 정상.
> **교훈:** ①제거 후 `node tools/check-syntax.mjs` 필수 ②주석 블록 안 함수는 자동 제거 금지.
> **남은 일:** 위 3개 파일의 죽은코드 정리를 *주석블록 회피 + 문법검사*로 다시 수행(아직 미완).

> **상태: 다른 ~13개 파일의 1~3라운드 정리는 유지(문법검사 통과·dangling 0). 3개 파일은 복원됨.**

## 발견 방법 (재현 가능 — 다음 라운드/다음 세션에서 그대로)
모든 추적 `*.js`/`*.html`(node_modules·dist·tests·tools·config 제외)에서 식별자 토큰을 한 번에 세어,
`function NAME` 으로 정의됐지만 **이름이 전체 소스에 딱 1번(=정의 자리에서만) 등장**하는 함수를 골랐다.
문자열/`onclick=`/`window['NAME']`/템플릿 리터럴 호출도 토큰으로 잡히므로 1번 = **참조 0 = 죽음**.
`index.html`이 유일한 HTML 진입점임을 확인(다른 페이지 참조 없음).

```bash
# 재스캔 한 줄 (죽은 function 선언 목록 출력)
files=$(git ls-files '*.js' '*.html' | grep -vE '^(node_modules|dist|tests|tools)/' | grep -vE '(vite|vitest)\.config')
echo "$files" | xargs grep -hoE '[A-Za-z0-9_]+' | sort | uniq -c > /tmp/tok.txt
for d in $(echo "$files" | xargs grep -hoE '^\s*(async )?function [A-Za-z0-9_]+' | sed -E 's/.*function //' | sort -u); do
  c=$(awk -v n="$d" '$2==n{print $1}' /tmp/tok.txt); [ "${c:-0}" -le 1 ] && echo "$d"; done
```

## 제거 도구 & 루프
- 도구: `tools/remove-dead-fns.mjs <file> <fn...>` — 정의줄(동일 들여쓰기의 닫는 `}`)부터 위 주석블록까지 제거.
- 루프: 도구 실행 → `grep`으로 leftover 0 확인 → `npm run build` + `npx vitest run` → 파일 단위 커밋 → 이상 시 `git revert`.
- **연쇄(cascade):** 한 라운드가 끝나면 죽은 함수가 부르던 *다른* 함수가 새로 죽을 수 있다. **0이 나올 때까지 재스캔 반복.**

---

## 결과: 107개 제거 (4라운드, 고정점)

| 라운드 | 제거 수 | 비고 |
|---|---|---|
| 1 | 91 | 최초 발굴 |
| 2 | 13 | 1라운드 제거로 새로 죽음 |
| 3 | 3 | 2라운드 연쇄 |
| 4 | 0 | **고정점 — 더 없음** |
| **합계** | **107** | 모든 커밋 build+vitest 통과 |

제거가 일어난 파일: app.js, worry-module.js, sct-module.js, emotion-module.js, relationship-module.js,
htp-module.js, personality-module.js, student-dashboard.js, teacher/{t-today, t-students-main, t-analysis,
t-main, t-report-manager, t-students-detail, t-counseling, t-overview, t-relationship}.js

## 남은 정리 후보 (다음 단계 — 별도 진행)
- **다른 정의 형태의 죽은 코드:** 본 스캔은 `function NAME` 선언만 봤다. `const X = () => …`, `window.X = function`,
  객체 메서드 형태의 죽은 것은 아직 안 봄. 필요 시 별도 스캔.
- **중복 정의(반복 코드):** `formatDate`(8), `getEmotionIcon`/`getCurrentDate`(6), `formatDateKorean`(5) 등 여러 파일에
  복붙된 유틸 — 합치기는 로드순서·미세차이 위험이 있어 ROADMAP 페이즈 1-4/2에서 신중히(테스트로 고정 후).
- **죽은 CSS 규칙:** 사용 안 되는 CSS 셀렉터 정리(별도).
