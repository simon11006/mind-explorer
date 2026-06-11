# 진행 로그 (PROGRESS)

> 새 세션은 이 파일 + plan 문서 + `git log`로 컨텍스트를 복원한다.

## 다음에 할 일
- Task C-2: student-dashboard 셸 이전

## 완료 기록
- (2026-06-11) Task A1: git 초기화 + 원본 커밋 완료
- 2026-06-11: Task A2: 스모크 체크리스트 작성 완료
- 2026-06-11: Task B1: Vite 도입 (정적 서빙 레벨 검증 완료, 사용자의 브라우저 스모크 테스트 대기)
- 2026-06-11: Task B2: risk-level 로직 추출 + 회귀 테스트 추가 완료 (t-overview.js는 수정안함 - classic <script>(non-module)로 로드되어 import 사용 시 SyntaxError로 36개 스크립트 전체 로드가 깨질 위험이 있어, src/lib/risk-level.js는 동작을 고정하는 회귀 테스트용 사양 모듈로만 추가하고 t-overview.js와의 위임 연결은 보류)
- 2026-06-11: Task B3: 앱 셸 CSS/마운트 스크립트 추가 (기본 OFF, 외관 변화 없음)
- 2026-06-11: Task C-1: login-screen에 app-shell 클래스 보강 완료 (플래그 OFF 시 기존과 동일, ?shell=new로 새 셸 미리보기 가능)
