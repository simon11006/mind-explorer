# 마음탐험대 — 작업 로드맵 (START HERE)

> 이 파일 하나로 **아무 맥락이 없는 새 세션(다른 Claude 계정/PC 포함)** 도 작업을 이어갈 수 있도록 만든 자체완결 안내서다.
> 모든 맥락은 이 저장소(git) 안에 있다. 로컬 자동메모리에 의존하지 않는다.

---

## 0. 새 세션이 시작하는 법 (순서대로)

1. **이 파일(`ROADMAP.md`)을 끝까지 읽는다.**
2. `docs/superpowers/PROGRESS.md` 읽기 → 마지막으로 끝낸 일 / 다음 할 일.
3. `git log --oneline -15` → 최근 커밋 상태 확인.
4. 베이스라인이 멀쩡한지 검증:
   ```bash
   npm install        # 최초 1회 (node_modules 없을 때)
   npx vitest run     # 단위 테스트 전부 통과해야 함
   npm run build      # 에러 없이 빌드돼야 함
   ```
5. 아래 **§5 단계별 체크리스트**에서 첫 미완료 항목부터 진행.

> **다른 계정/다른 PC에서 이어가려면:** 이 저장소를 원격(예: GitHub 비공개 repo)에 push 해두거나 폴더째 복사해야 한다. 현재 원격 미설정(로컬 전용). 모든 진행 맥락은 이 repo 파일에 있으므로, repo만 있으면 어떤 Claude 로그인이든 §0대로 복원된다.

---

## 1. 이 앱이 뭔가

- **마음탐험대** — 초등학교 심리검사/상담 웹앱. 학생이 검사를 하고, 교사/관리자가 결과를 보고 상담·리포트에 쓴다.
- **스택:** Vanilla JS(약 11만 줄, 빌드 도구 없이 자라옴) + **Firebase Firestore**(백엔드, SDK가 전부 `window.*` 전역) + Netlify 배포. 최근 **Vite + Vitest** 추가됨.
- **검사 6종(현재):** 감정나침반(emotion), 생각탐험수첩(SCT), 마음그림여행(HTP), 고민망원경(worry), 성격돋보기(personality), 교우관계지도(relationship). 각 검사는 자기 Firestore 컬렉션을 쓰며 모양이 제각각이다.
- **로드되는 방식:** `index.html`이 36개 클래식 `<script defer>` 로 모든 JS를 순서대로 로드(= ES `import` 불가). CSS도 `index.html`의 `<link>` 로 순서 로드.

## 2. 우리가 결국 하려는 것 (큰 그림 = 왜 정리하는가)

추가하려는 기능들:
- **심리검사 2~3종 추가** — 빗속의 그림 검사(PITR), 가족 동적화 검사(KFD) 등. → **HTP(그림검사)와 같은 계열**이라 HTP 모듈을 재사용 패턴화하면 좋다.
- **교사 리포트 강화.**
- **학기초/학기말 변화 비교(보고서용)** — 학급 전체 / 학생 개인의 변화를 **"얼마나 변했는지" 통계 데이터(기술통계: 평균·증감·비율·위험도 분포 이동)** 로 제시. 교사 대시보드/관리자에 넣는다.

문제: 지금 코드는 "검사"가 추상화돼 있지 않아 **검사 1개 추가 = 대시보드 카드 + 검사 모듈 + 교사 집계(overview·growth-trend·리포트·학생상세) 전부에 전용 코드를 또 박는 일**이라 무섭다. 그래서 **먼저 코드를 안전하게 정리**해 확장 가능하게 만든 뒤 기능을 올린다.

## 3. ⛔ 절대 규칙 (모든 세션·모든 단계 적용)

1. **동작(기능)은 절대 바뀌지 않는다.** 마크업/스타일/구조만 바꾸고 로직은 기존 함수를 그대로 호출. 점수·위험도 계산, Firestore 저장 데이터, i18n 키, 검사 흐름 불변.
2. **운영 중인 앱이다(Firebase + 실제 학교 사용).** 모든 변경은 **작은 커밋·되돌리기 가능**. 의심되면 `git revert`.
3. **리팩터링 커밋과 신규 기능 커밋을 섞지 않는다.**
4. 사용자는 "매번 묻기"보다 **작은 단위로 검증하며 꾸준히 진행**하는 걸 선호한다. 단, 무엇을 바꿀지 한 줄로 알리고, 되돌릴 수 있게 커밋을 쪼갠다.
5. **`?shell=new` 앱셸/레이아웃 이전 작업은 일시 정지 상태**다(플래그 OFF). 이 정리 작업과 무관하니 건드리지 않는다. (배경: [layout 설계](docs/superpowers/specs/2026-06-11-layout-modularization-design.md))
6. **⛔ 클래식 래칫(2026-07-05 사용자 지시, 같은 날 완주): 클래식 파일에 코드 추가 절대 금지.** 기능 추가/수정은 React/ESM에서만. 레거시 총줄수는 기준선 87,817줄에서 같은 날(2026-07-05) **206줄까지 완주**됐다 — `teacher/`·`shared/` 폴더는 완전히 삭제됐고, `app.js`도 `src/app/app-classic.js`로 이전됨. 남은 유일한 클래식 파일은 영구 예외 `relationship-report.js`(206줄, `file://` 프로토콜 호환 문제로 의도적 유지 — 아래 §3-예외 참고)뿐이다. 이 규칙은 여전히 유효하다: 새 클래식 파일을 만들지 말고, `relationship-report.js`에도 코드를 추가하지 않는다. 상세 이력은 [대폭수정 준비 계획서 §7](docs/superpowers/plans/2026-07-03-major-overhaul-readiness-plan.md) 참조.
7. **⛔ `-classic` ESM 파일은 축소 전용(shrink-only)이다(2026-07-08 명문화).** `src/ui/*-classic/*.js`·`src/app/app-classic.js`·`src/app/legacy-utils-classic.js`는 옛 클래식 코드가 ESM으로 "이사만" 한 레거시다 — ESM이라는 이유로 래칫의 예외가 아니다. 허용되는 변경은 세 가지뿐: ① 코드 삭제(참조 0 증명 후), ② React로 이전하면서 해당 부분 제거, ③ 기존 동작을 보존하는 최소한의 버그 수정. **이 파일들이 소유한 화면의 기능·디자인을 바꿀 때는 `-classic` 파일을 고치지 말고, 그 부분을 React 컴포넌트로 새로 작성해 교체(리모델링)한다** — 교체가 끝나면 `-classic` 쪽 코드는 삭제한다. 신규 검사 모듈이 이 방식의 본보기다(예: `docs/superpowers/plans/2026-07-08-kfd-module.md`).

## 4. 현재 전략 — "청소 먼저(cleanup-first)"

- **지금 단계:** 죽은/미사용/중복 코드를 **가장 안전한 것부터 하나씩** 제거. (새 구조를 짓는 게 아니라, 실제로 코드를 줄이고 단순화.)
- **나중 단계(연기):** 데이터 접근 계층 통일 → 검사 레지스트리 → 신규 검사·통계 비교화면. 이건 청소가 충분히 진행되고 *실제 필요해질 때* 착수.
  - 상세 설계: [test-extensibility 설계](docs/superpowers/specs/2026-06-11-test-extensibility-and-cleanup-design.md)
  - 연기된 첫 아키텍처 계획: [data-access foundation plan (DEFERRED)](docs/superpowers/plans/2026-06-11-test-data-access-foundation.md)

### 안전 청소 루프 (제거 후보 1개마다 반드시 이대로)

1. **죽었음을 증명:** 후보(파일/함수/블록)의 모든 참조를 grep으로 확인. 문자열 호출까지 본다 — 예: 함수명 그대로, `onclick="이름("`, `window['이름']`, 템플릿 리터럴 안, 동적 경로. **참조 0이어야 제거.** 조금이라도 의심되면 **건너뛴다(남겨둔다).**
2. **⚠️ 주석 블록(`/* ... */`) 안에 있는 함수는 절대 자동 제거하지 말 것.** (2026-06-11 사고: 자동 제거 도구가
   주석 안 `function`까지 잘라 `/* */` 균형을 깨뜨려 htp/t-relationship/student-dashboard가 문법 깨짐 →
   로그인 화면에 Vite 파싱 에러. 3파일 baseline 복원으로 수습.) 제거 전 그 함수가 주석 안인지 확인.
3. **제거**(작게, 한 항목씩).
4. **검증(순서 중요):**
   - `node tools/check-syntax.mjs` ← **반드시.** 브라우저와 동일한 sloppy 문법 검사.
     **`npm run build`만으로는 부족하다 — Vite는 클래식 `<script src>`(비모듈) JS를 파싱하지 않아 문법오류를 못 잡는다.**
   - `npx vitest run` + (가능하면) dev 서버에서 실제 로드 확인(프리뷰 콘솔 0)/스모크.
5. **커밋**(작게). PROGRESS.md에 한 줄 기록.
6. 이상하면 즉시 `git revert`.

> 주의: 이 앱은 전역 함수·동적 디스패치(innerHTML의 onclick, `window[...]`)가 많아 "안 쓰는 것처럼 보이는" 코드가 실제로 쓰일 수 있다. **증명 없이는 지우지 않는다.**

## 5. 단계별 체크리스트 (여기서 이어서 진행)

> 각 항목은 위 "안전 청소 루프"를 따른다. 끝내면 `[x]`로 체크하고 PROGRESS.md에 기록.

### 페이즈 1 — 단순·안전한 청소 (지금)
- [x] **1-1. 죽은 CSS 파일 제거** — `css/99-student-name-override.css`. (완료 2026-06-11, commit `2d8613f`. 번들 크기 불변=영향 0.)
- [x] **1-2. 고아 파일 추가 발굴** — 완료. 런타임 JS 14개·CSS 30개 전부 `index.html`에 연결됨 확인 → 99번 외 추가 고아 **없음**.
- [x] **1-3. 죽은 함수 제거** — 완료 2026-06-11. **참조 0인 `function` 선언 107개**를 4라운드(연쇄 고정점)에 걸쳐 제거.
  파일별 커밋, 매 커밋 build+vitest 통과. 상세·재현법: [cleanup-dead-functions.md](docs/superpowers/cleanup-dead-functions.md).
- [~] **1-4. 중복(반복 코드) 정리** — *안전한 절반 완료(2026-06-11)*.
  - [x] **같은 파일 내 top-level 중복 선언 제거(23개).** 클래식 스크립트에서 같은 이름 top-level `function`이
    여러 개면 호이스팅상 *마지막만 유효*, 앞의 것은 불가달성→안전 제거. 도구 `tools/remove-earlier-dups.mjs`로
    indent 0인 것만(중첩함수는 스킵) 처리, 연쇄 죽은함수 3개 추가 제거. build+vitest 통과.
  - [~] **교차 파일 중복 → 공용 파일 통합(진행 중):** 검증된 안전 패턴 = `shared/legacy-utils.js`(**맨 처음 로드**되는
    클래식 스크립트)에 "승자(마지막 로드본) 본문"을 두고 각 파일 사본 제거. 맨 처음 로드라 로드시점 ReferenceError 위험 0,
    동작은 승자=현재값이라 불변. **확정된 절차(함수 1개씩):**
    1. `git ls-files '*.js'|…|xargs grep -nE "^function NAME\b"` 로 **모두 top-level인지** 확인(중첩 indent>0 있으면 스킵=수동).
    2. index.html `<script>` 순서로 **가장 늦게 로드되는 파일=승자**. 그 본문을 `shared/legacy-utils.js`에 추가(출처 주석).
    3. 각 파일에서 `node tools/remove-dead-fns.mjs <file> NAME` 로 사본 제거.
    4. `npm run build`+`npx vitest run`+프리뷰 콘솔0+`formatDate` 식 eval로 동작 확인 → 커밋.
    - [x] `formatDate` (8개 통합, commit 후속). 프리뷰 검증: 문자열/Date/빈값/무효/Firestore Timestamp 모두 정상, 콘솔 에러 0.
    - [x] 남은 **순수 유틸 14개 통합 완료**(2026-06-14 확인): `getCurrentDate`·`getEmotionIcon`·`formatDateKorean`·
      `getEmotionColor`·`getEmotionCategory`·`getStudentEmoji`·`getCurrentDateTime`·`getTodayDate`·`getCurrentTime`·
      `formatTestDate`·`getAvatarIcon`·`getTimeOptions`·`generateDataHash`·`formatAIAnalysisText` — 전부 `shared/legacy-utils.js`에
      단일 정의로 존재(grep 검증, 교차파일 중복 0). **순수 유틸 통합 트랙 종료.**
    - [ ] **별도 취급(위험/비순수/중첩)**: `showLoading`/`hideLoading`/`showLoadingSpinner`/`hideLoadingSpinner`(DOM),
      `setupTabEvents`/`applyUserTheme`/`setupRelationshipEventListeners`/`updateNavigationButtons`/`showNotification`/
      `loadTeacherWorryBoard`/`renderChatMessages`/`editComment`/`saveCommentEdit`/`cancelCommentEdit`/
      `updateSelected*Display`/`goBackToStudentList`/`showNoDataMessage` (상태/DOM 부수효과), `getLink*`/`resetToAllStudents`(중첩).
    - **각 묶음 후 사용자 라이브 스모크 권장**(날짜 표시되는 화면: 교사 대시보드/학생상세/리포트).
- [~] **1-3 재정리(복원 3파일) 완료(2026-06-14):** 재스캔 23후보 중 **실코드 죽은 함수 5개 제거**
  (student-dashboard `refreshStudentInfo`; htp-module `validateAnswers`·`validateDrawings`·`checkHtpReflectionChanges`·`handleViewingHistory`),
  나머지 18개는 전부 `/* */` 주석블록 거주라 보존(정책). 함수별 check-syntax+프리뷰 검증. → **함수 선언형 실코드 죽은코드 소진.**
  상세: `docs/superpowers/cleanup-dead-functions.md` 5라운드.
- [ ] **1-4 위험/비순수 잔여(보존 판단):** 교차중복은 `showLoadingSpinner`/`hideLoadingSpinner`만 남았는데
  relationship-module(`#loading`/`.hidden`)과 t-relationship(`#loading-spinner`/`style.display`)이 **서로 다른 DOM 구현** →
  합치면 한 화면 깨짐(동작 불변 위반). 가드로 안전한 no-op이라 **의도적 보존**.
- [x] **1-5 다른 형태 죽은 코드(2026-06-14):** `const=arrow/function` 죽은 것 0개. **미참조 `window.X` 13개 제거**(467줄, 디버그/테스트성).
  죽은 CSS는 `tools/scan-dead-css.mjs`로 정밀 분석 → **간격 유틸 28규칙(참조 0·미적용)만 제거**, 동적조합의심 932는 보존.
  상세: `docs/superpowers/cleanup-dead-functions.md` 6라운드. **→ 청소 트랙 안전 제거 가능분 소진.**

### 페이즈 2~4 — 아키텍처/기능
- [~] **2. 데이터 접근 통일 — 착수(2026-06-12, 토대 완료):**
  - [x] `src/data/dates.js`(firestoreToYM/YMD) + `src/data/repository.js`(mapSnapshot) — 특성화 테스트 13개 통과.
  - [x] `window.MaumData` 브리지(`src/data/index.js`, type=module, index.html 마지막 줄) — 클래식 스크립트가 공유.
  - [x] 첫 소비처 위임: `gtGetMonthFromDate`, `gtFetchEmotions`/`gtFetchStudents`(gtMapSnapshot) — 모두 폴백 보존.
  - [x] 남은 `gtFetch*`(SCT/HTP/성격/교우/고민) 이전 완료(2026-06-12) — `gtMapSnapshot`+`gtToYMD` 사용, 폴백 보존.
    ⚠️ 발견된 기존 특이동작(보존됨): SCT/HTP 날짜필터는 **Timestamp만 실제 필터**하고 범위 밖 문자열 날짜도 포함시킨다
    (코드 주석에 기록). 비교 기능 만들 때 이 의미를 알고 다뤄야 함.
  - [x] 컬렉션별 어댑터 완료(2026-06-12): `src/data/collections.js` — 6개 검사의 컬렉션명/학교필드/날짜필드 차이를
    `{ id, collection, getSchool, getYMD, getYM }`로 선언(특성화 테스트 10개, 총 23개 통과). 브리지로 노출됨.
    **새 검사 추가 = 이 배열에 항목 1개 추가**가 목표 상태.
- [~] **3. 검사 레지스트리 — 착수(2026-06-12):**
  - [x] 레지스트리에 ui 메타데이터(icon/i18nKey/screenId) 추가, **배열 순서=대시보드 카드 순서**.
    `tests/data/registry-ui.test.js`가 index.html 실제 마크업과의 일치를 **테스트로 강제**(마크업 무변경 도입).
    브라우저 DOM 교차검증 완료. (relationship의 i18nKey='friendship' 비일관성도 그대로 기록)
  - [x] 첫 소비처 전환 완료(2026-06-12): **학생 대시보드 카드가 레지스트리 순회로 생성됨**
    (`src/ui/module-cards.js`, 브리지에서 마운트). 정적 마크업과의 동등성은 `tests/data/module-cards.test.js`가
    정규화 비교로 강제. 실패 시 정적 카드 폴백. 라이브 DOM 검증(6카드·순서·아이콘·i18n·텍스트) 완료.
    → **이제 새 검사 추가 = 레지스트리 항목 1개로 대시보드 카드 자동 생성.**
  - [x] 교사 집계 전환 완료(2026-06-12): `gtLoadAllData`가 레지스트리를 순회(기존 gtFetch*를 id 매핑으로 디스패치,
    state 배정도 id→키 매핑). fetcher 없는 레지스트리 항목은 경고 후 제외(안전). **페이즈 3 완료.**
    → 새 검사 집계 포함 = `gtFetchersByTestId`/`gtStateKeyByTestId`에 항목 추가(+해당 fetcher).
- [~] **4. 신규 검사 + 통계 비교화면 — 착수(2026-06-12):**
  - [x] **비교 통계 코어** `src/data/compare.js` (16개 테스트, 총 45개 통과, 브리지 노출·라이브 검증):
    개인 T1/T2 평균·delta·방향(threshold 옵션), 학급 카운트/비율/평균변화, 위험도 분포 이동(예: 관심필요 2→0).
    데이터 부족은 null로 정직 표기. 점수 척도는 위험도 1~10(높을수록 건강).
  - [x] 점수 필드 명세 확정 → `docs/superpowers/score-fields.md` (감정 intensity 수치 / 성격 scores /
    SCT·HTP는 분석만 저장→정성). 성격 날짜=timestamp 발견, 어댑터 보정.
  - [x] **비교 화면 UI 1차 완성(2026-06-13)**: 성장추이 탭에 "학기 비교" 하위 탭 추가
    (`src/ui/semester-compare.js` + `css/29-semester-compare.css`). T1=기간 첫 달, T2=마지막 달.
    감정 강도: 학급 평균 변화 + 개선/유지/하락/비교불가(명·비율) + 학생별 표. SCT/HTP/성격은 기간별 실시 건수.
    테스트 8개(총 54), 프리뷰 샘플데이터 렌더+스크린샷 검증. **교사 로그인 후 실데이터 확인 권장.**
  - [x] 비교 화면 후속 완료(2026-06-14): **비교할 두 달 직접 선택(드롭다운)** + 성격 Big5 변화량 표(방향 판정 없이 ±) +
    PITR/KFD 정성 before/after(AI 관심도 완화/유지/심화). 다중 월 범위 자동분할 코어도 보존(resolveWindows). 총 119테스트, 라이브 검증.
  - [x] 신규 검사 PITR·KFD 추가 완료(2026-06-13): 공용 팩토리 `src/tests/drawing-test.js` +
    설정만으로 두 검사 추가(`pitr.js`/`kfd.js`). 학생 카드·교사 집계·학기비교 자동 포함. 75테스트, 라이브 검증.
    **PITR/KFD 완성(2026-06-13):** 학생검사(번호질문) + AI가 그림 판독해 추가질문 3~5 + 제출시 AI 종합해석 +
    교사 학생상세 결과뷰(그림·문답·해석). 공용 팩토리(`drawing-test.js`)+AI모듈(`ai-questions.js`/`ai-analysis.js`).
    100테스트, 가짜 Gemini로 end-to-end 검증. **남음: 비교화면 후속 + 실 로그인 라이브 검증 + 임상 프롬프트 검토.**

### 페이즈 5~7 — React SPA 마이그레이션 (2026-06-21 현재 상태)

> 상세 진행 로그: `PROGRESS.md` / 핸드오프 가이드: `docs/superpowers/HANDOFF.md`
> 🆕 **활성 기준 문서(2026-07-03~): `docs/superpowers/plans/2026-07-03-major-overhaul-readiness-plan.md`.**
> 사용자의 최종 목표가 "디자인과 기능을 추후에 **대폭 수정** 가능한 상태"로 재확인되면서
> 이전 마스터 계획서(2026-07-01, "리디자인 종료" 선언)를 대체. 실측 진단: 토큰 커버리지 ~7%
> (목표① 한방 테마교체 불가) + 동작이 ~92,000줄 클래식 스크립트에 동결(목표② 기능수정 불가)
> → 새 페이즈 T(전역 CSS 토큰화)/E(감정나침반 React 이전)/P(화면별 동작 이전)/C(CSS 격리).
> 아래 5-1~5-10과 구 계획서들은 역사적 기록. **다음 할 일은 새 계획서 §6을 볼 것.**

> ⚠️ **2026-06-24 정정**: 아래 [x] 항목들은 모두 사실이지만 "Phase 1~3·6·7·13d(부트스트랩/리포지토리/스크립트
> 통합) + 화면 일부의 결과-표시 React island + 브리지 제거"만 가리킨다. **완료 계획서가 정의하는
> "완전한 React 앱"의 핵심인 Phase 9(학생 화면 실제 로직)·10(교사 화면 실제 로직)·11(검사 모듈 본체)·
> 12(레거시 파일 제거)·13a(진짜 라우터)·13c(진짜 상태 스토어)·13e(컴포넌트 테스트)는 거의 전부 미착수다.**
> 실측(2026-06-24): vanilla `*.js` 총 112,417줄 vs `*.jsx` 7,178줄(전체의 약 6%). `sct-module.js`(3,862줄)·
> `htp-module.js`(7,991줄)·`emotion-module.js`(5,046줄) 등은 여전히 `innerHTML`/`getElementById`/
> `addEventListener`로 DOM을 직접 다루는 classic 코드다. **"리액트 앱으로 완전히 전환됐다"고 보면 안 된다.**
> 다음 세션은 위 완료 계획서의 "Phase 9 → 10 → 11 → 12 → 13" 순서를 그대로 따른다(이미 그렇게 짜여 있음).
> 운영 중인 학교 앱이라 계획서 자체가 "각 Phase는 교사 로그인 + 학생 플로우 라이브 스모크 없이는 완료
> 처리하지 말 것"을 강제 게이트로 두고 있다 — 이 규칙을 건너뛰지 않는다.
>
> **2026-06-26 갱신**: Phase 10 첫 두 항목 완료 —
> "교사 오늘 탭"은 `useTeacherTodayData` 훅으로(커밋 `98c12ea`/`25c5eca`),
> "교사 고민망원경 탭"은 `useTeacherWorryBoardData` 훅으로(커밋 `6076812`) 실제
> React 데이터소유권 전환 완료(교사 로그인 라이브 스모크는 아직 별도 — 다음 세션에서 확인).
> 나머지 Phase 9/10/11/12/13a/13c/13e는 여전히 대부분 미착수. 2026-06-25/26에 진행한 것은
> "화면 전환"이 아니라 **사전 정리**: 5개 검사 모듈 + emotion-module.js + 9개 교사 파일에서
> 순수 계산/뷰모델 로직을 `src/data/*.js` 26개 모듈로 추출+테스트(512→893개 테스트). 이건
> 13b가 요구하는 "테스트된 리포지토리를 훅으로 감싸기" 전 단계 — 화면을 React로 옮길 때
> 다시 추출+테스트하지 않아도 되게 미리 해둔 것. 상세: `docs/superpowers/PROGRESS.md`,
> 완료계획서 Phase 9/10 섹션.

- [x] **5-1. React 컴포넌트 저장소 계층(Phase 3 burndown)** — 전체 완료. `src/data/*-repository.js` 11개. 모든 Firestore READ가 prefer-repo 패턴. 커밋 `d1709db`~`ff0e6ec` 등.
- [x] **5-2. 교사 탭 React 셸 12개** — 전체 완료(2026-06-21).
  - TeacherTodayView, TeacherStudentsView, TeacherTestsView, TeacherCounselingView
  - TeacherResourceShareView, GrowthTrend, TeacherSettingsView, TeacherAnalysisView
  - TeacherRelationshipsView, TeacherSchoolMgmtView, TeacherWorryBoardView, TeacherManagementView
- [x] **5-3. 콜백 prop 패턴(Phase 10)** — 전체 완료. 모든 교사 컴포넌트의 인라인 `window.*` 호출 → named prop. 실제 로컬 함수 참조 전달. 커밋 `6fe6ba6` 등.
- [x] **5-4. 학교 카드 React 전환** — `TeacherSchoolMgmtView`의 `#schools-grid` innerHTML → `SchoolCard` 컴포넌트. 데이터 props 전달. 커밋 `fea00f8`.
- [x] **5-5. 학생 셸들** — LoginScreen, StudentDashboardShell, StudentProfileShell, EmotionFlowShell, 검사 모듈 셸 6종.
- [x] **5-6. URL hash sync(Phase 13a-v1)** — `src/app/router.js`. 커밋 `e8e2e74`.
- [x] **5-7. 교사 관리 탭 내부 React 전환** — `TeacherManagementView`에 헤더/통계/표/모달 3개 JSX 추가. `t-teacher-management.js`의 `createTeacherManagementHTML()` 제거. 커밋 `95d7f8d`.
- [x] **5-8. Phase 11: 검사 모듈 React 전환** — SCT→HTP→성격→교우→고민 순. 각각 독립 작업. **전체 완료(2026-06-24)**.
  - [x] **SCT 결과화면 완료(2026-06-23)** — `SctResultView.jsx`. 점수/상태 계산은 classic 유지,
    렌더만 React. 실 학생 계정으로 검사 2회 완주 + 라이브 검증. 전환 중 실제 운영 버그 2건
    발견·수정(#sct-result React 루트를 직접 innerHTML로 비우던 곳 2곳). 커밋 `652031b`.
  - [x] **성격돋보기 결과화면 1차 완료(2026-06-23)** — `PersonalityResultView.jsx`. Big Five 계산/AI/저장/회고 자동저장은
    classic 유지, `#personality-result` 최종 결과 렌더만 React island로 전환. 완료 직후/저장 결과 보기/재분석 갱신
    경로 모두 마운트 우선, 로딩·에러 직접 렌더 전 unmount 가드 추가.
  - [x] **HTP 결과화면 1차 완료(2026-06-24)** — `HtpResultView.jsx`. 그림 데이터/AI/저장/재분석/회고 자동저장은
    classic 유지, `#htp-result` 최종 결과 렌더만 React island로 전환. 무효 검사 직접 렌더 전 unmount 가드 추가.
  - [x] **교우관계지도 결과화면 1차 완료(2026-06-24)** — `RelationshipResultView.jsx`. 관계 분석/저장/재분석/친구추천/i18n
    후처리는 classic 유지, `#relationship-result` 최종 결과 렌더만 React island로 전환.
  - [x] **고민망원경 완료(2026-06-24)** — `WorryGeneratedView.jsx`(`dangerouslySetInnerHTML`로 classic 생성 HTML 전달). 게시판 상태/저장/반응/댓글은 classic 유지. 커밋 `0164b4d`.
- [x] **5-9. Phase 9: 학생 프로필 탭 콘텐츠** — `student-dashboard.js`의 emotion-history/test-history/badges 탭 React 전환.
  - [x] badges(배지) 탭 — `BadgesCollection.jsx`. 커밋 `fe4ca0e`.
  - [x] test-history(검사기록) 탭 — 정적 골격(`TestHistorySkeleton.jsx`) + 4개 카드 섹션(`TestHistorySectionView.jsx`). Firestore 조회/날짜포맷/버튼 콜백은 classic 유지. 커밋 `3f322b2`, `8bb0e4d`.
  - [x] emotion-history(감정기록) 탭 — `EmotionHistoryView.jsx`로 loading/empty/error/ready 셸 전환. 빈 달 데이터 시 차트 캔버스를 React가 placeholder로 렌더하고 `renderEmotionChart()` 건너뜀. Chart.js 그리기/달력/통계/AI/일기는 classic 유지. 커밋 `aeedfce`.
- [x] **5-10. Phase 13 브릿지 제거** — `window.MaumRouter` 완전 제거(커밋 `335c801`). `window.AppState` 모든 모듈 파일에서 제거 — `export const AppState` 직접 import로 교체(lang/, teacher/, emotion-module, sct, htp, relationship, worry, student-dashboard, personality 전체). `src/app/` ESM 파일은 window.AppState 유지(bridge 역할). `window.MaumData` 데이터 계층 브리지도 완전 제거(2026-06-24) — 모든 클래식 스크립트 13개 파일이 `src/data/*-repository.js` 등을 직접 `import`하도록 전환 후 `src/data/index.js`의 브리지 객체 자체를 삭제. 상세: PROGRESS.md.

**⚠️ 지금 기능 추가/디자인 수정도 언제든지 가능. 위 마이그레이션과 병행 진행 OK.**

## 6. 자주 쓰는 명령

```bash
npm install            # 의존성 (최초 1회)
npm run dev            # 개발 서버 (http://localhost:5173)
npx vitest run         # 단위 테스트
node tools/check-syntax.mjs   # ★문법 검사(브라우저 sloppy 동등). 코드 제거/수정 후 필수
npm run build          # 프로덕션 빌드 검증(주의: 클래식 <script> 비모듈 JS는 파싱 안 함!)
git log --oneline -15  # 최근 커밋
```

## 7. 참고 문서 지도

- `docs/superpowers/PROGRESS.md` — **세션 간 진행 로그(매번 갱신).**
- `docs/superpowers/plans/2026-06-19-react-spa-completion-plan.md` — **React SPA "완전 전환"의 진짜 기준
  문서.** Phase 1~13 정의, 각 Phase의 실제 완료 조건(라이브 스모크 게이트 포함), 2026-06-20 자체 정정
  ("체크박스를 낙관적으로 읽지 말 것") 포함. §5 체크리스트보다 이 문서의 Phase 번호를 신뢰할 것.
- `docs/superpowers/plans/2026-06-18-react-migration-plan.md` — 화면별 전환 추천 순서(10단계, 위 계획서보다 이전 버전).
- `docs/superpowers/plans/2026-06-19-react-migration-finalization.md` — 감정나침반 셸 작업 노트, 위 완료
  계획서를 "forward plan"으로 지정.
- `docs/superpowers/SMOKE-CHECKLIST.md` — 기능 보존 수동 검증 목록.
- `docs/superpowers/specs/2026-06-11-test-extensibility-and-cleanup-design.md` — 정리+확장 설계(통계 비교 요구 포함).
- `docs/superpowers/plans/2026-06-11-test-data-access-foundation.md` — 데이터 계층 계획(⏸️ 연기).
- `docs/superpowers/specs/2026-06-11-layout-modularization-design.md` + 같은 폴더 plan — 레이아웃/앱셸 작업(⏸️ 정지).
- `docs/superpowers/HEADER-AUDIT.md` — 헤더 CSS cascade 감사 메모.
# Latest React SPA Progress (2026-06-24)

- Phase 9 emotion-history: top-level loading/empty/error/ready section shell moved to `EmotionHistoryView`.
  Chart/calendar/stats/AI/diary data work remains classic, but the chart-empty path no longer mutates the React-owned
  chart wrapper because React renders the placeholder before `renderEmotionChart()` is called.
- Phase 11 test modules: SCT, HTP, personality, relationship result screens completed as React islands.
- Phase 11 worry board: write screen (`#worry-write`) and detail screen (`#worry-view`) completed as React islands via `WorryGeneratedView`.
- Phase 9 test-history: static shell (`TestHistorySkeleton`) plus generated SCT/HTP/personality/relationship card sections completed as React islands via `TestHistorySectionView`; Firestore queries and result button callbacks remain classic.
- Remaining high-risk SPA work: Phase 9 emotion-history full React ownership, then Phase 13 bridge removal.

# Latest Progress (2026-06-25~26)

- **Phase 9 학생 배지·내기록 탭 React 데이터소유권 이전 (2026-06-26):**
  `useBadgesData` + `BadgesCollectionManaged`, `useStudentRecordsData` + `StudentRecordsManaged`
  훅+래퍼 쌍 추가. `loadBadgesCollection()`·`loadStudentRecordOverview()`는 `{ userInfo }` 전달
  후 즉시 반환 — Firestore 조회 로직 전부 React로 이전. 검증: check-syntax/vitest/build OK.
  남은 Phase 9: emotion-history 완전 소유권(Chart.js 브릿지 복잡), settings 탭(React 컴포넌트 미존재).
- **Phase 10 first real data-ownership conversion**: 교사 "오늘 마음 날씨" 탭이
  `useTeacherTodayData` 훅으로 데이터 페치+계산을 React가 직접 소유(셸만 아니라 진짜 Phase 10).
  나머지 교사 탭(학생목록/검사/상담/자료공유/성장추이/설정)은 아직 셸만 React.
- **Phase 9/10 사전 정리(prep)**: personality/relationship/worry/htp/sct-module.js,
  emotion-module.js, teacher/t-growth-trend·t-analysis·t-relationship·t-overview·
  t-students-detail·t-htp·t-counseling·t-resource-share·t-teacher-management.js에서 순수
  계산/뷰모델 로직을 `src/data/*.js` 모듈 26개로 추출(테스트 381개 추가, 512→893). Firestore
  호출/DOM 렌더는 그대로 classic에 남김 — Phase 9/10의 "screen을 React가 소유"로는 아직 안 침,
  다음 단계 훅(`useXxxData`) 전환 시 재사용할 수 있게 미리 테스트해둔 것.
- Phase 10 학생목록 탭(`t-students-main.js`)은 검토 후 **보류**: `getBatchStudentEmotions`/
  `getBatchStudentTests`가 검사 컬렉션 4종을 필드 구조가 제각각인 다중 폴백 전략으로 조회해서,
  교사 로그인으로 라이브 검증 못 하는 세션에서 옮기는 위험이 큼. 교사 계정 있는 세션에서
  `useTeacherTodayData` 패턴 그대로 진행 권장.
- 상세: `docs/superpowers/PROGRESS.md` 2026-06-25/26 항목들, 완료계획서
  `docs/superpowers/plans/2026-06-19-react-spa-completion-plan.md`의 Phase 9/10 체크박스.
