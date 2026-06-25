# 감정 어휘 학습 — Phase 1: 감정 카탈로그 데이터 계층 구현 계획

> **✅ 전체 완료**

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 감정 27개 + 단계(level) 로직을 단일 출처 ESM 모듈로 만들고 단위 테스트로 고정한 뒤, `window.MaumData`로 클래식 스크립트에 노출한다.

**Architecture:** 테스트된 `src/data/*.js` ESM 함수를 `src/data/index.js` 브리지로 `window.MaumData`에 노출하는 기존 패턴을 그대로 따른다. 이 단계는 **어떤 UI도 바꾸지 않는다**(데이터/함수만 추가) → 운영 중 앱 안전.

**Tech Stack:** Vanilla ESM, vitest(`tests/data/*.test.js`), Vite 번들(`src/data/index.js` → `index-*.js`).

설계 출처: `docs/superpowers/specs/2026-06-15-emotion-vocabulary-learning-design.md`

---

## 범위

- **이 계획(Phase 1):** 감정 카탈로그 모듈 + 단계 함수 + 단위 테스트 + window 브리지.
- **이 계획 밖(후속 별도 계획):**
  - Phase 2 — 감정 학습하기(신규 리액트 island) + 교사 단계 화면. (React 툴체인 도입 + 라이브/Firebase 검증 필요)
  - Phase 3 — 감정 나침반 그리드를 단계 연동 + 무드미터식 배치로 수정. (기존 학생 화면, 시각 검증 필요)
  - 사유: 두 단계는 라이브 화면/Firebase/브라우저 검증이 필요해, 데이터 계층이 고정된 뒤 사용자와 함께 반복 검증하며 진행하는 것이 안전.

## 파일 구조

- Create: `src/data/emotion-catalog.js` — 감정 27개 배열 + 단계 함수(단일 책임: 감정 어휘/단계 데이터·조회).
- Create: `tests/data/emotion-catalog.test.js` — 카탈로그/단계 함수 동작 고정.
- Modify: `src/data/index.js` — 브리지에 카탈로그/함수 노출.

---

### Task 1: 감정 카탈로그 모듈 + 단계 함수

**Files:**
- Create: `src/data/emotion-catalog.js`
- Test: `tests/data/emotion-catalog.test.js`

- [x] **Step 1: 실패하는 테스트 작성**

`tests/data/emotion-catalog.test.js`:

```js
import { describe, it, expect } from 'vitest';
import {
  EMOTION_CATALOG,
  MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
  getDefaultLevel,
} from '../../src/data/emotion-catalog.js';

const names = (arr) => arr.map((e) => e.name);

describe('EMOTION_CATALOG 구성', () => {
  it('총 27개', () => {
    expect(EMOTION_CATALOG).toHaveLength(27);
  });

  it('핵심 12개가 그대로 존재(이름 불변 — 과거 기록 호환)', () => {
    const core = ['행복해','편안해','기대돼','뿌듯해','지루해','궁금해','피곤해','고민돼','슬퍼','화가 나','걱정돼','외로워'];
    for (const n of core) {
      expect(names(EMOTION_CATALOG)).toContain(n);
    }
  });

  it('모든 감정이 필수 필드와 유효한 값을 가진다', () => {
    const cats = new Set(['positive', 'neutral', 'negative']);
    const coreNames = new Set(EMOTION_CATALOG.filter((e) => e.coreOf === null).map((e) => e.name));
    for (const e of EMOTION_CATALOG) {
      expect(typeof e.name).toBe('string');
      expect(e.name.length).toBeGreaterThan(0);
      expect(typeof e.icon).toBe('string');
      expect(typeof e.color).toBe('string');
      expect(cats.has(e.category)).toBe(true);
      expect(e.unlockLevel).toBeGreaterThanOrEqual(1);
      expect(e.unlockLevel).toBeLessThanOrEqual(MAX_LEVEL);
      // coreOf는 null이거나, 다른 "핵심"(coreOf=null)의 이름이어야 한다
      if (e.coreOf !== null) {
        expect(coreNames.has(e.coreOf)).toBe(true);
      }
    }
  });

  it('이름은 중복되지 않는다', () => {
    expect(new Set(names(EMOTION_CATALOG)).size).toBe(27);
  });
});

describe('emotionsForLevel — 단계별 누적 개수(9·12·14·16·18·21·24·27)', () => {
  const expected = { 1: 9, 2: 12, 3: 14, 4: 16, 5: 18, 6: 21, 7: 24, 8: 27 };
  for (const [lvl, count] of Object.entries(expected)) {
    it(`${lvl}단계 → ${count}개`, () => {
      expect(emotionsForLevel(Number(lvl))).toHaveLength(count);
    });
  }

  it('범위를 벗어난 입력은 1~8로 클램프', () => {
    expect(emotionsForLevel(0)).toHaveLength(9);
    expect(emotionsForLevel(-5)).toHaveLength(9);
    expect(emotionsForLevel(99)).toHaveLength(27);
    expect(emotionsForLevel(NaN)).toHaveLength(9);
  });

  it('누적 포함 관계: 낮은 단계는 높은 단계의 부분집합', () => {
    const l1 = new Set(names(emotionsForLevel(1)));
    const l8 = new Set(names(emotionsForLevel(8)));
    for (const n of l1) expect(l8.has(n)).toBe(true);
  });
});

describe('nextLevelEmotions — 다음 단계에서 새로 등장하는 감정', () => {
  it('1단계의 다음은 핵심 3개(뿌듯해·고민돼·외로워)', () => {
    expect(names(nextLevelEmotions(1)).sort()).toEqual(['고민돼', '뿌듯해', '외로워'].sort());
  });

  it('최고 단계(8)는 다음이 없음 → 빈 배열', () => {
    expect(nextLevelEmotions(8)).toEqual([]);
    expect(nextLevelEmotions(99)).toEqual([]);
  });

  it('각 다음 단계 묶음은 누적 증가분과 일치(2,2,2,3,3,3개)', () => {
    expect(nextLevelEmotions(2)).toHaveLength(2);
    expect(nextLevelEmotions(3)).toHaveLength(2);
    expect(nextLevelEmotions(4)).toHaveLength(2);
    expect(nextLevelEmotions(5)).toHaveLength(3);
    expect(nextLevelEmotions(6)).toHaveLength(3);
    expect(nextLevelEmotions(7)).toHaveLength(3);
  });
});

describe('getDefaultLevel — 학년별 기본 단계', () => {
  it('3·4학년 → 1단계(9개), 5·6학년 → 2단계(12개)', () => {
    expect(getDefaultLevel(3)).toBe(1);
    expect(getDefaultLevel(4)).toBe(1);
    expect(getDefaultLevel(5)).toBe(2);
    expect(getDefaultLevel(6)).toBe(2);
  });
  it('문자열 학년도 처리', () => {
    expect(getDefaultLevel('5')).toBe(2);
  });
  it('알 수 없는 학년 → 1단계(보수적)', () => {
    expect(getDefaultLevel(99)).toBe(1);
    expect(getDefaultLevel(undefined)).toBe(1);
  });
});
```

- [x] **Step 2: 테스트 실패 확인**

Run: `npx vitest run tests/data/emotion-catalog.test.js`
Expected: FAIL — `Failed to resolve import "../../src/data/emotion-catalog.js"` (모듈 없음)

- [x] **Step 3: 모듈 구현**

`src/data/emotion-catalog.js`:

```js
// 감정 어휘 단일 출처 + 단계(level) 로직.
// 설계: docs/superpowers/specs/2026-06-15-emotion-vocabulary-learning-design.md
// 핵심 12개는 기존 emotion-module.js의 name/icon/color와 동일(과거 기록·분석 호환).
// 확장 15개는 "초등학생이 자주 느끼는 감정" 큐레이션 초안. valence(기분)/energy(에너지)는
// 무드미터식 배치용 좌표(음수=불쾌/낮음, 양수=유쾌/높음). category는 분석 호환용으로 유지.

export const MAX_LEVEL = 8;

export const EMOTION_CATALOG = [
  // 단계 1 — 기본 핵심 9
  { name: '행복해',   icon: '😊', color: '#FFD700', category: 'positive', coreOf: null, valence: 2,  energy: 1,  unlockLevel: 1 },
  { name: '편안해',   icon: '😌', color: '#90EE90', category: 'positive', coreOf: null, valence: 2,  energy: -1, unlockLevel: 1 },
  { name: '기대돼',   icon: '😃', color: '#FF69B4', category: 'positive', coreOf: null, valence: 2,  energy: 2,  unlockLevel: 1 },
  { name: '지루해',   icon: '😑', color: '#808080', category: 'neutral',  coreOf: null, valence: -1, energy: -1, unlockLevel: 1 },
  { name: '궁금해',   icon: '🤔', color: '#9370DB', category: 'neutral',  coreOf: null, valence: 1,  energy: 1,  unlockLevel: 1 },
  { name: '피곤해',   icon: '😴', color: '#FFA07A', category: 'neutral',  coreOf: null, valence: 0,  energy: -2, unlockLevel: 1 },
  { name: '슬퍼',     icon: '😢', color: '#4682B4', category: 'negative', coreOf: null, valence: -2, energy: -1, unlockLevel: 1 },
  { name: '화가 나',  icon: '😠', color: '#DC143C', category: 'negative', coreOf: null, valence: -2, energy: 2,  unlockLevel: 1 },
  { name: '걱정돼',   icon: '😰', color: '#708090', category: 'negative', coreOf: null, valence: -2, energy: 1,  unlockLevel: 1 },
  // 단계 2 — 핵심 3
  { name: '뿌듯해',   icon: '😎', color: '#32CD32', category: 'positive', coreOf: null, valence: 2,  energy: 1,  unlockLevel: 2 },
  { name: '고민돼',   icon: '🤷', color: '#DAA520', category: 'neutral',  coreOf: null, valence: -1, energy: 0,  unlockLevel: 2 },
  { name: '외로워',   icon: '😔', color: '#483D8B', category: 'negative', coreOf: null, valence: -2, energy: -2, unlockLevel: 2 },
  // 단계 3
  { name: '짜증나',   icon: '😤', color: '#E9573F', category: 'negative', coreOf: '화가 나', valence: -1, energy: 2,  unlockLevel: 3 },
  { name: '신나',     icon: '🤩', color: '#FFB300', category: 'positive', coreOf: '행복해',   valence: 2,  energy: 2,  unlockLevel: 3 },
  // 단계 4
  { name: '속상해',   icon: '😞', color: '#5C6BC0', category: 'negative', coreOf: '슬퍼',     valence: -2, energy: 0,  unlockLevel: 4 },
  { name: '즐거워',   icon: '😄', color: '#FFCA28', category: 'positive', coreOf: '행복해',   valence: 2,  energy: 1,  unlockLevel: 4 },
  // 단계 5
  { name: '긴장돼',   icon: '😬', color: '#7E57C2', category: 'negative', coreOf: '걱정돼',   valence: -1, energy: 2,  unlockLevel: 5 },
  { name: '설레',     icon: '😍', color: '#FF8A80', category: 'positive', coreOf: '기대돼',   valence: 2,  energy: 2,  unlockLevel: 5 },
  // 단계 6
  { name: '서운해',   icon: '🥺', color: '#7986CB', category: 'negative', coreOf: '슬퍼',     valence: -1, energy: -1, unlockLevel: 6 },
  { name: '억울해',   icon: '😣', color: '#C62828', category: 'negative', coreOf: '화가 나',   valence: -2, energy: 1,  unlockLevel: 6 },
  { name: '자랑스러워', icon: '🥳', color: '#43A047', category: 'positive', coreOf: '뿌듯해', valence: 2,  energy: 2,  unlockLevel: 6 },
  // 단계 7
  { name: '실망했어', icon: '😟', color: '#546E7A', category: 'negative', coreOf: '슬퍼',     valence: -2, energy: -1, unlockLevel: 7 },
  { name: '불안해',   icon: '😨', color: '#5E35B1', category: 'negative', coreOf: '걱정돼',   valence: -2, energy: 1,  unlockLevel: 7 },
  { name: '부끄러워', icon: '😳', color: '#EC407A', category: 'negative', coreOf: '걱정돼',   valence: -1, energy: 0,  unlockLevel: 7 },
  // 단계 8
  { name: '미안해',   icon: '😥', color: '#78909C', category: 'negative', coreOf: '슬퍼',     valence: -1, energy: 0,  unlockLevel: 8 },
  { name: '고마워',   icon: '🥰', color: '#FFD54F', category: 'positive', coreOf: '행복해',   valence: 2,  energy: 0,  unlockLevel: 8 },
  { name: '쓸쓸해',   icon: '🌧️', color: '#3F51B5', category: 'negative', coreOf: '외로워',   valence: -2, energy: -2, unlockLevel: 8 },
];

function clampLevel(level) {
  const n = parseInt(level, 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  if (n > MAX_LEVEL) return MAX_LEVEL;
  return n;
}

// 해당 단계까지 열린 감정(누적).
export function emotionsForLevel(level) {
  const lvl = clampLevel(level);
  return EMOTION_CATALOG.filter((e) => e.unlockLevel <= lvl);
}

// 다음 단계(level+1)에서 새로 등장하는 감정(감정 학습하기가 가르칠 대상). 최고 단계면 빈 배열.
export function nextLevelEmotions(level) {
  const lvl = clampLevel(level);
  if (lvl >= MAX_LEVEL) return [];
  return EMOTION_CATALOG.filter((e) => e.unlockLevel === lvl + 1);
}

// 학년 기본 단계: 3·4학년 → 1(9개), 5·6학년 → 2(12개), 그 외 → 1(보수적).
export function getDefaultLevel(grade) {
  const g = parseInt(grade, 10);
  if (g === 3 || g === 4) return 1;
  if (g === 5 || g === 6) return 2;
  return 1;
}
```

- [x] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/data/emotion-catalog.test.js`
Expected: PASS (모든 테스트 통과)

- [x] **Step 5: 커밋**

```bash
git add src/data/emotion-catalog.js tests/data/emotion-catalog.test.js
git commit -m "feat(emotion-catalog): leveled 27-emotion catalog + level helpers (tested)"
```

---

### Task 2: window.MaumData 브리지 노출

**Files:**
- Modify: `src/data/index.js`

- [x] **Step 1: import 추가**

`src/data/index.js` 상단 import 블록(다른 `./...` import들 옆)에 추가:

```js
import {
  EMOTION_CATALOG,
  MAX_LEVEL as EMOTION_MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
  getDefaultLevel,
} from './emotion-catalog.js';
```

- [x] **Step 2: window.MaumData에 노출**

`window.MaumData = Object.assign(window.MaumData || {}, { ... })` 객체 안에, 마지막 항목 뒤에 추가:

```js
  // 감정 어휘 카탈로그 + 단계 로직 (감정 나침반/감정 학습하기 공용 단일 출처)
  EMOTION_CATALOG,
  emotionMaxLevel: EMOTION_MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
  getEmotionDefaultLevel: getDefaultLevel,
```

- [x] **Step 3: 빌드로 번들 동작 확인(문법/import 해결)**

Run: `npm run build`
Expected: 빌드 성공("✓ built"), import 에러 없음.

- [x] **Step 4: 전체 단위 테스트 재확인(회귀 없음)**

Run: `npx vitest run`
Expected: 신규 포함 전체 PASS.

- [x] **Step 5: 커밋**

```bash
git add src/data/index.js
git commit -m "feat(data-bridge): expose emotion catalog + level helpers on window.MaumData"
```

---

## 완료 기준 (Phase 1)

- `npx vitest run` 전체 통과(신규 카탈로그 테스트 포함).
- `npm run build` 성공.
- 어떤 화면도 시각적으로 바뀌지 않음(데이터/함수만 추가) — 운영 영향 0.
- 이후 Phase 2(감정 학습하기 리액트 island + 교사 화면)에서 `window.MaumData.emotionsForLevel` / `nextLevelEmotions` / `getEmotionDefaultLevel`를 소비.

## 후속 계획 (별도 작성 예정)

- **Phase 2:** 감정 학습하기(리액트 island) + 교사 단계 화면(현재 단계 표시·▲/▼·미리보기·학기 진급 제안). React 툴체인 도입(@vitejs/plugin-react) 포함. 라이브/Firebase 검증 필요 → 사용자와 반복 검증.
- **Phase 3:** 감정 나침반 그리드를 학급 단계 연동 + 무드미터식 가변 배치로 수정. 기존 학생 화면이므로 충분한 시각 검증 후 배포.
