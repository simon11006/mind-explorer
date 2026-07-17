# 교사 대시보드 "오늘 마음 날씨" — 감정 가족 분포 + 학생별 감정기록 카드 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** "오늘 마음 날씨" 탭의 감정 분포 차트를 감정 낱개가 아니라 감정 가족(joy/calm/sad/anger/worry/neutral) 단위로 바꾸고, "오늘의 AI 학급활동 추천" 아래에 오늘 감정을 기록한 학생 전원의 카드를 추가한다.

**Architecture:** 감정 가족 메타데이터는 감정나침반이 이미 쓰는 `emotion-grid.js`를 재사용(export 추가)한다. 가족별 그룹핑과 Chart.js doughnut 설정은 순수 함수로 분리해 canvas 없이 단위 테스트한다. 화면은 `src/ui/teacher-today-classic/today-classic.js`(shrink-only `-classic` ESM 파일)가 소유하던 `drawTodayEmotionChart`/`showEmotionStudentsList` 기능을 React 컴포넌트로 새로 짜서 완전히 대체하고, 대체가 끝나면 classic 쪽 죽은 코드를 삭제한다(클래식 파일은 순감소).

**Tech Stack:** React 18, Chart.js(기존 `ChartCanvas` 컴포넌트 재사용), Vitest + @testing-library/react.

**참고 스펙:** `docs/superpowers/specs/2026-07-17-teacher-today-family-emotion-design.md`

---

## 사전 확인 사항 (계획 작성 시 이미 grep으로 검증됨)

- `drawTodayEmotionChart`/`showEmotionStudentsList`/`closeEmotionModal`/`handleOutsideClick`/`getTotalEmotionCount`는 `today-classic.js` 자체 정의부와 `TeacherTodayView.jsx`의 `window.drawTodayEmotionChart?.()` 호출 1곳(TeacherTodayViewManaged 내부)을 빼면 다른 참조가 없다.
- `getEmotionColor`는 다른 화면(teacher-analysis, student-dashboard)이 여전히 쓰므로 건드리지 않는다.
- `.student-emotion-card`, `.student-basic-info`, `.student-number`, `.student-name`, `.emotion-intensity`, `.intensity-label`, `.intensity-value`, `.intensity-bar`, `.intensity-fill`, `.student-reason`, `.emotion-modal-header`, `.emotion-modal-stats`, `.emotion-count`, `.modal-close-btn`, `.emotion-modal-body`, `.students-grid`, `.empty-ai-chat-message`는 `css/04-dashboards-t-main.css`에 이미 정의되어 있고 `!important` 없이 그대로 재사용 가능하다.
- `.chart-container`는 `height: 300px; position: relative;`(같은 파일)이고, `ChartCanvas`(`src/ui/growth-trend/ChartCanvas.jsx`)는 canvas를 `.chart-canvas-wrapper` div로 감싸는데 이 div 자체는 높이가 없어 `.growth-trend-chart-card .chart-canvas-wrapper`에서만 `height`를 지정해 뒀다(`css/28-growth-trend.css:236`). 우리 컨텍스트(`.chart-container`)에는 이 규칙이 안 걸리므로 동일한 규칙을 새로 추가해야 한다.

---

### Task 1: `emotionFamilyOf` 추가 (감정 이름 → 가족)

**Files:**
- Modify: `src/data/emotion-catalog.js`
- Test: `tests/data/emotion-catalog.test.js`

- [ ] **Step 1: 실패하는 테스트 작성**

`tests/data/emotion-catalog.test.js` 맨 위 import에 `emotionFamilyOf`를 추가:

```js
import {
  EMOTION_CATALOG,
  MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
  emotionsAtLevel,
  getDefaultLevel,
  emotionCategoryOf,
  emotionNamesByCategory,
  emotionFamilyOf,
} from '../../src/data/emotion-catalog.js';
```

파일 끝에 새 `describe` 블록 추가:

```js
describe('emotionFamilyOf', () => {
  it('알려진 감정의 가족을 반환한다', () => {
    expect(emotionFamilyOf('슬퍼')).toBe('sad');
    expect(emotionFamilyOf('행복해')).toBe('joy');
    expect(emotionFamilyOf('걱정돼')).toBe('worry');
  });

  it('카탈로그에 없는 감정은 neutral로 안전 폴백한다', () => {
    expect(emotionFamilyOf('없는감정')).toBe('neutral');
  });
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npx vitest run tests/data/emotion-catalog.test.js`
Expected: FAIL — `emotionFamilyOf is not a function` (또는 undefined export)

- [ ] **Step 3: 최소 구현 추가**

`src/data/emotion-catalog.js` 파일 맨 끝(144번째 줄, `emotionNamesByCategory` 함수 뒤)에 추가:

```js

const _familyByName = new Map(EMOTION_CATALOG.map((e) => [e.name, e.family]));

// 감정 이름 → family(joy/calm/sad/anger/worry/neutral). 카탈로그에 없으면 neutral.
export function emotionFamilyOf(name) {
  return _familyByName.get(name) || 'neutral';
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/data/emotion-catalog.test.js`
Expected: PASS

- [ ] **Step 5: 커밋**

```bash
git add src/data/emotion-catalog.js tests/data/emotion-catalog.test.js
git commit -m "feat: add emotionFamilyOf for emotion-name to family lookup"
```

---

### Task 2: `emotion-grid.js` 가족 메타데이터 export

**Files:**
- Modify: `src/data/emotion-grid.js:4,5,13,31`

- [ ] **Step 1: 4개 const 선언에 export 추가**

`src/data/emotion-grid.js`에서 다음 4곳을 각각 수정(로직 변경 없음, `export` 키워드만 추가):

```js
const FAMILY_ORDER = ['joy', 'calm', 'sad', 'anger', 'worry', 'neutral'];
```
→
```js
export const FAMILY_ORDER = ['joy', 'calm', 'sad', 'anger', 'worry', 'neutral'];
```

```js
const FAMILY_LABELS = {
```
그대로 유지(export 불필요, 이번 기능에서 안 씀).

```js
const FAMILY_TITLES = {
```
→
```js
export const FAMILY_TITLES = {
```

```js
const FAMILY_TINTS = {
```
그대로 유지(export 불필요).

```js
const FAMILY_ACCENTS = {
```
→
```js
export const FAMILY_ACCENTS = {
```

그리고 `FAMILY_EMOJIS`도:
```js
const FAMILY_EMOJIS = {
```
→
```js
export const FAMILY_EMOJIS = {
```

- [ ] **Step 2: 기존 테스트가 여전히 통과하는지 확인**

Run: `npx vitest run tests/data/emotion-grid.test.js`
Expected: PASS (동작 변경 없음 — export 추가는 Task 3에서 실제로 소비되며 검증된다)

- [ ] **Step 3: 커밋**

```bash
git add src/data/emotion-grid.js
git commit -m "refactor: export family metadata constants from emotion-grid"
```

---

### Task 3: `computeFamilyEmotionGroups` (순수 함수)

**Files:**
- Create: `src/ui/teacher-today/family-emotion-summary.js`
- Test: `tests/ui/family-emotion-summary.test.js`

- [ ] **Step 1: 실패하는 테스트 작성**

`tests/ui/family-emotion-summary.test.js` 신규 생성:

```js
import { describe, it, expect } from 'vitest';
import { computeFamilyEmotionGroups } from '../../src/ui/teacher-today/family-emotion-summary.js';

describe('computeFamilyEmotionGroups', () => {
  it('감정명별 emotionGroups를 가족별로 묶고 FAMILY_ORDER 순으로 정렬한다', () => {
    const emotionGroups = {
      '슬퍼': [{ studentNumber: 1, studentName: '가', emotion: '슬퍼', intensity: 3 }],
      '행복해': [{ studentNumber: 2, studentName: '나', emotion: '행복해', intensity: 4 }],
    };
    const groups = computeFamilyEmotionGroups(emotionGroups);
    expect(groups.map((g) => g.family)).toEqual(['joy', 'sad']);
    expect(groups[0].count).toBe(1);
    expect(groups[0].records[0].studentName).toBe('나');
  });

  it('같은 가족의 여러 감정을 하나의 버킷으로 합친다', () => {
    const emotionGroups = {
      '슬퍼': [{ studentNumber: 1, studentName: '가', emotion: '슬퍼', intensity: 3 }],
      '외로워': [{ studentNumber: 2, studentName: '나', emotion: '외로워', intensity: 5 }],
    };
    const groups = computeFamilyEmotionGroups(emotionGroups);
    expect(groups).toHaveLength(1);
    expect(groups[0].family).toBe('sad');
    expect(groups[0].count).toBe(2);
  });

  it('빈 가족은 결과에서 생략한다', () => {
    expect(computeFamilyEmotionGroups({})).toEqual([]);
  });

  it('emotion-grid의 가족 제목/이모지/색 메타데이터를 그대로 담는다', () => {
    const groups = computeFamilyEmotionGroups({
      '행복해': [{ studentNumber: 1, studentName: '가', emotion: '행복해', intensity: 5 }],
    });
    expect(groups[0].title).toBe('기쁘고 신나는 마음');
    expect(groups[0].emoji).toBe('😊');
    expect(groups[0].color).toBe('#F59E0B');
  });

  it('emotionGroups가 없으면 빈 배열을 반환한다', () => {
    expect(computeFamilyEmotionGroups(undefined)).toEqual([]);
  });
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npx vitest run tests/ui/family-emotion-summary.test.js`
Expected: FAIL — 모듈을 찾을 수 없음(`Cannot find module`)

- [ ] **Step 3: 구현**

`src/ui/teacher-today/family-emotion-summary.js` 신규 생성:

```js
import { emotionFamilyOf } from '../../data/emotion-catalog.js';
import { FAMILY_ORDER, FAMILY_TITLES, FAMILY_EMOJIS, FAMILY_ACCENTS } from '../../data/emotion-grid.js';

// stats.emotionGroups({[emotionName]: record[]})를 감정 가족별로 묶는다.
// FAMILY_ORDER 순, 빈 가족은 생략. 알 수 없는 family는 neutral로 안전 배치
// (emotionFamilyOf 자체가 이미 neutral 폴백을 하므로 여기서는 그 결과를 그대로 믿는다).
export function computeFamilyEmotionGroups(emotionGroups) {
  const buckets = { joy: [], calm: [], sad: [], anger: [], worry: [], neutral: [] };
  for (const emotionName of Object.keys(emotionGroups || {})) {
    const family = emotionFamilyOf(emotionName);
    const target = buckets[family] ? family : 'neutral';
    buckets[target].push(...emotionGroups[emotionName]);
  }

  const out = [];
  for (const family of FAMILY_ORDER) {
    if (buckets[family].length === 0) continue;
    out.push({
      family,
      title: FAMILY_TITLES[family],
      emoji: FAMILY_EMOJIS[family],
      color: FAMILY_ACCENTS[family],
      count: buckets[family].length,
      records: buckets[family],
    });
  }
  return out;
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/ui/family-emotion-summary.test.js`
Expected: PASS (5개 테스트)

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-today/family-emotion-summary.js tests/ui/family-emotion-summary.test.js
git commit -m "feat: add computeFamilyEmotionGroups for today's family-level emotion distribution"
```

---

### Task 4: `buildFamilyEmotionChartConfig` (Chart.js doughnut 설정, 순수 함수)

**Files:**
- Create: `src/ui/teacher-today/family-emotion-chart-config.js`
- Test: `tests/ui/family-emotion-chart-config.test.js`

- [ ] **Step 1: 실패하는 테스트 작성**

`tests/ui/family-emotion-chart-config.test.js` 신규 생성:

```js
import { describe, it, expect, vi } from 'vitest';
import { buildFamilyEmotionChartConfig } from '../../src/ui/teacher-today/family-emotion-chart-config.js';

const GROUPS = [
  { family: 'joy', title: '기쁘고 신나는 마음', emoji: '😊', color: '#F59E0B', count: 2, records: [] },
  { family: 'sad', title: '슬프고 외로운 마음', emoji: '😢', color: '#3B82F6', count: 1, records: [] },
];

describe('buildFamilyEmotionChartConfig', () => {
  it('가족마다 조각 하나씩인 도넛차트를 만든다', () => {
    const config = buildFamilyEmotionChartConfig(GROUPS, { onSelectFamily: () => {} });
    expect(config.type).toBe('doughnut');
    expect(config.data.datasets[0].data).toEqual([2, 1]);
    expect(config.data.datasets[0].backgroundColor).toEqual(['#F59E0B', '#3B82F6']);
    expect(config.data.labels[0]).toContain('기쁘고 신나는 마음');
  });

  it('조각 클릭 시 해당 가족 키로 onSelectFamily를 호출한다', () => {
    const onSelectFamily = vi.fn();
    const config = buildFamilyEmotionChartConfig(GROUPS, { onSelectFamily });
    config.options.onClick({}, [{ index: 1 }]);
    expect(onSelectFamily).toHaveBeenCalledWith('sad');
  });

  it('클릭한 조각이 없으면 아무것도 하지 않는다', () => {
    const onSelectFamily = vi.fn();
    const config = buildFamilyEmotionChartConfig(GROUPS, { onSelectFamily });
    config.options.onClick({}, []);
    expect(onSelectFamily).not.toHaveBeenCalled();
  });

  it('가족이 없으면 "감정 기록 없음" 플레이스홀더 도넛을 반환한다', () => {
    const config = buildFamilyEmotionChartConfig([], {});
    expect(config.data.labels).toEqual(['감정 기록 없음']);
    expect(config.options.plugins.legend.display).toBe(false);
  });

  it('툴팁 라벨에 가족명·인원·퍼센트가 들어간다', () => {
    const config = buildFamilyEmotionChartConfig(GROUPS, {});
    const label = config.options.plugins.tooltip.callbacks.label({ dataIndex: 0, parsed: 2 });
    expect(label).toBe('😊 기쁘고 신나는 마음: 2명 (67%)');
  });
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npx vitest run tests/ui/family-emotion-chart-config.test.js`
Expected: FAIL — 모듈을 찾을 수 없음

- [ ] **Step 3: 구현**

`src/ui/teacher-today/family-emotion-chart-config.js` 신규 생성:

```js
const EMPTY_CONFIG = {
  type: 'doughnut',
  data: {
    labels: ['감정 기록 없음'],
    datasets: [{ data: [1], backgroundColor: ['#e0e0e0'], borderWidth: 2, borderColor: '#fff' }],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
  },
};

// familyGroups: computeFamilyEmotionGroups()의 결과. onSelectFamily(family)는 조각 클릭 시
// 호출된다. 클래식 drawTodayEmotionChart()의 툴팁/범례 포맷을 가족 단위로 재현한다.
export function buildFamilyEmotionChartConfig(familyGroups = [], { onSelectFamily } = {}) {
  if (familyGroups.length === 0) return EMPTY_CONFIG;

  const labels = familyGroups.map((g) => `${g.emoji} ${g.title} (${g.count}명)`);
  const data = familyGroups.map((g) => g.count);
  const colors = familyGroups.map((g) => g.color);
  const total = data.reduce((sum, n) => sum + n, 0);

  return {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{ data, backgroundColor: colors, borderWidth: 2, borderColor: '#fff' }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { boxWidth: 25, boxHeight: 16, padding: 16, font: { size: 16 } },
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              const group = familyGroups[context.dataIndex];
              const percentage = total > 0 ? Math.round((context.parsed / total) * 100) : 0;
              return `${group.emoji} ${group.title}: ${context.parsed}명 (${percentage}%)`;
            },
          },
        },
      },
      onClick: (_event, elements) => {
        if (elements.length > 0 && typeof onSelectFamily === 'function') {
          onSelectFamily(familyGroups[elements[0].index].family);
        }
      },
    },
  };
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/ui/family-emotion-chart-config.test.js`
Expected: PASS (5개 테스트)

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-today/family-emotion-chart-config.js tests/ui/family-emotion-chart-config.test.js
git commit -m "feat: add buildFamilyEmotionChartConfig for the family doughnut chart"
```

---

### Task 5: `StudentEmotionRecordCard` 컴포넌트

**Files:**
- Create: `src/ui/teacher-today/StudentEmotionRecordCard.jsx`
- Test: `tests/ui/student-emotion-record-card.rtl.test.jsx`

- [ ] **Step 1: 실패하는 테스트 작성**

`tests/ui/student-emotion-record-card.rtl.test.jsx` 신규 생성:

```jsx
// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { StudentEmotionRecordCard } from '../../src/ui/teacher-today/StudentEmotionRecordCard.jsx';

afterEach(cleanup);

describe('StudentEmotionRecordCard', () => {
  it('번호/이름/감정아이콘+감정명/강도막대/이유를 렌더한다', () => {
    const record = { studentNumber: 7, studentName: '박영희', emotion: '행복해', intensity: 5, reason: '시험을 잘 봤어요' };
    const { container } = render(<StudentEmotionRecordCard record={record} />);
    expect(container.textContent).toContain('7번');
    expect(container.textContent).toContain('박영희');
    expect(container.textContent).toContain('행복해');
    expect(container.textContent).toContain('시험을 잘 봤어요');
    expect(container.querySelector('.intensity-fill').style.width).toBe('100%');
  });

  it('이유가 없으면 이유 블록을 렌더하지 않는다', () => {
    const record = { studentNumber: 1, studentName: '김철수', emotion: '슬퍼', intensity: 2 };
    const { container } = render(<StudentEmotionRecordCard record={record} />);
    expect(container.querySelector('.student-reason')).toBeNull();
  });

  it('강도 2는 강도막대를 40%로 채운다', () => {
    const record = { studentNumber: 1, studentName: '김철수', emotion: '슬퍼', intensity: 2 };
    const { container } = render(<StudentEmotionRecordCard record={record} />);
    expect(container.querySelector('.intensity-fill').style.width).toBe('40%');
  });
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npx vitest run tests/ui/student-emotion-record-card.rtl.test.jsx`
Expected: FAIL — 모듈을 찾을 수 없음

- [ ] **Step 3: 구현**

`src/ui/teacher-today/StudentEmotionRecordCard.jsx` 신규 생성:

```jsx
import React from 'react';
import { getEmotionIcon } from '../../app/legacy-utils-classic.js';

// 학생 1명의 감정기록 카드 — "오늘의 감정 분포"(가족별) 클릭 모달과 "오늘의 감정 기록"
// 전체보기 그리드 양쪽에서 재사용한다. 클래식 emotion-modal의 .student-emotion-card
// 마크업/클래스명을 그대로 따라 기존 CSS(css/04-dashboards-t-main.css)를 재사용한다.
export function StudentEmotionRecordCard({ record }) {
  const { studentNumber, studentName, emotion, intensity, reason } = record;
  const intensityValue = Number(intensity) || 0;

  return (
    <div className="student-emotion-card">
      <div className="student-basic-info">
        <span className="student-number">{studentNumber}번</span>
        <span className="student-name">{studentName}</span>
        <span className="student-emotion-badge">{getEmotionIcon(emotion)} {emotion}</span>
      </div>
      <div className="emotion-intensity">
        <span className="intensity-label">강도:</span>
        <span className="intensity-value">{intensityValue}</span>
        <div className="intensity-bar">
          <div className="intensity-fill" style={{ width: `${(intensityValue / 5) * 100}%` }} />
        </div>
      </div>
      {reason ? <div className="student-reason">"{reason}"</div> : null}
    </div>
  );
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/ui/student-emotion-record-card.rtl.test.jsx`
Expected: PASS (3개 테스트)

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-today/StudentEmotionRecordCard.jsx tests/ui/student-emotion-record-card.rtl.test.jsx
git commit -m "feat: add StudentEmotionRecordCard shared by the family modal and card grid"
```

---

### Task 6: 신규 CSS (`family-emotion.css`)

**Files:**
- Create: `src/ui/teacher-today/family-emotion.css`

이 CSS는 다음 작업들이 쓰는 클래스명을 미리 정의해 둔다(테스트는 RTL이 DOM 클래스명만
확인하므로 CSS 자체는 별도 단위 테스트가 없다 — Task 12의 라이브 확인에서 시각적으로
검증한다).

- [ ] **Step 1: 파일 생성**

`src/ui/teacher-today/family-emotion.css` 신규 생성:

```css
/* "오늘 마음 날씨" 감정 가족 분포 차트 + 학생별 감정기록 카드 전용 스타일.
   student-emotion-card/emotion-modal-* 등 공용 클래스는 css/04-dashboards-t-main.css를
   그대로 재사용하고, 여기서는 이 기능에만 필요한 것만 최소로 추가한다. */

/* ChartCanvas가 canvas를 감싸는 .chart-canvas-wrapper는 기본적으로 높이가 없어
   (css/28-growth-trend.css의 .growth-trend-chart-card 컨텍스트에서만 높이가 지정돼
   있음), .chart-container(고정 300px) 안에서도 채워지도록 명시한다. */
.chart-container .chart-canvas-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
}

.family-emotion-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
  box-sizing: border-box;
}

.family-emotion-modal-popup {
  position: relative;
  background: white;
  border-radius: 12px;
  width: 350px;
  max-width: 90vw;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.25);
  border: 1px solid #e0e0e0;
}

.student-emotion-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  background: #eef3fb;
  color: #2c3e50;
  padding: 2px 10px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 600;
}

.today-emotion-cards-section {
  margin-bottom: 30px;
}

.today-emotion-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}
```

- [ ] **Step 2: 커밋**

```bash
git add src/ui/teacher-today/family-emotion.css
git commit -m "feat: add colocated CSS for the family emotion chart and card grid"
```

---

### Task 7: `FamilyEmotionModal` 컴포넌트

**Files:**
- Create: `src/ui/teacher-today/FamilyEmotionModal.jsx`
- Test: `tests/ui/family-emotion-modal.rtl.test.jsx`

- [ ] **Step 1: 실패하는 테스트 작성**

`tests/ui/family-emotion-modal.rtl.test.jsx` 신규 생성:

```jsx
// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { FamilyEmotionModal } from '../../src/ui/teacher-today/FamilyEmotionModal.jsx';

afterEach(cleanup);

const GROUP = {
  family: 'sad',
  title: '슬프고 외로운 마음',
  emoji: '😢',
  color: '#3B82F6',
  count: 1,
  records: [{ id: '1', studentNumber: 4, studentName: '이영수', emotion: '슬퍼', intensity: 3, reason: '' }],
};

describe('FamilyEmotionModal', () => {
  it('가족 제목·인원수·학생카드를 렌더한다', () => {
    const { container } = render(<FamilyEmotionModal group={GROUP} onClose={() => {}} />);
    expect(container.textContent).toContain('슬프고 외로운 마음');
    expect(container.textContent).toContain('1명');
    expect(container.textContent).toContain('이영수');
  });

  it('배경(backdrop) 클릭 시 onClose를 호출한다', () => {
    const onClose = vi.fn();
    const { container } = render(<FamilyEmotionModal group={GROUP} onClose={onClose} />);
    fireEvent.click(container.querySelector('.family-emotion-modal-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('팝업 내부 클릭으로는 닫히지 않는다', () => {
    const onClose = vi.fn();
    const { container } = render(<FamilyEmotionModal group={GROUP} onClose={onClose} />);
    fireEvent.click(container.querySelector('.family-emotion-modal-popup'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Esc 키를 누르면 onClose를 호출한다', () => {
    const onClose = vi.fn();
    render(<FamilyEmotionModal group={GROUP} onClose={onClose} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('닫기 버튼 클릭 시 onClose를 호출한다', () => {
    const onClose = vi.fn();
    const { container } = render(<FamilyEmotionModal group={GROUP} onClose={onClose} />);
    fireEvent.click(container.querySelector('.modal-close-btn'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npx vitest run tests/ui/family-emotion-modal.rtl.test.jsx`
Expected: FAIL — 모듈을 찾을 수 없음

- [ ] **Step 3: 구현**

`src/ui/teacher-today/FamilyEmotionModal.jsx` 신규 생성:

```jsx
import React, { useEffect } from 'react';
import { StudentEmotionRecordCard } from './StudentEmotionRecordCard.jsx';
import './family-emotion.css';

// 가족 도넛차트 조각을 클릭하면 뜨는 학생 목록 모달. position:fixed 오버레이로 뷰포트
// 중앙에 고정한다 — 클래식 showEmotionStudentsList()가 하던 scrollTop/scrollLeft 수동
// 계산과 !important 인라인 스타일 주입이 구조적으로 필요 없다(fixed는 뷰포트 기준).
export function FamilyEmotionModal({ group, onClose }) {
  useEffect(() => {
    const onKeyDown = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="family-emotion-modal-backdrop" onClick={onClose}>
      <div className="family-emotion-modal-popup" onClick={(event) => event.stopPropagation()}>
        <div className="emotion-modal-header">
          <h3>{group.emoji} {group.title}</h3>
          <div className="emotion-modal-stats">
            <span className="emotion-count">{group.count}명</span>
          </div>
          <button className="modal-close-btn" type="button" onClick={onClose} aria-label="닫기">
            <i className="bx bx-x" />
          </button>
        </div>
        <div className="emotion-modal-body">
          <div className="students-grid">
            {group.records.map((record) => (
              <StudentEmotionRecordCard
                key={record.id ?? `${record.studentNumber}-${record.emotion}`}
                record={record}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/ui/family-emotion-modal.rtl.test.jsx`
Expected: PASS (5개 테스트)

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-today/FamilyEmotionModal.jsx tests/ui/family-emotion-modal.rtl.test.jsx
git commit -m "feat: add FamilyEmotionModal (fixed-overlay student list popup)"
```

---

### Task 8: `TodayFamilyEmotionChart` 컴포넌트

**Files:**
- Create: `src/ui/teacher-today/TodayFamilyEmotionChart.jsx`
- Test: `tests/ui/today-family-emotion-chart.rtl.test.jsx`

- [ ] **Step 1: 실패하는 테스트 작성**

`tests/ui/today-family-emotion-chart.rtl.test.jsx` 신규 생성. `window.Chart`를 가짜
생성자로 스텁해 `ChartCanvas`가 만드는 config를 가로챈 뒤, 그 config의 `onClick`을 직접
호출해 클릭 동작을 검증한다(jsdom은 canvas 2D context가 없어 실제 Chart.js를 로드할 수
없다):

```jsx
// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup, act } from '@testing-library/react';
import { TodayFamilyEmotionChart } from '../../src/ui/teacher-today/TodayFamilyEmotionChart.jsx';

let capturedConfig = null;

beforeEach(() => {
  capturedConfig = null;
  window.Chart = class {
    constructor(_ctx, config) { capturedConfig = config; }
    destroy() {}
  };
});

afterEach(() => {
  delete window.Chart;
  cleanup();
});

const EMOTION_GROUPS = {
  '슬퍼': [{ id: '1', studentNumber: 3, studentName: '김철수', emotion: '슬퍼', intensity: 4, reason: '친구랑 다퉜어요' }],
};

describe('TodayFamilyEmotionChart', () => {
  it('ChartCanvas에 가족 단위 doughnut config를 넘긴다', () => {
    render(<TodayFamilyEmotionChart emotionGroups={EMOTION_GROUPS} />);
    expect(capturedConfig).toBeTruthy();
    expect(capturedConfig.type).toBe('doughnut');
    expect(capturedConfig.data.labels[0]).toContain('슬프고 외로운 마음');
  });

  it('클릭 전에는 모달이 없다', () => {
    const { container } = render(<TodayFamilyEmotionChart emotionGroups={EMOTION_GROUPS} />);
    expect(container.querySelector('.family-emotion-modal-backdrop')).toBeNull();
  });

  it('조각을 클릭하면 그 가족의 학생 모달이 열린다', () => {
    const { container } = render(<TodayFamilyEmotionChart emotionGroups={EMOTION_GROUPS} />);
    act(() => { capturedConfig.options.onClick({}, [{ index: 0 }]); });
    expect(container.querySelector('.family-emotion-modal-backdrop')).toBeTruthy();
    expect(container.textContent).toContain('김철수');
    expect(container.textContent).toContain('친구랑 다퉜어요');
  });

  it('모달 닫기 버튼을 누르면 모달이 사라진다', () => {
    const { container } = render(<TodayFamilyEmotionChart emotionGroups={EMOTION_GROUPS} />);
    act(() => { capturedConfig.options.onClick({}, [{ index: 0 }]); });
    act(() => { container.querySelector('.modal-close-btn').click(); });
    expect(container.querySelector('.family-emotion-modal-backdrop')).toBeNull();
  });
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npx vitest run tests/ui/today-family-emotion-chart.rtl.test.jsx`
Expected: FAIL — 모듈을 찾을 수 없음

- [ ] **Step 3: 구현**

`src/ui/teacher-today/TodayFamilyEmotionChart.jsx` 신규 생성:

```jsx
import React, { useMemo, useState } from 'react';
import { ChartCanvas } from '../growth-trend/ChartCanvas.jsx';
import { computeFamilyEmotionGroups } from './family-emotion-summary.js';
import { buildFamilyEmotionChartConfig } from './family-emotion-chart-config.js';
import { FamilyEmotionModal } from './FamilyEmotionModal.jsx';

// "오늘의 감정 분포" 카드 — 감정 낱개가 아니라 가족(joy/calm/sad/anger/worry/neutral)
// 단위로 도넛차트를 그린다. 조각을 클릭하면 그 가족에 속한 학생 목록 모달을 띄운다.
// 클래식 drawTodayEmotionChart()/showEmotionStudentsList()를 완전히 대체한다.
export function TodayFamilyEmotionChart({ emotionGroups = {} }) {
  const [selectedFamily, setSelectedFamily] = useState(null);
  const familyGroups = useMemo(() => computeFamilyEmotionGroups(emotionGroups), [emotionGroups]);
  const config = useMemo(
    () => buildFamilyEmotionChartConfig(familyGroups, { onSelectFamily: setSelectedFamily }),
    [familyGroups],
  );
  const selectedGroup = familyGroups.find((group) => group.family === selectedFamily) || null;

  return (
    <>
      <ChartCanvas id="today-emotion-chart" config={config} />
      {selectedGroup ? (
        <FamilyEmotionModal group={selectedGroup} onClose={() => setSelectedFamily(null)} />
      ) : null}
    </>
  );
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/ui/today-family-emotion-chart.rtl.test.jsx`
Expected: PASS (4개 테스트)

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-today/TodayFamilyEmotionChart.jsx tests/ui/today-family-emotion-chart.rtl.test.jsx
git commit -m "feat: add TodayFamilyEmotionChart replacing the classic per-emotion doughnut"
```

---

### Task 9: `TeacherTodayView.jsx`에 통합

**Files:**
- Modify: `src/ui/teacher-today/TeacherTodayView.jsx`
- Test: `tests/ui/teacher-today-view.rtl.test.jsx`

- [ ] **Step 1: 실패하는 테스트 작성**

`tests/ui/teacher-today-view.rtl.test.jsx` 맨 위 import에 아래 줄 추가:

```jsx
import { vi } from 'vitest';
```

(이미 `vi`가 import돼 있으면 이 줄은 생략— 파일 맨 위 `import { describe, it, expect, vi, afterEach } from 'vitest';`를 확인하고 없을 때만 추가.)

파일 맨 아래, 마지막 `});` 앞(즉 `describe('TeacherTodayView (RTL)', ...)` 블록 안 마지막
테스트 뒤)에 새 테스트 3개 추가:

```jsx
  it('renders the family emotion chart card instead of a raw canvas element', () => {
    window.Chart = class { constructor() {} destroy() {} };
    try {
      const stats = { totalStudents: 2, participatedStudents: 1, emotionGroups: { '슬퍼': [{ studentNumber: 1, studentName: '가', emotion: '슬퍼', intensity: 3 }] } };
      const { container } = render(<TeacherTodayView stats={stats} />);
      expect(container.querySelector('.chart-canvas-wrapper canvas')).toBeTruthy();
    } finally {
      delete window.Chart;
    }
  });

  it('renders a card for every student in todayEmotions, sorted by student number', () => {
    const todayEmotions = [
      { studentNumber: 5, studentName: '나중학생', emotion: '슬퍼', intensity: 2 },
      { studentNumber: 2, studentName: '먼저학생', emotion: '행복해', intensity: 4 },
    ];
    const { container } = render(<TeacherTodayView stats={{}} todayEmotions={todayEmotions} />);
    const names = [...container.querySelectorAll('.today-emotion-cards-grid .student-name')].map((el) => el.textContent);
    expect(names).toEqual(['먼저학생', '나중학생']);
  });

  it('shows an empty message under the AI recommendation section when no emotions were recorded today', () => {
    const { container } = render(<TeacherTodayView stats={{}} todayEmotions={[]} />);
    expect(container.querySelector('.today-emotion-cards-grid').textContent).toContain('오늘 기록된 감정이 없습니다');
  });
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npx vitest run tests/ui/teacher-today-view.rtl.test.jsx`
Expected: FAIL — `.chart-canvas-wrapper canvas`/`.today-emotion-cards-grid`를 찾을 수 없음

- [ ] **Step 3: `TeacherTodayView.jsx` 수정**

파일 상단 import 블록(5번째 줄, `import { downloadTodayWeatherScreenshot } from './screenshot.js';` 다음)에 추가:

```jsx
import { TodayFamilyEmotionChart } from './TodayFamilyEmotionChart.jsx';
import { StudentEmotionRecordCard } from './StudentEmotionRecordCard.jsx';
import './family-emotion.css';
```

"오늘의 감정 분포" 카드(367~375번째 줄 부근)를 찾아 canvas를 컴포넌트로 교체:

```jsx
          <div className="chart-container">
            <canvas id="today-emotion-chart" />
          </div>
```
→
```jsx
          <div className="chart-container">
            <TodayFamilyEmotionChart emotionGroups={stats.emotionGroups} />
          </div>
```

`TeacherTodayView` 함수 시그니처(297번째 줄 부근)에 `todayEmotions` prop 추가:

```jsx
export function TeacherTodayView({
  needsFilter = false,
  todayLabel = '',
  stats = {},
  alerts = [],
  counselingRequests = [],
  aiChatCount = 0,
  hasEmotions = false,
```
→
```jsx
export function TeacherTodayView({
  needsFilter = false,
  todayLabel = '',
  stats = {},
  alerts = [],
  counselingRequests = [],
  aiChatCount = 0,
  hasEmotions = false,
  todayEmotions = [],
```

컴포넌트 본문에서 `sortedAiChatSessions` 계산 바로 뒤(330번째 줄 부근)에 정렬 로직 추가:

```jsx
  const sortedAiChatSessions = [...aiChatSessions].sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
```
→
```jsx
  const sortedAiChatSessions = [...aiChatSessions].sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
  const sortedTodayEmotions = [...todayEmotions].sort((a, b) => Number(a.studentNumber) - Number(b.studentNumber));
```

`ai-recommendation-section`의 닫는 `</div>`와 컴포넌트 최종 `</div>` 사이(492번째 줄
부근, `</div>\n    </div>\n  );\n}`)에 새 섹션 삽입:

```jsx
      </div>
    </div>
  );
}
```
→
```jsx
      </div>

      <div className="today-emotion-cards-section">
        <h3 className="section-title">
          <i className="bx bx-smile" /> 오늘의 감정 기록
          <span className="alert-count">{sortedTodayEmotions.length}</span>
        </h3>
        <div className="today-emotion-cards-grid">
          {sortedTodayEmotions.length > 0 ? (
            sortedTodayEmotions.map((record) => (
              <StudentEmotionRecordCard
                key={record.id ?? `${record.studentNumber}-${record.emotion}`}
                record={record}
              />
            ))
          ) : (
            <div className="empty-ai-chat-message">
              <p>😊 오늘 기록된 감정이 없습니다.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/ui/teacher-today-view.rtl.test.jsx`
Expected: PASS (기존 13개 + 신규 3개 = 16개)

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-today/TeacherTodayView.jsx tests/ui/teacher-today-view.rtl.test.jsx
git commit -m "feat: wire family emotion chart and today's emotion card grid into TeacherTodayView"
```

---

### Task 10: `TeacherTodayViewManaged` 배선 정리

**Files:**
- Modify: `src/ui/teacher-today/TeacherTodayView.jsx`

- [ ] **Step 1: `todayEmotions` prop 전달 + 죽은 draw 호출 제거**

`TeacherTodayViewManaged`의 데이터 로드 `useEffect`(501번째 줄 부근)에서 차트 draw 호출을
제거:

```jsx
  useEffect(() => {
    if (hookData.loading) return;
    window.currentStats = hookData.stats;
    window.currentEmotions = hookData.todayEmotions;
    const t1 = setTimeout(() => {
      window.drawTodayEmotionChart?.(hookData.stats?.emotionGroups);
      window.drawWeekEmotionTrend?.(hookData.weekEmotions);
    }, 50);
```
→
```jsx
  useEffect(() => {
    if (hookData.loading) return;
    window.currentStats = hookData.stats;
    window.currentEmotions = hookData.todayEmotions;
    const t1 = setTimeout(() => {
      window.drawWeekEmotionTrend?.(hookData.weekEmotions);
    }, 50);
```

(`window.currentStats`/`window.currentEmotions`는 classic의 `generateAIRecommendation`이
여전히 쓰므로 그대로 둔다. `window.drawWeekEmotionTrend`도 "최근 한달 감정 추이"는 이번
범위 밖이라 그대로 둔다.)

`<TeacherTodayView ... />` 호출부(548번째 줄 부근)에 `todayEmotions` prop 추가:

```jsx
  return (
    <TeacherTodayView
      todayLabel={formatDateKoreanWithDay(selectedDate)}
      stats={hookData.stats}
      alerts={hookData.alerts}
      counselingRequests={hookData.counselingRequests}
      aiChatCount={hookData.aiChatSessions.length}
      hasEmotions={hookData.todayEmotions.length > 0}
      aiChatSessions={hookData.aiChatSessions}
      scheduledCounselings={hookData.scheduledCounseling}
```
→
```jsx
  return (
    <TeacherTodayView
      todayLabel={formatDateKoreanWithDay(selectedDate)}
      stats={hookData.stats}
      alerts={hookData.alerts}
      counselingRequests={hookData.counselingRequests}
      aiChatCount={hookData.aiChatSessions.length}
      hasEmotions={hookData.todayEmotions.length > 0}
      todayEmotions={hookData.todayEmotions}
      aiChatSessions={hookData.aiChatSessions}
      scheduledCounselings={hookData.scheduledCounseling}
```

- [ ] **Step 2: 관련 테스트 재실행(회귀 없는지 확인)**

Run: `npx vitest run tests/ui/teacher-today-view.rtl.test.jsx tests/ui/use-teacher-today-data.rtl.test.jsx`
Expected: PASS (전부)

- [ ] **Step 3: 커밋**

```bash
git add src/ui/teacher-today/TeacherTodayView.jsx
git commit -m "fix: thread todayEmotions into TeacherTodayView and drop the dead chart draw call"
```

---

### Task 11: 클래식 죽은 코드 삭제 (순감소)

**Files:**
- Modify: `src/ui/teacher-today-classic/today-classic.js`

Task 9~10으로 `drawTodayEmotionChart`/`showEmotionStudentsList`/`closeEmotionModal`/
`handleOutsideClick`/`getTotalEmotionCount`의 유일한 호출부(`window.drawTodayEmotionChart?.()`)가
사라졌으므로 이제 이 5개 함수는 죽은 코드다(계획 작성 시 grep으로 다른 참조 없음 확인됨).

- [ ] **Step 1: 참조 0 재확인**

Run: `grep -rn "drawTodayEmotionChart\|showEmotionStudentsList\|closeEmotionModal\|handleOutsideClick\|getTotalEmotionCount" src/ tests/`
Expected: `src/ui/teacher-today-classic/today-classic.js`의 정의부/window 등록부만 나온다
(Task 10 완료로 `TeacherTodayView.jsx` 안의 호출은 이미 사라졌어야 한다).

- [ ] **Step 2: `drawTodayEmotionChart` 삭제**

`src/ui/teacher-today-classic/today-classic.js`에서 482번째 줄(`/**` 주석 시작)부터
640번째 줄(`}` 함수 끝)까지 통째로 삭제한다. 삭제 전 마지막 확인:

```js
/**
 * 오늘의 감정 분포 차트 그리기
 */
function drawTodayEmotionChart(emotionGroups) {
```
로 시작해서
```js
                });
            }
        }]
    });
}
```
로 끝나는 전체 블록(약 159줄)을 지운다. 바로 앞(481번째 줄 `}` 이후 빈 줄)과 바로 뒤
(642번째 줄 `/**\n * 주간 감정 추이 차트 그리기\n */`)는 그대로 유지한다.

- [ ] **Step 3: `showEmotionStudentsList`/`closeEmotionModal`/`handleOutsideClick`/`getTotalEmotionCount` 삭제**

같은 파일에서(Step 2 삭제로 줄 번호가 당겨졌으므로 텍스트로 위치를 찾는다)
`/**\n * 감정별 학생 명단을 모달로 표시\n */`로 시작하는 주석부터
`function getTotalEmotionCount() {`의 닫는 `}`까지(4개 함수 + 각 JSDoc 주석) 통째로
삭제한다. 삭제 대상 시작:

```js
/**
 * 감정별 학생 명단을 모달로 표시
 */
function showEmotionStudentsList(emotion, students, mouseX = null, mouseY = null) {
```

삭제 대상 끝:

```js
function getTotalEmotionCount() {
    const chart = Chart.getChart('today-emotion-chart');
    if (chart && chart.data && chart.data.datasets[0]) {
        return chart.data.datasets[0].data.reduce((sum, count) => sum + count, 0);
    }
    return 0;
}
```

바로 뒤에 오는 `/**\n * 날짜 네비게이션 ...\n */\nfunction navigateDate(direction) {`는
유지한다.

- [ ] **Step 4: window 등록 2줄 삭제**

같은 파일 끝부분 `window.*` 등록 목록에서 다음 2줄을 삭제:

```js
window.closeEmotionModal = closeEmotionModal;
```

```js
window.drawTodayEmotionChart = drawTodayEmotionChart;
```

(바로 위·아래 줄인 `window.refreshAIRecommendation = ...`, `window.navigateDate = ...`,
`window.drawWeekEmotionTrend = ...`는 그대로 둔다.)

- [ ] **Step 5: 문법 검사**

Run: `node tools/check-syntax.mjs`
Expected: `OK — N개 파일 문법 정상(sloppy)` (에러 없음)

- [ ] **Step 6: 커밋**

```bash
git add src/ui/teacher-today-classic/today-classic.js
git commit -m "fix: delete dead classic emotion-chart/modal code, superseded by React"
```

---

### Task 12: 전체 검증 + 라이브 확인 + 문서화

**Files:**
- Modify: `docs/superpowers/PROGRESS.md`

- [ ] **Step 1: 전체 자동 검증**

```bash
node tools/check-syntax.mjs
npx vitest run
npm run build
```

Expected: 셋 다 에러 없이 통과.

- [ ] **Step 2: 교사 계정 라이브 확인**

`npm run dev`로 개발 서버를 띄우고 교사 계정으로 로그인해 "오늘 마음 날씨" 탭에서:
1. "오늘의 감정 분포" 카드가 가족 6개 이하의 조각으로 된 도넛차트로 보이는지.
2. 조각 하나를 클릭하면 그 가족에 속한 학생 카드 목록 모달이 뜨는지(번호/이름/감정
   아이콘+이름/강도막대/이유).
3. "오늘의 AI 학급활동 추천" 섹션 바로 아래 "오늘의 감정 기록" 섹션이 학번순으로 카드를
   보여주는지.
4. 브라우저 콘솔에 에러가 없는지.

- [ ] **Step 3: `PROGRESS.md`에 기록**

`docs/superpowers/PROGRESS.md` 맨 위에 완료 요약을 한 항목 추가(날짜 2026-07-17, 무엇을
바꿨는지, classic 삭제 라인 수, 검증 결과 요약).

- [ ] **Step 4: 커밋**

```bash
git add docs/superpowers/PROGRESS.md
git commit -m "docs: record family-emotion distribution + student card grid work"
```

---

## Self-Review 체크리스트 (계획 작성자가 직접 확인함)

- **스펙 커버리지:** 요구사항 1(가족 분포)→Task 1,2,3,4,8,9. 요구사항 2(가족 클릭→모달
  유지)→Task 7,8. 요구사항 3(AI추천 아래 학생별 카드 전체)→Task 9. 요구사항 4(카드
  내용)→Task 5. 클래식 순감소→Task 11. 전부 대응됨.
- **플레이스홀더 없음:** 모든 스텝에 실제 코드/명령/기대출력 포함 확인.
- **타입/이름 일관성:** `computeFamilyEmotionGroups`(Task 3) 반환 필드
  `{family,title,emoji,color,count,records}`를 `buildFamilyEmotionChartConfig`(Task 4),
  `TodayFamilyEmotionChart`(Task 8), `FamilyEmotionModal`(Task 7)이 동일한 이름으로
  일관되게 사용함을 확인. `StudentEmotionRecordCard`의 `record` prop 필드명
  (`studentNumber/studentName/emotion/intensity/reason`)이 실제 Firestore emotions
  레코드 필드명과 일치(기존 `today-summary.js`/`showEmotionStudentsList` 사용 확인).
