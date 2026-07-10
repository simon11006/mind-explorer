# 학생 홈 게이미피케이션 + 오늘의 할 일 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 학생 홈을 XP/레벨 성장 + 오늘의 할 일(매일 미션/선생님 미션 구분) 중심으로 React에서 재설계하고, 교사가 학급 미션을 제시하는 기능을 추가한다.

**Architecture:** XP는 기존 Firestore 활동 기록에서 순수 함수로 파생 계산(쓰기 없음). 선생님 미션은 신규 `classMissions` 컬렉션 + deps 주입 레포지토리. 학생 홈은 `StudentDashboardShell` 내부를 새 `src/ui/student-home/`로 교체하되 classic 호환 계약(ID/클래스/즉시 렌더) 유지. 상세 근거: `docs/superpowers/specs/2026-07-10-student-home-gamification-design.md`.

**Tech Stack:** React 18 island, Firebase modular SDK(`src/app/firebase.js`), Vitest(+RTL), 코로케이트 CSS(no `!important`).

---

### Task 1: `src/data/student-xp.js` — XP 규칙 + 레벨 곡선 (TDD)

**Files:** Create `src/data/student-xp.js`, Test `tests/data/student-xp.test.js`

- [ ] 테스트 먼저: XP 합산(감정10/검사30/고민15/학습25/배지20), 레벨 경계(0XP=L1, 40XP=L2, 100XP=L3), `progressPercent`, 칭호 밴드, 최대 레벨 30 캡, 빈 입력 안전.
- [ ] `XP_RULES`, `MAX_STUDENT_LEVEL=30`, `xpNeededForLevel(n)=40+(n-1)*20`, `computeStudentXp({emotions,tests,learningProgress,badges})`, `computeLevelInfo(totalXp)`, `LEVEL_BANDS`.
- [ ] `npx.cmd vitest run tests/data/student-xp.test.js` 통과 → 커밋.

### Task 2: `src/data/daily-quests.js` — 할 일 목록 빌더 (TDD)

**Files:** Create `src/data/daily-quests.js`, Test `tests/data/daily-quests.test.js`

- [ ] 테스트: 감정 오늘 기록 done/undone, 학습 퀘스트(학급 레벨 없으면 생략, 통과 시 done), 선생님 미션 done 판정(YMD ≥ startDate, relationship은 YM), dueDate 지난 미션 제외.
- [ ] `buildDailyQuests({emotions, todayYmd, learningProgress, classLevel})`, `buildTeacherMissionItems({missions, tests, emotions, todayYmd})` — `getCollection(testId).getYMD` 재사용.
- [ ] vitest 통과 → 커밋.

### Task 3: `src/data/class-missions-repository.js` (TDD)

**Files:** Create `src/data/class-missions-repository.js`, Test `tests/data/class-missions-repository.test.js`

- [ ] 테스트: fake deps로 `fetchClassMissions`(school== 쿼리 후 grade/class String 비교 필터, dueDate 오름차순), `createClassMission`(addDoc payload 검증), `deleteClassMission`.
- [ ] 구현(기존 repo 패턴: requireFirestore + deps 주입). 컬렉션명 상수 `CLASS_MISSIONS_COLLECTION='classMissions'`.
- [ ] vitest 통과 → 커밋.

### Task 4: 학생 홈 데이터 훅 + UI

**Files:** Create `src/ui/student-home/useStudentHomeData.js`, `src/ui/student-home/StudentHome.jsx`, `src/ui/student-home/LevelUpOverlay.jsx`, `src/ui/student-home/student-home.css`; Modify `src/ui/student-shell/StudentDashboardShell.jsx`; Test `tests/ui/student-home.rtl.test.jsx`

- [ ] 훅: Promise.all로 emotions/tests(+kfd)/learningProgress/badges/classLevel/missions/counseling 병렬 조회(부분 실패 허용), `computeStudentXp`+`computeLevelInfo`+`computeConsecutiveWeekdayStreak`+quest 빌더로 뷰모델 구성.
- [ ] UI: 히어로(인사·날짜·레벨·XP바·스트릭) / 오늘의 할 일(매일·선생님 구분, 시작 버튼=`window.openModule`) / 상담 알림 / 모듈 그리드(즉시 렌더) / 푸터. 호환 계약: `#dashboard-greeting` `#student-info` `#current-date` `#student-profile-btn` `#student-dashboard-logout-btn` `.modules-grid[data-react-rendered]` `.module-card[data-module][data-screen]` `.is-hidden` 유지, `<header>` 직속 사용 금지.
- [ ] 레벨업 오버레이(localStorage lastSeenLevel 비교).
- [ ] RTL 테스트: 호환 ID/클래스 존재, 카드 즉시 렌더(로딩 중에도), 미션 그룹 라벨 렌더.
- [ ] vitest 통과 → 커밋.

### Task 5: 교사 미션 관리 패널

**Files:** Create `src/ui/teacher-today/ClassMissionsPanel.jsx`, `src/ui/teacher-today/useClassMissions.js`, `src/ui/teacher-today/class-missions.css`; Modify `src/ui/teacher-today/TeacherTodayView.jsx`; Test `tests/ui/class-missions-panel.rtl.test.jsx`

- [ ] 훅: fetch/create/remove (AppState.currentUser의 school/grade/class), 낙관적 갱신 대신 재조회(단순).
- [ ] 패널: 활성 미션 목록(검사명/D-day/메시지/삭제), 추가 폼(testCollections 드롭다운, 마감일 date input, 한마디). 학급 정보 없으면 안내문. `TeacherTodayView` 요약 카드 아래 삽입.
- [ ] RTL 테스트: 목록/폼 렌더, 학급 정보 없음 분기.
- [ ] vitest 통과 → 커밋.

### Task 6: 스타일 정리 + 전체 검증 + 라이브 스모크

- [ ] `css/02-dashboards-s.css`의 대시보드(구 레이아웃 전용) 규칙 중 새 홈과 충돌하는 것 정리(참조 0 증명 후 제거, 의심되면 보존). `!important` 새로 추가 0.
- [ ] `node tools/check-syntax.mjs` → `npx.cmd vitest run` → `npm.cmd run build` 전부 통과.
- [ ] dev 서버 라이브 스모크: 학생(한국초/4/1/1/1234) 홈 렌더·퀘스트·XP·모듈 열기·기록 보기/로그아웃, 교사(teacher/1006) 미션 등록→학생 홈 반영→삭제. 콘솔 에러 0.
- [ ] PROGRESS.md 기록 + 최종 커밋.
