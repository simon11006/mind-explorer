> ⛔ **이 문서는 `2026-07-01-react-redesign-master-plan.md`로 대체됨(2026-07-01).**
> 이 계획의 `?shell=new` 병렬 셸 접근은 **폐기**됐다(실제 마이그레이션은 기존 셸 안 React
> 아일랜드로 진행됨). 화면 단위 이전 절차(Phase C 템플릿)의 아이디어는 마스터 계획서 Phase R2~R3에
> 계승. 역사적 기록으로만 보존.

# 마음탐험대 레이아웃 재정비 & 모듈화 — 실행 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 동작(기능)을 100% 보존한 채, 앱 전체 레이아웃 체계를 안전하게 재정비하고 새 기능을 격리된 모듈로 추가할 토대를 만든다.

**Architecture:** 안전망(git + 검증) → Vite + 깨끗한 앱 셸 → 화면 하나씩 점진 이전. 한 번에 전부 갈아엎지 않으며, 매 단계 앱은 항상 동작한다.

**Tech Stack:** Vanilla JS(기존), Vite(빌드/개발 서버), Vitest(테스트), Netlify(배포), git(버전관리).

---

## ⛔ 두 가지 절대 규칙 (모든 태스크에 적용)

1. **코드 수정 전, 반드시 사용자에게 무엇을 바꿀지 설명하고 동의를 받는다.** (사용자 명시 요구)
2. **기능(동작)은 절대 바뀌지 않는다.** 마크업/스타일만 바꾸고 로직은 기존 함수를 그대로 호출한다. 동작 변경이 필요해 보이면 멈추고 확인한다.

설계 근거: [2026-06-11-layout-modularization-design.md](../specs/2026-06-11-layout-modularization-design.md)

---

## 📌 새 세션 복원 절차 (새 창에서 시작하면 먼저 할 일)

1. 설계 문서 읽기 → `docs/superpowers/specs/2026-06-11-layout-modularization-design.md`
2. 이 plan 문서 읽기 → 체크박스에서 다음 미완료 태스크 확인
3. `docs/superpowers/PROGRESS.md` 읽기 → 마지막으로 끝낸 일과 다음 할 일
4. `git log --oneline -10` → 마지막 커밋 상태 확인
5. 다음 미완료 태스크의 첫 미완료 스텝부터 진행

---

## 파일 구조 (생성/수정 예정)

- 생성: `.gitignore` — git 제외 목록
- 생성: `docs/superpowers/PROGRESS.md` — 세션 간 진행 로그
- 생성: `docs/superpowers/SMOKE-CHECKLIST.md` — 핵심 흐름 수동 검증 목록
- 생성: `package.json`, `vite.config.js`, `vitest.config.js` — 빌드/테스트 설정 (페이즈 B)
- 생성: `src/lib/risk-level.js` — 순수 로직 추출(첫 테스트 대상, 페이즈 B)
- 생성: `tests/risk-level.test.js` — 첫 자동 테스트 (페이즈 B)
- 생성: `src/shell/` — 새 앱 셸(헤더/네비/컨테이너) + 스코프드 CSS (페이즈 B2)
- 수정: `index.html` — Vite 엔트리화, 셸 도입 (페이즈 B, 신중히)
- 수정: 화면별 마크업/CSS — 화면 단위 이전 (페이즈 C)

---

# 페이즈 A — 안전망

## Task A1: git 초기화 + 원본 커밋

**Files:**
- Create: `.gitignore`
- Create: `docs/superpowers/PROGRESS.md`

- [ ] **Step 1: (사용자 확인) git 초기화 진행 동의 받기**

이 태스크는 파일 생성/커밋을 포함하므로, 시작 전 사용자에게 "git을 초기화하고 현재 전체를 첫 커밋으로 남기겠다"고 알리고 동의를 받는다.

- [ ] **Step 2: `.gitignore` 작성**

```gitignore
# dependencies
node_modules/

# build output
dist/

# editor / OS
.DS_Store
Thumbs.db
*.log

# local env
.env
.env.local
```

- [ ] **Step 3: `docs/superpowers/PROGRESS.md` 작성**

```markdown
# 진행 로그 (PROGRESS)

> 새 세션은 이 파일 + plan 문서 + `git log`로 컨텍스트를 복원한다.

## 다음에 할 일
- Task A2: 스모크 체크리스트 작성

## 완료 기록
- (날짜) Task A1: git 초기화 + 원본 커밋 완료
```

- [ ] **Step 4: git 초기화 + 원본 커밋**

Run:
```bash
git init
git add -A
git commit -m "chore: baseline commit of existing app before refactor"
```
Expected: 첫 커밋 생성. `git log --oneline` 에 커밋 1개 표시.

- [ ] **Step 5: 동작 무변경 확인**

`index.html`을 브라우저로 열어 기존과 동일하게 뜨는지 확인(이 단계는 파일 추가만 했으므로 앱 동작 변화 0).

---

## Task A2: 스모크 체크리스트 작성 (수동 안전망)

**Files:**
- Create: `docs/superpowers/SMOKE-CHECKLIST.md`

목적: 자동 테스트가 아직 없으므로, 레이아웃을 바꿀 때마다 "기능이 그대로인지"를 손으로 빠르게 확인할 표준 목록을 만든다.

- [ ] **Step 1: 핵심 사용자 흐름 식별 (코드 읽기, 수정 아님)**

`index.html`의 화면 정의와 `showScreen(...)` 호출을 근거로 핵심 흐름을 추린다. 현재 확인된 화면: `login-screen`, `student-dashboard`, `student-profile`, `teacher-dashboard`, `personality-module`, `personality-result` + 검사 모듈(감정·HTP·SCT·걱정·성격·관계).

- [ ] **Step 2: `SMOKE-CHECKLIST.md` 작성**

```markdown
# 스모크 체크리스트 (기능 보존 검증)

각 레이아웃 변경 후, 변경한 화면 + 인접 항목을 아래로 확인한다.
"보이는가"가 아니라 "예전과 똑같이 작동하는가"를 본다.

## 로그인 / 진입
- [ ] 학생 로그인이 된다
- [ ] 교사 로그인이 된다
- [ ] 잘못된 입력 시 기존과 동일한 안내가 뜬다

## 학생
- [ ] 학생 대시보드가 뜨고 메뉴가 동작한다
- [ ] 검사(감정/HTP/SCT/걱정/성격/관계)를 시작→완료할 수 있다
- [ ] 검사 결과가 저장되고 다시 열면 보인다 (localStorage 유지)
- [ ] 학생 프로필 화면이 동작한다

## 교사
- [ ] 교사 대시보드가 뜬다
- [ ] 학생 목록/상세가 뜬다
- [ ] 위험도 점수/색상이 기존과 동일하게 표시된다
- [ ] 리포트 생성이 동작한다

## 공통
- [ ] 언어 전환(i18n)이 동작한다
- [ ] 헤더/네비게이션 이동이 동작한다
```

- [ ] **Step 3: 한 번 실제로 수행해 현재(원본) 상태를 통과시켜 본다**

원본 앱에서 위 항목을 직접 확인. 지금 통과하는 항목 = 앞으로 보존해야 할 기준선.

- [ ] **Step 4: 커밋**

```bash
git add docs/superpowers/SMOKE-CHECKLIST.md docs/superpowers/PROGRESS.md
git commit -m "docs: add smoke checklist as behavior baseline"
```

- [ ] **Step 5: PROGRESS.md 갱신** — "다음에 할 일: Task B1" 으로 수정.

---

# 페이즈 B — 토대 구축

> ⚠️ 이 페이즈는 `index.html`과 로드 방식을 건드린다. **각 코드 변경 전 사용자 확인 필수.** 매 변경 후 스모크 체크리스트 전체 1회 수행.

## Task B1: Vite 도입 (앱 동작은 동일하게 유지)

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Modify: `index.html` (script 로드 방식은 그대로 두고 Vite 엔트리로만 인식시킴)

- [ ] **Step 1: (사용자 확인) Vite 도입 계획 설명 및 동의**

"36개 script 태그를 ES module로 바꾸지 않고, 우선 Vite가 기존 index.html을 그대로 서빙하게만 한다. 앱이 동일하게 뜨는지부터 검증한다"를 설명하고 동의 받기.

- [ ] **Step 2: package.json 생성**

```json
{
  "name": "maum-explorer",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run"
  }
}
```

- [ ] **Step 3: 의존성 설치**

Run:
```bash
npm install -D vite vitest
```
Expected: `node_modules/` 생성, `package-lock.json` 생성.

- [ ] **Step 4: vite.config.js 생성 (정적 자산 그대로 서빙)**

```js
import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  build: { outDir: 'dist' },
});
```

- [ ] **Step 5: 개발 서버로 동작 검증**

Run:
```bash
npm run dev
```
Expected: 로컬 URL 출력. 브라우저로 열어 **스모크 체크리스트 전체 1회 수행** → 전부 기존과 동일해야 함.

- [ ] **Step 6: 프로덕션 빌드 검증**

Run:
```bash
npm run build
npm run preview
```
Expected: `dist/` 생성, preview에서도 스모크 통과.

- [ ] **Step 7: 커밋**

```bash
git add package.json package-lock.json vite.config.js index.html
git commit -m "build: introduce Vite without changing app behavior"
```

- [ ] **Step 8: PROGRESS.md 갱신 + (선택) Netlify 빌드 설정**

Netlify: 빌드 명령 `vite build`, 배포 폴더 `dist`. 먼저 브랜치/프리뷰 배포로 확인 후 운영 반영.

---

## Task B2: 첫 자동 테스트 — 순수 로직 추출 (getRiskLevelFromScore)

**Files:**
- Create: `src/lib/risk-level.js`
- Create: `tests/risk-level.test.js`
- Create: `vitest.config.js`
- Modify: `teacher/t-overview.js` (함수를 추출 모듈에서 import해 재노출 — 동작 동일)

> 목적: 위험도 계산 로직에 회귀 방지 테스트를 건다. **동작 동일**해야 한다(현재 `RiskLevels`: 9-10 excellent / 7-8 good / 5-6 normal / 3-4 attention / 1-2 danger / 범위밖 normal).

- [ ] **Step 1: (사용자 확인) t-overview.js에서 순수 함수 추출 계획 설명 및 동의**

"`getRiskLevelFromScore`와 `RiskLevels`를 `src/lib/risk-level.js`로 옮기고, t-overview.js는 그걸 import해 기존처럼 `window.getRiskLevelFromScore`로 노출한다. 외부 동작은 100% 동일"을 설명하고 동의 받기.

- [ ] **Step 2: 실패하는 테스트 작성**

`tests/risk-level.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { getRiskLevelFromScore } from '../src/lib/risk-level.js';

describe('getRiskLevelFromScore', () => {
  it('maps scores to risk levels (현재 동작 고정)', () => {
    expect(getRiskLevelFromScore(10)).toBe('excellent');
    expect(getRiskLevelFromScore(9)).toBe('excellent');
    expect(getRiskLevelFromScore(8)).toBe('good');
    expect(getRiskLevelFromScore(7)).toBe('good');
    expect(getRiskLevelFromScore(6)).toBe('normal');
    expect(getRiskLevelFromScore(5)).toBe('normal');
    expect(getRiskLevelFromScore(4)).toBe('attention');
    expect(getRiskLevelFromScore(3)).toBe('attention');
    expect(getRiskLevelFromScore(2)).toBe('danger');
    expect(getRiskLevelFromScore(1)).toBe('danger');
  });
  it('범위 밖 점수는 normal로 폴백', () => {
    expect(getRiskLevelFromScore(0)).toBe('normal');
    expect(getRiskLevelFromScore(11)).toBe('normal');
  });
});
```

- [ ] **Step 3: 테스트 실패 확인**

Run: `npm test`
Expected: FAIL — `src/lib/risk-level.js` 없음/미정의.

- [ ] **Step 4: 순수 모듈 작성 (t-overview.js의 현재 값 그대로 복사)**

`src/lib/risk-level.js`:
```js
export const RiskLevels = {
  excellent: { name: '매우 건강함', range: [9, 10], color: '#00BCD4', description: '모든 영역에서 건강한 적응' },
  good:      { name: '건강함',     range: [7, 8],  color: '#8BC34A', description: '대부분 영역에서 적절한 적응' },
  normal:    { name: '성장중',     range: [5, 6],  color: '#F9A825', description: '자연스러운 발달 과정' },
  attention: { name: '관심 필요',  range: [3, 4],  color: '#F57C00', description: '세심한 관심과 지원이 필요' },
  danger:    { name: '집중 지원',  range: [1, 2],  color: '#F44336', description: '전문적인 집중 지원 필요' },
};

export function getRiskLevelFromScore(score) {
  for (const [level, info] of Object.entries(RiskLevels)) {
    if (score >= info.range[0] && score <= info.range[1]) return level;
  }
  return 'normal';
}
```

- [ ] **Step 5: 테스트 통과 확인**

Run: `npm test`
Expected: PASS (12 assertions).

- [ ] **Step 6: t-overview.js를 추출 모듈로 위임 (동작 동일 유지)**

`teacher/t-overview.js`의 `const RiskLevels = {...}` 정의와 `function getRiskLevelFromScore(...)` 정의를 제거하고, 파일 상단에서 import 후 전역 노출:
```js
import { RiskLevels, getRiskLevelFromScore } from '../src/lib/risk-level.js';
window.getRiskLevelFromScore = getRiskLevelFromScore;
```
⚠️ 단, t-overview.js가 모듈로 로드돼야 import가 동작한다. 모듈 전환이 다른 전역 의존을 깨지 않는지 **스모크 체크리스트로 검증**. 깨지면 즉시 `git revert`하고 사용자와 대안 논의(예: 이 위임은 페이즈 C에서 t-overview 화면 이전 시 함께).

- [ ] **Step 7: 스모크 검증**

교사 대시보드의 위험도 점수/색상이 기존과 동일하게 표시되는지 확인.

- [ ] **Step 8: 커밋**

```bash
git add src/lib/risk-level.js tests/risk-level.test.js vitest.config.js teacher/t-overview.js
git commit -m "test: extract and lock risk-level logic with characterization tests"
```

`vitest.config.js`:
```js
import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { environment: 'node' } });
```

- [ ] **Step 9: PROGRESS.md 갱신**

---

## Task B3: 깨끗한 앱 셸 (공통 레이아웃 골격)

**Files:**
- Create: `src/shell/app-shell.css` (스코프드, `!important` 0개)
- Create: `src/shell/app-shell.js` (셸 렌더/마운트)
- Modify: `index.html` (셸 컨테이너 추가, 플래그로 신·구 전환)

> 목적: 모든 화면이 공유하는 헤더/네비/콘텐츠 컨테이너를 `!important` 없는 새 CSS로 만든다. 기존 `24~27-header-force-*.css`를 **대체할** 후보지만, 삭제는 화면 이전이 끝난 뒤(페이즈 C 말미).

- [ ] **Step 1: (사용자 확인) 셸 설계안 제시 및 동의**

새 헤더/네비/컨테이너의 구조와 클래스 네이밍(예: `.app-shell`, `.app-shell__header`)을 제시하고, 어느 화면을 첫 시범 대상으로 할지 합의.

- [ ] **Step 2: 기존 헤더 마크업/스타일 조사 (코드 읽기)**

`index.html`의 헤더 영역과 `css/24~27-header-*.css`, `css/20-unified-tab-headers.css`를 읽어 현재 헤더가 차지하는 역할(요소, 이벤트 핸들러, i18n 키)을 목록화한다. **핸들러/키는 그대로 재사용**해야 함(기능 불변).

- [ ] **Step 3: 스코프드 셸 CSS 작성**

`src/shell/app-shell.css` — 모든 규칙을 `.app-shell` 하위로 스코프, `!important` 사용 금지. (구체 스타일은 Step 2 조사 결과에 맞춰 작성)

- [ ] **Step 4: 셸 마운트 코드 작성**

`src/shell/app-shell.js` — 셸 DOM을 만들고, 기존 화면 콘텐츠를 `.app-shell__content`에 담는다. 기존 이벤트 핸들러/전역 함수를 그대로 연결(새로 만들지 않음).

- [ ] **Step 5: 플래그로 신·구 셸 전환 가능하게 index.html 수정**

`?shell=new` 같은 쿼리 플래그 또는 localStorage 토글로, 한 화면만 새 셸로 렌더 가능하게 한다. 기본값은 기존 셸(안전).

- [ ] **Step 6: 시범 화면 1개를 새 셸로 렌더해 비교**

합의한 시범 화면을 새 셸로 띄워 → 기존과 시각적으로 동등 이상 + **스모크 항목 통과** + 셸 CSS에 `!important` 0개 확인.

- [ ] **Step 7: 커밋 + PROGRESS.md 갱신**

```bash
git add src/shell/ index.html
git commit -m "feat(shell): add scoped app shell behind a flag (no behavior change)"
```

---

# 페이즈 C — 화면 단위 점진 이전 (반복 템플릿)

> 아래 절차를 **화면마다 1회씩** 반복한다. 각 화면이 독립 커밋. 권장 순서(저위험→고위험):
> 1) login-screen → 2) student-dashboard → 3) student-profile → 4) teacher-dashboard → 5) teacher 상세/리포트 → 6) 검사 모듈(감정·HTP·SCT·걱정·성격·관계)
>
> 각 화면의 구체 코드는 이전 시점에 해당 화면을 조사해서 채운다(사전 작성 불가 — 조사 스텝으로 명시). **로직은 절대 손대지 않는다.**

## Task C-템플릿: [화면이름] 이전

**Files (이전 시 확정):**
- Modify: 해당 화면 마크업 (`index.html` 또는 생성 JS)
- Create: `src/screens/[화면이름]/[화면이름].css` (스코프드)
- Modify: 해당 화면의 기존 CSS에서 `!important` 규칙 제거

- [ ] **Step 1: (사용자 확인) 이 화면 이전 + 원하는 새 레이아웃 합의**

대상 화면, 바꾸려는 레이아웃(배치) 의도, 보존해야 할 동작을 사용자와 확인한다.

- [ ] **Step 2: 화면 의존성 조사 (코드 읽기)**

이 화면을 그리는 HTML, 적용 CSS 파일/규칙, 연결된 이벤트 핸들러·전역 함수·i18n 키·localStorage 키를 모두 목록화. 이것이 "보존해야 할 동작"의 명세가 된다.

- [ ] **Step 3: 새 셸 안에 깨끗한 마크업 + 스코프드 CSS로 레이아웃 재작성**

마크업 구조와 스타일만 새로 작성. **모든 버튼/입력은 Step 2에서 찾은 기존 핸들러·함수를 그대로 호출**한다. `!important` 사용 금지.

- [ ] **Step 4: 기능 보존 검증 (스모크)**

스모크 체크리스트의 해당 화면 항목 + 인접 항목 수행. "예전과 똑같이 작동"해야 통과. 자동 테스트 있으면 `npm test`도 실행.

- [ ] **Step 5: 이 화면이 쓰던 `!important` 규칙 제거**

이전 완료된 화면에 한해, 대응되던 `force/override` 규칙을 제거하고 다시 스모크. (다른 화면이 같은 규칙에 의존하면 그 화면 이전까지 보류)

- [ ] **Step 6: 커밋 + PROGRESS.md 갱신**

```bash
git add <변경 파일들>
git commit -m "refactor(layout): migrate [화면이름] to scoped shell (no behavior change)"
```
PROGRESS.md에 "이전 완료: [화면이름]" 기록, 다음 화면 명시.

## Task C-말미: 잔여 `!important` 정리 & 구 셸 제거

- [ ] 모든 화면 이전 완료 후, 더 이상 참조되지 않는 `css/24~27-header-force-*.css` 등을 제거하고 전체 스모크 1회.
- [ ] 신·구 셸 전환 플래그 제거, 새 셸을 기본값으로.
- [ ] 커밋 + PROGRESS.md에 페이즈 C 완료 기록.

---

# 새 기능 추가 (토대 완성 후)

새 화면/기능은 **처음부터 새 셸 + `src/` 하위 격리 모듈**로 작성한다. 기존 전역(`window.*`)에 새로 붙이지 않는다. 기능 추가는 레이아웃 이전과 **별개 커밋**으로 분리한다. (구체 계획은 기능이 정해지면 별도 spec/plan으로.)

---

## 완료 정의 (Definition of Done)

- 페이즈 A: git 안전망 + 스모크 체크리스트 존재, 원본 커밋됨.
- 페이즈 B: `npm run dev/build`로 앱이 기존과 동일하게 동작, 첫 자동 테스트 통과, 스코프드 앱 셸 1화면 검증.
- 페이즈 C: 전 화면이 새 셸로 이전, 레이아웃 재정비 완료, `!important` 대폭 감소, **모든 스모크 항목이 원본과 동일하게 통과**.
- 전 구간: 기능 동작 무변경, 모든 변경이 작은 커밋으로 되돌리기 가능.
