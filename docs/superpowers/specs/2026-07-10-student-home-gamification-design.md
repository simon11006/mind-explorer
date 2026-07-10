# 학생 홈 게이미피케이션 + 오늘의 할 일 재설계 (2026-07-10)

사용자 요구: 학생이 로그인 후 매일 활동(감정나침반 등)으로 **경험치(XP)를 쌓아 레벨업**하는 구조,
첫 화면에서 **매일 해야 하는 것**과 **교사가 제시한 것**을 한 화면에서 구분해 보여주기,
학생 눈높이의 **완성도 높은 디자인**.

## 절대 준수 사항

- classic/`-classic` 파일 무수정 (래칫). 모든 신규 코드는 React/ESM.
- 기존 검사·기록·저장 로직 무변경. XP는 **기존 Firestore 기록에서 파생 계산** — 쓰기 경로 추가 없음.
- `!important` 사용 금지(신규 CSS), 기존 학생 대시보드 CSS의 잔여 `!important`도 접촉 범위 내 정리.

## A. XP / 레벨 시스템 — 파생 계산(read-only)

새 순수 모듈 `src/data/student-xp.js` (+ 테스트).

**XP 규칙** (모든 값은 이 모듈 상수로 단일 정의):

| 활동 | XP | 근거 데이터 |
|---|---|---|
| 감정나침반 하루 기록 | +10 | `emotions` (결정적 doc id = 하루 1개) |
| 검사 완료 (sct/htp/pitr/kfd/personality/relationship) | +30 | 각 검사 컬렉션 문서 수 |
| 고민망원경 글 | +15 | `worryPosts` |
| 감정 학습 레벨 통과 | +25 | `emotionLearningProgress` |
| 배지 획득 | +20 | `student_badges.badges[]` |

**레벨 곡선**: 레벨 n→n+1 필요 XP = `40 + (n-1)×20` (L2=40, L3 누적 100, L4 누적 180…), 최대 레벨 30.
매일 감정 기록만 해도 첫 레벨업 4일, 이후 검사·학습 참여가 가속. `computeLevelInfo(totalXp)` →
`{ level, title, icon, xpInLevel, xpForNext, progressPercent, totalXp }`.

**칭호 밴드**: 1–2 마음 새싹 🌱 / 3–4 마음 발견가 🔍 / 5–7 감정 탐험가 🧭 / 8–10 마음 항해사 ⛵ /
11–14 감정 마법사 ✨ / 15–19 마음 지킴이 🛡️ / 20+ 마음 마스터 👑.

**레벨업 축하**: `localStorage['maum:lastSeenLevel:{school_grade_class_number}']` 와 비교해
상승 시 축하 오버레이 1회 표시 후 갱신. (파생 계산이라 서버 레벨업 이벤트가 없음 — 클라이언트 비교로 충분)

파생 방식을 택한 이유: 검사 저장은 전부 classic 코드 소유(수정 금지)라 "저장 시 XP 적립" 훅을 꽂을 수 없다.
파생 계산은 쓰기 0, 과거 기록 소급 반영, 이중 적립 버그 원천 차단.

## B. 오늘의 할 일 (홈 최상단)

새 순수 모듈 `src/data/daily-quests.js` (+ 테스트).

**매일 미션(고정)**:
1. `오늘 마음 기록하기` (감정나침반, +10 XP) — done: `emotions`에 오늘 `date` 문서 존재.
2. `감정 단어 배우기 — 레벨 N` (+25 XP) — 학급 감정 레벨(`classSettings.emotionLevel`) 대비
   `emotionLearningProgress` 통과 레벨이 낮으면 표시, 통과 시 done. (학급 레벨 조회 실패 시 항목 자체 생략)

**선생님 미션**: 신규 `classMissions` 컬렉션(아래 C). done 판정 = 해당 검사 기록의 YMD ≥ `startDate`
(`src/data/collections.js`의 `getYMD` 재사용; relationship은 `month` ≥ startDate의 YM으로 판정).
마감(`dueDate`) 지난 미션은 학생 홈에서 숨김.

**상담 알림**: classic `displayDashboardEmotionStatus()`가 헤더 뒤에 주입하던 오늘 감정/상담 예약 알림을
React가 자체 렌더로 대체. 상담 조회는 `counselingRecords` `school==` + `status=='scheduled'` 쿼리 후
grade/class/number `String()` 비교 메모리 필터 + `date ≥ 오늘`. classic 주입은 새 마크업에서
`#student-dashboard` 직속 `<header>` 요소를 없애는 것으로 무해화(해당 함수는 `querySelector('#student-dashboard header')`
null이면 조용히 return — 확인 완료).

## C. `classMissions` 컬렉션 + 교사 미션 관리

문서: `{ school, grade, class, testId, message, startDate:'YYYY-MM-DD', dueDate:'YYYY-MM-DD', createdAt:ISO }`
(grade/class는 교사 계정 값 그대로 저장, 조회 측이 String 비교로 타입 불일치 흡수 — 기존 관행)

- `src/data/class-missions-repository.js` (+ 테스트): `fetchClassMissions`(school== 쿼리 → 메모리 필터),
  `createClassMission`(addDoc), `deleteClassMission`(deleteDoc). deps 주입 패턴(기존 repo 동일).
- 교사 UI: `src/ui/teacher-today/ClassMissionsPanel.jsx` + `useClassMissions.js` + 코로케이트 CSS.
  '오늘 마음 날씨' 탭(`TeacherTodayView`) 요약 카드 아래 섹션으로 삽입 — 이 탭은 이미 React가 데이터 소유(Phase 10).
  기능: 활성 미션 목록(검사명·기간·메시지), 새 미션(검사 선택 + 마감일 + 한마디), 삭제.
  학급 정보는 `useAppState().currentUser`(교사 doc의 school/grade/class). 관리자처럼 학급 정보가 없으면 안내문.

## D. 학생 홈 화면 (React 재설계)

새 폴더 `src/ui/student-home/`: `StudentHome.jsx`(+하위 컴포넌트), `useStudentHomeData.js`, `student-home.css`.
`StudentDashboardShell.jsx`는 마운트 지점 유지, 내부를 `StudentHome`으로 교체.

**레이아웃(위→아래)**:
1. **히어로**: 인사말+날짜, 아바타, **레벨 링/배지 + 칭호 + XP 진행바**, 연속 기록 🔥 스트릭 칩.
2. **오늘의 할 일**: `매일 미션` 그룹과 `선생님 미션` 그룹을 한 카드 안에서 구분(레이블·색). 각 항목:
   아이콘·제목·XP 태그·완료 체크 or 시작 버튼(해당 모듈 열기). 상담 예정 시 상담 알림 카드.
3. **마음 탐험 활동**: 전체 모듈 카드 그리드(기존 카드 재스타일).
4. **푸터**: 내 기록 보기 / 로그아웃 (기존 버튼 유지·재스타일).

**classic 호환 계약(깨면 안 되는 것, 전부 확인 완료)**:
- 유지 ID: `#dashboard-greeting`, `#student-info`, `#current-date`, `#student-profile-btn`,
  `#student-dashboard-logout-btn` — classic이 텍스트 갱신/클릭 바인딩(전부 null-guard 확인).
  두 버튼은 로딩 상태와 무관하게 **항상 같은 위치에 마운트**(리스너 유실 방지).
- `.modules-grid[data-react-rendered="true"]` + `.module-card[data-module][data-screen]`은 **마운트 즉시 렌더**
  (Firestore 대기 없음) — `applyStudentModuleVisibility()`(학급별 모듈 숨김)와 classic 클릭 바인딩이
  showScreen 시점에 카드를 찾아야 함. `.module-card.is-hidden { display:none }` 규칙 유지.
- `#student-dashboard` 직속 `<header>` 미사용(→ B의 알림 주입 무해화). 인사말 블록은 `<section>` 등으로.
- 학생 테마(`applyUserTheme`의 `--primary` 계열 변수) 를 액센트 색으로 반영해 설정 기능 유효성 유지.

**데이터 훅** `useStudentHomeData(userInfo)`: 기존 저수준 모듈 재사용 —
`fetchStudentEmotionRecords`, `fetchStudentRecordTests`(sct/htp/pitr/personality/relationship/worry),
`fetchLatestKfdTest` 대신 kfd 전체 조회(동일 조건 `queryTestResults('kfd', studentInfo.* ==)`),
`emotionLearningProgress`(레포 직접), `student_badges`(useBadgesData와 동일 쿼리), `fetchClassEmotionLevel`,
`fetchClassMissions`, 상담 예약 조회. `Promise.all` 병렬, 부분 실패는 해당 섹션만 축소(전체 홈은 뜬다).
스트릭은 기존 `computeConsecutiveWeekdayStreak`(`src/data/emotion-history-stats.js`) 재사용.

**디자인 언어**: 최근 감정나침반 플로우(2026-07 커밋들)의 언어를 계승 —
밝은 글래스 화이트 서피스, `#2563eb→#14b8a6` 그라디언트 액센트, 큰 라운드(22–24px), 950 웨이트 타이틀,
`clamp()` 유동 타이포, 부드러운 대형 섀도. 초등 4학년 눈높이: 큰 터치 타깃, 이모지 아이콘, 명확한 완료 피드백.

## E. 테스트/검증

- 신규: `tests/data/student-xp.test.js`, `tests/data/daily-quests.test.js`,
  `tests/data/class-missions-repository.test.js`, `tests/ui/student-home.rtl.test.jsx`(호환 계약 —
  필수 ID/클래스/데이터 속성 존재, 카드 즉시 렌더), 교사 패널 rtl 테스트.
- 기존 영향: `tests/data/module-cards.test.js`는 legacy fallback(`src/ui/module-cards.js`) 대상이라 무관.
  `StudentDashboardShell` 관련 기존 테스트는 새 구조에 맞게 갱신.
- 검증 순서: `node tools/check-syntax.mjs` → `npx vitest run` → `npm run build` → dev 서버 라이브 스모크
  (학생 한국초/4/1/1/1234 → 홈 렌더·미션 표시·XP·모듈 열기, 교사 teacher/1006 → 미션 등록/삭제,
  등록한 미션이 학생 홈에 표시 + 완료 판정).
