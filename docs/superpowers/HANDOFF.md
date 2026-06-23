# 세션 핸드오프 문서 (HANDOFF)

> 이 파일은 **다른 Claude 계정·Codex·새 세션**이 바로 이어서 작업할 수 있도록 작성된 자체완결 안내서다.
> 마지막 업데이트: 2026-06-21
> 최신 커밋: `21a8c00` (docs: record teacher management shell and school cards React conversion)

---

## 0. 새 세션이 시작하는 법 (반드시 순서대로)

```bash
git log --oneline -10          # 최신 커밋 확인
node tools/check-syntax.mjs    # 문법 OK 확인
npx vitest run                 # 372/372 통과 확인
```

이 세 가지가 모두 정상이면 아래 "다음 할 일"로 바로 진행한다.

---

## 1. 현재 앱 구조 (하이브리드 React + Classic JS)

```
index.html
  ├── <script defer> 30개+ — Classic JS 파일 (데이터 로딩, 비즈니스 로직 소유)
  └── <script type="module"> — src/data/index.js (ESM 진입점)
            │
            ├── window.MaumData    — Firestore 저장소 계층 브릿지
            ├── window.AppState    — 앱 상태 브릿지
            ├── window.MaumRouter  — 라우터 브릿지
            └── window.mount*      — React 컴포넌트 마운트 함수들
```

**핵심 패턴 (모든 교사 탭에 적용됨):**
```
Classic JS renderXxxTab()
  1. mountTeacherXxxView(contentArea, { props... })  ← React 렌더 (flushSync)
  2. DOM ID들이 즉시 생성됨
  3. initXxx() 또는 loadXxx() 호출 → #id에 데이터 채움
```

---

## 2. 완료된 작업 요약

### React 컴포넌트 현황 (`src/ui/`)

| 탭/화면 | 컴포넌트 | 상태 |
|---|---|---|
| 교사 - 오늘마음날씨 | `teacher-today/TeacherTodayView.jsx` | ✅ 셸+데이터 props 전달 |
| 교사 - 학생관리 | `teacher-students/TeacherStudentsView.jsx` | ✅ 셸+행 데이터 React |
| 교사 - 검사결과 | `teacher-tests/TeacherTestsView.jsx` | ✅ 셸+표/위험목록 React |
| 교사 - 상담관리 | `teacher-counseling/TeacherCounselingView.jsx` | ✅ 셸 (내용은 classic) |
| 교사 - 수업아이디어 | `teacher-resource-share/TeacherResourceShareView.jsx` | ✅ 셸+목록 React |
| 교사 - 성장추이 | `growth-trend/GrowthTrend.jsx` | ✅ 완전 React (useState+useEffect) |
| 교사 - 설정 | `teacher-settings/TeacherSettingsView.jsx` | ✅ 셸+UI React |
| 교사 - 감정분석 | `teacher-analysis/TeacherAnalysisView.jsx` | ✅ 셸 (차트/데이터는 classic) |
| 교사 - 교우관계 | `teacher-relationships/TeacherRelationshipsView.jsx` | ✅ 셸 (데이터는 classic) |
| 교사 - 학교관리 | `teacher-school-mgmt/TeacherSchoolMgmtView.jsx` | ✅ 셸+학교카드 React |
| 교사 - 고민망원경 | `teacher-worry-board/TeacherWorryBoardView.jsx` | ✅ 셸 (#teacher-worry-board classic) |
| 교사 - 교사관리 | `teacher-management/TeacherManagementView.jsx` | ✅ 셸 (#t-management classic) |
| 학생 - 대시보드 | `student-shell/StudentDashboardShell.jsx` | ✅ 셸 |
| 학생 - 프로필 | `student-profile/StudentProfileShell.jsx` | ✅ 셸 (탭 내용은 classic) |
| 로그인 | `login/LoginScreen.jsx` | ✅ 완전 React |
| 감정나침반 플로우 | `emotion-flow/EmotionFlowShell.jsx` | ✅ 셸 |
| 검사 모듈 6종 셸 | `legacy-test-modules/`, 각 `*-module/` | ✅ 셸 (로직은 classic) |

### 완료된 인프라
- **Firestore 저장소 계층 (Phase 3)**: 전체 완료. `src/data/*-repository.js` 11개.
- **콜백 prop 패턴 (Phase 10)**: 모든 교사 컴포넌트 적용 완료.
- **죽은 코드 제거**: window.* 10개, 함수 선언 107개+, CSS 28규칙 제거.
- **URL hash sync (Phase 13a-v1)**: `src/app/router.js`에 구현.

---

## 3. 다음 할 일 (우선순위 순)

### A. 새 기능 추가 (언제든지 가능, 권장)
현재 상태에서 새 기능은 바로 추가 가능하다.

**React인 부분에 추가:**
- `src/ui/teacher-*/` JSX 파일 수정
- 예: 교사 오늘탭에 새 카드 추가 → `TeacherTodayView.jsx`

**Classic JS 부분에 추가:**
- `teacher/t-*.js`, `*-module.js` 파일 수정
- 기존 방식 그대로 innerHTML/DOM 조작

**완전히 새 탭 추가:**
1. `src/ui/새탭이름/NewTabView.jsx` 생성
2. `src/ui/새탭이름/mount.js` 생성 (기존 mount.js 복붙)
3. `src/data/index.js`에 import + `window.mountNewTabView = ...` 추가
4. `teacher/t-main.js`에 `renderNewTab()` 함수 + `loadTab()` switch case 추가

---

### B. 교사 관리 탭 내부 React 전환 (중간 난이도)

**현재 상태:**
- `TeacherManagementView` 셸 있음 → `#t-management` 렌더
- `t-teacher-management.js`의 `createTeacherManagementHTML()`이 `#t-management` innerHTML 전체 교체

**목표:** `createTeacherManagementHTML()` 제거, React가 전체 HTML 렌더

**작업 파일:**
- `src/ui/teacher-management/TeacherManagementView.jsx` — JSX로 전체 UI 작성
- `teacher/t-teacher-management.js` — `createTeacherManagementHTML()` 제거, mount 호출로 교체
- `teacher/t-main.js` — `renderTeacherManagementTab()` 업데이트

**주의사항:**
- 모달 3개 (add/edit/delete) 에 inline `onclick="functionName()"` 있음 → callback props로 전환
- `#teacher-table-body` 행들은 `filterTeachers()`가 innerHTML로 채움 → props로 전환 가능
- `setupTeacherManagementEvents()` 이벤트 리스너들 → useEffect 또는 callback props로

---

### C. Phase 11 — 검사 모듈 React 전환 (높은 난이도, 큰 작업)

각 모듈은 독립적이므로 하나씩 완료 후 커밋.
**권장 순서:** SCT → HTP → 성격검사 → 교우관계 → 고민게시판

**각 모듈 전환 패턴:**
1. `src/ui/[모듈명]/[모듈명]Shell.jsx`에 전체 화면 JSX 작성
2. 데이터 로딩을 `useEffect`로 이전
3. 상태를 `useState`로 관리
4. `window.*` 직접 호출 제거

**파일 목록:**
| 모듈 | Classic JS 파일 | React 셸 |
|---|---|---|
| SCT | `src/tests/sct-module.js` | `src/ui/sct-module/SctModuleShell.jsx` (셸만 있음) |
| HTP | `src/tests/htp-module.js` | `src/ui/htp-module/HtpModuleShell.jsx` (셸만 있음) |
| 성격검사 | `personality-module.js` | `src/ui/personality-module/PersonalityModuleShell.jsx` (셸만 있음) |
| 교우관계 | `relationship-module.js` | `src/ui/relationship-module/RelationshipModuleShell.jsx` (셸만 있음) |
| 고민망원경 | `worry-module.js` | `src/ui/worry-module/WorryModuleShell.jsx` (셸만 있음) |

---

### D. Phase 9 — 학생 프로필 탭 콘텐츠 React 전환 (높은 난이도)

**현재 상태:**
- `StudentProfileShell.jsx` 셸 있음 (4개 탭 DOM ID 보존)
- `student-dashboard.js` (~6000줄)이 탭 내용 전체 innerHTML로 채움

**4개 탭:**
- `#emotion-history` — 감정기록 차트+달력+통계 (복잡)
- `#test-history` — 검사기록 목록 (중간)
- `#badges-collection` — 배지 목록 (비교적 단순)
- `#settings` — 이미 React 셸에서 정적 HTML 렌더됨 ✅

**권장 전환 순서:** badges → test-history → emotion-history

---

### E. Phase 13 — 브릿지 제거 (가장 나중에)

완전한 React SPA 완성 단계. Phase 11/9 완료 후 진행.
- `window.MaumData` → ESM import로 교체
- `window.AppState` → React Context로 교체
- `window.MaumRouter` → React Router로 교체
- `index.html` 30개+ `<script>` → 단일 `src/app/main.js`

---

## 4. 절대 규칙 (요약)

1. **동작은 절대 바뀌지 않는다** — 마크업/구조만 바꾸고 로직은 그대로
2. **코드 제거 전 반드시**: `grep -rn "함수명"` 으로 참조 0 확인
3. **수정 후 반드시**: `node tools/check-syntax.mjs` + `npx vitest run`
4. **커밋은 작게** — 탭 하나, 기능 하나 단위로
5. **`?shell=new` 관련 코드는 건드리지 않는다** (일시 정지 상태)
6. `npm run build`만으로는 문법 검사 불충분 — 반드시 `check-syntax.mjs` 사용

---

## 5. 자주 쓰는 패턴 레퍼런스

### 새 교사 탭 셸 만들기 (복사해서 쓰면 됨)

**`src/ui/새탭/NewView.jsx`:**
```jsx
import React from 'react';

export function NewView({ needsFilter = false, onSomeAction = () => window.someAction?.() }) {
  if (needsFilter) {
    return <div>필터를 선택해주세요</div>;
  }
  return (
    <div>
      <div className="analysis-header teacher-header-unified app-shell__teacher-header">
        <h2>탭 제목</h2>
      </div>
      <div id="dynamic-content-id">
        <div className="loading-spinner" />
      </div>
    </div>
  );
}
```

**`src/ui/새탭/mount.js`:**
```js
import React from 'react';
import { flushSync } from 'react-dom';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';
import { NewView } from './NewView.jsx';

export function mountNewView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return null;
  const root = getOrCreateSharedRoot(el);
  flushSync(() => root.render(React.createElement(NewView, opts)));
  return root;
}
```

**`src/data/index.js`에 추가:**
```js
import { mountNewView } from '../ui/새탭/mount.js';
// ...
window.mountNewView = mountNewView;
```

**`teacher/t-main.js` renderXxx() 안에:**
```js
if (typeof window.mountNewView === 'function') {
  window.mountNewView(contentArea, { needsFilter, onSomeAction: localFunction });
} else {
  contentArea.innerHTML = '<div id="dynamic-content-id">...</div>'; // fallback
}
```

---

## 6. 검증 명령어

```bash
node tools/check-syntax.mjs   # 문법 검사 (필수, 코드 수정 후)
npx vitest run                 # 단위 테스트 (372개 통과해야 함)
npm run build                  # 빌드 에러 확인 (ESM 부분만)
npm run dev                    # 개발 서버 (http://localhost:5173)
node tools/scan-dead-window-fns.mjs  # 죽은 window.* 스캔
```

---

## 7. 핵심 파일 위치

| 역할 | 파일 |
|---|---|
| 교사 탭 라우팅 | `teacher/t-main.js` |
| 교사 오늘탭 데이터 | `teacher/t-today.js` |
| 교사 분석탭 데이터 | `teacher/t-analysis.js` |
| 교사 교우관계 데이터 | `teacher/t-relationship.js` |
| 교사 상담 데이터 | `teacher/t-counseling.js` |
| 교사 교사관리 | `teacher/t-teacher-management.js` |
| 학생 대시보드 전체 | `student-dashboard.js` (~6000줄) |
| 앱 진입점 (ESM) | `src/data/index.js` |
| React 컴포넌트들 | `src/ui/` |
| Firestore 저장소 | `src/data/*-repository.js` |
| 라우터 | `src/app/router.js` |
| 공용 유틸 | `shared/legacy-utils.js` |
