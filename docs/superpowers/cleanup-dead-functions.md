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

## 5라운드 — 복원 3파일 재정리 (2026-06-14)

사고 때 baseline 복원됐던 3파일의 죽은 함수를 *주석블록 회피 + 함수별 check-syntax* 로 재정리.
재스캔(전체 소스, src 포함 토큰 1회=참조0)으로 23개 후보 도출 → **실코드 5개만 제거, 18개는 주석블록 안이라 보존.**

| 파일 | 제거(실코드) | 보존(주석블록 안=도구가 거부) |
|---|---|---|
| student-dashboard.js | `refreshStudentInfo` | `updateBadgeDisplayed` |
| htp-module.js | `validateAnswers`·`validateDrawings`·`checkHtpReflectionChanges`·`handleViewingHistory` (174줄) | `validateWithAI`(주석 인접·균형 위험)·`validateDrawingWithAI`·`calculateSimilarity`·`displayDrawingValidationMessage` |
| teacher/t-relationship.js | (없음) | 13개 전부 주석블록 안 |

- **핵심 교훈 재확인:** `validateWithAI`는 `insideComment` 검사는 통과하지만 제거 시 인접 한글 주석이
  활성 코드로 노출돼 `Unexpected identifier '답변의'` 문법오류 → **함수별 제거 후 즉시 check-syntax** 가 필수.
  여러 개를 한 번에 제거하면 `git checkout` 되돌리기가 직전 성공분까지 날리므로, **성공 시마다 `git add`(stage)** 하고
  깨지면 `git checkout -- file`(=직전 stage 복원)로 그 함수만 무르는 루프가 안전.
- **결론:** 함수 선언형 죽은 코드 중 *실코드*는 사실상 소진. 남은 죽은 식별자는 전부 `/* */` 주석블록 거주 → 보존(정책).

## 6라운드 — 1-5 다른 형태 죽은 코드 (2026-06-14)

- **`window.X = function` 미참조 13개 제거**(467줄, 9파일): 앱 호출 0인 디버그/테스트/former-entry 헬퍼
  (`debug*`/`test*`/`check*RelationshipData`/`displayTranslatedAnalysis`/`loadAndDisplayTeacherSctResults`/
  `reinitializeFirebase`/`getActiveApiKeySync`). 신규 도구 `tools/remove-dead-window-fns.mjs`(들여쓰기 `};` 매칭 + 주석 가드).
  함수별 check-syntax + 프리뷰 재로드 검증. **주의:** `window.X`는 외부 노출 표면이라 정적 0참조가 "죽음"을 100% 증명하진
  않음(콘솔/북마클릿) — 본 13개는 디버그성·미사용 확신분만 선별 제거.
  - LOW(2)(예 `removeGrade`·`selectMealSchool`·`toggleRankingExpand`)는 `onclick`으로 **살아있어 보존**.
- **`const NAME = arrow|function` 형태 죽은 것: 0개**(스캔).
- **죽은 CSS 정밀 분석**(`tools/scan-dead-css.mjs`): 정의 3378개 중 전체이름 미등장 966개 = 안전후보 34 + **동적조합의심 932**
  (하이픈 토막이 코드에 있어 `cls-${x}`로 생성될 위험 → 보존). 안전후보 중 **간격 유틸 `.mt-*/.mb-*/.p-*` 28규칙**만
  정적·동적 모두 참조 0(어떤 요소에도 미적용)임을 확인해 제거 → 렌더 불변(로그인 스크린샷 동일). 나머지(generic명 `clickable`/
  `critical`/`navbar` 등 ~10, 동적 932)는 시각 검증 부담·조합 위험으로 보존.

## 남은 정리 후보 (다음 단계 — 별도 진행)
- **다른 정의 형태의 죽은 코드:** 본 스캔은 `function NAME` 선언만 봤다. `const X = () => …`, `window.X = function`,
  객체 메서드 형태의 죽은 것은 아직 안 봄. 필요 시 별도 스캔.
- **중복 정의(반복 코드):** `formatDate`(8), `getEmotionIcon`/`getCurrentDate`(6), `formatDateKorean`(5) 등 여러 파일에
  복붙된 유틸 — 합치기는 로드순서·미세차이 위험이 있어 ROADMAP 페이즈 1-4/2에서 신중히(테스트로 고정 후).
- **죽은 CSS 규칙:** 사용 안 되는 CSS 셀렉터 정리(별도).
