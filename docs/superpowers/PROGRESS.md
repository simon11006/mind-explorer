# 진행 로그 (PROGRESS)

> 새 세션은 이 파일 + plan 문서 + `git log`로 컨텍스트를 복원한다.

## 다음에 할 일
- Task C-3: student-profile 셸 이전

## 완료 기록
- (2026-06-11) Task A1: git 초기화 + 원본 커밋 완료
- 2026-06-11: Task A2: 스모크 체크리스트 작성 완료
- 2026-06-11: Task B1: Vite 도입 (정적 서빙 레벨 검증 완료, 사용자의 브라우저 스모크 테스트 대기)
- 2026-06-11: Task B2: risk-level 로직 추출 + 회귀 테스트 추가 완료 (t-overview.js는 수정안함 - classic <script>(non-module)로 로드되어 import 사용 시 SyntaxError로 36개 스크립트 전체 로드가 깨질 위험이 있어, src/lib/risk-level.js는 동작을 고정하는 회귀 테스트용 사양 모듈로만 추가하고 t-overview.js와의 위임 연결은 보류)
- 2026-06-11: Task B3: 앱 셸 CSS/마운트 스크립트 추가 (기본 OFF, 외관 변화 없음)
- 2026-06-11: Task C-1: login-screen에 app-shell 클래스 보강 완료 (플래그 OFF 시 기존과 동일, ?shell=new로 새 셸 미리보기 가능)
- 2026-06-11: Task C-2: student-dashboard에 app-shell 클래스 보강 완료 (플래그 OFF 시 기존과 동일). 헤더(`<header class="app-shell__student-header">`)만 보강 — app-shell.css §1과 1:1 매칭 확인. 모듈 카드 그리드(`.modules-grid`/`.module-card`)는 02-dashboards-s.css·13-responsive.css에 걸쳐 768px/992px/1024px/480px 다중 `!important` 미디어쿼리가 얽혀 있어, "1px도 다르지 않음"을 보장하기 어려워 이번 단계 범위에서 제외(향후 별도 조사 필요시 진행).
