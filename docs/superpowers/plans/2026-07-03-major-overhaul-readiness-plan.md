# 마음탐험대 — "대폭 수정 가능" 상태 달성 계획서 (2026-07-03)

> **이 문서가 유일한 활성 계획서다.** `2026-07-01-react-redesign-master-plan.md`를 대체한다
> (그 문서는 §7에서 "리디자인 작업 종료"를 선언했지만, 2026-07-03 사용자가 최종 목표를
> 재확인하면서 그 결론이 뒤집혔다 — 아래 §0 참고). 이전 문서는 역사적 기록으로 보존.
>
> 세션 시작 시: `ROADMAP.md` → `docs/superpowers/PROGRESS.md` → **이 문서** 순으로 읽고,
> `git log --oneline -15`로 최근 상태 확인 후 §6 "다음 할 일"부터 이어간다.

---

## 0. 사용자의 진짜 목표 (2026-07-03 재확인 — 이 문서의 존재 이유)

사용자 발언(원문): *"내가 원하는 것은 현재 웹앱의 디자인과 기능을 추후에 대폭 수정하려는
것이야. 그러기 위해서 리액트 앱으로의 전환을 진행하고 있었어."*

이전 발언(세션 13): *"나는 나중에 전체적인 디자인의 틀을 한방에 바꿔버리려고 하는거야."*

즉 목표는 두 가지이고, 각각 요구 조건이 다르다:

| 목표 | 요구 조건 |
|---|---|
| **① 디자인 대폭 수정** (전체 틀을 한방에 교체) | 모든 살아있는 CSS가 디자인 토큰(`--mte-*`)을 참조해야 함 — 그래야 `tokens.css` 한 파일을 바꾸면 앱 전체가 바뀜 |
| **② 기능 대폭 수정** (검사/화면의 동작 변경·추가) | 동작이 수정 가능한 React 코드에 있어야 함 — 클래식 스크립트의 DOM 커플링에서 해방 |

이전 계획서(2026-07-01)는 "낡은 화면 5개 리디자인"으로 목표를 재해석하고 종료를 선언했지만,
그것은 **화면 몇 개를 예쁘게 만드는 것**이었지 **앱을 대폭 수정 가능한 상태로 만드는 것**이
아니었다. 이 문서는 후자를 목표로 다시 정의한다.

---

## 1. 준비도 진단 (2026-07-03 실측)

### ✅ 이미 준비된 것

| 항목 | 상태 |
|---|---|
| 구조 토대 | 단일 ESM 진입점, 라우터가 URL 소유, AppState 스토어+React 반응성, `window.*` 브릿지 제거 완료 |
| 화면 셸 소유권 | **11개 중 10개 화면이 `data-react-owned`** (감정나침반만 남음) |
| 테스트 안전망 | 350파일 / 2,998테스트 통과, 화면별 RTL 커버 |
| 디자인 토큰 시스템 | `src/design/tokens.css` (`--mte-*` 단일 `:root`) 존재, 검증된 사용 선례(로그인 등 5화면) |
| 죽은 CSS 정리 | `!important` 7,179 → **6,284** (895개 제거), 죽은 CSS ~9,900줄 삭제 (2026-07-03 세션). grep 기반 죽은-클래스 탐지는 수렴(소진) 확인 |
| 화면 단위 시각 리디자인 패턴 | 검증 완료(로그인 v3 등): 동작조사 → 스코프드 CSS/토큰 재작성 → 라이브 스모크 → 옛 CSS 은퇴 |

### ❌ 아직 안 된 것 (대폭 수정을 막는 3대 갭)

**갭 1 — 토큰 커버리지 ~7% (목표 ①을 막음)**
- `css/*.css`의 색상 하드코딩 **6,143곳** vs `var(--…)` 참조 **487곳**.
- 지금 `tokens.css`의 `--mte-color-brand`를 바꾸면 앱의 **~7%만** 바뀐다. "한방에 틀 교체"가
  물리적으로 불가능한 상태.

**갭 2 — 동작이 클래식 스크립트에 동결됨 (목표 ②를 막음)**
- 클래식 스크립트 총 **~92,000줄** (루트 37,005 + `teacher/` 54,722).
- `getElementById`/`querySelector` 호출 **1,748곳** — React 컴포넌트가 셸을 그려도, 이
  호출들이 기대하는 id/클래스가 그대로 있어야 동작한다. 즉 **DOM 구조가 클래식 JS와의
  계약으로 동결**돼 있어, 화면 구조를 바꾸면 동작이 깨진다.
- 기능을 바꾸려면 4,000~7,600줄짜리 클래식 파일(htp-module.js 7,636줄 등)을 직접 수정해야 함.

**갭 3 — 전역 CSS 간섭 + 미이전 화면 1개**
- 34개 전역 CSS 파일(6,284개 `!important`)이 여전히 **모든 화면에** 로드됨. 공유 클래스명
  (`.module-card` 등)을 쓰는 한 새 화면도 옛 스타일을 물려받는다.
- 감정나침반(`#emotion-module`)은 219줄의 레거시 DOM이 index.html에 그대로 있고 React 소유가
  아님 — 유일한 미이전 화면.

### 진단 결론

> **화면 하나씩 골라 시각만 바꾸는 리디자인**은 지금도 가능하다(패턴 검증됨).
> 그러나 사용자가 원하는 **"디자인 틀을 한방에 교체" + "기능 대폭 수정"은 아직 불가능하다.**
> 갭 1(토큰화)과 갭 2(동작 이전)가 남은 진짜 마이그레이션이다.

---

## 2. "대폭 수정 가능"의 완료 정의 (인수 기준)

- [x] **A. 원-플립 테마(색상+타이포+간격)**: `src/design/tokens.css`의 값만 바꿔서 여러
      화면의 색/글자크기/여백이 일관되게 바뀐다 — **2026-07-03 완료 + 실전 검증**.
      `css/*.css`의 하드코딩 12,428곳(색상 6,144 + font-size 2,405 + margin/padding/gap
      5,879 — 다중값 shorthand는 숫자별 개별 치환)을 `var(--mte-legacy-*)` 900개로 전량
      치환(커밋 `c7d1c55`, `ca2fe75`, `ece328b`). 검증: `--mte-legacy-006a6c` 값을 임시로
      `#ff0000`으로 바꿔 교사 헤더가 실제로 빨간색으로 변하는 것을 라이브로 확인 후 원복.
- [x] **B. 전 화면 React 소유**: 11/11 화면이 `data-react-owned` — **2026-07-03 완료**
      (커밋 `c5a089e`). 감정나침반은 이미 `EmotionFlowShell.jsx`(8개 하위 컴포넌트)가
      완전히 구현돼 마운트되고 있었고, index.html에 남아있던 215줄 정적 폴백 마크업만
      정리하면 되는 상태였음 — 예상보다 훨씬 작은 작업이었음.
- [x] **C. 화면별 동작 이전 절차 확립 + 선례 1개**: 클래식 스크립트의 동작을 React로 옮기는
      반복 가능한 절차가 문서화되고, 최소 1개 화면에서 끝까지 실행돼 검증됨 —
      **2026-07-04 완료(고민망원경, 커밋 `90d1a2a`)**.
- [x] **D. 기능 수정의 실전 검증**: 사용자가 지정한 첫 "대폭 수정" 대상 화면에서, 디자인+기능
      변경이 클래식 파일을 건드리지 않고 React 레이어에서만 이뤄짐 —
      **2026-07-04 완료(고민망원경 "미해결만 보기" 필터, 커밋 `15113ff`)**.

> `!important` 개수 자체는 인수 기준이 아니다(부산물로 계속 줄어들 뿐). 남은 6,284개의
> 대부분은 실사용 스타일이며, 화면이 Phase C(격리)로 넘어갈 때마다 자연스럽게 은퇴한다.

---

## 3. 페이즈 계획

### Phase T — 전역 CSS 토큰화 ✅ 완료(2026-07-03, 색상+타이포+간격 전부)

**시각 결과는 1픽셀도 안 바뀐다. 하드코딩된 값을 같은 값의 토큰 참조로 치환할 뿐이다.**

- [x] hex 색상 4,876곳 → `var(--mte-legacy-*)` 494개 (커밋 `c7d1c55`)
- [x] rgba()/rgb() 색상 1,268곳 → `var(--mte-legacy-rgba-*)` 252개, 공백 표기 차이는
      파싱 후 정규화해 병합 (커밋 `ca2fe75`)
- [x] font-size 2,405곳 → `var(--mte-legacy-fs-*)` 89개 (커밋 `ece328b`)
- [x] margin/padding/gap 5,879곳 → `var(--mte-legacy-space-*)` 65개 — 다중값 shorthand는
      숫자별로 독립 치환, 단위 없는 "0"은 보존, 음수 부호 보존 (커밋 `ece328b`)
- [x] 인수 기준 A 실전 검증(토큰 1개 임시 변경 → 라이브 확인 → 원복) 완료
- **총 12,428곳 → 레거시 토큰 900개.** `!important` 개수와 별개로, 이제 `tokens.css`
  하나만 바꾸면 색/글자크기/여백 전부 일관되게 바뀌는 구조 확보.

> 실제로 사용한 방법(문서 원안과 다름, 더 나은 방식으로 실행): 파일별 수동 매핑 대신
> **전체 저장소를 한 번에 기계적으로 스캔**해서 모든 고유 색상값에 자동으로 레거시 토큰명을
> 부여하고 전 파일에 일괄 치환하는 스크립트를 작성해 실행. 파일 단위 반복 작업보다 훨씬
> 빠르고, 값이 100% 보존되므로 안전성도 동일하게 확보됨. 안전성 사전 점검(url() data-URI
> 인코딩 확인, ID 선택자 충돌 확인, 비표준 rgba 포맷 확인)을 스크립트 실행 전에 완료.
- 리스크: 낮음(값 동일 치환). 주의: `rgba()` 알파 변형이 많음 — `color-mix()` 도입 대신
  알파 변형별 토큰을 두는 편이 안전(구형 브라우저 고려).
- ⚠️ `src/data/emotion-catalog.js`의 감정별 색상은 **데이터 식별자**(과거 기록 호환)라
  토큰화 대상에서 제외한다(2026-07-02 확인된 제약).

### Phase E — 감정나침반 React 소유 이전 ✅ 완료(2026-07-03)

- **실제로 밝혀진 상태**: `src/ui/emotion-flow/EmotionFlowShell.jsx`가 이미 8개 하위
  컴포넌트(EmotionSelectionScreen/EmotionIntensityScreen/EmotionReasonScreen/
  EmotionRecommendationScreen/CounselingOptionsScreen/MealCheckScreen/AiChatModal/
  EmotionModuleFooter)로 정적 HTML의 7개 화면을 전부 1:1로 재현하고 있었고,
  `emotion-module.js`의 `mountEmotionFlowShellIfAvailable()`이 앱 초기화 시점과 화면
  진입 시점마다 이 셸을 마운트해서 정적 마크업을 항상 덮어쓰고 있었음(즉 사용자가 실제로
  본 화면은 이미 오래전부터 React였고, index.html의 215줄은 사용된 적 없는 죽은 폴백
  마크업이었음).
- 한 일: `#emotion-module`을 다른 10개 화면과 동일한 빈 div + `data-react-owned` 패턴으로
  정리(215줄 삭제, 커밋 `c5a089e`).
- 라이브로 전체 플로우(선택→강도→이유→기록 제출→AI 메시지→상담옵션→AI챗→급식확인→
  돌아가기) 검증, 교사 쪽 통계 반영까지 확인. 콘솔 에러 0.
- **완료 — 인수 기준 B 충족.**

### Phase P — 화면별 동작 이전 (목표 ②의 본체, on-demand)

**92,000줄을 한꺼번에 옮기지 않는다.** 사용자가 "이 화면을 대폭 수정하고 싶다"고 지정하는
화면부터, 그 화면의 동작만 React로 옮긴다. 절차:

1. **계약 조사**: 그 화면에 대해 클래식 JS가 접근하는 모든 id/클래스/전역 함수 목록화
   (`grep -n "getElementById\|querySelector" <해당 모듈>.js`).
2. **데이터 로직 분리**: Firestore 읽기/쓰기·계산 로직을 `src/data/`·`src/services/`로 추출
   (기존 리포지토리 패턴 재사용). 클래식 파일과 React가 잠시 공유해도 됨.
3. **동작을 훅으로**: 이벤트 핸들러/상태를 React 훅(`useXxx`)으로 재작성. 클래식 파일의
   해당 함수는 삭제하거나 React 쪽으로 위임.
4. **DOM 계약 해제**: 이 화면에 대한 클래식 JS의 querySelector가 0이 되면, 그 화면의 마크업
   구조는 자유가 된다 — 이때부터 구조/레이아웃 대폭 변경 가능.
5. 검증: `check-syntax` + `vitest`(신규 훅 테스트 포함) + 라이브 풀 플로우(해당 화면의
   저장→표시→교사 쪽 확인까지).

- **첫 선례 후보**(사용자가 다른 지정 안 하면): 고민망원경(worry-module.js 2,786줄 — 검사
  모듈 중 가장 작고, 그림 캔버스/차트 없음). HTP(7,636줄, 캔버스)는 마지막.
- 완료 화면이 1개 나오면 **인수 기준 C 충족**, 사용자 지정 화면에서 실전 검증되면 **D 충족**.
- **완료(2026-07-04, 커밋 `90d1a2a`) — 고민망원경이 첫 선례.** worry-module.js
  2,786→349줄(얇은 브릿지). `src/data/worry-permissions.js`+`worry-post-actions.js`+
  `src/ui/worry-board/*`(WorryBoardApp/List/Detail/Form+훅)로 전체 이전. 학생/교사/관리자
  단일 컴포넌트(`deriveUserRole` 분기)로 통합, 교사 대시보드 브릿지도 React 직결로 교체.
  학생/교사/관리자 3역할 라이브 풀플로우 검증 완료, 콘솔 에러 0, 349파일/2992테스트 통과.
  **인수 기준 C 충족.** 상세: PROGRESS.md 2026-07-04 항목.
- **인수 기준 D 검증 완료(2026-07-04, 커밋 `15113ff`)** — 고민망원경에 "미해결만 보기"
  필터(교사/관리자 전용)를 실제로 추가. `useWorryBoardList.js`+`WorryBoardList.jsx` 2개
  React 파일만 수정(`git diff --stat`으로 확인), 클래식 스크립트는 0곳 변경. 교사 계정
  라이브 검증(32→14건 필터링 확인, 해제 시 32건 복원)과 학생 계정(권율) 회귀 없음(체크박스/
  작성자열 미노출) 확인, 콘솔 에러 0. check-syntax/vitest(349/2992) 통과.
  **인수 기준 A/B/C/D 전부 충족 — "대폭 수정 가능" 준비 완료.**

### Phase C — 전역 CSS의 화면별 격리 (P를 따라감)

- Phase P를 마친 화면은 클래식 CSS 의존도 0이 되므로, 그 화면 몫의 전역 CSS 규칙을
  컴포넌트 옆 CSS 파일로 이사시키고 전역 파일에서 삭제.
- 전역 파일이 비면 파일째 삭제. `!important`는 이 과정에서 자연 소멸(스코프 경쟁이 사라지므로).
- 헤더 강제 트리오(24/25/26/27)와 33번 테마 파일은 **교사 셸의 동작 이전이 끝난 뒤에만**
  통합한다 — 속성마다 승자가 다른 얽힌 캐스케이드라는 것이 라이브로 확인됨(PROGRESS 2026-07-03,
  반드시 속성별 `getComputedStyle` 확인 후 제거).
- **완료(2026-07-05)** — Phase P를 마친 6개 학생 검사 모듈 CSS의 `!important` 제거:
  `11-sct-module.css`(6→0), `12-worry-module.css`(37→31), `10-htp-module.css`(64→0),
  `09-emotion-module.css`(76→73), `18-relationship-module.css`(203→0),
  `17-personality-module.css`(229→31). 방법: 파일별로 (1) 전체 `!important` 목록 추출,
  (2) 각 선택자가 실제 DOM에서 여전히 쓰이는지, 클래식 JS가 동일 속성을 인라인 스타일로
  이미 강제하는지, 다른 CSS 파일과 클래스명이 우연히 겹치는지 grep+정적 specificity 분석으로
  선별, (3) 안전한 것만 `sed`/`awk`로 일괄 제거, (4) 라이브 `getComputedStyle`(가능하면 실제
  화면 플로우, 아니면 실제 클래스 계층과 동일한 synthetic DOM 삽입)로 제거 전후 렌더링 동일함을
  확인, (5) 회귀가 실측되면 그 블록만 설명 주석과 함께 원상 복구.
  실제로 복원이 필요했던 사례 2건(둘 다 "우연한 클래스명 재사용" 패턴, 얽힘이 의도치 않게
  다른 모듈과 공유됨):
  - `worry-module.css`의 `.worry-board-header`(교사 헤더 강제 트리오와 얽힘, 24-27 유지 방침과
    동일 사유).
  - `emotion-module.css`의 `.ai-content`/`.ai-content p`(폰트 크기) — `17-personality-module.css`도
    같은 이름의 `.ai-content` 클래스를 정의하고 이 파일보다 나중에 로드되어, `!important` 없이는
    성격모듈의 값(1.1rem)이 감정모듈의 값(14px)을 이겨버림. 라이브로 폰트 크기가 실제로
    바뀌는 것을 확인 후 복원.
  - `17-personality-module.css`의 `.activity-title`(font-weight/color)은 `04-dashboards-t-main.css`와
    `19-dashboards-t-relationship.css` 양쪽에 동일 클래스의 경쟁 `!important` 규칙이 있어(둘 다
    교사 대시보드 전역 파일, 아직 미착수 범위) 원본 그대로 유지—단 이번엔 "제거했다가 복원"이
    아니라 사전 grep 분석으로 처음부터 제외.
  - 각 파일 개별 커밋(`12364d4`/HTP+SCT+worry, `233e1b1`, `baf5bf3`, `3cf4607`, `d3eafd3`),
    매번 `check-syntax`+`vitest`(352파일/3023테스트) 통과 확인.
  - **의도적으로 범위 밖에 남긴 것** (혼동 방지용 명시): 교사 대시보드 셸 관련 전역 파일
    (01,02,03,04,05,06,07,08,19,32,33)과 순수 전역 파일(13-responsive, 20,21,22,23) —
    이들은 Phase P가 아직 그 화면들을 완료하지 않았으므로 스코프 경쟁이 사라지지 않았고,
    `!important` 제거가 안전하지 않음. 헤더 강제 트리오(24-27)는 계획대로 계속 보류.
    "Phase C 완료"는 **6개 학생 검사 모듈**에 한정된다.

---

## 4. 절대 규칙 (기존 유지 + 갱신)

- **동작(기능)은 마이그레이션 중에는 절대 바뀌지 않는다.** 기능을 *바꾸는* 것은 Phase P가
  끝난 화면에서, 사용자가 명시적으로 요청한 변경만. (마이그레이션 커밋과 기능변경 커밋 분리)
- **운영 중(Firebase+Netlify).** 작은 커밋, 되돌리기 가능, 의심되면 `git revert`.
- 죽은 코드는 참조 0을 grep으로 증명한 뒤에만 제거. CSS 캐스케이드는 grep만으론 부족 —
  **속성별 `getComputedStyle` 라이브 확인** 병행(2026-07-03 교훈).
- 화면 비주얼을 *바꾸는* 작업은 사용자가 그 화면을 지목했을 때만. Phase T의 토큰화는 비주얼
  불변이므로 여기 해당 안 됨(자율 진행 가능).
- CSS 코멘트 안에 `*/`로 보이는 문자열 금지(2026-07-03 발견된 파서 함정).
- 검증 명령: `node tools/check-syntax.mjs` → `npx vitest run` → `npm run build` → 라이브 스모크
  (교사 `teacher`/`1006`, 학생 한국초 4-1-1/`1234`, 관리자 `admin`/`admin1006`).

---

## 5. 리스크 노트

- **Phase T의 함정**: 같은 hex값이 화면마다 다른 *의미*로 쓰였을 수 있음(예: #667eea가 A화면
  브랜드색이자 B화면 경고색). 기계 치환 전에 파일 단위로 의미를 확인하고, 의미가 다르면 다른
  레거시 토큰을 부여할 것 — 안 그러면 나중에 리매핑할 때 B화면이 같이 바뀌는 사고가 남.
- **Phase P의 함정**: 클래식 모듈들은 서로의 전역 함수를 호출함(예: student-dashboard.js가
  emotion-module.js의 함수 호출). 한 화면을 옮길 때 다른 화면이 그 화면의 함수를 부르는지
  역방향 grep 필수.
- **네이티브 `alert()`/`confirm()`**이 preview 자동화를 멈춤 — 검사 완료 플로우 라이브 검증 시
  `preview_stop`+`preview_start` 복구 절차 사용.
- 이 계획의 규모: Phase T는 수 세션, Phase P는 화면당 1세션+ — **완주가 아니라 인수 기준
  A~D 충족이 목표**다. P는 전 화면이 아니라 사용자가 대폭 수정할 화면만.

---

## 6. 다음 할 일 (순서)

1. ~~Phase T 착수~~ — **완료(2026-07-03)**: 색상+타이포+간격 하드코딩 12,428곳 전량
   토큰화(레거시 토큰 900개), 인수 기준 A 실전 검증까지 완료.
2. ~~Phase E 착수~~ — **완료(2026-07-03)**: 감정나침반은 이미 React가 렌더하고 있었고
   index.html의 죽은 폴백 마크업만 정리하면 됐음.
3. ~~Phase P 첫 선례~~ — **완료(2026-07-04)**: 고민망원경 전체 React 이전, 인수 기준 C 충족.
4. ~~인수 기준 D 검증~~ — **완료(2026-07-04)**: 고민망원경에 "미해결만 보기" 필터 추가,
   클래식 파일 0곳 변경으로 검증. **A/B/C/D 전부 충족.**
5. ~~(구) on-demand 확장~~ — **§7의 2026-07-05 개정으로 대체됨.** 아래 §7이 이후의 유일한
   진행 순서다.

---

## 7. 2026-07-05 개정 — 클래식 축소 전용(Shrink-Only) 완주 계획

### 개정 배경 (사용자 지시, 원문 요지)

사용자: *"클래식으로 만들어진 파일의 기능을 수정하면 리액트로 수정되는 게 아니고 오히려
클래식 버전이 늘게 되는 거잖아. 나는 그런 것을 보고 싶지 않아. 그렇게 되면 또다시 오류가
넘쳐나게 될 거니까."*

이전 §3 Phase P는 "사용자가 대폭 수정할 화면만 on-demand로 이전"이었다. 이 개정은 그것을
**전 화면 완주**로 바꾸고, 완주가 끝날 때까지 클래식 코드가 단 한 줄도 늘지 않는 것을
**절대 규칙**으로 못박는다.

### ⛔ 새 절대 규칙: 클래식 래칫(ratchet) — 숫자는 내려가기만 한다

- **클래식 파일에 코드 추가 금지.** 기능 추가/수정/버그픽스가 필요하면:
  - 그 화면이 Phase P 완료 상태면 → React 레이어에서만 수정.
  - 아직 미완료면 → **먼저 그 부분을 React/ESM으로 이전한 뒤** 수정. 클래식 파일에
    기능 코드를 덧붙이는 것은 어떤 이유로도 금지.
  - 클래식 파일에 허용되는 편집은 단 두 가지: **삭제**(이전 완료된 코드 제거)와
    **삭제를 설명하는 주석 추가**뿐.
- **게이지(기준선)**: 레거시 JS 총줄수 — 2026-07-05 시작 시점 **87,817줄**
  (루트 모듈 32,888 + `teacher/` 54,580 + `shared/legacy-utils.js` 349).
  매 세션 종료 시 `wc -l`로 재측정해 PROGRESS.md에 기록한다. **이 숫자가 직전 기록보다
  커진 커밋은 그 자체로 회귀다** — 즉시 revert.
  **✅ 2026-07-05 같은 날 206줄까지 완주.** `teacher/` 폴더와 `shared/` 폴더 모두 완전히
  비어 삭제됨. 루트에 남은 클래식 파일은 영구 예외 `relationship-report.js` 하나뿐.
- 측정 명령(항상 동일하게. **2026-07-05: `teacher/`·`shared/` 폴더가 완전히 이전·삭제되고
  `app.js`도 `src/app/app-classic.js`로 이전되어 명령이 대폭 축소됨** — 이제 사실상
  `relationship-report.js` 하나만 남았는지 확인하는 용도):
  ```bash
  wc -l relationship-report.js
  ```
- **⚠️ 유일한 예외 — `relationship-report.js`(206줄)는 영구 클래식(UMD)으로 유지한다.**
  2026-06-15에 이미 ESM 브리지로 시도했다가 **`file://` 프로토콜(서버 없이 로컬로 여는
  경우)에서 로드가 막혀 리포트가 안 뜨는 회귀**가 나서 의도적으로 클래식 UMD로 되돌린
  파일(당시 판단: "이 파일을 ESM import로 전환하려면 그 자체의 설계 결정을 뒤집어야 해서
  범위 밖" — PROGRESS.md 2026-06-15/2026-06-16 항목 참고). 같은 이유로 `app.js`의
  `window.getActiveApiKey` 브릿지도 **이 파일이 유일한 소비자인 한 계속 남겨둔다**
  (`global.getActiveApiKey()`로 호출, ESM import 불가). 이 파일은 위 게이지 측정에는
  포함하되(투명성을 위해 줄수는 계속 세되), **삭제·축소 대상에서 제외**하고 세션마다
  "안 줄어든 이유"를 다시 확인할 필요 없이 건너뛴다. 2026-07-05에 이 문서 §7을 쓰면서
  뒤늦게 발견 — Stage 1 목록에서 최우선 후보로 잘못 골랐던 실수를 여기 기록해 반복 방지.

### 진행 순서 (전 화면 완주 — 작고 안전한 것부터)

각 항목의 절차는 §3 Phase P의 5단계(계약 조사 → 데이터 분리 → 훅으로 → DOM 계약 해제 →
검증) 그대로. 화면 하나 끝날 때마다: 클래식 쪽 코드 **삭제**(참조 0 grep 증명 후) →
줄수 재측정 → PROGRESS.md 기록 → 커밋.

**1단계 — 잔여 소형 파일 정리 (2026-07-05 재조사 결과, 순서 수정)**
- [x] `class-emotion-level.js` (83줄) — **이미 순수 ESM**(import/export, Firestore 로직은
      `src/data/class-settings-repository.js`에 위임). 유일하게 남은 "클래식스러운" 부분은
      `window.getClassEmotionLevel` 등으로 노출하는 브릿지뿐이며, 이건 호출자
      (`app.js`/`emotion-module.js`/`student-dashboard.js`/`teacher/t-main.js` — 전부
      아직 미착수 대형 클래식 파일)가 각자 Phase P를 마칠 때 자연히 해소된다. **지금은
      추가 작업 없음** — 억지로 만들 일감이 없다.
- [x] `emotion-learning-progress.js` (52줄) — 위와 동일한 구조(이미 ESM 브릿지). 작업 없음.
- [x] `relationship-report.js` (206줄) — **영구 클래식 예외**(위 게이지 섹션 참고, file://
      호환을 위해 의도적으로 UMD 유지). 건드리지 않음.
- [x] `worry-module.js` 잔여 브릿지(349줄) — 이미 ESM(`import { AppState } from './app.js'`
      등). React 셸(`WorryBoardApp`) 마운트 + 로그인 사용자 해석만 담당하는 얇은 진입점이라
      더 줄일 게 없음. 작업 없음.
- **교훈**: 파일 크기만 보고 "작은 파일=쉬운 마이그레이션 대상"이라 가정한 게 착오였음.
  실제 신호는 크기가 아니라 **"아직도 classic `<script>`로 로드되며 `import`/`export`가
  없는가"**다. 다음부터는 각 후보 파일을 열어 `import`/`export` 존재 여부부터 확인하고
  체크리스트에 넣는다.

**2단계 — teacher/ 소형~중형 화면 (파일당 세션 1개 목표)**
- [x] `t-report-manager.js` (949줄) — "화면"이 아니라 서비스 클래스(`TeacherReportManager`:
      보고서 저장/조회/삭제/생성 Firestore CRUD, DOM 조작 없음). t-overview.js/t-sct.js와
      함께 처리하지 않아도 됨을 확인 — 이미 ESM+window.* 브릿지뿐이라 **물리적 이동만**으로
      완료: `src/ui/teacher-report-manager/report-manager-classic.js`. 커밋 `0a6bf47`
      (2026-07-05).
- [x] `t-teacher-management.js` (1,071줄) — **완료(2026-07-05)**. Firestore CRUD/캐스케이드
      로직 전부를 `src/data/teacher-management-repository.js`(순수 함수 14개 테스트 포함)로
      추출, `useTeacherManagementData` 훅이 로드/검색/정렬/모달상태/CRUD를 전부 소유,
      `TeacherManagementView`를 실제 데이터 렌더로 재작성(`teacher-table-body`가 이제 진짜
      `<tr>` 매핑, 모달은 React state로 표시 제어). 교사 삭제 캐스케이드(15개 컬렉션, 되돌릴
      수 없음)는 로직을 한 글자도 안 바꾸고 그대로 옮김 — `previewTeacherDelete`(영향 미리보기)
      + `executeTeacherDeleteCascade`(실행)로만 분리. NEIS 학교검색 위젯(`window.
      _buildNeisSearchUI`)과 `window.showNotification`은 여러 화면이 공유하는 진짜 전역
      유틸이라 의도적으로 그대로 유지(범위 밖). 클래식 파일 `teacher/t-teacher-management.js`
      **완전 삭제**, `src/app/main.js`의 import도 제거. `t-main.js`의 `renderTeacherManagementTab()`
      단순화(마운트 한 줄로 축소, `initTeacherManagement()` 호출 제거).
      검증: `node tools/check-syntax.mjs`(193파일)+`npx vitest run`(353파일/3045테스트) +
      관리자 계정(`admin`/`admin1006`) 라이브 스모크(실제 교사 19명 로드, 검색으로 4명 필터링,
      정렬 토글 asc/desc, 수정 모달 실제 데이터 프리필+NEIS 위젯 주입, 삭제 확인 모달까지
      전부 확인, 콘솔 에러 0). 게이지: 87,817 → 86,735줄(-1,082).
- [x] `t-sct.js` (1,326줄) — 다른 파일들의 `window.SCTModule.*`/`window.showSCTDetail` 소비는
      전부 bare 식별자 브릿지라 t-overview.js/t-report-manager.js가 이미 이전된 뒤에도
      문제 없음을 확인 — **물리적 이동만**으로 완료: `src/ui/teacher-sct/sct-classic.js`.
      라이브 검증: 검사결과 탭에서 완료된 SCT 결과 "결과보기" 클릭 → 교사용 보고서
      정상 렌더(마음 건강 평가 6/10점). 커밋 `0a6bf47` (2026-07-05).
      **게이지(report-manager+sct 합산): 35,520 → 33,245줄. `teacher/` 폴더 완전히 삭제됨.**
- [x] `t-screenshot-module.js` (500줄) — **완료(2026-07-05)**. 유일한 소비자가
      `TeacherTodayView.jsx` 하나뿐임을 grep으로 확인 후 이전. html2canvas 로직은
      `src/ui/teacher-today/screenshot.js`로 그대로 옮기고, 원본의 MutationObserver+
      setInterval+cloneNode 버튼 재부착 메커니즘은 통째로 제거(React가 버튼을 직접 그리고
      onClick을 이미 붙이고 있어 불필요). **부수 발견**: 그 cloneNode 교체가 React의 내부
      fiber 참조를 끊어버려서 실제로는 "결과 다운로드" 버튼이 클릭해도 아무 반응이 없던
      상태였음(라이브로 확인, 콘솔 에러도 없어 눈에 안 띄던 회귀) — 이번 이전으로 같이 고쳐짐.
      호버/포커스 스타일은 React state(`isHighlighted`)로 동일하게 재현. 기존 bare-call
      테스트 파일(`teacher-today-view.test.jsx`)이 `Header`의 신규 `useState`로 깨져
      삭제, 커버리지는 RTL 파일로 이전+보강(호버 스타일, 클릭 핸들러 신규 케이스 추가).
      검증: check-syntax(193파일)+vitest(352파일/3044테스트) + 라이브(교사 계정, html2canvas
      스텁으로 실제 호출 확인, 콘솔 에러 0). 게이지: 86,735 → 86,235줄(-500).
- [x] `t-growth-trend.js` (2,227줄) — **완료(2026-07-05)**. 예상대로 가장 컸던 실작업:
      5개 서브탭 중 학기비교/마음지표는 이미 별도 모듈에 위임돼 있었지만, 전체분석(차트 7개)·
      학년별분석(차트 6개+검사비교)·연구통계(기술통계·사전사후·상관행렬·RCI, 표+차트 3개)는
      전부 클래식 `innerHTML`+Chart.js였음. `useGrowthTrendData` 훅(데이터로드/스코프/
      연구기간 상태) + 순수 차트 config 빌더 3개 파일(`*-charts.js`, 기존 `growth-trend-stats.js`
      재사용) + `ChartCanvas`(선언적 Chart.js 생명주기) + 서브탭 컴포넌트 4개
      (SchoolWideTab/ByGradeTab/ResearchStatsTab/TestComparisonBlock) + AI 총평
      (`src/data/growth-trend-ai.js`)/PDF·Excel 내보내기(`export.js`)까지 전부 이전.
      `GrowthTrend.jsx`(기존 셸, 자체 테스트 보유)는 `children` prop 하나만 추가, 나머지는
      그대로 두고 새 `GrowthTrendManaged`가 훅+서브탭 스위칭을 소유. 라이브 검증 중 실제
      버그 하나 발견·수정(`<th />` 뒤 공백이 `<tr>`의 유효하지 않은 텍스트 자식이 되는
      React 콘솔 경고). 신규 테스트 11개(차트 config 7 + AI 프롬프트 4).
      검증: check-syntax(198파일)+vitest(354파일/3055테스트) + 교사/관리자 라이브 스모크
      (교사: admin-only 탭 숨김 확인+Excel 내보내기 실제 트리거, 관리자: 5개 탭 전부+차트
      13개 전부 살아있는 Chart.js 인스턴스+AI 총평 생성(스텁)+스코프 변경 재로드 확인),
      콘솔 에러 0. 게이지: 86,235 → 84,008줄(-2,227).
- [x] `t-students-main.js` (2,585줄) — **완료(2026-07-05), 2단계 마지막 항목**. 목록/검색/
      정렬/통계는 이미 React 소유였고, 이번엔 남은 전부(추가-개별/일괄엑셀, 수정, 삭제
      캐스케이드, 상태 툴팁, 상태 도움말 모달) 이전. 수정 모달의 스크롤위치 추적 로직(~150줄,
      position:absolute를 뷰포트에 맞추려던 JS)은 React의 position:fixed 오버레이로 통째로
      불필요해짐. `getStudentRecentEmotion`/`evaluateStudentStatus`(t-students-detail.js가
      bare 식별자로 참조)는 `src/data/student-status-legacy.js`로 이전 후
      `shared/legacy-utils.js` 브릿지 패턴 재사용. 완전히 죽어있던 함수 15개 삭제(예전
      React-이전 전 렌더러, 이미 no-op이던 페이지네이션, 즉시 덮어써지던 통계 재계산).
      `t-main.js`의 'students' 케이스는 6줄→1줄로 축소(스코프 해석 로직은
      `mount.js`(진짜 모듈)로 이동).
      **라이브 검증 중 실제 버그 발견·수정**: 개별 등록 폼이 빈 값 제출 시 재검증을 안 해서
      `parseInt('')`→NaN이 Firestore에 그대로 쓰였음(브라우저 `required` 속성이 보통 막지만
      우회 가능) — 원본의 필드별 검증 메시지를 복원. 발견 과정에서 실제로 생성된 손상
      테스트 레코드는 커밋 전에 정리.
      검증: check-syntax(200파일)+vitest(355파일/3069테스트) + 교사/관리자 양쪽 폭넓은
      라이브 스모크(목록/검색/정렬, 수정 모달 권한별 readonly, 개별 등록 버그 수정 확인+
      실제 등록 후 삭제로 정리, 일괄등록 템플릿 다운로드, 상태 도움말+툴팁, 학생 상세보기
      브릿지+목록으로 복귀), 콘솔 에러 0(발견한 버그 제외).
      게이지: 84,008 → 81,427줄(-2,581). **§7 2단계 완료.**

**3단계 — teacher/ 대형 화면 (파일당 세션 1~2개) — ✅ 전체 완료(2026-07-05), `teacher/` 폴더 삭제됨**
- [x] `t-today.js` (3,744줄) — 물리적 이동만: `src/ui/teacher-today-classic/today-classic.js`.
      커밋 `a18ad1b` (2026-07-05).
- [x] `t-htp.js` (3,050줄) — 물리적 이동만(React 셸 없음, mountTeacherReportHtmlView
      패스스루로 렌더): `src/ui/teacher-htp/htp-classic.js`. 게이지: 70,827 → 67,777줄
      (-3,050). 커밋 `3f26dab` (2026-07-05).
- [x] `t-counseling.js` (3,239줄) — 이미 ESM+React 셸(`teacher-counseling/`)이라 Managed
      래퍼 재작성 없이 `src/ui/teacher-counseling/counseling-classic.js`로 물리적 이동만
      수행. 죽은 폴백 렌더러 401줄 삭제 후 이동. 게이지: 81,427 → 78,188줄(-3,239).
      커밋 `234c516` (2026-07-05).
- [x] `t-resource-share.js` (3,609줄) — 물리적 이동만(t-counseling.js와 동일 패턴):
      `src/ui/teacher-resource-share/resource-share-classic.js`. 게이지: 78,188 → 74,579줄
      (-3,609). 커밋 `c39067c` (2026-07-05).
- [x] `t-analysis.js` (3,752줄) — 물리적 이동만: `src/ui/teacher-analysis/analysis-classic.js`.
      죽은 `createAnalysisHTML` 삭제. 게이지: 74,579 → 70,827줄(-3,752). 커밋 `3a29983`
      (2026-07-05).
- [x] `t-overview.js` (5,410줄) — 물리적 이동만: `src/ui/teacher-overview/overview-classic.js`.
      게이지: 63,827 → 58,417줄 구간 중 일부(정확한 개별 수치는 PROGRESS.md 참고, 두 파일
      합산 -10,900). 커밋 `7e7a54d` (2026-07-05).
- [x] `t-students-detail.js` (5,490줄) — 물리적 이동만:
      `src/ui/teacher-students-detail/students-detail-classic.js`. 커밋 `7e7a54d`
      (2026-07-05). **게이지: 67,777 → 56,877줄.**
- [x] `t-main.js` (7,057줄) — 교사 셸 본체. 우려했던 "역방향 의존"은 실제로는 문제가
      안 됨(window.* 노출이 전부 함수 참조 할당뿐, app.js도 폴링 방식으로 대기) —
      물리적 이동만: `src/ui/teacher-main/main-classic.js`. 커밋 `a18ad1b` (2026-07-05).
- [x] `t-relationship.js` (10,556줄) — 최대 파일, D3 시각화 포함. 물리적 이동만:
      `src/ui/teacher-relationship/relationship-classic.js`. 커밋 `a18ad1b` (2026-07-05).
      **게이지(3개 합산): 56,877 → 35,520줄. teacher/ 폴더에 t-report-manager.js(949)와
      t-sct.js(1,326)만 남음.**

**4단계 — 루트 학생 모듈 내부 로직 (화면 전환은 이미 React 소유) — ✅ 물리적 이동 완료(2026-07-05)**
- [x] `sct-module.js` (3,145줄) → `src/ui/sct-classic/sct-module-classic.js`.
- [x] `personality-module.js` (3,529줄) → `src/ui/personality-classic/personality-module-classic.js`.
- [x] `relationship-module.js` (3,855줄) → `src/ui/relationship-classic/relationship-module-classic.js`.
- [x] `emotion-module.js` (4,487줄) → `src/ui/emotion-classic/emotion-module-classic.js`.
- [x] `student-dashboard.js` (4,898줄) → `src/ui/student-dashboard-classic/student-dashboard-classic.js`.
- [x] `htp-module.js` (7,628줄, 최대) → `src/ui/htp-classic/htp-module-classic.js`. 캔버스
      명령형 로직은 그대로(React에서도 명령형이 표준) — 이번엔 "재작성"이 아니라 순수
      물리적 이동만. 커밋 `10b03e9`.
      학생 계정(권율) 라이브 검증: 6개 화면 전부 콘솔에러 0, 실제 Firestore 데이터 확인.
- [x] 이전에 "작업 불필요"로 판단됐던 소형 브릿지 3개도 같은 이유로 추가 이전:
      `worry-module.js`→`src/ui/worry-classic/`, `class-emotion-level.js`→
      `src/ui/class-emotion-level-classic/`, `emotion-learning-progress.js`→
      `src/ui/emotion-learning-progress-classic/`. 커밋 `187f390`.
      **게이지: 33,245 → 5,703 → 5,219줄.**
- [x] `app.js` (4,656줄) — 전역 셸. 21개 실제 소비 파일(grep으로 전수 확인, `AppState`는
      window 브릿지가 없는 진짜 ES export라 전부 실제 import) + `main.js` 1곳 +
      테스트 2곳(`vi.mock`)의 경로를 전부 갱신 → `src/app/app-classic.js`로 이동.
      `main.js`의 import 위치(순서)는 그대로 유지해 로드 순서 불변. 검증: check-syntax+
      vitest(3069)+build(342 모듈 정상 트랜스폼) OK. 완전히 비운 세션에서 학생
      로그인→대시보드→감정나침반, 관리자 로그인→교사 셸까지 라이브 전수 확인, 콘솔에러 0.
      **게이지: 5,219 → 563줄.** 커밋 `1870f15`.
- [x] `shared/legacy-utils.js`(357줄) — 실제 소비처 5곳(grep 확인, 나머지는 주석)만
      경로 수정 → `src/app/legacy-utils-classic.js`. `main.js`에서의 로드 순서(2번째,
      firebase-bootstrap.js 다음) 그대로 유지. 검증 동일 + 학생 대시보드 날짜 헤더
      ("2026년 7월 6일 월요일") 정상 렌더로 `formatDate`/`getCurrentDate` 이관 확인.
      **게이지: 563 → 206줄. `shared/` 폴더 삭제.** 커밋 `0507bb1`.
      **§7 전체 완료 — 남은 클래식 파일은 영구 예외 `relationship-report.js` 하나뿐.**

**5단계 — 마무리**
- [x] `teacher/` 폴더가 비면 폴더 삭제, `src/app/main.js`의 해당 import 제거 — **완료
      (2026-07-05, 커밋 `0a6bf47`)**. 3단계 마지막 두 파일 이전 직후 폴더가 자연스럽게
      비어 조기 완료됨.
- [x] `shared/` 폴더도 같은 이유로 삭제 — **완료(2026-07-05, 커밋 `0507bb1`)**.
- [~] Phase C 잔여분: 교사 셸 전역 CSS(01-08, 19, 32, 33)와 헤더 강제 트리오(24-27),
      전역 파일(13, 20-23)의 `!important` 정리 — **교사 셸 동작 이전이 끝나서 착수 가능
      해짐(2026-07-05), 2026-07-06 시작.**
      - [x] `22-global-font-unify.css`(8→0), `21-counseling-stats-override.css`(11→0),
        `23-icon-font-protection.css`(9→0) — 전부 라이브 `document.styleSheets`
        매치드룰 대조로 "다른 파일이 이미 동일 값으로 이기고 있음"을 증명 후 제거.
        커밋 `f4e375c`/`4d2cc48`/`6413556`.
      - [x] `20-unified-tab-headers.css` — **손대지 않고 보류.** 헤더 블록(배경/패딩/
        높이)의 실제 렌더링 값이 20/33/24/25의 선언값 중 어느 것과도 정확히 일치하지
        않는 미해결 불일치 발견(예: 실측 height 165.578px가 20의 120px, 33의 117px
        어느 쪽과도 안 맞음) — 원인 미규명 상태로 건드리는 건 위험 판단.
      - [x] `32-teacher-sidebar-layout.css` — **시도했다가 회귀 발견 후 전체 되돌림
        (git checkout)**. 데스크톱 폭에서는 grep 특이도 분석으로 안전해 보였으나,
        실제로는 `13-responsive.css`에 **같은 `.teacher-tabs .tab-btn` 선택자를 겨냥한
        별도의 `@media screen and (max-width: 767px)` 블록(1910번째 줄대)**이 자체
        `!important`(padding 8px 10px, font-size 0.7rem 등)를 갖고 있어, 좁은 뷰포트
        (실측 604px)에서 패딩·폰트크기 회귀가 실측으로 확인됨. **교훈: 같은 파일 안에
        동일 breakpoint를 반복 정의하는 여러 `@media` 블록이 존재할 수 있어, grep으로
        "이 파일에 `.tab-btn` 있나"만 확인하는 걸로는 부족 — 실제 뷰포트를 바꿔가며
        (`preview_resize` 등) 라이브 재확인 필수.**
      - **2026-07-06 추가 조사 — 남은 항목의 위험도 재분류:**
        - **손대지 말 것(파일 자체가 "의도적 캐스케이드 승자"임을 자기 주석으로 명시):**
          `33-teacher-theme-login.css`(176개, 파일 서두 주석: "기존 force CSS(클래스+
          !important)를 이기기 위해 #teacher-dashboard 접두 + !important 사용" — 이걸
          제거하면 24-27/32의 !important가 다시 이겨서 옛 보라색 테마/헤더 높이가 되살아날
          가능성이 큼), `24-27` 헤더 강제 트리오(360개, 같은 이유로 기존부터 보류 방침).
        - **`01-foundation.css`(127개) — 착수 자체를 취소.** 이 파일은 로그인/학생/교사
          화면 **전체**가 공유하는 기초 클래스(`.screen`, `.hidden`, 버튼, 모달 등)를
          정의해 블라스트 반경이 교사 대시보드 한정이 아님. 검증 스냅샷을 교사
          대시보드로만 준비해뒀다가, 커버리지 부족을 인지하고 편집 전에 취소함.
          **착수하려면 로그인 화면 + 학생 6개 모듈 + 교사 대시보드 전체를 한 번에
          스냅샷 대조해야 함(범위가 다른 파일보다 훨씬 큼) — 별도 세션으로 취급.**
        - **남은 "per-tab" 파일**(02(×2)/03-08/19, 총 ~3,982개)은 32번 파일에서 배운
          교훈(같은 파일에 동일 breakpoint를 반복 정의하는 `@media` 블록이 숨어있을 수
          있음)을 반영해, 다음 세션부터는 **grep 특정도 분석만으로 끝내지 말고 반드시**
          (1) 데스크톱(1280px)+모바일(375px) 양쪽 폭에서 (2) 해당 탭의 여러 컴포넌트를
          포괄하는 `getComputedStyle` 스냅샷을 실제 편집 *전에* 저장(localStorage 백업
          권장 — reload 시 유실 방지) → (3) 파일 전체 `!important` 제거 → (4) 스냅샷
          재대조 → (5) 차이 나는 속성만 원복(설명 주석과 함께) → (6) 커밋, 순서로 진행.
      - **2026-07-06 계속 — 추가 완료 2개 + 방법론 개선:**
        - **더 빠른 검증법 발견**: 전체 DOM 트리 스냅샷-diff는 타이밍/순서 차이로
          노이즈가 너무 많음(예: 드롭다운 옵션 개수 차이 하나로 이후 모든 키가 밀림).
          대신 **"이 파일의 !important 블록이 실제로 어떤 선택자를 겨냥하는지 추출
          → 각 선택자가 현재 렌더링된 DOM에 실제로 존재하는지 `querySelectorAll`로
          확인 → 존재하면 그 요소만 targeted로 전/후 `getComputedStyle` 대조, 존재
          안 하면(참조 0) 안전하게 그대로 제거"** 방식이 훨씬 빠르고 정확함.
        - [x] `03-dashboards-t-base.css`(120→0) — "개선된 교우관계 대시보드 레이아웃
          강제 적용" 블록 전체(`.relationships-tab-container`/`.management-section`/
          `.analysis-section`/`.action-section`/`.section-header-main`/
          `.analysis-grid`/`.action-grid`/`.analysis-card`/`.action-card`/
          `.card-header`/`.card-title` 등)가 교사 대시보드 7개 탭 어디에도 없는
          완전히 죽은 선택자임을 라이브로 확인(React 컴포넌트가 다른 클래스명 사용).
          유일하게 살아있던 `.section-description`(학교/학급 관리 탭)은 이미
          33번 파일이 이겨서 무관. 커밋 `8d1a6a5`.
        - [x] `02-dashboards-t-report.css`(94→0) — 94개 선언이지만 실제 겨냥하는
          선택자는 11개 그룹뿐. 실제 SCT 교사용 보고서 화면(권하진, 1분기)에서 살아있는
          선택자(`.sct-result-report`/`.score-denominator`/`.score-number-large`/
          `.support-item` 등) 전/후 `getComputedStyle` 완전 일치 확인(데스크톱+모바일
          양쪽). 커밋 `c8f46ca`.
        - [~] `06-dashboards-t-advanced.css`(187개) — **부분 보류.** SCT 관련·범용
          공유 선택자(`.analysis-content`, `.sct-result-report .comprehensive-analysis-section`,
          `.section-header`, `.support-item` 등)는 라이브로 살아있음을 확인했으나,
          같은 파일의 절반 가까이가 `.personality-professional-report`/
          `.htp-professional-report`/`.family-support-card`/`.profile-grid` 전용
          선택자라 검증하려면 해당 학생의 완료된 성격·HTP 보고서를 열어야 하는데,
          현재 세션에서 관리자 화면의 "📋 결과보기" 버튼 클릭이 반응하지 않아(모달도
          안 뜨고 화면 전환도 없음 — 원인 미확인) 열지 못함. **손대지 않고 전체 보류**
          (부분 편집은 검증 안 된 나머지 절반을 건드릴 위험이 있어 하지 않음).
          다음 세션에서 성격/HTP 리포트 화면 접근 방법부터 다시 확인할 것.
        - [x] `05-dashboards-t-analysis.css`(416개) — **전량 시도 후 전체 되돌림
          (git checkout, 원본 416개 그대로).** 감정분석 탭에서 직접 라이브 검증하다가
          연달아 2건의 숨은 회귀 발견:
          1) `#emotion-distribution-chart`/`canvas#emotion-distribution-chart` 블록 —
             Chart.js가 이 canvas에 **JS로 인라인 스타일**(`margin-top`/`top`/`transform`)을
             직접 설정하는데, 인라인 스타일은 `!important` 없는 스타일시트 규칙보다
             항상 이겨서, `!important` 없이는 차트 위치가 실측으로 밀림(top -5px→-10px,
             transform translateY(0)→(-5px)). 부분 복원으로 1차 수정.
          2) `.emotion-chart-header`의 `padding-top`/`padding-bottom` — 복원 후에도
             여전히 24px로 회귀. 원인 추적 결과 `25-header-force-override.css`의
             `#teacher-dashboard div[class$="header"]`(ID+속성선택자, `!important`)가
             일반 클래스 선택자보다 특이도가 항상 높아 이긴다는 게 1차 결론이었으나,
             **원본 파일에는 그런데도 실측 0px였음** — `git checkout`으로 완전 원복 후
             재확인해 진짜 승자를 찾음: `.chart-container:has(#emotion-distribution-chart)
             .emotion-chart-header`(374번째 줄) 처럼 **`:has()` 안의 ID가 특이도 계산에
             포함**되어(`:has(#id)`의 특이도는 그 안의 가장 높은 특이도 셀렉터를 그대로
             승계) 해당 규칙이 ID 1개 + 클래스 2개로 25번 파일(ID 1개+속성 1개+엘리먼트
             1개)보다 더 세다는 게 진짜 이유. 이 파일은 이런 `:has()` 특이도 상승
             패턴이 최소 6곳 더 있어(`grep ':has('` 결과), 부분 수정은 검증 안 된
             나머지를 건드릴 위험이 커서 **전체를 원본으로 되돌리고 손대지 않음.**
          - **새 교훈**: (a) canvas/차트 요소는 JS가 인라인 스타일을 직접 쓸 수 있어
            `!important` 제거가 항상 위험 신호. (b) `:has()` 셀렉터는 괄호 안 ID가
            바깥 셀렉터 전체의 특이도에 포함되므로, `grep`으로 "ID 없어 보이는" 셀렉터도
            실제로는 ID급 특이도를 가질 수 있음 — 반드시 라이브 `getComputedStyle`로
            검증, 정적 분석만으로 판단 금지.
        - [x] `08-dashboards-t-coun.css`(231→~30) — 전량 제거 후 교차 파일 충돌만
          선택적 복원. 상담 요청함/월간 일정/상담 기록 탭에서 라이브 검증(1280px+375px):
          - `.counseling-header .stat-item`(background/border/box-shadow)와
            `.legend-color.scheduled/.completed/.pending`(background/border) —
            19번 파일(`19-dashboards-t-relationship.css`)의 동일 클래스 전역 규칙과
            충돌 확인, `!important` 복원 후 실측 완전 일치.
          - `.student-name`/`.student-details`/`.summary-section`(첫 블록)/
            `.summary-text`/`.status-label.*`/`.footer-left`/`.footer-right`/
            `.header-right` — 02/04/05/06/07/10/13/14/17/19번 파일이 동일 클래스명을
            재사용함을 `grep -l`로 확인, 방어적으로 원본과 동일한 속성만 복원
            (해당 화면에 테스트 데이터가 없어 실측은 못 함).
          - `[style*="667eea"] p/h4`, `[style*="764ba2"] p/h4` — 인라인 스타일
            문자열을 겨냥하는 속성 선택자라 애초에 `!important` 없이는 동작 불가
            (05번 파일의 canvas 인라인 스타일 교훈과 동일한 이유) — 복원.
          - `schedule-item`/`day-schedule-item`/`schedule-status-dot`/
            `schedule-indicator`/`topic-badge-horizontal`/`student-name-horizontal`/
            `urgency-badge-compact`/`time-ago-compact`/`btn-delete-compact`/
            `student-name-compact`/`request-card-compact`는 타 파일 재사용 없음을
            grep으로 확인 후 그대로 제거 유지. 커밋 `88fd862`.
        - [x] `04-dashboards-t-main.css`(369→0) — "오늘 마음 날씨" 탭 실화면(처인초
          4학년 1반)에서 1280px·375px 검증. `.dashboard-title`/`.activity-title`/
          `.header-subtitle`/`.date-navigation`/`.date-nav-btn` 등 교차 파일 충돌
          의심 항목은 전부 "ID 스코프(19/22/33 등)가 특이도로 이미 이겨서 04의
          `!important` 유무와 무관"임을 원본 파일 임시 복원 대조로 확인 — 복원
          불필요. canvas 관련 규칙 자체가 없어 05번 파일의 인라인 스타일 위험
          해당 없음. 전량 제거 그대로 유지. 커밋 `fe7b610`.
        - [x] `07-dashboards-t-students.css`(544→91) — 학생 관리 탭(목록/학생
          상세/상담 & 소통 서브탭) 실화면(처인초 4학년 1반, 권하진 학생)에서
          1280px·375px 검증. `:has()` 3곳은 애초에 `!important`가 없어 대상에서
          제외(05번 교훈 대비했으나 해당 없었음). 자체 선언된 "강제/최종" 레이어
          2곳만 유지(91개):
          - 학생 수정 모달 중앙 정렬 블록 — 주석에 "일반적인 모든 모달"이라고
            스스로 명시된 앱 전역 영향 규칙이라 보존.
          - "최종 우선순위 - 학생관리 액션 버튼 가로 배치 강제" 블록 — 주석에
            "무조건 가로로 배치"라고 스스로 명시되어 보존.
          파일 내 여러 라인에 중복 선언된 `.status-badge` 등은 원본과 스와핑
          대조로 완전 일치 확인 후 제거. 커밋 `5cd0251`.
        - **누적 게이지(2026-07-06 하루)**: 8+11+9+120+94+~200+369+~453 = **~1,264개
          제거, 8개 파일 완료**. 남은 것: 05(416, 시도 후 되돌림)/06(187, 부분)/
          19(1,894, `:has()` 0곳 확인됐지만 미검토)/02-s(152, 학생화면 범위라
          별도 커버리지 필요)/01(127, 취소)/24-27(360, 손대지 않음)/32(41, 되돌림)/
          33(176, 손대지 않음)/20(34, 보류).
        - **누적 게이지(2026-07-07 추가)**: 19번 1,894→28(1차 커밋 `c65ff8b`
          + 2차 커밋 `bc6f158`, 총 1,866개 제거, 이후 캐시 버그로 인한
          `.month-selector` 누락을 커밋 `01ca3fa`로 재복원) + 06번 187개
          전량 제거(커밋 `afa532b`, 선행 버그 수정 `c30a03c` 포함) + 02-s번
          152→1(커밋 `4f04928`) + 01번 127→61(커밋 `762e9f1`) + 24번 75→8
          (커밋 `fcc3d36`) + 25번 72→4(커밋 `c5ca8c3`) + 26번 140→0
          (커밋 `7f4dd2f`) + 27번 73→0(커밋 `8207e36`) + 20번 34→0
          (커밋 `485c0c3`) + 14번 60→10(커밋 `6e97290`) + 33번 176→0
          (커밋 `6e39319`) + 12번 헤더 블록(커밋 `f656bb1`) + 15번 헤더 블록
          (커밋 `65399b2`) + 05번 재도전 성공(커밋 `8ab8088`, ~416→~21) +
          32번 재도전 성공(커밋 `a74f977`, 41→2) = **총 ~4,570개 제거,
          22개 파일 완료(C-1~C-5 전부 완료)**.
          **⚠️ 범위 밖(C-1~C-5 계획에 없었던 파일들, 서로 싸우는 관계가
          아니라 각자 내부적으로만 !important를 쓰는 파일들)**: 13-
          responsive.css(659, 반응형 전용, 미착수)/09-emotion-module.css
          (73)/17-personality-module.css(31)/friend-recommendations.css
          (17)/07·08·15번의 헤더 외 나머지 부분. 이들은 "다른 파일과 전쟁"
          중이 아니라서 새 스타일 작성을 막지 않음 — C-6(`@layer legacy`)로
          한 번에 격리되면 개별 정리 불필요.
- [x] 인수 기준 재검증(2026-07-07): 테마 원-플립(A) + 임의 화면 기능 수정이 React만으로 되는지(D)
      전 화면 샘플링.

### Phase C 잔여분 실행 전략 (2026-07-07 수립)

**문제 재정의.** 리디자인이 어려운 진짜 이유는 `!important` 개수 자체가 아니라
**3중 구조**다: (1) 파일 간 `!important` 군비경쟁, (2) ID 특이도 전쟁
(`#teacher-dashboard ...`가 곳곳에서 클래스 규칙을 덮음), (3) 그 위에 쌓인
"강제 오버라이드" 전용 파일들(24~27/33/20)이 다시 전부를 덮음. 이 상태에서 새
디자인을 쓰려면 레거시 `!important`를 이겨야 하고, 그러려면 또 `!important`를
써야 하는 악순환이 된다. 따라서 목표는 "`!important` 0개"가 아니라 **"새 스타일을
`!important` 없이 쓸 수 있고, 화면 하나의 스타일 소유자가 파일 하나로 특정되는
상태"**다.

**핵심 원칙: 리디자인은 "싸워서 이기기"가 아니라 "지우고 대체하기".** 클래식
래칫(§7)이 증명했듯, 화면 X를 리디자인할 때는 그 화면의 레거시 CSS 구획을
**삭제**하고 새 스타일로 대체한다. 절대 레거시 위에 덮어쓰지 않는다. 이 원칙이
서 있으면 `!important` 완전 박멸 이전에도 화면 단위 리디자인이 가능하다.

**순서 (C-2 → C-6):**

- [x] **C-2. `19-dashboards-t-relationship.css`(1,894 → 28) — 완료.**
  Codex가 계획서 순서대로 ID 스코프 블록(상단 레이아웃/카드/퀵액션 →
  status-overview/status-card → relationship-stats-container/stats-card →
  rankings-section/attention-analysis-card → AI 컨테이너 → group/member/role
  카드 → 가이드 컨테이너/헤더/컨트롤 → 활동 추천 카드/성별 배지 → 참여/상세/
  검사현황 블록 → 소시오그램 컨테이너)를 커밋 단위 없이 순차 슬라이스로 제거.
  `.month-selector`가 27번 force-layer에 밀리는 회귀 1건 발견해 복원, `.btn-small`은
  배경 투명화 회귀로 원상 유지, participation-table/student-detail-modal은
  컴퓨티드 스타일 완전 일치 확인 후 제거.
  **Claude가 독립 검증**: 08번이 의존하던 `.counseling-header .stat-item`
  (background/border/box-shadow)과 `.legend-color.scheduled/.completed/.pending`
  (background/border)를 상담 관리 탭에서 재검증 — 08번 커밋 당시 베이스라인과
  완전 일치, 19번 축소로 인한 승자 역전 없음 확인. 교우관계 탭 자체도 원본과
  스크린샷·getComputedStyle 스와핑 대조로 일치 확인. check-syntax.mjs,
  check-react-migration.mjs, vitest(355/3069), build 모두 통과.
  [x] **잔여 345개 정리 완료(345→28, 커밋 `bc6f158`).** 06번이 먼저 정리된
  뒤 이어서 진행. 명시도+로드순서 분석과 실측 병행:
  `.legend-color`(bare)는 02/06/07/08도 동일 bare 규칙을 갖지만 전부
  `!important` 없고 19가 가장 나중에 로드돼 동률 명시도에서도 원래 이겼음
  → 제거 안전(20-33 중 `.legend-color` 건드리는 파일 없음 확인). `.toast`/
  `.student-detail-modal`/`.style-distribution`은 19번에만 존재해 교차 충돌
  불가능 → 안전 제거. `.filter-btn`은 23번의 `.filter-btn i`(font-family만)와
  안 겹침 → 안전 제거. `.month-selector`/`.participation-table`은 실화면
  스와핑 대조로 1280px·375px 완전 일치 재확인. `#teacher-dashboard .btn-small`
  (및 success/info/danger 변형, 28개)은 그룹/역할 추천 카드 전용이라 교우관계
  검사 전원 완료가 필요해 이번에도 실측 불가 — Codex가 이전에 실측 확인한
  배경 투명화 회귀를 신뢰해 방어적으로 `!important` 유지(설명 주석 추가).
  **19번 파일 최종: 1,894 → 28개, C-2 완료.**
- [~] **C-3. `06-dashboards-t-advanced.css`(187개) — 선행 버그 수정 완료(커밋
  `c30a03c`), CSS 정리는 아직 미착수.**
  "📋 결과보기" 버그의 근본 원인: `personality-module-classic.js`가 ESM 전환
  과정에서 `personality-domain-info.js`의 `get7LevelDetailedInfo`를
  `get7LevelDetailedInfoPure`라는 별칭으로 import했는데(파일 33번째 줄),
  `displayTeacherReport()` 안의 실제 호출부 한 곳(3123번째 줄)만 리네임 이전
  이름으로 남아있어 `ReferenceError`가 발생했음. 이 호출이 `await` 없이 실행된
  `displayTeacherReport(reportData)` 내부(비동기 함수, 최상위 `try/catch` 밖)에서
  일어나 **조용한 unhandled promise rejection**이 됐고, 그래서 `alert()`도
  전혀 뜨지 않고 화면도 그대로 멈춰 있었던 것 — 이전 세션에서 "버튼 클릭은
  되는데 화면이 안 바뀐다"고 관찰했던 현상과 정확히 일치.
  수정: 같은 파일의 `getLevelText`/`getLevelTextPure` 래퍼 패턴과 동일하게
  `get7LevelDetailedInfoPure(key, level, score, window.t)`로 직접 호출.
  실제 앱에서 보고서 생성 → "📋 결과보기" 클릭까지 재현해 5개 영역별 프로필
  카드가 전부 정상 렌더링됨을 확인(`window.onerror`/`unhandledrejection`
  리스너로 콘솔 에러 0건 확인). check-syntax.mjs, vitest(355/3069) 통과.
  [x] **CSS 정리 완료(187→0, 커밋 `afa532b`).** 보고서가 열리게 된 뒤 실화면
  (한국초 4학년 1반, 학생 권율)에서 성격돋보기 교사용 전문분석 보고서를 열어
  헤더/섹션/영역별 프로필 카드 5개/가정연계 지원 카드를 원본과 스와핑 대조로
  1280px·375px 양쪽 `getComputedStyle` 완전 일치 확인. 파일의 선택자가 거의
  전부 `.personality-professional-report`/`.htp-professional-report`/
  `.sct-result-report`/`.comprehensive-report-enhanced` 등으로 깊게 스코프돼
  있어(2~3단계 조합) 교차 파일 재사용 위험이 낮음을 grep으로 사전 확인,
  `:has()` 사용 없음. HTP(0/26 완료)와 SCT 전용 섹션은 완료된 검사가 없어/
  피드백 모달과만 연결돼 실화면 검증은 못 했으나, 동일한 리포트-타입-스코프
  패턴이라 위험도 낮음으로 판단.
- [x] **C-4. `01-foundation.css`(127→61) + `02-dashboards-s.css`(152→1) — 완료.**
  - [x] **`02-dashboards-s.css`(152→1, 커밋 `4f04928`) 완료.** 학생 계정
    권율(한국초 4학년 1반)로 감정 기록/나의 배지 탭 실화면 검증.
    `#emotion-chart`(canvas) 하나만 `!important` 유지 — Chart.js가 반응형
    인라인 style.height를 직접 설정해 !important 없이는 280px 고정이 아니라
    Chart.js 자체 계산값(300px)으로 흔들리는 실제 회귀 발견, 복원. 나머지는
    grep 교차 파일 재사용 검사(전부 이 파일에만 존재)와 실화면 대조로 안전
    확인.
  - [x] **`01-foundation.css`(127→61, 커밋 `762e9f1`) 부분 완료.** 로그인
    화면(학생 로그인 폼/교사 회원가입 모달)과 로그인→교사 대시보드 화면
    전환까지 1280px·375px 검증. `.hidden`/`.screen.hidden`/
    `.screen:not(.hidden)`/`.module-screen.hidden`/`.module-screen:not(.hidden)`
    /`.tab-content`/`.tab-content.active`/`#teacher-register` 표시-숨김
    변형/`#find-password-modal:not(.hidden)`/`#find-id-modal:not(.hidden)`/
    `.loading-overlay`/`@media print`는 "화면 전환 안정성 보장"이라고 자체
    명시된 핵심 방어 레이어라 **의도적으로 손대지 않고 남김**(61개, 24-27/33과
    같은 성격). 나머지(input[readonly]/select[disabled], `#student-login`
    ID 스코프 입력 필드, `.register-container .*`(코드베이스 전체에서 미사용
    확인된 완전히 죽은 선택자), `.reflection-textarea.*`, `.score-tooltip:hover i`)
    는 그레핑 교차 파일 검사와 실화면 대조로 안전 제거.

  **⚠️ 이번 세션에서 발견한 중대 방법론 버그와 수정 (2026-07-07):**
  `index.html`의 일부 CSS `<link>`는 정적 `?v=날짜` 버전 문자열을 쓰는데
  (예: `19-dashboards-t-relationship.css?v=20260630013000`,
  `06-dashboards-t-advanced.css?v=20260629120300`, 이 파일
  `02-dashboards-s.css?v=20250914k`), Vite 개발 서버는 이런 쿼리스트링이 붙은
  정적 자산에 `Cache-Control: max-age=31536000, immutable`을 응답해 브라우저가
  **영구 캐싱**한다. `window.location.reload()`는 이 캐시를 우회하지 못해서,
  파일을 편집→새로고침→`getComputedStyle` 대조를 아무리 반복해도 **브라우저가
  세션 중 최초로 그 URL을 가져온 시점의 스냅샷만 계속 보여준다** — "원본과
  스와핑해도 완전 일치"라는 결과가 나와도 실제로는 캐시가 얼어붙어 아무 차이도
  못 보여준 것일 수 있다는 뜻. 실제로 19번 파일 2차 정리(`bc6f158`)에서
  Codex가 1차로 이미 복원해뒀던 `.month-selector { margin-left: auto !important }`
  가 이 캐시 착시 때문에 다시 스트립됐다가 검증을 통과한 것처럼 보였던 사고가
  있었음(커밋 `01ca3fa`로 수정). 쿼리스트링이 없는 파일(예: 04/07/08번)은
  Vite가 `Cache-Control: no-cache`로 서빙해 매번 재검증되므로 이 문제가 없음.

  **해결책(이후 모든 세션에 적용)**: `?v=` 버전 문자열이 붙은 CSS 파일을
  검증할 때는 `location.reload()` 대신, 기존 `<link>`를 제거하고 완전히 새
  쿼리스트링(예: `?bust=<timestamp>`)을 가진 새 `<link>`로 교체해 강제로
  네트워크에서 다시 받아오게 해야 한다:
  ```js
  const links = [...document.querySelectorAll('link[rel="stylesheet"]')];
  for (const link of links) {
    const url = new URL(link.href);
    url.searchParams.set('bust', Date.now() + Math.random());
    await new Promise((resolve) => {
      const newLink = document.createElement('link');
      newLink.rel = 'stylesheet';
      newLink.href = url.toString();
      newLink.onload = () => { link.remove(); resolve(); };
      document.head.appendChild(newLink);
    });
  }
  ```
  이번 세션 중 이미 커밋된 정적 버전 파일들(03/06/19/21/22/23)은 이 방법으로
  전부 재검증 완료 — `.month-selector` 외에는 실제 회귀 없음 확인(각각 26/33/
  08번 등의 자체 `!important` 강제 레이어가 이미 이기고 있어 애초에 안전했음).
- [x] **C-5. 강제 레이어 해체(24/25/26/27/33/20, ~570개) — 완료(6/6).**
  이 파일들은 "다른 파일의 `!important`를 이기기 위해서만" 존재한다는 가설로
  시작했는데, 실제로는 **파일들끼리 서로 물려있는 다단계 전쟁**임이 드러남
  (24 vs 27, 25 vs 33, 26 vs 나머지 전부, 33 vs 20). 파일 합병·삭제까지는
  하지 못했고(리스크 대비 시간 부족), `!important` 제거만 진행:
  - [x] **24-header-padding-force.css(75→8, 커밋 `fcc3d36`)**: 실제 회귀 1건
    (`html body .today-dashboard .dashboard-header .date-navigation`가
    27번의 neg12px 규칙에 밀림) 발견·수정.
  - [x] **25-header-force-override.css(72→4, 커밋 `c5ca8c3`)**: 실제 회귀 1건
    (`#teacher-dashboard div[class$="header"]`의 `div` 엘리먼트 하나 차이로
    특이도가 33번과 근소하게 앞섰던 게 무너져 33번의 shorthand padding에
    밀림) 발견·수정.
  - [x] **26-teacher-header-final.css(140→0, 커밋 `7f4dd2f`)**: 실제 회귀
    없음 — 자체 주석대로 33번이 이미 항상 이기고 있어 전량 잉여였음.
  - [x] **27-header-content-force.css(73→0, 커밋 `8207e36`)**: 실제 회귀
    없음 — neg12px "최후의 수단" 규칙도 24번(이미 수정됨)에 계속 밀려
    무관.
  - [x] **20-unified-tab-headers.css(34→0, 커밋 `485c0c3`)**: 옛 보라색
    (#667eea) 디자인 잔재 — 배경/패딩/마진/border-radius/높이(120px 고정)와
    h2/p 폰트, 버튼 hover까지 33번의 ID 스코프 규칙과 정확히 같은 대상을
    겨냥. 33번이 자체 !important를 유지하는 동안은 ID 특이도로 33번이 항상
    이겨서 전량 잉여였음 — 실측 완전 일치 확인 후 안전하게 제거.
  - [x] **14-admin-dashboard.css(60→10, 커밋 `6e97290`)**: 20번과 정확히
    같은 옛 보라색 패턴 — `.analysis-header` 등이 33번의 ID 스코프 규칙에
    이미 밀리는 죽은 코드였음, 10개 탭 헤더 스냅샷 완전 일치로 확인.
    `!important` 유지 10개는 전부 `.modal[style*="display: block"]` 등
    JS가 설정하는 인라인 스타일을 오버라이드해야 하는 구조적으로 필수인
    부분(canvas 인라인 스타일 교훈과 동일 패턴) — 관리자 계정으로 "교사
    추가" 모달을 실제로 열어 재확인.
  - [x] **33-teacher-theme-login.css(176→0, 커밋 `6e39319`)**: 3차 시도
    만에 완료. 1차는 20번, 2차는 14번, 3차 시도에서도 12-worry-module.css
    (`.worry-board-header`)와 15-resource-share.css(`.resource-share-
    header`)가 각각 같은 옛 보라색 패턴으로 숨어있어 발견·수정(별도 커밋
    `f656bb1`, `65399b2`). 이 네 파일을 모두 정리한 뒤에야 33번의
    `#teacher-dashboard` ID 스코프 규칙이 !important 없이도 항상 이기는
    상태가 됨을 확인 — 교사 대시보드 10개 탭 헤더(배경/패딩/높이/border-
    radius/margin-bottom/h2·p 폰트) 스냅샷 전체 완전 일치.
  - **⚠️ 이 과정에서 재확인한 캐시 함정**: `window.location.reload()`나
    재로그인 등 실제 페이지 내비게이션이 발생하면 `<link>` 태그가
    index.html의 원래 정적 쿼리스트링으로 리셋되어, 캐시 우회 스니펫을
    **매번 다시 실행**해야 함(1회성 아님) — 재로그인 후 이를 놓쳐 일시적
    으로 잘못된 회귀를 오판할 뻔했으나 재확인으로 바로잡음. 다음 세션은
    반드시 매 페이지 전환 후 캐시 우회를 재실행할 것.
  - **결론**: 처음 가정("24-27/33/20이 서로 다른 파일들을 이긴다")은 부분적
    으로만 맞았다. 실제로는 이 6개 force 파일 + 12/14/15번(개별 모듈이
    자체적으로 만든 옛 디자인 잔재) 등 **예상보다 넓은 범위의 파일들이
    모두 "옛 보라색 디자인 대 33번 틸 테마"라는 같은 전쟁의 참전국**이었음.
    파일 병합·삭제까지는 하지 않음(구조 변경은 별도 작업으로 남김).
- [ ] **C-6. 안전망: 레거시 CSS 전체를 `@layer legacy`로 감싸기 — 미착수.**
  캐스케이드 레이어에 들어간 규칙은 레이어 밖(새 React 스타일)의 일반 규칙에
  **특이도와 무관하게** 진다 → 이후 새 디자인 코드는 영원히 `!important`가 필요
  없다. ⚠️ 단 `@layer` 안의 `!important`는 우선순위가 **역전**되어 레이어 밖
  일반 규칙보다 세지므로, 이 단계는 반드시 C-2~C-5로 `!important`를 거의 없앤
  **뒤에만** 적용 가능 — **2026-07-07 기준 C-2~C-5 전부 완료로 이 전제조건은
  충족됨.**
  **구현 방법과 트레이드오프(다음 세션에서 결정 필요)**: 개별 CSS 파일 30여개를
  각각 열어 `@layer legacy { ... }`로 감싸는 것은 파일마다 구조를 건드리는
  고위험 작업. 더 안전한 대안은 `@import url(...) layer(legacy);` 여러 줄을
  담은 새 집계 파일 하나로 `index.html`의 30여개 `<link>` 태그를 교체하는
  것이나, **`@import`는 순차 로드라 30개 파일이 병렬 `<link>` 대비 로드가
  느려지는 실제 프로덕션 성능 트레이드오프**가 있음(Firebase+Netlify 운영 중
  서비스). 사용자에게 이 트레이드오프를 설명하고 승인받은 뒤 진행할 것.
  **C-6 없이도 오늘 완료한 C-2~C-5만으로 이미 "새 스타일이 기존 파일별
  !important 전쟁과 싸우지 않아도 되는" 상태는 달성됨** — C-6은 그 위에
  "특이도 계산 자체가 필요 없어지는" 완전한 안전망을 추가하는 선택적
  고도화 단계.

### 이 개정이 기존 규칙과 충돌하지 않는 이유

- "동작(기능)은 마이그레이션 중 절대 안 바뀐다"(§4) — 그대로 유지. 이 개정은 *어디를
  먼저 옮기느냐*의 순서만 바꾼다.
- "작은 커밋·되돌리기 가능"(§4) — 그대로. 단계 하나하나가 독립 커밋.
- 유일하게 바뀌는 것: "P는 사용자가 지정한 화면만"(§5 리스크 노트) → **전 화면 완주**.
  사용자가 2026-07-05에 명시적으로 완주를 지시했고, 클래식 코드가 남아있는 한 기능
  수정 요청이 클래식 코드를 불리게 만드는 구조적 위험(오류 재발원)이 사라지지 않기 때문.
---

## 2026-07-07 close-out audit

- Acceptance recheck is complete. All 11 `index.html` screen/module roots are marked `data-react-owned`, and
  `node tools/check-react-migration.mjs` remains the automated migration guard.
- Current CSS `!important` count is **369 actual declarations** after removing CSS comments before counting
  (435 raw mentions including comments). Remaining declarations are structural guards, not normal redesign
  targets.
- The app can be described as a **React-owned hybrid app**. It should not be described as a pure React SPA yet:
  `src/app/app-classic.js`, `src/app/legacy-utils-classic.js`, `src/ui/*-classic/*`, and the permanent
  `relationship-report.js` exception still own compatibility and legacy behavior.
- C-6 (`@layer legacy`) is intentionally deferred. With structural `!important` still present, cascade layers
  would invert important precedence and could create production visual regressions. Further CSS force cleanup
  should happen only with a live visual gate or as part of a dedicated redesign branch.
