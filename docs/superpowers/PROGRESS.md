# 진행 로그 (PROGRESS)

> 새 세션은 이 파일 + plan 문서 + `git log`로 컨텍스트를 복원한다.

## 다음에 할 일
- Task C-5: teacher 상세/리포트 셸 이전

## 완료 기록
- (2026-06-11) Task A1: git 초기화 + 원본 커밋 완료
- 2026-06-11: Task A2: 스모크 체크리스트 작성 완료
- 2026-06-11: Task B1: Vite 도입 (정적 서빙 레벨 검증 완료, 사용자의 브라우저 스모크 테스트 대기)
- 2026-06-11: Task B2: risk-level 로직 추출 + 회귀 테스트 추가 완료 (t-overview.js는 수정안함 - classic <script>(non-module)로 로드되어 import 사용 시 SyntaxError로 36개 스크립트 전체 로드가 깨질 위험이 있어, src/lib/risk-level.js는 동작을 고정하는 회귀 테스트용 사양 모듈로만 추가하고 t-overview.js와의 위임 연결은 보류)
- 2026-06-11: Task B3: 앱 셸 CSS/마운트 스크립트 추가 (기본 OFF, 외관 변화 없음)
- 2026-06-11: Task C-1: login-screen에 app-shell 클래스 보강 완료 (플래그 OFF 시 기존과 동일, ?shell=new로 새 셸 미리보기 가능)
- 2026-06-11: Task C-2: student-dashboard에 app-shell 클래스 보강 완료 (플래그 OFF 시 기존과 동일). 헤더(`<header class="app-shell__student-header">`)만 보강 — app-shell.css §1과 1:1 매칭 확인. 모듈 카드 그리드(`.modules-grid`/`.module-card`)는 02-dashboards-s.css·13-responsive.css에 걸쳐 768px/992px/1024px/480px 다중 `!important` 미디어쿼리가 얽혀 있어, "1px도 다르지 않음"을 보장하기 어려워 이번 단계 범위에서 제외(향후 별도 조사 필요시 진행).
- 2026-06-11: Task C-3: student-profile에 app-shell 클래스 보강 완료 (플래그 OFF 시 기존과 동일). `.profile-container`, `.profile-header`, `.profile-left-section`(+h2), `.profile-student-container`, `.profile-student-detail`, `.profile-character`, `.profile-footer`에 `app-shell__profile-*` 클래스 추가, app-shell.css §5에 1:1 대응 섹션 작성(반응형 768px/480px 포함). `.profile-header`는 02-dashboards-s.css와 06-dashboards-t-advanced.css에 무스코프 동일 specificity 규칙이 둘 다 있어 cascade 충돌이 있었으나, 06이 나중 로드되어 `margin-bottom: 15px`만 최종 승자임을 확인하고 그 값으로 재현. 건너뛴 영역: `.tabs`/`.tab-btn`(프로필 탭 메뉴) — 01/03/04/08/13/14/22/23 8개 파일에 걸쳐 `!important` 및 `.admin-mode .tab-btn` 등 오버라이드가 얽혀 있어 C-2의 module-card 그리드와 동일한 기준으로 이번 단계 범위에서 제외. `.logout-btn`도 다른 화면과 공유되는 범용 클래스라 이번 범위에서 제외.
- 2026-06-11: Task C-4: teacher-dashboard에 app-shell 클래스 보강 완료 (플래그 OFF 시 기존과 동일). `#teacher-dashboard`는 정적 마크업이 없고 `teacher/t-main.js`의 `createDashboardLayout()`이 셸 골격(`<header class="teacher-header">` + 탭 네비 + `#tab-content`)만 만들고, 각 탭 콘텐츠는 `#tab-content`에 동적으로 `innerHTML`로 주입됨. 이미 app-shell.css §3이 `[class*="header"].teacher-header-unified.app-shell__teacher-header` 형태의 범용 selector로 작성돼 있어, `.teacher-header-unified`를 생성하는 모든 탭 렌더 함수의 템플릿 리터럴 class 문자열에 `app-shell__teacher-header` 토큰을 추가(11곳, 7개 파일: `teacher/t-today.js`(오늘 마음 날씨, `renderTodayTab`), `teacher/t-overview.js`(검사결과, `showTestsOverview`), `teacher/t-main.js`(학교/학급 관리 `renderSchoolManagementTab`, 시스템 관리 `renderSettingsTab`, 고민 망원경 관리자/일반 `renderWorryBoardTab` 2곳, 교우관계 `renderRelationshipsTab`), `teacher/t-analysis.js`(감정 분석 트렌드 `createAnalysisHTML`), `teacher/t-counseling.js`(상담 관리 `renderMainUI`), `teacher/t-resource-share.js`(수업 아이디어 공유터 `renderResourceShareMain`), `teacher/t-students-main.js`(학생 관리 `renderStudentsTab`)). 각 변경은 기존 class 문자열 끝에 클래스 토큰 1개만 추가한 한 줄 diff이며 조건문/반환값/함수 시그니처는 무변경. app-shell.css는 이미 §3에서 모든 변형(`.dashboard-header`, `.analysis-header`, `.counseling-header`, `.worry-board-header`, `.resource-share-header`)을 `[class*="header"]`로 커버하므로 추가 CSS 불필요. 건너뛴 영역: `<header class="teacher-header">` (createDashboardLayout이 만드는 최상위 교사 정보/로그아웃 헤더, `.teacher-header-unified`와 다른 별개 클래스이며 §3 범위 밖, 03-dashboards-t-base.css/13-responsive.css에서만 다뤄짐 — 별도 조사 필요), `.teacher-tabs`/`.tab-btn` 탭 네비게이션(여러 화면과 공유되는 범용 클래스, C-3과 동일 기준으로 제외).
