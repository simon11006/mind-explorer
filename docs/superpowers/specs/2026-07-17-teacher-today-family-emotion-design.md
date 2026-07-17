# 교사 대시보드 "오늘 마음 날씨" — 감정 가족 분포 + 학생별 감정기록 카드

날짜: 2026-07-17
요청: "오늘의 감정분포는 감정별로 나타내지 말고 감정 가족으로 분포를 나타내야 할것 같아
그리고 오늘의 AI학급활동 추천 아래쪽에 학생별로 감정기록 카드를 모두 보여주면 좋겠어."

## 1. 배경

`TeacherTodayView.jsx`(오늘 마음 날씨 탭)의 "오늘의 감정 분포" 도넛차트는
`window.drawTodayEmotionChart`(클래식, `src/ui/teacher-today-classic/today-classic.js`)가
Chart.js 캔버스로 그리며, 감정 44~60개 낱개 기준으로 조각이 나뉘어 한 반에서도 조각이
10개 넘게 쪼개지는 문제가 있다. 이 파일은 `-classic` ESM 파일(ROADMAP §3-7, shrink-only)이라
기능 변경 시 classic을 고치는 대신 그 화면을 React로 새로 짜서 교체해야 한다.

## 2. 요구사항

1. 오늘의 감정 분포를 감정 낱개가 아니라 **감정 가족**(joy/calm/sad/anger/worry/neutral,
   6개) 단위로 표시한다.
2. 가족 조각을 클릭하면 그 가족에 속한 학생 목록이 뜬다(기존 "감정별 클릭→학생목록" UX를
   가족 단위로 유지 — 사용자 확인됨).
3. "오늘의 AI 학급활동 추천" 섹션 바로 아래에 새 섹션을 추가해, **오늘 감정을 기록한 학생
   전원**의 카드를 학번순으로 보여준다(사용자 확인: 미기록 학생 제외 — 이미 위쪽 "미참여
   학생" 카드에 나옴).
4. 카드 한 장에는 번호/이름/감정아이콘+감정명/강도막대/이유가 들어간다(사용자 확인).

## 3. 설계

### 3-1. 감정 가족 메타데이터 재사용

- `src/data/emotion-catalog.js`: `emotionCategoryOf(name)`과 동일한 패턴으로
  `emotionFamilyOf(name)`을 추가한다(카탈로그의 `family` 필드 조회, 없으면 `'neutral'`).
- `src/data/emotion-grid.js`: 감정나침반이 이미 쓰는 `FAMILY_ORDER`/`FAMILY_TITLES`/
  `FAMILY_EMOJIS`/`FAMILY_ACCENTS`(현재 모듈 비공개 const)에 `export`를 붙여 재사용한다.
  이로써 교사 대시보드 차트와 감정나침반이 **같은 가족 = 같은 색·이모지**를 쓰게 된다.
  로직 변경 없음(순수 export 추가).

### 3-2. 가족별 그룹핑 (순수 함수)

신규 `src/ui/teacher-today/family-emotion-summary.js`:

```
computeFamilyEmotionGroups(emotionGroups) // emotionGroups: { [emotionName]: record[] }
  → [{ family, title, emoji, color, count, records }]  // FAMILY_ORDER 순, 빈 가족은 생략
```

`stats.emotionGroups`(이미 `computeTeacherTodayStats`가 감정명별로 만들어 둔 것)를
입력으로 받아 `emotionFamilyOf`로 가족별 버킷에 담는다. `records`는 학생카드 렌더에 쓸
원본 배열(감정기록 객체: studentNumber/studentName/emotion/intensity/reason)을 그대로 보존.

### 3-3. 가족별 도넛차트 (Chart.js, 기존 ChartCanvas 재사용)

- 신규 `src/ui/teacher-today/family-emotion-chart-config.js`: 순수 함수
  `buildFamilyEmotionChartConfig(familyGroups, { onSelectFamily })` → Chart.js doughnut
  config. 라벨은 `이모지 제목 (count명)`, 색은 `FAMILY_ACCENTS`, 클릭 시
  `onSelectFamily(family)` 콜백(조각 인덱스→family 매핑). 기존 클래식 차트의 툴팁/범례
  포맷을 가족 단위로 재현하되, `getChartDefaultOptions`(classic 전역)에 의존하지 않고
  필요한 옵션(반응형, 범례, 툴팁)을 이 파일 안에 직접 명시해 테스트 가능한 순수 함수로
  유지한다.
- 신규 `src/ui/teacher-today/TodayFamilyEmotionChart.jsx`: `computeFamilyEmotionGroups` +
  `buildFamilyEmotionChartConfig`로 만든 config를 `<ChartCanvas>`(growth-trend에서 이미
  쓰는 재사용 컴포넌트, `src/ui/growth-trend/ChartCanvas.jsx`)에 넘기고, `selectedFamily`
  state로 `FamilyEmotionModal` 열림/닫힘을 관리한다. 데이터 0건이면 클래식과 동일하게
  "감정 기록 없음" 회색 도넛을 보여준다.
- 신규 `src/ui/teacher-today/FamilyEmotionModal.jsx`: 선택된 가족의 `records`를
  `StudentEmotionRecordCard`로 나열하는 모달. `position: fixed` 오버레이로 뷰포트 중앙에
  고정 — 클래식이 하던 `scrollTop`/`scrollLeft` 수동 계산과 `!important` 인라인 스타일이
  구조적으로 필요 없어진다(뷰포트 기준 고정이라 항상 화면 안에 뜸). Esc 키/배경 클릭으로
  닫기.

### 3-4. 학생별 감정기록 카드 (공용 컴포넌트)

- 신규 `src/ui/teacher-today/StudentEmotionRecordCard.jsx`: `{ studentNumber, studentName,
  emotion, intensity, reason }`를 받아 번호·이름·감정아이콘+감정명·강도막대(1~5)·이유(있을
  때만)를 렌더. 클래식 모달의 `.student-emotion-card` 마크업/클래스명을 그대로 따라가
  기존 CSS(`css/04-dashboards-t-main.css`)를 재사용하고 신규 CSS는 최소화한다.
- `FamilyEmotionModal`과 아래 3-5의 전체보기 그리드 양쪽에서 이 컴포넌트를 재사용한다.

### 3-5. 학생별 감정기록 전체보기 섹션

- `TeacherTodayView.jsx`의 `ai-recommendation-section` 바로 아래에 새 섹션
  "오늘의 감정 기록"을 추가한다. `todayEmotions`(hook이 이미 조회해 둔 오늘자 감정기록
  배열)를 `studentNumber` 오름차순 정렬해 `StudentEmotionRecordCard` 그리드로 렌더.
  0건이면 "오늘 기록된 감정이 없습니다" 안내 카드.
- `TeacherTodayViewManaged`가 `hookData.todayEmotions`를 `TeacherTodayView`의 새 prop
  `todayEmotions`로 전달한다(데이터 조회 로직 변경 없음 — 이미 훅에 있는 값을 prop으로
  흘려보내기만 함).

### 3-6. 클래식 정리(순감소)

`drawTodayEmotionChart`/`showEmotionStudentsList`/`closeEmotionModal`/
`getTotalEmotionCount`는 이 기능이 유일한 호출부(grep 확인: `today-classic.js` 자체
정의부와 `TeacherTodayView.jsx`의 `window.drawTodayEmotionChart?.()` 호출 1곳뿐)이므로,
React 컴포넌트로 교체 후 classic에서 삭제하고 `<canvas id="today-emotion-chart" />`
호출부도 제거한다. `getEmotionColor`는 다른 화면(teacher-analysis, student-dashboard)이
여전히 쓰므로 손대지 않는다.

## 4. 데이터 흐름 (변경 없음)

`useTeacherTodayData`가 이미 `todayEmotions`와 `stats.emotionGroups`를 갖고 있어 신규
Firestore 조회는 없다. 가족 그룹핑·차트 config는 렌더 시점에 순수 함수로 파생한다.

## 5. 테스트

- `emotionFamilyOf`(emotion-catalog.test.js에 케이스 추가), `computeFamilyEmotionGroups`,
  `buildFamilyEmotionChartConfig`(family-emotion-summary.test.js,
  family-emotion-chart-config.test.js 신규) — 순수 함수, canvas 불필요.
- `StudentEmotionRecordCard.rtl.test.jsx`, `TodayFamilyEmotionChart.rtl.test.jsx`
  (window.Chart 스텁으로 클릭→모달 오픈 확인), `FamilyEmotionModal.rtl.test.jsx`.
- `TeacherTodayView.rtl.test.jsx`에 새 섹션 렌더/정렬 케이스 추가(기존 파일 있으면 확장,
  없으면 신규).
- `node tools/check-syntax.mjs` → `npx vitest run` → `npm run build` → 교사 계정 라이브
  확인(가족 도넛 표시, 조각 클릭→모달, 카드 그리드 학번순).

## 6. 범위 제외

- "최근 한달 감정 추이"(`week-emotion-trend`, 별도 클래식 차트) — 이번 요청과 무관, 손대지
  않는다.
- 가족별 색/이모지/제목 문구 자체의 변경 — 감정나침반과 통일 유지가 목표이므로 새로 정의
  하지 않는다.
