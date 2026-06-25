# 감정 가족 분류 + 카탈로그 재설계 구현 계획 (A)

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (inline). 각 step 체크박스.

**Goal:** 감정 나침반을 "감정 가족" 6묶음으로 보여주고, 감정 어휘를 34개로 보강하며, 긍정/부정/중립 분류를 카탈로그 단일출처로 정확히 만든다(확장·신규 감정이 분석에 잡히게).

**Architecture:** 순수 데이터/로직은 `src/data/`(TDD), 화면은 클래식 `emotion-module.js`가 브리지(`window.MaumData`)를 호출. 카탈로그(`emotion-catalog.js`)가 감정의 단일 출처(family·category·icon·color·valence·energy·unlockLevel). 분류는 카탈로그에서 파생.

**Tech Stack:** Vanilla JS + 브리지(ESM→window) + Vitest. 검증: `node tools/check-syntax.mjs` + `npx vitest run` + 프리뷰.

**제약:** 핵심 12개·기존 27개의 name/category/coreOf/icon/color 불변(테스트 강제). unlockLevel 재배치 + family 추가 + 신규 7개만. 선택 동작 불변. 긍정률→위험도 공식 불변(분류만 정확).

설계: `docs/superpowers/specs/2026-06-16-emotion-family-grouping-design.md`

---

## Phase A1 — 카탈로그 + 가족 그리드

### Task 1: 카탈로그 재설계 (family 추가 · +7 · 재배치)

**Files:**
- Modify: `src/data/emotion-catalog.js`
- Test: `tests/data/emotion-catalog.test.js` (기존 + 추가)

- [x] **Step 1: 불변식 테스트 추가** — `tests/data/emotion-catalog.test.js` 끝에:

```js
import { EMOTION_CATALOG, emotionsForLevel, MAX_LEVEL } from '../../src/data/emotion-catalog.js';

describe('가족 재설계 불변식', () => {
  const byName = Object.fromEntries(EMOTION_CATALOG.map(e => [e.name, e]));

  it('총 34개, 모든 항목에 family 존재', () => {
    expect(EMOTION_CATALOG).toHaveLength(34);
    const fams = ['joy','calm','sad','anger','worry','neutral'];
    for (const e of EMOTION_CATALOG) expect(fams).toContain(e.family);
  });

  it('핵심 12개 name/category/coreOf 보존', () => {
    const core = {
      '행복해':'positive','편안해':'positive','기대돼':'positive','지루해':'neutral',
      '궁금해':'neutral','피곤해':'neutral','슬퍼':'negative','화가 나':'negative',
      '걱정돼':'negative','뿌듯해':'positive','고민돼':'neutral','외로워':'negative',
    };
    for (const [n,c] of Object.entries(core)) {
      expect(byName[n], `${n} 누락`).toBeTruthy();
      expect(byName[n].category).toBe(c);
      expect(byName[n].coreOf == null).toBe(true);
    }
  });

  it('단계별 누적 개수 = 10/13/17/21/24/28/31/34', () => {
    expect([1,2,3,4,5,6,7,8].map(L => emotionsForLevel(L).length))
      .toEqual([10,13,17,21,24,28,31,34]);
  });

  it('모든 단계에 6가족이 1개 이상 존재(아이가 늘 자기 가족을 찾음)', () => {
    for (let L=1; L<=MAX_LEVEL; L++) {
      const fams = new Set(emotionsForLevel(L).map(e => e.family));
      for (const f of ['joy','calm','sad','anger','worry','neutral']) {
        expect(fams.has(f), `단계 ${L}에 ${f} 없음`).toBe(true);
      }
    }
  });

  it('신규 7개 추가됨', () => {
    for (const n of ['만족해','포근해','평화로워','든든해','홀가분해','무서워','당황스러워']) {
      expect(byName[n], `${n} 없음`).toBeTruthy();
    }
  });
});
```

- [x] **Step 2: 실패 확인** — `npx vitest run tests/data/emotion-catalog.test.js` → FAIL(34개 아님/family 없음).

- [x] **Step 3: 카탈로그 교체** — `src/data/emotion-catalog.js`의 `EMOTION_CATALOG` 배열을 아래로 전체 교체(각 항목에 `family` 추가, unlockLevel 재배치, 신규 7개 추가). 기존 12개 name/icon/color/category/coreOf/valence/energy **그대로**, unlockLevel만 일부 변경:

```js
export const EMOTION_CATALOG = [
  // ── 단계 1 (10) ──
  { name: '행복해',   icon: '😊', color: '#FFD700', category: 'positive', coreOf: null, valence: 2,  energy: 1,  unlockLevel: 1, family: 'joy' },
  { name: '기대돼',   icon: '😃', color: '#FF69B4', category: 'positive', coreOf: null, valence: 2,  energy: 2,  unlockLevel: 1, family: 'joy' },
  { name: '편안해',   icon: '😌', color: '#90EE90', category: 'positive', coreOf: null, valence: 2,  energy: -1, unlockLevel: 1, family: 'calm' },
  { name: '만족해',   icon: '🙂', color: '#AED581', category: 'positive', coreOf: '편안해', valence: 2, energy: -1, unlockLevel: 1, family: 'calm' },
  { name: '슬퍼',     icon: '😢', color: '#4682B4', category: 'negative', coreOf: null, valence: -2, energy: -1, unlockLevel: 1, family: 'sad' },
  { name: '화가 나',  icon: '😠', color: '#DC143C', category: 'negative', coreOf: null, valence: -2, energy: 2,  unlockLevel: 1, family: 'anger' },
  { name: '걱정돼',   icon: '😰', color: '#708090', category: 'negative', coreOf: null, valence: -2, energy: 1,  unlockLevel: 1, family: 'worry' },
  { name: '지루해',   icon: '😑', color: '#808080', category: 'neutral',  coreOf: null, valence: -1, energy: -1, unlockLevel: 1, family: 'neutral' },
  { name: '궁금해',   icon: '🤔', color: '#9370DB', category: 'neutral',  coreOf: null, valence: 1,  energy: 1,  unlockLevel: 1, family: 'neutral' },
  { name: '피곤해',   icon: '😴', color: '#FFA07A', category: 'neutral',  coreOf: null, valence: 0,  energy: -2, unlockLevel: 1, family: 'neutral' },
  // ── 단계 2 (+3 → 13) ──
  { name: '뿌듯해',   icon: '😎', color: '#32CD32', category: 'positive', coreOf: null, valence: 2,  energy: 1,  unlockLevel: 2, family: 'joy' },
  { name: '외로워',   icon: '😔', color: '#483D8B', category: 'negative', coreOf: null, valence: -2, energy: -2, unlockLevel: 2, family: 'sad' },
  { name: '고민돼',   icon: '🤷', color: '#DAA520', category: 'neutral',  coreOf: null, valence: -1, energy: 0,  unlockLevel: 2, family: 'neutral' },
  // ── 단계 3 (+4 → 17) ──
  { name: '신나',     icon: '🤩', color: '#FFB300', category: 'positive', coreOf: '행복해', valence: 2,  energy: 2,  unlockLevel: 3, family: 'joy' },
  { name: '짜증나',   icon: '😤', color: '#E9573F', category: 'negative', coreOf: '화가 나', valence: -1, energy: 2,  unlockLevel: 3, family: 'anger' },
  { name: '포근해',   icon: '🤗', color: '#C5E1A5', category: 'positive', coreOf: '편안해', valence: 2,  energy: -1, unlockLevel: 3, family: 'calm' },
  { name: '긴장돼',   icon: '😬', color: '#7E57C2', category: 'negative', coreOf: '걱정돼', valence: -1, energy: 2,  unlockLevel: 3, family: 'worry' },
  // ── 단계 4 (+4 → 21) ──
  { name: '즐거워',   icon: '😄', color: '#FFCA28', category: 'positive', coreOf: '행복해', valence: 2,  energy: 1,  unlockLevel: 4, family: 'joy' },
  { name: '속상해',   icon: '😞', color: '#5C6BC0', category: 'negative', coreOf: '슬퍼',   valence: -2, energy: 0,  unlockLevel: 4, family: 'sad' },
  { name: '무서워',   icon: '😱', color: '#7E57C2', category: 'negative', coreOf: '걱정돼', valence: -2, energy: 2,  unlockLevel: 4, family: 'worry' },
  { name: '평화로워', icon: '😇', color: '#B2DFDB', category: 'positive', coreOf: '편안해', valence: 2,  energy: -2, unlockLevel: 4, family: 'calm' },
  // ── 단계 5 (+3 → 24) ──
  { name: '설레',     icon: '😍', color: '#FF8A80', category: 'positive', coreOf: '기대돼', valence: 2,  energy: 2,  unlockLevel: 5, family: 'joy' },
  { name: '서운해',   icon: '🥺', color: '#7986CB', category: 'negative', coreOf: '슬퍼',   valence: -1, energy: -1, unlockLevel: 5, family: 'sad' },
  { name: '억울해',   icon: '😣', color: '#C62828', category: 'negative', coreOf: '화가 나', valence: -2, energy: 1,  unlockLevel: 5, family: 'anger' },
  // ── 단계 6 (+4 → 28) ──
  { name: '자랑스러워', icon: '🥳', color: '#43A047', category: 'positive', coreOf: '뿌듯해', valence: 2, energy: 2, unlockLevel: 6, family: 'joy' },
  { name: '든든해',   icon: '🫶', color: '#9CCC65', category: 'positive', coreOf: '편안해', valence: 2,  energy: 0,  unlockLevel: 6, family: 'calm' },
  { name: '불안해',   icon: '😨', color: '#5E35B1', category: 'negative', coreOf: '걱정돼', valence: -2, energy: 1,  unlockLevel: 6, family: 'worry' },
  { name: '실망했어', icon: '😟', color: '#546E7A', category: 'negative', coreOf: '슬퍼',   valence: -2, energy: -1, unlockLevel: 6, family: 'sad' },
  // ── 단계 7 (+3 → 31) ──
  { name: '부끄러워', icon: '😳', color: '#EC407A', category: 'negative', coreOf: '걱정돼', valence: -1, energy: 0,  unlockLevel: 7, family: 'worry' },
  { name: '홀가분해', icon: '😮‍💨', color: '#B2EBF2', category: 'positive', coreOf: '편안해', valence: 2, energy: 0, unlockLevel: 7, family: 'calm' },
  { name: '당황스러워', icon: '😵', color: '#9575CD', category: 'negative', coreOf: '걱정돼', valence: -1, energy: 1, unlockLevel: 7, family: 'worry' },
  // ── 단계 8 (+3 → 34) ──
  { name: '고마워',   icon: '🥰', color: '#FFD54F', category: 'positive', coreOf: '행복해', valence: 2,  energy: 0,  unlockLevel: 8, family: 'joy' },
  { name: '미안해',   icon: '😥', color: '#78909C', category: 'negative', coreOf: '슬퍼',   valence: -1, energy: 0,  unlockLevel: 8, family: 'sad' },
  { name: '쓸쓸해',   icon: '🌧️', color: '#3F51B5', category: 'negative', coreOf: '외로워', valence: -2, energy: -2, unlockLevel: 8, family: 'sad' },
];
```

- [x] **Step 4: 통과 확인** — `npx vitest run tests/data/emotion-catalog.test.js` → PASS.

- [x] **Step 5: 커밋** — `git add src/data/emotion-catalog.js tests/data/emotion-catalog.test.js && git commit -m "feat(emotion-catalog): emotion families + 7 new emotions + rebalanced levels (34)"`

---

### Task 2: 신규 7개 학습 콘텐츠

**Files:** Modify `src/data/emotion-content.js`

- [x] **Step 1: 커버리지 테스트 실패 확인** — `npx vitest run tests/data/emotion-content.test.js` → FAIL(신규 7개 콘텐츠 누락; 기존 커버 테스트가 잡음).

- [x] **Step 2: 콘텐츠 추가** — `EMOTION_CONTENT` 객체 끝(`'쓸쓸해'` 항목 다음)에:

```js
  // 신규 7개 (가족 보강)
  '만족해': { meaning: '마음에 차고 좋아요.', examples: ['바라던 만큼 잘됐을 때', '맛있게 다 먹고 났을 때'] },
  '포근해': { meaning: '따뜻하고 감싸인 느낌이에요.', examples: ['이불 속에 쏙 들어갔을 때', '안아줄 때'] },
  '평화로워': { meaning: '다툼 없이 조용하고 좋아요.', examples: ['조용한 곳에서 쉴 때', '모두 사이좋게 지낼 때'] },
  '든든해': { meaning: '기댈 데가 있어 마음이 놓여요.', examples: ['친구가 내 편이 되어줄 때', '준비를 다 마쳤을 때'] },
  '홀가분해': { meaning: '짐을 내려놓은 듯 가벼워요.', examples: ['힘든 일을 다 끝냈을 때', '걱정하던 일이 잘 풀렸을 때'] },
  '무서워': { meaning: '겁이 나고 마음이 떨려요.', examples: ['어두운 곳에 혼자 있을 때', '무서운 이야기를 들었을 때'] },
  '당황스러워': { meaning: '갑작스러워 어쩔 줄 모르겠어요.', examples: ['갑자기 질문을 받았을 때', '예상 못한 일이 생겼을 때'] },
```

- [x] **Step 3: 통과 확인** — `npx vitest run tests/data/emotion-content.test.js` → PASS.

- [x] **Step 4: 커밋** — `git add src/data/emotion-content.js && git commit -m "feat(emotion-content): learning content for 7 new emotions"`

---

### Task 3: groupEmotionsByFamily (zone 대체, 순수)

**Files:** Modify `src/data/emotion-grid.js`, `tests/data/emotion-grid.test.js`

- [x] **Step 1: 테스트 교체** — `tests/data/emotion-grid.test.js`의 `groupEmotionsByZone` describe 블록을 아래로 교체(densityTier 테스트는 유지):

```js
import { groupEmotionsByFamily, emotionGridDensityTier } from '../../src/data/emotion-grid.js';

const E = (name, family, energy = 0, valence = 0) => ({ name, family, energy, valence });

describe('groupEmotionsByFamily', () => {
  it('가족 순서 joy→calm→sad→anger→worry→neutral, 빈 가족 생략', () => {
    const list = [E('a','sad'), E('b','joy'), E('c','neutral')];
    const g = groupEmotionsByFamily(list);
    expect(g.map(z => z.family)).toEqual(['joy','sad','neutral']);
    expect(g[0].label).toContain('기쁘');
  });

  it('가족 내부는 에너지 내림차순, 같으면 불쾌→유쾌', () => {
    const list = [E('a','joy',1,2), E('b','joy',2,0), E('c','joy',1,-1)];
    const g = groupEmotionsByFamily(list);
    expect(g[0].emotions.map(e => e.name)).toEqual(['b','c','a']);
  });

  it('family 없으면 neutral로', () => {
    const g = groupEmotionsByFamily([E('x', undefined)]);
    expect(g).toHaveLength(1);
    expect(g[0].family).toBe('neutral');
  });

  it('빈/널 입력 빈 배열', () => {
    expect(groupEmotionsByFamily([])).toEqual([]);
    expect(groupEmotionsByFamily(null)).toEqual([]);
  });
});
```

- [x] **Step 2: 실패 확인** — `npx vitest run tests/data/emotion-grid.test.js` → FAIL(groupEmotionsByFamily 없음).

- [x] **Step 3: 구현 교체** — `src/data/emotion-grid.js`의 `ZONE_*`/`groupEmotionsByZone`를 아래로 교체(`emotionGridDensityTier` 유지):

```js
const FAMILY_ORDER = ['joy', 'calm', 'sad', 'anger', 'worry', 'neutral'];
const FAMILY_LABELS = {
  joy: '😊 기쁘고 신나는 마음',
  calm: '😌 편안하고 차분한 마음',
  sad: '😢 슬프고 외로운 마음',
  anger: '😠 화나고 답답한 마음',
  worry: '😰 걱정되고 무서운 마음',
  neutral: '🤔 그 밖의 마음',
};

// 감정 가족별로 묶는다(FAMILY_ORDER 순, 빈 가족 생략, 가족 내부는 에너지↓·불쾌→유쾌).
export function groupEmotionsByFamily(emotions) {
  const buckets = { joy: [], calm: [], sad: [], anger: [], worry: [], neutral: [] };
  for (const e of emotions || []) {
    const f = buckets[e && e.family] ? e.family : 'neutral';
    buckets[f].push(e);
  }
  const out = [];
  for (const f of FAMILY_ORDER) {
    if (buckets[f].length === 0) continue;
    const sorted = buckets[f].slice().sort((a, b) => (b.energy - a.energy) || (a.valence - b.valence));
    out.push({ family: f, label: FAMILY_LABELS[f], emotions: sorted });
  }
  return out;
}
```

- [x] **Step 4: 통과 확인** — `npx vitest run tests/data/emotion-grid.test.js` → PASS.

- [x] **Step 5: 커밋** — `git add src/data/emotion-grid.js tests/data/emotion-grid.test.js && git commit -m "feat(emotion-grid): group by emotion family (replaces 3-zone)"`

---

### Task 4: 브리지 노출 갱신

**Files:** Modify `src/data/index.js`

- [x] **Step 1: import/노출 교체** — `groupEmotionsByZone`→`groupEmotionsByFamily`로 변경:
  - import 줄: `import { groupEmotionsByFamily, emotionGridDensityTier } from './emotion-grid.js';`
  - `window.MaumData` 객체의 `groupEmotionsByZone,` → `groupEmotionsByFamily,` (emotionGridDensityTier 유지).

- [x] **Step 2: 검증** — `npm run build` (PASS) + `npx vitest run` (전체 PASS).

- [x] **Step 3: 커밋** — `git add src/data/index.js && git commit -m "feat(bridge): expose groupEmotionsByFamily"`

---

### Task 5: 감정 나침반 렌더 — 가족 그룹

**Files:** Modify `emotion-module.js` (canUseZones 블록, ~1320–1345), `css/09-emotion-module.css`

- [x] **Step 1: 렌더 분기 교체** — `emotion-module.js`에서 `_md.groupEmotionsByZone`/`zone-tier`/`emotion-zone-label` 사용부를 family로:

```js
    const canUseZones = !!(_md && typeof _md.groupEmotionsByFamily === 'function'
        && typeof _md.emotionGridDensityTier === 'function'
        && gradeEmotions.every(e => e && e.family));

    if (canUseZones) {
        const tier = _md.emotionGridDensityTier(gradeEmotions.length);
        emotionButtonsContainer.className = `emotion-grid emotion-zones zone-tier-${tier}`;
        _md.groupEmotionsByFamily(gradeEmotions).forEach(group => {
            const label = document.createElement('div');
            label.className = 'emotion-zone-label';
            label.dataset.family = group.family;
            label.textContent = group.label;
            emotionButtonsContainer.appendChild(label);
            group.emotions.forEach(emotion => emotionButtonsContainer.appendChild(makeEmotionButton(emotion)));
        });
    } else {
        emotionButtonsContainer.className = `emotion-grid grade-${studentGrade >= 5 ? '56' : '34'}`;
        gradeEmotions.forEach(emotion => emotionButtonsContainer.appendChild(makeEmotionButton(emotion)));
    }
```

> CSS 클래스명(`emotion-zones`/`emotion-zone-label`/`zone-tier-*`)은 그대로 재사용(반응형 그리드 규칙 유지). 라벨 내용만 가족명.

- [x] **Step 2: 검증** — `node tools/check-syntax.mjs` (PASS) + `npx vitest run` (PASS).

- [x] **Step 3: 프리뷰 확인** — `preview_start` 후 브리지로 단계 1·4·8 그리드를 임시 컨테이너에 렌더(이전 검증과 동일 방식), 태블릿 세로/가로에서 6가족 라벨·잘림 0·콘솔 0 스크린샷.

- [x] **Step 4: 커밋** — `git add emotion-module.js css/09-emotion-module.css && git commit -m "feat(emotion-compass): render mood grid grouped by emotion family"`

---

### Task 5b: 2열×3줄 "가족 패널 + 옅은 틀" 레이아웃 (A1 마무리 — 다음 PC에서 이어서)

> 현재(Task 5) "가로 한 줄 라벨 + 카드 흐름"을 **2열×3줄 가족 패널**로 교체. 설계 §7.5 참조.
> 결정 확정(2026-06-16, 사용자 승인): 각 가족을 **옅은 가족색 사각틀**에 담고, 카드는 고유색 유지.

**Files:** Modify `src/data/emotion-grid.js`(+tint), `tests/data/emotion-grid.test.js`, `src/data/index.js`(이미 노출), `emotion-module.js`(렌더), `css/09-emotion-module.css`

- [x] **Step 1: 그룹 객체에 tint 추가(TDD)** — `tests/data/emotion-grid.test.js`의 family 테스트에 추가:

```js
it('각 가족 그룹은 옅은 틀 색(tint)을 가진다', () => {
  const E = (name, family) => ({ name, family, energy: 0, valence: 0 });
  const g = groupEmotionsByFamily([E('a','joy'), E('b','sad')]);
  expect(g[0].tint).toBe('#FFF8E1'); // joy
  expect(g[1].tint).toBe('#E3F2FD'); // sad
});
```

- [x] **Step 2: 구현** — `src/data/emotion-grid.js`에 FAMILY_TINTS 추가, 그룹 객체에 tint 포함:

```js
const FAMILY_TINTS = {
  joy: '#FFF8E1', calm: '#E8F5E9', sad: '#E3F2FD',
  anger: '#FFEBEE', worry: '#EDE7F6', neutral: '#F3F3F3',
};
// groupEmotionsByFamily의 out.push를 아래로:
//   out.push({ family: f, label: FAMILY_LABELS[f], tint: FAMILY_TINTS[f], emotions: sorted });
```

- [x] **Step 3: 테스트 통과** — `npx vitest run tests/data/emotion-grid.test.js` → PASS.

- [x] **Step 4: 렌더 교체** — `emotion-module.js`의 `canUseZones` 블록을 패널 렌더로:

```js
    if (canUseZones) {
        const tier = _md.emotionGridDensityTier(gradeEmotions.length);
        emotionButtonsContainer.className = `emotion-grid emotion-family-panels tier-${tier}`;
        _md.groupEmotionsByFamily(gradeEmotions).forEach(group => {
            const panel = document.createElement('div');
            panel.className = 'emotion-family-panel';
            panel.dataset.family = group.family;
            panel.style.background = group.tint;
            const label = document.createElement('div');
            label.className = 'emotion-family-label';
            label.textContent = group.label;
            panel.appendChild(label);
            const cards = document.createElement('div');
            cards.className = 'emotion-family-cards';
            group.emotions.forEach(emotion => cards.appendChild(makeEmotionButton(emotion)));
            panel.appendChild(cards);
            emotionButtonsContainer.appendChild(panel);
        });
    } else {
        emotionButtonsContainer.className = `emotion-grid grade-${studentGrade >= 5 ? '56' : '34'}`;
        gradeEmotions.forEach(emotion => emotionButtonsContainer.appendChild(makeEmotionButton(emotion)));
    }
```

> ⚠️ 이전 `emotion-zones`/`emotion-zone-label`/`zone-tier-*` CSS는 더 이상 안 쓰임(panel CSS로 대체). 남겨도 무해하나 정리 가능.

- [x] **Step 5: CSS 추가** — `css/09-emotion-module.css`에(기존 emotion-zones 블록 아래 또는 대체):

```css
#emotion-buttons.emotion-family-panels {
    display: grid !important;
    grid-template-columns: repeat(2, 1fr) !important;
    gap: 10px !important;
    align-items: start;
}
@media (max-width: 600px) {
    #emotion-buttons.emotion-family-panels { grid-template-columns: 1fr !important; }
}
.emotion-family-panel { border: 1px solid rgba(0,0,0,0.06); border-radius: 14px; padding: 10px; }
.emotion-family-label { font-size: 0.9rem; font-weight: 800; color: #37474F; margin: 0 2px 8px; }
.emotion-family-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--fam-card-min, 72px), 1fr)); gap: 6px; }
/* 밀도: 감정 많을수록 카드 작게 → 태블릿 한 화면 */
#emotion-buttons.emotion-family-panels.tier-normal { --fam-card-min: 80px; }
#emotion-buttons.emotion-family-panels.tier-dense  { --fam-card-min: 70px; }
#emotion-buttons.emotion-family-panels.tier-ultra  { --fam-card-min: 60px; }
/* 일반 .emotion-button !important(13-responsive) 이기기: 패널 안 카드 컴팩트화 */
.emotion-family-panel .emotion-button { min-height: 60px !important; padding: 7px 3px !important; }
.emotion-family-panels.tier-ultra .emotion-family-panel .emotion-button { min-height: 46px !important; padding: 5px 2px !important; }
.emotion-family-panel .emotion-button .emotion-icon { font-size: 1.5rem !important; margin-bottom: 1px !important; }
.emotion-family-panels.tier-ultra .emotion-family-panel .emotion-button .emotion-icon { font-size: 1.3rem !important; }
.emotion-family-panel .emotion-button .emotion-name { font-size: 0.82rem !important; }
.emotion-family-panel .emotion-button .emotion-desc { display: none !important; }
```

- [x] **Step 6: 검증** — `node tools/check-syntax.mjs` + `npx vitest run`(전체) + `npm run build`.

- [ ] **Step 7: 프리뷰 검증** — `preview_start` 후 브리지로 단계 1·4·8을 임시 `#emotion-buttons` 컨테이너에 패널 렌더,
  태블릿 세로(768×1024)·가로(1024×768)에서 **2열 패널·옅은 틀·잘림 0·콘솔 0** 스크린샷. (좁은 폭에서 1열 전환도 확인)

- [x] **Step 8: 커밋** — `git add src/data/emotion-grid.js tests/data/emotion-grid.test.js emotion-module.js css/09-emotion-module.css && git commit -m "feat(emotion-compass): 2x3 family panels with soft family-tinted frames"`

---

## Phase A2 — 분류 단일출처 (긍정/부정/중립을 카탈로그에서)

> ⚠️ 교사 화면 긍정률/위험도 숫자가 바뀐다(확장·신규 감정이 이제 분류됨 = 교정). Phase A1과 **별도 커밋**, 더미 검증.

### Task 6: 카탈로그 기반 분류 함수 + 브리지 + legacy 위임

**Files:** Modify `src/data/emotion-catalog.js`, `src/data/index.js`, `shared/legacy-utils.js`, Test `tests/data/emotion-catalog.test.js`

- [x] **Step 1: 테스트 추가** — emotion-catalog.test.js에:

```js
import { emotionCategoryOf, emotionNamesByCategory } from '../../src/data/emotion-catalog.js';

describe('emotionCategoryOf / emotionNamesByCategory', () => {
  it('카탈로그 category 반환, 미지정은 neutral', () => {
    expect(emotionCategoryOf('짜증나')).toBe('negative');  // 확장 감정도 정확
    expect(emotionCategoryOf('신나')).toBe('positive');
    expect(emotionCategoryOf('무서워')).toBe('negative');  // 신규
    expect(emotionCategoryOf('만족해')).toBe('positive');  // 신규
    expect(emotionCategoryOf('없는감정')).toBe('neutral');
  });
  it('카테고리별 이름 목록', () => {
    expect(emotionNamesByCategory('positive')).toContain('신나');
    expect(emotionNamesByCategory('negative')).toContain('짜증나');
    expect(emotionNamesByCategory('neutral')).toContain('지루해');
  });
});
```

- [x] **Step 2: 실패 확인** — `npx vitest run tests/data/emotion-catalog.test.js` → FAIL.

- [x] **Step 3: 구현** — `src/data/emotion-catalog.js` 끝에 추가:

```js
const _catByName = new Map(EMOTION_CATALOG.map((e) => [e.name, e.category]));

// 감정 이름 → 'positive'|'negative'|'neutral'. 카탈로그에 없으면 neutral.
export function emotionCategoryOf(name) {
  return _catByName.get(name) || 'neutral';
}

// 특정 category에 속한 감정 이름 배열.
export function emotionNamesByCategory(category) {
  return EMOTION_CATALOG.filter((e) => e.category === category).map((e) => e.name);
}
```

- [x] **Step 4: 브리지 노출** — `src/data/index.js`의 import에 `emotionCategoryOf, emotionNamesByCategory` 추가하고 `window.MaumData`에 노출.

- [x] **Step 5: legacy 위임** — `shared/legacy-utils.js` `getEmotionCategory` 본문을 카탈로그 위임으로(폴백 보존):

```js
function getEmotionCategory(emotion) {
    if (window.MaumData && typeof window.MaumData.emotionCategoryOf === 'function') {
        return window.MaumData.emotionCategoryOf(emotion);
    }
    // 폴백(데이터계층 미로딩): 기존 12개 하드코딩
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    if (positiveEmotions.includes(emotion)) return 'positive';
    if (negativeEmotions.includes(emotion)) return 'negative';
    return 'neutral';
}
```

- [x] **Step 6: 검증** — `node tools/check-syntax.mjs` + `npx vitest run`.

- [x] **Step 7: 커밋** — `git add src/data/emotion-catalog.js src/data/index.js shared/legacy-utils.js tests/data/emotion-catalog.test.js && git commit -m "feat(emotion-catalog): catalog-driven emotion category (single source) + legacy delegate"`

---

### Task 7: 하드코딩 분류 목록 → 분류 함수 (파일별)

각 파일에서 **분류 로직용** 하드코딩 목록(`['행복해','편안해',...].includes(x)`)을 `window.MaumData.emotionCategoryOf(x)===...`로 교체. **번역 라벨**(translations.js의 positiveEmotions 텍스트, 화면 제목)은 건드리지 않음.

대상(분류 *로직* 사용처, grep으로 정확 위치 확인 후 교체):
- `teacher/t-growth-trend.js:47` `GT_POSITIVE/NEGATIVE/NEUTRAL_EMOTIONS` — 목록을 카탈로그에서 생성하도록:
  `const GT_POSITIVE_EMOTIONS = (window.MaumData && window.MaumData.emotionNamesByCategory) ? window.MaumData.emotionNamesByCategory('positive') : ['행복해','편안해','기대돼','뿌듯해'];` (negative/neutral 동일 패턴). ⚠️ 이 const는 로드시점 평가 → 브리지가 늦게 로드되면 폴백이 굳을 수 있음. 안전하게 **사용처(`X_EMOTIONS.includes(e)`)를 함수 호출로 교체**: `window.MaumData.emotionCategoryOf(e)==='positive'`. (목록 const 제거)
- `shared/legacy-utils.js` — Task 6에서 처리됨(위임). 이 파일의 `getEmotionCategory` 소비처는 자동 반영.
- `student-dashboard.js:1702`,`:2374`,`:1215` — 로컬 분류 배열·`includes` → `window.MaumData.emotionCategoryOf(e)` 사용으로 교체(폴백: getEmotionCategory가 이미 위임되므로 `getEmotionCategory(e)` 호출로 대체 가능).
- `teacher/t-students-main.js`, `teacher/t-students-detail.js`, `teacher/t-today.js`, `teacher/t-analysis.js`, `emotion-module.js` — 동일하게 분류 로직 배열을 `getEmotionCategory(e)`(위임됨) 호출로 교체.

**권장 단순화:** 대부분 파일은 이미 전역 `getEmotionCategory`(legacy-utils, Task6에서 위임)를 쓸 수 있다. 그러니 각 파일의 **로컬 배열 정의를 지우고** 분류가 필요한 곳을 `getEmotionCategory(name) === 'positive'` 식으로 바꾸면 단일출처가 된다.

- [x] **Step 1: 파일별 정확 사용처 확인** — `grep -nE "행복해'?,? ?'?편안해|POSITIVE_EMOTIONS|positiveEmotions\\b" <각 파일>` 로 *로직*과 *라벨*을 구분.
- [x] **Step 2: 파일 1개 교체** (growth-trend부터) → `node tools/check-syntax.mjs` + `npx vitest run` → 커밋. **파일 단위로 반복**(한 파일당 한 커밋, 매번 검증).
- [ ] **Step 3: 프리뷰 스모크** — 교사 성장추이/오늘마음날씨/학생관리가 깨지지 않는지(콘솔 0) 확인.

---

### Task 8: 최종 검증 + 문서

- [x] **Step 1: 전체 검증** — `node tools/check-syntax.mjs` + `npx vitest run` + `npm run build` + 프리뷰(감정 나침반 가족 그리드 단계 1·4·8, 콘솔 0).
- [x] **Step 2: 더미 데이터로 분류 교정 영향 확인** — 확장 감정(예 짜증나) 포함 시 위험도/긍정률이 이제 반영되는지 브리지 eval로 확인(전후 비교 메모).
- [x] **Step 3: PROGRESS.md 갱신** — 감정 가족 그리드 + 34개 + 분류 단일출처 완료, 측정모델 재설계(B)는 후속으로 기록.
- [x] **Step 4: 커밋** — `git add docs/superpowers/PROGRESS.md && git commit -m "docs(progress): emotion-family grouping + 34 emotions + single-source classification"`

---

## Self-Review

- **스펙 커버리지:** §2 가족→T3,T5 / §3 신규7개→T1,T2 / §4 단계배치→T1(테스트로 강제) / §5 구현영향 1~6→T1~T7 / §5.7 분류단일출처→T6,T7. 커버됨.
- **타입 일관성:** `groupEmotionsByFamily(list)→[{family,label,emotions}]`, `emotionCategoryOf(name)→string`, `emotionNamesByCategory(cat)→string[]`, 카탈로그 항목에 `family` 필드. 일관.
- **불변식:** 핵심12 보존·단계 누적수·전 단계 6가족 = T1 테스트가 강제. content 커버 = 기존 테스트. groupByZone 제거 후 잔존 참조 0 확인 필요(grep `groupEmotionsByZone`).
- **위험:** A2는 교사 숫자 변동 → 파일 단위 커밋·검증. 로드시점 const 평가 함정 → 사용처를 함수호출로 교체(목록 const 지양).
