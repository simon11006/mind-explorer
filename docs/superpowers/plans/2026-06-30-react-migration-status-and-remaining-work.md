> ⛔ **이 문서는 `2026-07-01-react-redesign-master-plan.md`로 대체됨(2026-07-01).**
> 여기의 innerHTML 실측 표·감사 결과는 역사적 근거로 보존. 활성 계획은 마스터 계획서.

# React 마이그레이션 — 현재 상태 정밀 감사 + 남은 작업 (2026-06-30)

> 이 문서는 `2026-06-19-react-spa-completion-plan.md`(이하 "구 계획서")가 실제 코드 상태를
> 더 이상 정확히 반영하지 못해(특히 Phase 13d/일부 13b) 직접 grep으로 재감사한 결과다.
> **이 문서가 구 계획서보다 최신·정확하다.** 구 계획서는 역사적 기록으로 보존하되,
> Phase 체크박스는 이 문서를 신뢰할 것.

## 0. 왜 재감사했는가

사용자가 "현재까지 진행된 것과 남은 것을 파악하는 계획 파일"을 요청. 구 계획서(2026-06-19,
2026-06-20 정정 포함)는 "~30개 스크립트 태그", "window.MaumData/AppState/MaumRouter 브릿지가
다 남아있다"는 전제로 Phase 13을 설계했는데, ROADMAP.md 최근 갱신(2026-06-24)과 실제 코드를
grep한 결과 그 전제가 더 이상 사실이 아니었다. 잘못된 전제로 "다음에 뭘 하지"를 판단하면
이미 끝난 일을 또 하거나, 진짜 남은 일을 못 보고 지나칠 위험이 있어 먼저 측정했다.

## 1. 실측 결과 (2026-06-30 grep 기준)

| 항목 | 구 계획서의 가정 | 실측 결과 | 결론 |
|---|---|---|---|
| `index.html` 앱 스크립트 태그 수 | "~30개 hand-listed `type=module` 태그" | **1개**(`src/app/main.js`) + 벤더 CDN 5개(Chart.js/d3/xlsx/html2canvas/jspdf) | **Phase 13d 사실상 완료.** `main.js`가 38개 classic 파일을 전부 `import`로 모음(주석으로 로드 순서 근거 명시). |
| `window.MaumData` 호출자(클래식 파일) | "전 화면이 이 브릿지로 데이터 접근" | **0건**(`src/data/index.js` 자기 자신 외 참조 없음, 헤더 주석에 "2024-06-24 제거" 명시) | **이미 제거됨**(ROADMAP §5-10 기록과 일치). |
| `window.AppState` 호출자(클래식 파일, `src/app/` 제외) | "거의 모든 기능 모듈이 직접 참조" | **0건** | feature 모듈은 전부 `import { AppState } from '../app.js'` 직접 사용으로 전환 완료. |
| `window.MaumRouter` 호출자 | "showScreen이 이 브릿지를 거침" | **0건**, `router.js` 파일 자체가 커밋 `ce8ac44`로 삭제됨 | 브릿지가 아예 없다 — 그런데 **진짜 React Router도 없다**(아래 참고). |
| `legacy-globals.js` 잔존 브릿지 | "MaumData/AppState/Router급 대형 브릿지" | `window.X =` 11건뿐: `showTeacherRegister`/`showFindIdModal`/`showFindPasswordModal`/`hideFindModals`/`getActiveApiKey`/`callGeminiAPI`/`showModal`/`hideModal` | 소규모 유틸(로그인 보조 모달, Gemini API 키 해석)만 남음. 대형 데이터/라우팅 브릿지는 이미 없음. |
| `AppStateProvider`/Context | "Phase 8에서 시작만 함" | `src/app/AppStateContext.jsx` 존재 — 단, **`window.AppState`를 읽기만 하는 단방향 미러**(Phase 7 산출물과 동일 패턴). feature 코드가 이 store에 쓰지 않음 | **Phase 13c 미착수가 맞다**(구 계획서 판단 정확). |
| React Router 소유권 | "옵저버 전용 호스트만 있음" | `src/app/app-host.jsx` = `hidden` div에 상태 스냅샷만 렌더(옵저버). 실제 화면 전환은 여전히 `app.js`의 `navigateToScreen()`(주석: "URL hash sync (previously handled by MaumRouter bridge)")이 imperative하게 처리 | **Phase 13a 미착수가 맞다**(구 계획서 판단 정확). |
| `innerHTML` 화면 렌더러 (클래식 19개 핵심 파일 합계) | "emotion/sct/htp/t-overview 등이 여전히 렌더" | **총 545건** (t-main.js 120, t-relationship.js 104, t-students-detail.js 52, htp-module.js 31, worry-module.js 29, t-overview.js 28, relationship-module.js 22, emotion-module.js 23, student-dashboard.js 24, t-analysis.js 19, t-growth-trend.js 16, t-students-main.js 17, app.js 15, t-today.js 13, t-htp.js 9, personality-module.js 8, sct-module.js 7, t-counseling.js 6, t-sct.js 2) | **구 계획서 판단 정확 — 이게 진짜 "남은 일"의 본체.** 검사 *결과 화면*은 React로 옮겨졌지만(SctResultView 등), 그 결과를 만들기까지의 입력/진행/AI호출 화면과 교사 쪽 대부분 탭의 본문은 여전히 문자열 템플릿. |

### 결론 요약

- **Phase 13d(단일 ESM 엔트리)는 이미 끝났다.** 구 계획서를 맹신하면 헛수고할 뻔한 항목.
- **Phase 13b(브릿지 제거)는 절반 이상 끝났다.** `window.MaumData`/`window.AppState`(feature 모듈)/`window.MaumRouter`가 이미 0건. 남은 건 `legacy-globals.js`의 8개 소규모 유틸뿐.
- **Phase 13a(진짜 라우터)·13c(진짜 스토어)는 구 계획서 말대로 미착수.** 둘 다 "관찰자"만 있고 "소유자"가 없다.
- **진짜 남은 일의 9할은 Phase 12 "innerHTML 화면 렌더러 제거"다.** 545건이 19개 파일에 흩어져 있고, 한 파일(t-main.js 120건, t-relationship.js 104건)만으로도 수일짜리 작업이다.

## 2. 현재 가용 자원 (이번 세션 기준)

- **라이브 테스트 계정 확보됨**(PROGRESS.md 2026-06-29 기록): 교사 `teacher`/`1006`(한국초, isAdmin:false), 학생 한국초 4학년 1반 1번/`1234`(권율). 단, 이번 세션 중간에 dev 서버가 재시작되며 `localStorage`가 초기화돼 **현재는 재로그인이 필요**(자격증명 자체는 유효, 그냥 세션 만료).
- `npm run dev` 프리뷰 서버 + `preview_*` 도구로 실브라우저 스모크 가능.
- `node tools/check-syntax.mjs` / `npx vitest run` (현재 172파일/1473테스트 통과) 가 매 슬라이스 검증 게이트.

## 3. 남은 작업 인벤토리 (우선순위 순)

### A. 즉시 가능 (라이브 불필요, 낮은 리스크)
1. **legacy-globals.js 잔여 8개 브릿지 정리**: 각각 호출자가 `index.html`/JSX에서 직접 import 가능한지 확인 후, 가능하면 모듈 직접 import로 교체(Phase 13b 마무리).
2. **구 계획서(`2026-06-19-...md`)의 체크박스 갱신**: 이 문서의 실측 결과로 13b/13d를 `[x]`로, 13a/13c는 `[ ]` 유지하되 사유 갱신.

### B. 라이브 스모크 필요 — 작고 안전한 innerHTML 전환부터 (안전 순서, 파일당 1세션 슬라이스)
구 계획서의 안전 청소 루프(ROADMAP §4)를 그대로 따른다: 후보 확인→그 화면만 React로→
`check-syntax`+`vitest`+라이브 스모크(교사/학생 계정)→커밋. **개수가 적은 파일부터** 진행해
"작은 단위로 검증하며 꾸준히"라는 사용자 선호(메모리 기록)에 맞춘다.

우선순위(`innerHTML` 건수 오름차순, 화면 1개당 별도 커밋):
1. ~~`teacher/t-sct.js` (2건)~~ — **완료(2026-06-30, 커밋 `692cafe`)**. innerHTML 0건.
2. ~~`teacher/t-counseling.js` needsFilter 화면(6건 중 1건)~~ — **완료(2026-06-30, 커밋
   `370f399`)**, 5건 남음(`renderCounselingTab` catch 에러화면, `renderMainUI`의
   `mountTeacherCounselingViewIfAvailable` 실패 시 폴백[`window.mountTeacherCounselingView`가
   항상 존재해 사실상 도달 불가 — 제거 후보지만 이번엔 보존], `requestsTab.innerHTML +=`
   배지 추가, `filterRecords()`의 빈/채워진 상담기록 렌더 2건). **중요 발견**: 이미
   `src/ui/teacher-counseling/{RequestsView,RecordsView,ScheduleView}.jsx`가 존재하고
   `mount.js`에 마운트 함수도 있지만(RTL 테스트도 있음), **현재 classic 코드와 다른 UX를
   구현**하고 있다(RecordsView는 월별 네비게이션 + 5종 필터, classic의 `filterRecords()`는
   주/월/팔로우업 필터만 있고 월 네비게이션이 없음). 이대로 연결하면 "동작 절대 안 바뀜"
   규칙을 어기게 되므로, 다음 작업자는 (a) 기존 컴포넌트를 현재 classic 동작에 맞게
   다시 설계하거나 (b) t-sct.js처럼 classic 동작을 정확히 베끼는 새 컴포넌트를 만들어야
   한다 — "기존 컴포넌트 연결만 하면 됨"이 아니므로 시간을 더 배정할 것.
3. `sct-module.js` (7건) — **조사 완료, 전환 보류**. 7건 분해: 일회성 alert/validation 모달
   2건(라우트가 아니라 임시 다이얼로그라 Phase 12 대상 아님), `#sct-result`/`#sct-reflection-section`
   안에 classic JS가 **React가 이미 렌더한 트리에 직접 `appendChild`/`innerHTML`로 끼워넣는**
   버튼 영역 4건 + 성찰일기 표시 1건. 이건 "문자열을 JSX로 옮기기"가 아니라
   `SctResultView`의 prop 계약 자체를 다시 설계해야 하는 작업(예: "상황별 액션 버튼"을
   prop으로 받게 하기) — t-counseling.js의 RequestsView/RecordsView와 같은 종류의
   "재설계 필요" 항목. **count(7) 그대로 가져가지 말 것 — 전부 같은 종류의 더 큰 작업.**
   다음 후보로 더 가치 있던 `personality-module.js`를 먼저 처리.
4. ~~`personality-module.js` (8건)~~ — **완료(2026-06-30, 같은 세션)**. 6건 남음(그 중 1건은
   `renderPersonalityResultScreen`의 `typeof` 폴백, 1건은 `.main-content`/`document.body`
   폴백 분기 — 둘 다 의도적 보존, 4건은 버튼 텍스트만 바꾸는 1줄짜리 토글이라 "화면 렌더"가
   아님). 학생용 로딩/에러 화면(`showPersonalityResult`)을 이미 존재하던
   `renderPersonalityResultScreen()`/`mountPersonalityResultView` 경로로 통일(이미 완료
   상태 렌더링에 쓰이던 바로 그 함수). 교사용 보고서 화면(`displayTeacherReport`, ~280줄,
   AI 자유 텍스트가 raw HTML로 섞여 있어 JSX 재작성 시 escape 동작이 바뀔 위험)은 새
   범용 컴포넌트 `src/ui/teacher-report-html/TeacherReportHtmlView.jsx`
   (`dangerouslySetInnerHTML` 패스스루, WorryGeneratedView와 동일 패턴)로 `#tab-content`
   공유 루트에 마운트 — **이 컴포넌트는 재사용 가능**, HTP/교우관계 등 비슷한 "AI 자유 텍스트
   위주 교사 보고서"에도 그대로 쓸 수 있다.
4. `personality-module.js` (8건) — 학생용 성격검사 진행 화면.
5. `teacher/t-htp.js` (9건) — 교사용 HTP 결과 리포트.
6. ~~`teacher/t-today.js` 에러 화면(13건 중 1건)~~ — **완료(2026-06-30)**. 나머지 2건은
   `mountTeacherTodayViewIfAvailable` 실패 시 폴백(needsFilter 버전 + ~290줄 "React 미사용
   환경을 위한 클래식 HTML 폴백 경로"라고 직접 주석에 적힌 코드) — `window.mountTeacherTodayView`가
   항상 존재해 사실상 도달 불가능하지만, t-counseling.js와 동일하게 "그래도 코드 경로 자체는
   존재" 사유로 보존(과감히 지울지는 다음 세션 판단 필요). 나머지 10건은 모달/날짜선택기/
   AI채팅요약 등 — 미조사.
7. `app.js` (15건) — 로그인/공통 모달 등. 코어 파일이라 신중.
8. ~~`teacher/t-growth-trend.js` 학교정보 없음 안내화면(16건 중 1건)~~ — **완료(2026-06-30)**.
   나머지 15건: 1건은 t-counseling.js/t-today.js와 동일한 도달불가 폴백(보존), **12건은
   `#gt-sub-content`(학교전체/학년별/연구통계/학기비교/마음지표 5개 서브탭) — 실제로 도달
   가능하지만 `gtRenderSchoolWide`만 506줄에 Chart.js 캔버스가 섞인 대형 화면**. 다른
   고위험 항목(emotion-history의 Chart.js 브릿지)과 같은 등급 — **별도 세션에서 차트
   렌더링 라이브 검증 시간을 충분히 확보하고 진행할 것**. `gtApplyScope`/`gtSwitchSubTab`/
   `gtOnSchoolChange`(classic 버전, DOM class 직접 토글)는 React 경로의 인라인 콜백
   (`onApplyScope`/`onSwitchSubTab` 등)으로 대체된 듯하나 미검증 — 죽은 코드 후보로
   다음 세션이 grep 재확인.
9. `teacher/t-students-main.js` (17건)
10. `teacher/t-analysis.js` (19건)
11. `relationship-module.js` (22건) — 학생용 교우관계 검사 진행 화면.
12. `emotion-module.js` (23건) — 감정나침반 진행 화면(Phase 9 stretch goal과 동일 영역).
13. `student-dashboard.js` (24건)
14. `worry-module.js` (29건)
15. `teacher/t-overview.js` (28건)
16. `htp-module.js` (31건) — 학생용 HTP 진행 화면(그림 그리기 캔버스 포함, 고위험).
17. `teacher/t-students-detail.js` (52건) — 구 계획서가 이미 "별도/대형" 표시한 항목.
18. `teacher/t-relationship.js` (104건) — 오늘 세션에서 이미 4개 버그를 고친 파일. 매우 큼.
19. `teacher/t-main.js` (120건) — 탭 셸/CRUD/캐스케이드 삭제 등 가장 위험하고 큼. 마지막.

> 각 항목은 "그 파일의 innerHTML을 0으로 만든다"가 아니라 **"그 화면이 실제로 React가 렌더하게
> 만든다"**가 목표다. AI 텍스트 포매팅처럼 React 컴포넌트에 문자열로 전달되는
> `dangerouslySetInnerHTML` 패턴은 이미 허용된 기존 패턴(WorryGeneratedView 등)이므로 무리하게
> 없앨 필요 없음 — **"화면을 누가 소유하는가"**가 기준이지 "innerHTML 문자열 0개"가 기준이 아니다.

### C. 구조적 대작업 (13a/13c) — 별도 세션 권장
- **13a 진짜 라우터**: `navigateToScreen`/`showScreen`을 실제 라우터(React Router 또는 자체 구현)로
  교체. 모든 화면 전환 호출부(앱 전역)에 영향 → 고위험. B 항목들이 먼저 끝나 화면 소유권이
  React로 넘어와야 라우터 전환의 의미가 커진다.
- **13c 진짜 스토어**: `AppStateContext`를 단방향 미러에서 실제 쓰기 가능한 스토어로 전환.
  feature 모듈의 `AppState.currentUser = ...` 같은 직접 쓰기를 액션으로 교체. 마찬가지로
  B가 진행될수록 전환 대상이 줄어든다.

## 3b. 추가 발견: "에러 화면 raw innerHTML" 보일러플레이트 일괄 정리 완료(2026-06-30)

`class="error-container"`로 grep하면 교사 탭 8개 파일에서 **거의 동일한 catch-블록
에러 화면 패턴**이 복붙돼 있었다(아마 초기 개발 시 한 파일을 복사해서 시작한 흔적).
이 패턴은 전부 안전하게 `window.mountTeacherReportHtmlView`로 전환 완료:
`t-analysis.js`·`t-students-main.js`·`t-today.js`·`t-htp.js`·`t-counseling.js`·
`t-main.js`(5곳: loadTab 공통 + teacher-management + school-management + settings +
worry-board)·`t-resource-share.js`·`t-overview.js`. **총 13곳**, 전부 라이브로
정상화면↔에러화면↔정상화면 복귀 확인, 콘솔 에러 0건.

**발견했지만 손대지 않은 것**: `t-main.js`의 `renderSchoolCards()` 함수가 호출자
0건(grep 확인)으로 완전히 죽어있음(`renderSchoolManagementTab()`가 같은 일을
다른 방식으로 직접 함). **삭제 시도가 권한 거부됨** — t-main.js가 "고위험" 파일로
이미 분류돼 있어, grep 1회 증거만으로는 부족하고 더 철저한 동적 디스패치 확인
(`onclick="renderSchoolCards"` 문자열, `window['renderSchoolCards']` 등)이 필요하다는
판단. 다음 세션이 ROADMAP §4 "안전 청소 루프"를 제대로 밟아서 처리할 것.

**전체 innerHTML 카운트 변화** (재측정, 2026-06-30 세션 10 종료 시점 → 2026-07-01 세션 11 종료 시점):

| 파일 | 처음 | 세션10 | 세션11 | 비고 |
|---|---|---|---|---|
| t-sct.js | 2 | **0** | **0** | ✅ 완전 전환 |
| t-counseling.js | 6 | 4 | 4 | needsFilter+에러 전환. 나머지 4건: 서브탭 서브뷰(이미 React 소유였음, 재설계 불필요) |
| sct-module.js | 7 | 7 | 7 | 버튼 슬롯 패턴 해결(commit fa1d074). 나머지: 도달불가 폴백·모달·서브엘리먼트 |
| personality-module.js | 8 | 6 | 6 | 로딩/에러/교사보고서 전환. 나머지: 버튼토글(1줄) |
| t-htp.js | 9 | 6 | 6 | 로딩/에러/교사보고서 전환 |
| t-today.js | 13 | 12 | 12 | 에러화면 전환. 나머지: 도달불가 폴백(~376줄, 안전밸브) |
| app.js | 15 | 15 | 15 | **전부 모달/셀렉트 서브엘리먼트 — #tab-content 루트 쓰기 없음** ✅ |
| t-growth-trend.js | 16 | 15 | 15 | 안내화면 전환. 나머지: #gt-sub-content 서브탭 ✅ |
| t-students-main.js | 17 | 16 | 16 | 에러화면 전환. 나머지: 도달불가 폴백(안전밸브) |
| t-analysis.js | 19 | 18 | 18 | 에러화면 전환. 나머지: #key-metrics/#profile-content 등 서브엘리먼트 ✅ |
| relationship-module.js | 22 | 22 | 22 | **전부 서브엘리먼트 — #tab-content 루트 쓰기 없음** ✅ |
| emotion-module.js | 23 | 23 | 23 | **전부 서브엘리먼트 — #tab-content 루트 쓰기 없음** ✅ |
| student-dashboard.js | 24 | 24 | 24 | **전부 서브엘리먼트 — #tab-content 루트 쓰기 없음** ✅ |
| t-overview.js | 28 | 27 | **25** | 에러+로딩+종합보고서 전환(commit 587dd3a). 나머지: 서브엘리먼트 ✅ |
| worry-module.js | 29 | 29 | 29 | **전부 서브엘리먼트 — #tab-content 루트 쓰기 없음** ✅ |
| htp-module.js | 31 | 31 | 31 | **전부 서브엘리먼트 — #tab-content 루트 쓰기 없음** ✅ |
| t-students-detail.js | 52 | 52 | **~1** | 540줄 학생 상세 메인화면 전환(commit 1ec7f1a). 나머지: 서브엘리먼트 ✅ |
| t-relationship.js | 104 | 104 | **~102** | 로딩+종합보고서 전환(commit 3f7e6d0). 나머지: 서브엘리먼트 ✅ |
| t-main.js | 120 | 114 | **~110** | 에러+탭폴백 전환 완료(commit 9a06335). 나머지: CRUD 모달/서브엘리먼트 ✅ |
| **추가** t-resource-share.js | (미집계) | 42 | 42 | **전부 #resource-content 서브엘리먼트 + 도달불가 폴백** ✅ |
| t-report-manager.js | - | - | **2** | SCT/HTP 재분석 로딩(commit 14b5cd6). #tab-content 루트 쓰기 0 ✅ |

---

## ★ 세션 11 결론 (2026-07-01): Phase 12 "화면 소유권" 완료 ★

**모든 교사 탭의 `#tab-content` 루트 수준 화면 렌더가 React를 통과한다.**
(직접 마운트 컴포넌트 또는 `window.mountTeacherReportHtmlView` 범용 패스스루)

남은 innerHTML은 전부 두 범주 중 하나:
1. **도달불가 죽은 폴백** (React 마운트 실패 시 안전밸브 — 보존 정책)
2. **React 선언 슬롯 안의 서브엘리먼트 갱신** (허용 패턴)

`invalidateSharedRoot` 생 호출: 0건 (정의 파일·주석만 잔존).
검증: check-syntax OK(178), vitest 1487/1487(174), build OK.

**다음 단계:**
- Phase 13a(React Router): `navigateToScreen`→React Router — 고위험, 별도 세션
- Phase 13c(AppState 스토어): `AppStateContext` 단방향→쓰기가능 스토어 — 고위험, 별도 세션
- git push: 24개 검증 커밋(세션 10-11), 자동 분류기가 차단 중 → 사용자 명시 허가 필요

## 4. 이번 세션 실행 방침

1. B 목록을 **위에서부터** 순서대로 진행한다(가장 작고 안전한 것부터).
2. 각 항목: 코드 읽기 → 최소 침습 React 전환(기존 계산/저장 로직 재사용, 렌더만 이전) →
   `node tools/check-syntax.mjs` → `npx vitest run` → 라이브 스모크(`teacher`/`1006`,
   필요시 학생 계정 재로그인) → 작은 커밋 → `docs/superpowers/PROGRESS.md` 기록.
3. 사용자가 "묻지 말고 끝까지" 지시했으므로, 각 슬라이스 완료 후 다음 슬라이스로 즉시 진행한다.
   **단, 운영 데이터 파괴 위험이 있는 동작(삭제 버튼 등 네이티브 confirm 동반)은 기존 세션
   관례대로 클릭하지 않고 "동일 경로 검증으로 대체"한다.**
4. 컨텍스트/세션이 끝날 때까지 B 목록을 계속 내려가며, 끝나는 시점의 정확한 위치를
   PROGRESS.md에 남겨 다음 세션이 이어받을 수 있게 한다.
5. **현실적 기대치**: 545건 전체 전환은 한 세션에 끝나지 않는다(구 계획서도 "Phase 7+는 진짜
   작업의 대부분"이라 명시). 목표는 "최대한 많이, 안전하게, 검증된 채로" 진행이지 "오늘 전부
   끝낸다"가 아니다 — 이는 ROADMAP §3의 "동작 불변·작은 커밋" 절대 규칙과도 일치한다.
