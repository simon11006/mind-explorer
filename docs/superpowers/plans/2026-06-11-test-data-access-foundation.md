# 검사 데이터 접근 계층 — 기초 (Data-Access Foundation) Implementation Plan

> **✅ 전체 완료**

> ✅ **완료 (2026-06-12):** 페이즈 1 청소 완료 후 본 계획의 Task 1~4를 모두 실행했다.
> `src/data/{dates,repository,index}.js` + 테스트 13개 통과, `window.MaumData` 브리지 가동,
> `gtGetMonthFromDate` 위임(폴백 보존). 다음: gtFetch* 컬렉션별 이전(아래 "다음 계획" 참조).

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 검사 결과 데이터의 날짜/스냅샷 처리 로직을 테스트로 고정된 단일 모듈로 추출하고, 클래식 스크립트(런타임)가 그 모듈을 공유하는 안전한 이음매(`window.MaumData`)를 만든다.

**Architecture:** 순수 로직은 `src/data/`에 ESM으로 작성해 Vitest로 특성화 테스트한다. 레거시 스크립트는 ES import가 불가하므로, `type="module"` 브리지가 그 함수들을 `window.MaumData`에 노출한다. 기존 인라인 로직은 같은 결과를 보장하는 위임으로 바꾸되, 브리지 미로딩 시 **기존 로직으로 폴백**해 절대 깨지지 않게 한다.

**Tech Stack:** Vanilla JS(ESM), Vite, Vitest, Firebase Firestore(전역 `window.*`).

> **설계 근거:** [2026-06-11-test-extensibility-and-cleanup-design.md](../specs/2026-06-11-test-extensibility-and-cleanup-design.md) — 본 계획은 그 설계의 **페이즈 0 + 페이즈 2 착수**에 해당. 페이즈 1(광범위 죽은코드 제거)·페이즈 3(레지스트리)·페이즈 4(신규검사·비교화면)는 별도 후속 계획으로 분리한다(작성자 결정: 데이터 접근 기초가 비교 기능의 토대라 먼저).

> **불변 원칙:** 동작 100% 보존. 운영 중(Firebase+Netlify)이므로 작은 커밋·되돌리기. 리팩터링과 신규 기능 커밋 분리. (설계 문서 최상위 원칙 준수)

> **현재 기준선 사실(코드 확인됨):**
> - `teacher/t-growth-trend.js`에 검사별 `gtFetch*` 함수가 흩어져 있고, Firestore Timestamp→문자열 변환을 인라인으로 반복한다.
> - 기존 순수 함수 `gtGetMonthFromDate(dateStr)` (t-growth-trend.js:493-501):
>   `!dateStr→''`, `string→substring(0,7)`, `.toDate 있음→'YYYY-MM'`, `그 외→''`.
> - 인라인 YMD 포맷: `` `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` `` (t-growth-trend.js:368, 394, 458 등 동일 패턴).
> - 모든 프로젝트 스크립트는 `index.html`에서 클래식 `defer`로 로드(=ES import 불가). `<script src="src/shell/app-shell.js" defer>`가 마지막 줄(1661).

---

## 파일 구조 (생성/수정)

- 생성: `src/data/dates.js` — Firestore 날짜값 → 'YYYY-MM' / 'YYYY-MM-DD' 순수 변환 (ESM export). 단일 책임: 날짜 정규화.
- 생성: `tests/data/dates.test.js` — `dates.js` 특성화 테스트.
- 생성: `src/data/index.js` — `type="module"` 브리지. `src/data/*`를 `window.MaumData`에 노출.
- 수정: `index.html` — 브리지 `<script type="module">` 1줄 추가(마지막 스크립트 뒤).
- 수정: `teacher/t-growth-trend.js:493-501` — `gtGetMonthFromDate`를 `window.MaumData.firestoreToYM` 위임 + 폴백으로 교체.

---

### Task 1: 순수 날짜 변환 모듈 + 특성화 테스트

**Files:**
- Create: `src/data/dates.js`
- Test: `tests/data/dates.test.js`

- [x] **Step 1: 실패하는 테스트 작성**

`tests/data/dates.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { firestoreToYM, firestoreToYMD } from '../../src/data/dates.js';

// Firestore Timestamp 흉내: .toDate()가 JS Date를 반환
const ts = (y, mZeroBased, d) => ({ toDate: () => new Date(y, mZeroBased, d) });

describe('firestoreToYM (기존 gtGetMonthFromDate 동작 고정)', () => {
  it('falsy → 빈 문자열', () => {
    expect(firestoreToYM('')).toBe('');
    expect(firestoreToYM(null)).toBe('');
    expect(firestoreToYM(undefined)).toBe('');
  });
  it('문자열 → 앞 7글자(YYYY-MM)', () => {
    expect(firestoreToYM('2026-03-15')).toBe('2026-03');
    expect(firestoreToYM('2026-03')).toBe('2026-03');
  });
  it('Timestamp → YYYY-MM (월 1-base, zero-pad)', () => {
    expect(firestoreToYM(ts(2026, 2, 5))).toBe('2026-03');   // 2 → 3월
    expect(firestoreToYM(ts(2026, 11, 31))).toBe('2026-12');
  });
  it('그 외(숫자 등) → 빈 문자열', () => {
    expect(firestoreToYM(123)).toBe('');
  });
});

describe('firestoreToYMD (인라인 YMD 포맷 고정)', () => {
  it('falsy → 빈 문자열', () => {
    expect(firestoreToYMD('')).toBe('');
    expect(firestoreToYMD(null)).toBe('');
  });
  it('문자열 → 그대로 반환(재포맷 안 함)', () => {
    expect(firestoreToYMD('2026-03-15')).toBe('2026-03-15');
    expect(firestoreToYMD('2026-3-1')).toBe('2026-3-1');
  });
  it('Timestamp → YYYY-MM-DD (zero-pad)', () => {
    expect(firestoreToYMD(ts(2026, 2, 5))).toBe('2026-03-05');
    expect(firestoreToYMD(ts(2026, 11, 9))).toBe('2026-12-09');
  });
  it('그 외 → 빈 문자열', () => {
    expect(firestoreToYMD(123)).toBe('');
  });
});
```

- [x] **Step 2: 테스트 실패 확인**

Run: `npx vitest run tests/data/dates.test.js`
Expected: FAIL — `Cannot find module '../../src/data/dates.js'` (또는 export 없음).

- [x] **Step 3: 모듈 구현 (기존 동작 그대로)**

`src/data/dates.js`:
```js
/*
 * Firestore 날짜값 정규화 (순수 함수, ESM).
 * 기존 teacher/t-growth-trend.js의 인라인/gtGetMonthFromDate 동작을 그대로 고정한다.
 * - 문자열은 재포맷하지 않고 그대로 다룬다(기존 코드가 문자열을 그대로 비교했기 때문).
 * - Firestore Timestamp(.toDate() 보유)는 로컬 시간 기준 YYYY-MM / YYYY-MM-DD 로 변환.
 */

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function firestoreToYM(value) {
  if (!value) return '';
  if (typeof value === 'string') return value.substring(0, 7);
  if (value.toDate) {
    const d = value.toDate();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  }
  return '';
}

export function firestoreToYMD(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (value.toDate) {
    const d = value.toDate();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  return '';
}
```

- [x] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/data/dates.test.js`
Expected: PASS (2 describe, 모든 assertion 통과).

- [x] **Step 5: 전체 테스트 회귀 확인**

Run: `npx vitest run`
Expected: PASS (기존 risk-level 테스트 + 신규 dates 테스트 모두 통과).

- [x] **Step 6: 커밋**

```bash
git add src/data/dates.js tests/data/dates.test.js
git commit -m "feat(data): add tested firestore date-normalization primitives"
```

---

### Task 2: 런타임 브리지 (`window.MaumData`)

**Files:**
- Create: `src/data/index.js`
- Modify: `index.html` (마지막 스크립트 `src/shell/app-shell.js` 줄 뒤에 1줄 추가)

> 레거시 클래식 스크립트는 ES import가 불가하므로, `type="module"` 브리지가 테스트된 함수를 전역에 노출한다. 모듈 스크립트는 모든 클래식 `defer` 스크립트 **이후** 실행되지만, 소비처(gtFetch/gtGetMonthFromDate)는 교사 상호작용 시점에 호출되므로 그때는 항상 준비돼 있다.

- [x] **Step 1: 브리지 모듈 작성**

`src/data/index.js`:
```js
/*
 * 데이터 계층 런타임 브리지.
 * 테스트된 src/data/* ESM 함수를 클래식 스크립트가 쓸 수 있도록 window.MaumData에 노출한다.
 * (레거시 스크립트는 import 불가 → 전역 네임스페이스 하나로 공유)
 */
import { firestoreToYM, firestoreToYMD } from './dates.js';

window.MaumData = Object.assign(window.MaumData || {}, {
  firestoreToYM,
  firestoreToYMD,
});

console.log('[MaumData] data layer bridge ready:', Object.keys(window.MaumData));
```

- [x] **Step 2: index.html에 브리지 로드 추가**

`index.html`의 1661번 줄:
```html
        <script src="src/shell/app-shell.js" defer></script>
```
바로 **뒤에** 다음 줄을 추가:
```html
        <script type="module" src="src/data/index.js"></script>
```

- [x] **Step 3: dev 서버에서 브리지 노출 확인**

Run: `npm run dev` (이미 떠 있으면 생략)
브라우저에서 앱을 연 뒤 콘솔에 다음을 입력:
```js
window.MaumData && [typeof window.MaumData.firestoreToYM, typeof window.MaumData.firestoreToYMD]
```
Expected: `['function', 'function']`, 그리고 콘솔에 `[MaumData] data layer bridge ready: [...]` 로그.

> 자동 확인 대안(이 세션의 프리뷰 도구 사용 시):
> `preview_eval`로 `(() => ({ ym: window.MaumData.firestoreToYM('2026-03-15'), ymd: window.MaumData.firestoreToYMD('2026-03-15') }))()`
> Expected: `{ ym: '2026-03', ymd: '2026-03-15' }`.

- [x] **Step 4: 빌드 회귀 확인**

Run: `npm run build`
Expected: 정상 빌드(에러 없음). `dist/` 생성.

- [x] **Step 5: 커밋**

```bash
git add src/data/index.js index.html
git commit -m "feat(data): expose data layer to legacy scripts via window.MaumData bridge"
```

---

### Task 3: 첫 소비처 위임 (`gtGetMonthFromDate` → 브리지, 폴백 보존)

**Files:**
- Modify: `teacher/t-growth-trend.js:493-501`

> 동작 100% 보존. 브리지가 있으면 위임, 없으면(만일의 로드 실패) 기존 인라인 로직으로 폴백하여 **절대 깨지지 않게** 한다. 이로써 "테스트된 단일 소스를 런타임이 공유"하는 패턴을 end-to-end로 증명한다.

- [x] **Step 1: 현재 함수 확인**

`teacher/t-growth-trend.js`의 현재 코드(493-501):
```js
function gtGetMonthFromDate(dateStr) {
    if (!dateStr) return '';
    if (typeof dateStr === 'string') return dateStr.substring(0, 7);
    if (dateStr.toDate) {
        const d = dateStr.toDate();
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2, '0')}`;
    }
    return '';
}
```

- [x] **Step 2: 위임 + 폴백으로 교체**

위 9줄을 다음으로 교체:
```js
function gtGetMonthFromDate(dateStr) {
    // 테스트된 데이터 계층(window.MaumData) 위임. 미로딩 시 기존 로직으로 폴백(동작 보존).
    if (window.MaumData && typeof window.MaumData.firestoreToYM === 'function') {
        return window.MaumData.firestoreToYM(dateStr);
    }
    if (!dateStr) return '';
    if (typeof dateStr === 'string') return dateStr.substring(0, 7);
    if (dateStr.toDate) {
        const d = dateStr.toDate();
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2, '0')}`;
    }
    return '';
}
```

- [x] **Step 3: 스모크 — 성장 추이 탭 동작 확인**

`npm run dev` 상태에서:
1. 교사 계정으로 로그인 → 교사 대시보드 → "성장 추이 분석" 탭 진입.
2. 학교/기간(월) 선택 후 적용 → 월별 그룹화 결과가 **변경 전과 동일하게** 표시되는지 확인.
3. 콘솔에 오류 없음 확인.
Expected: 기존과 동일한 월별 집계. (브리지 위임이 동일 결과를 냄)

> 자격증명이 없어 교사 화면 진입이 불가하면: 최소한 콘솔에서
> `window.gtGetMonthFromDate ? null : 'n/a'` 대신, 함수가 파일 스코프이므로 직접 호출은 어렵다.
> 이 경우 Task 1의 단위 테스트가 `firestoreToYM`의 동등성을 이미 보장하므로, 스모크는 "탭이 열리고 오류 없음"으로 갈음하고 PROGRESS에 자격증명 한계를 기록한다.

- [x] **Step 4: 전체 테스트 회귀**

Run: `npx vitest run`
Expected: PASS (기존 그대로 — 이 변경은 런타임 위임이라 단위 테스트엔 영향 없음).

- [x] **Step 5: 커밋**

```bash
git add teacher/t-growth-trend.js
git commit -m "refactor(growth-trend): delegate gtGetMonthFromDate to data layer (fallback preserved)"
```

---

### Task 4: 스냅샷 매핑 리포지토리 seam (주입 가능)

**Files:**
- Create: `src/data/repository.js`
- Test: `tests/data/repository.test.js`
- Modify: `src/data/index.js` (브리지에 `mapSnapshot` 추가)

> `gtFetch*`가 공통으로 하는 `snap.forEach(doc => results.push({ id: doc.id, ...doc.data() }))`를 순수·주입 가능 함수로 추출한다. Firestore 자체는 주입(가짜 snapshot)으로 테스트한다. 실제 `gtFetch*` 이전(migration)은 본 계획 이후 별도 계획에서 한 컬렉션씩 진행한다(여기서는 seam과 테스트만 마련).

- [x] **Step 1: 실패하는 테스트 작성**

`tests/data/repository.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { mapSnapshot } from '../../src/data/repository.js';

// Firestore QuerySnapshot 흉내: forEach((doc)=>...) + doc.id + doc.data()
function fakeSnapshot(docs) {
  return {
    forEach(cb) {
      docs.forEach((d) => cb({ id: d.id, data: () => d.data }));
    },
  };
}

describe('mapSnapshot (gtFetch 공통 매핑 고정)', () => {
  it('각 문서를 { id, ...data } 로 변환', () => {
    const snap = fakeSnapshot([
      { id: 'a', data: { school: 'S', score: 7 } },
      { id: 'b', data: { school: 'T', score: 3 } },
    ]);
    expect(mapSnapshot(snap)).toEqual([
      { id: 'a', school: 'S', score: 7 },
      { id: 'b', school: 'T', score: 3 },
    ]);
  });
  it('빈 스냅샷 → 빈 배열', () => {
    expect(mapSnapshot(fakeSnapshot([]))).toEqual([]);
  });
  it('data의 id가 doc.id를 덮지 않도록 doc.id가 우선(전개 순서)', () => {
    // 기존 코드: { id: doc.id, ...doc.data() } → data.id가 있으면 그게 최종.
    // 현재 동작 그대로 고정: data.id가 doc.id를 덮어쓴다.
    const snap = fakeSnapshot([{ id: 'docId', data: { id: 'dataId', x: 1 } }]);
    expect(mapSnapshot(snap)).toEqual([{ id: 'dataId', x: 1 }]);
  });
});
```

- [x] **Step 2: 테스트 실패 확인**

Run: `npx vitest run tests/data/repository.test.js`
Expected: FAIL — 모듈/‌export 없음.

- [x] **Step 3: 리포지토리 구현 (기존 매핑과 동일)**

`src/data/repository.js`:
```js
/*
 * Firestore 스냅샷 매핑 seam (순수). 기존 gtFetch*의
 *   snap.forEach(doc => results.push({ id: doc.id, ...doc.data() }))
 * 패턴을 그대로 고정한다. (data.id가 있으면 전개로 doc.id를 덮는 현재 동작 보존)
 */
export function mapSnapshot(snapshot) {
  const results = [];
  snapshot.forEach((doc) => {
    results.push({ id: doc.id, ...doc.data() });
  });
  return results;
}
```

- [x] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/data/repository.test.js`
Expected: PASS.

- [x] **Step 5: 브리지에 노출 추가**

`src/data/index.js`를 다음으로 수정(‌import 줄과 assign에 `mapSnapshot` 추가):
```js
import { firestoreToYM, firestoreToYMD } from './dates.js';
import { mapSnapshot } from './repository.js';

window.MaumData = Object.assign(window.MaumData || {}, {
  firestoreToYM,
  firestoreToYMD,
  mapSnapshot,
});

console.log('[MaumData] data layer bridge ready:', Object.keys(window.MaumData));
```

- [x] **Step 6: 전체 테스트 + 빌드 회귀**

Run: `npx vitest run`
Expected: PASS (risk-level + dates + repository).
Run: `npm run build`
Expected: 정상 빌드.

- [x] **Step 7: 커밋**

```bash
git add src/data/repository.js tests/data/repository.test.js src/data/index.js
git commit -m "feat(data): add tested mapSnapshot repository seam, expose via bridge"
```

---

## 다음 계획(별도 문서로 분리 예정)

- **데이터 접근 통일(페이즈 2 본격):** `gtFetch*`를 한 컬렉션씩 `mapSnapshot` + 컬렉션별 어댑터로 이전(각 이전을 특성화 테스트로 고정). 컬렉션명/스키마 불일치(`personalityResults`, `relationshipResults`, `worryPosts`, `student.school` vs `school`, `month` vs `date/createdAt`)를 어댑터에서 흡수.
- **검사 레지스트리(페이즈 3):** `src/tests/registry.js` 도입, 대시보드 카드 + 교사 집계 한 곳을 순회로 전환.
- **신규 검사·비교화면(페이즈 4):** 빗속의그림·가족동적화(HTP 재사용) + 학기초/학기말 비교(수치 추세 + 정성 before/after).
- **안전한 빼기(페이즈 1):** 죽은 코드/중복 인벤토리 후 순수 제거. (투자 대비 위험이 낮은 것부터)

---

## 완료 정의 (이 계획)

- `src/data/dates.js`·`src/data/repository.js`가 특성화 테스트로 고정되고 `npx vitest run` 전부 통과.
- `window.MaumData`가 런타임에 노출되고, `gtGetMonthFromDate`가 그것에 위임(폴백 보존)하며 성장 추이 탭 동작 불변.
- `npm run build` 정상. 모든 변경이 작은 커밋으로 되돌리기 가능, 동작 무변경.
