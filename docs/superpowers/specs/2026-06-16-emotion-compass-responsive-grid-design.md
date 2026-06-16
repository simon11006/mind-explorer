# 감정 나침반 그리드 — 감정 개수 대응 반응형 + 찾기 쉬운 구역화 설계

작성일: 2026-06-16
상태: 승인됨(사용자가 자율 진행 위임 — 추천안 A로 진행)
관련: [감정 어휘 학습 설계 §6](2026-06-15-emotion-vocabulary-learning-design.md)(무드미터 영감 + 3분류 유지)

## 1. 문제

- 감정 나침반 "오늘 기분을 선택해주세요" 그리드가 학년 기준 **고정 열**(3·4학년 3열 / 5·6학년 4열) +
  **고정 3행**으로 짜여 있어(`css/09-emotion-module.css` `.grade-34/56`, `css/13-responsive.css` 768–1024px
  `!important` 3/4열), 단계가 올라 감정이 14개 이상이 되면 세로로 넘쳐 **태블릿 한 화면에서 잘린다.**
- 감정이 많아지면 학생이 **자기 감정을 찾기 어렵다.**

## 2. 목표 / 제약

- 감정 개수(9~27)에 따라 **레이아웃이 자동으로 맞춰져 태블릿 한 화면에 모두** 보이게.
- 학생이 **빨리 찾도록** 시각적으로 정리.
- **동작 불변:** 감정 선택→기록 로직(`selectEmotion`, `#emotion-buttons .emotion-button` 배선)은 그대로.
  카탈로그 `category`/이름/색 불변(분석 호환).
- **폴백 보존:** 데이터 계층(MaumData) 미로딩 시 기존 flat + grade 클래스 렌더 그대로(저위험).

## 3. 접근 (추천안 A — 색 구역 + 반응형)

### 3.1 찾기 쉬움: 3구역 라벨
- 감정을 분류로 묶어 **3구역**으로 표시: `좋은 기분 😊`(positive) / `그저 그런 🙂`(neutral) / `힘든 기분 😢`(negative).
- 아이가 "지금 좋은 쪽? 힘든 쪽?"으로 먼저 좁힌 뒤 고른다. 구역 내부는 무드미터식 정렬(에너지↓, 같으면 불쾌→유쾌)로 위치 안정.
- 구현: **단일 컨테이너(`#emotion-buttons`) 유지**, 각 구역 앞에 라벨 div(`grid-column: 1/-1`로 한 줄 차지)를 끼운다.
  버튼은 그대로 직속 자식 → 선택 배선(`#emotion-buttons .emotion-button` 자손 선택자) **무영향**.

### 3.2 한 화면에 맞춤: 반응형 + 밀도 티어
- `grade-34/56` 클래스를 **떼고** 새 클래스 `emotion-zones`로 전환 → 기존 고정열 `!important` 규칙이 더 이상 매칭 안 됨.
- 컬럼: `grid-template-columns: repeat(auto-fit, minmax(var(--zone-card-min), 1fr)) !important` — 폭에 따라 열 수 자동.
- **밀도 티어**(개수 기준 클래스):
  - `normal`(≤12): 설명문 유지, 카드 최소폭 130px(현행 보존).
  - `dense`(13~20): 설명문 숨김, 카드 최소폭 108px·축소.
  - `ultra`(21~27): 설명문 숨김, 카드 최소폭 92px·아이콘/높이 더 축소.
- 티어 규칙은 `#emotion-buttons.emotion-zones.zone-tier-X .emotion-button` (id+다중클래스) 특이도로
  `css/13-responsive.css`의 일반 `.emotion-button !important`를 이긴다.

## 4. 구성 단위

- **순수 로직** `src/data/emotion-grid.js`(TDD):
  - `groupEmotionsByZone(emotions)` → `[{zone,label,emotions[]}]`(positive→neutral→negative 순, 빈 구역 생략,
    구역 내 정렬, `category` 없는 항목은 neutral로 안전 처리).
  - `emotionGridDensityTier(count)` → `'normal'|'dense'|'ultra'`.
  - 브리지(`src/data/index.js`)로 `window.MaumData`에 노출.
- **렌더 분기** `emotion-module.js`(정상 경로): MaumData 그룹 함수 있고 모든 감정에 `category` 있으면 zones 렌더,
  아니면 기존 flat 렌더(폴백). 버튼 생성 코드는 지역 헬퍼로 추출해 두 경로 공용.
- **CSS** `css/09-emotion-module.css`: `.emotion-zones` 컬럼/라벨/티어 규칙 추가.

## 5. 검증

- 순수 함수 TDD(그룹 순서/빈구역/티어 경계 12·13·20·21).
- `node tools/check-syntax.mjs` + `npx vitest run`.
- 프리뷰(태블릿 768×1024 / 1024×768)에서 **14개(단계3)·27개(단계8)** 모두 한 화면에 잘림 없이,
  구역 라벨 보이고, 감정 클릭→선택 동작 유지, 콘솔 에러 0 확인.

## 6. 범위 밖 (YAGNI)

- 정통 4사분면 무드미터 좌표 배치(저학년 난이도·중립 배치 문제로 비채택).
- 검색창·즐겨찾기·최근 사용 감정 등 부가 기능.
- 폴백(grade) 경로의 레이아웃 변경.
