# 감정 나침반 — "감정 가족" 분류 + 카탈로그 재설계 설계

작성일: 2026-06-16
상태: 승인됨 — "감정 가족" 방식 + 분류 단일출처 포함(A 범위). 측정모델 재설계는 별도 과제(B)로 연기.
관련: [반응형 그리드 설계](2026-06-16-emotion-compass-responsive-grid-design.md)(이 그리드 위에 분류만 교체),
[감정 어휘 학습 설계](2026-06-15-emotion-vocabulary-learning-design.md)

## 1. 결정 요약

- "오늘 기분 선택" 그리드의 분류를 **좋은/그저그런/힘든 3구역 → "감정 가족" 6묶음**으로 바꾼다.
  - 이유: ①아이가 "난 슬픈 쪽/화나는 쪽"으로 직관적으로 찾음 ②`감정 학습하기`가 이미 `coreOf` 앵커로
    가르치므로 같은 가족 묶음이 **하나의 정신모델** ③가족은 크기차가 자연스러워 4구역식 "균형 압박"이 사라짐.
  - "좋다/나쁘다" 가치판단 라벨 제거(정서교육 원칙).
- 감정 어휘를 **27 → 34개**로 보강(새 단어 7개). 핵심 12개·기존 27개의 이름/분류(category)/coreOf/색/아이콘 **불변**(분석·기록 호환).
  바뀌는 건 일부 **해금 단계(unlockLevel)** 와 **신규 추가**뿐.
- 반응형 그리드(auto-fit 열 + 밀도 티어)는 [직전 설계](2026-06-16-emotion-compass-responsive-grid-design.md) 그대로 사용.
  바뀌는 건 묶는 기준(zone→family)과 라벨뿐.

## 2. 6개 감정 가족

| key | 라벨 | 성격 |
|---|---|---|
| `joy` | 😊 기쁘고 신나는 마음 | 기쁨·기대·자부심 계열 |
| `calm` | 😌 편안하고 차분한 마음 | 평온 계열 |
| `sad` | 😢 슬프고 외로운 마음 | 슬픔·외로움 계열 |
| `anger` | 😠 화나고 답답한 마음 | 분노 계열 |
| `worry` | 😰 걱정되고 무서운 마음 | 불안·두려움 계열 |
| `neutral` | 🤔 그 밖의 마음 | 중립(지루·궁금·피곤·고민) |

- 표시 순서: joy → calm → sad → anger → worry → neutral.
- 각 감정에 `family` 필드를 카탈로그에 추가(분류는 `category`와 별개로 유지 — category는 분석 호환용 불변).

## 3. 새 감정 단어 7개 (사용자 승인)

| 단어 | family | category | coreOf | icon | valence/energy | 뜻(아이용) |
|---|---|---|---|---|---|---|
| 만족해 | calm | positive | 편안해 | 🙂 | 2 / -1 | 마음에 차고 좋아요 |
| 포근해 | calm | positive | 편안해 | 🤗 | 2 / -1 | 따뜻하고 감싸인 느낌이에요 |
| 평화로워 | calm | positive | 편안해 | 😇 | 2 / -2 | 다툼 없이 조용하고 좋아요 |
| 든든해 | calm | positive | 편안해 | 🫶 | 2 / 0 | 기댈 데가 있어 마음이 놓여요 |
| 홀가분해 | calm | positive | 편안해 | 😮‍💨 | 2 / 0 | 짐을 내려놓은 듯 가벼워요 |
| 무서워 | worry | negative | 걱정돼 | 😱 | -2 / 2 | 겁이 나고 마음이 떨려요 |
| 당황스러워 | worry | negative | 걱정돼 | 😵 | -1 / 1 | 갑작스러워 어쩔 줄 모르겠어요 |

- 색(color)은 구현 시 가족 톤에 맞춰 지정(calm=연초록/민트 계열, worry=회보라 계열). 기존 감정 색은 불변.
- `EMOTION_CONTENT`(emotion-content.js)에 7개의 meaning + examples(2개씩) 추가 — `감정 학습하기` 카드·퀴즈가 쓴다.

## 4. 전체 34개 — 가족 × 해금 단계

> 핵심 규칙: **L1=10·L2=13(사용자 지정)**, L1·L2의 기존 9/12개는 그대로 + calm 보강(만족해 L1). 이후 L3~L8에서
> 각 단계가 여러 가족에 걸쳐 늘도록 배치(어느 단계든 모든 가족이 존재 → 아이가 늘 자기 감정을 찾음).

| 단계 | 누적 | 추가되는 감정(가족) |
|---|---|---|
| 1 | 10 | 행복해(joy)·기대돼(joy)·편안해(calm)·**만족해(calm,새)**·슬퍼(sad)·화가 나(anger)·걱정돼(worry)·지루해(neutral)·궁금해(neutral)·피곤해(neutral) |
| 2 | 13 | 뿌듯해(joy)·외로워(sad)·고민돼(neutral) |
| 3 | 17 | 신나(joy)·짜증나(anger)·**포근해(calm,새)**·긴장돼(worry) |
| 4 | 21 | 즐거워(joy)·속상해(sad)·**무서워(worry,새)**·**평화로워(calm,새)** |
| 5 | 24 | 설레(joy)·서운해(sad)·억울해(anger) |
| 6 | 28 | 자랑스러워(joy)·**든든해(calm,새)**·불안해(worry)·실망했어(sad) |
| 7 | 31 | 부끄러워(worry)·**홀가분해(calm,새)**·**당황스러워(worry,새)** |
| 8 | 34 | 고마워(joy)·미안해(sad)·쓸쓸해(sad) |

가족별 최종 개수: joy 8 · calm 6 · sad 7 · anger 3 · worry 6 · neutral 4 (= 34). 크기차는 자연스럽게 허용.
모든 단계에 6가족이 1개 이상 존재(L1부터 전 가족 등장) → 어느 학급 단계든 아이가 자기 감정 가족을 찾을 수 있음.

## 5. 구현 영향

1. **`src/data/emotion-catalog.js`**: 7개 신규 항목 추가, 일부 `unlockLevel` 재배치, 모든 항목에 `family` 추가.
   핵심 12개·기존 항목의 name/category/coreOf/icon/color **불변**(테스트로 강제).
2. **`src/data/emotion-content.js`**: 신규 7개 meaning+examples 추가(카탈로그 커버 테스트가 누락 잡음).
3. **`src/data/emotion-grid.js`**: `groupEmotionsByZone`(3구역) → `groupEmotionsByFamily`로 교체(가족 순서·라벨·빈 가족 생략).
   `emotionGridDensityTier`는 그대로. **직전에 도입한 zone 분류를 대체**(이 스펙이 그 부분을 supersede).
4. **`emotion-module.js`**: 렌더가 `groupEmotionsByFamily` 호출 + 가족 라벨. 선택 동작·폴백 불변.
5. **`css/09-emotion-module.css`**: `.emotion-zone-label` 재사용(이름 유지). 가족 톤 색은 선택적.
6. **`감정 학습하기`(emotion-learning)**: 로직 불변(`nextLevelEmotions(level)`를 그대로 사용). 단어가 늘어 가르칠 대상만 바뀜.
   퀴즈/콘텐츠는 신규 단어 content 추가로 자동 포함.
7. **감정 분류(category) 단일출처화** — 현재 긍정/부정/중립 판정이 **하드코딩 12개 목록**으로만 되어 있어
   확장 15개·신규 7개가 분석에서 무시됨([legacy-utils.js:153 `getEmotionCategory`](../../../shared/legacy-utils.js),
   [t-growth-trend.js:47 `GT_POSITIVE/NEGATIVE/NEUTRAL_EMOTIONS`](../../../teacher/t-growth-trend.js), 그 외 파일도 grep으로 전수 조사).
   → **카탈로그 `category`에서 읽도록 일원화**(브리지로 `getEmotionCategory` 노출 or 목록을 카탈로그에서 생성).
   - 긍정/부정/중립은 **서술용 분류로 유지**(필요함). 단 "긍정률 = 건강점수" 모델은 **이번 범위에서 변경하지 않음**(공식 불변, 더 키우지도 않음).
   - ⚠️ **동작 변화 주의**: 이 일원화로 확장·신규 감정이 이제 분석에 잡혀 **교사 화면의 긍정률/위험도 숫자가 달라진다**(기존 누락을 바로잡는 교정).
     **별도 커밋으로 분리하고 더미 학급으로 전후 확인** 후 적용.
   - 측정 모델 자체 재설계(다양성·강도추이 중심, 긍정률 의존 축소, 관심 기준선 교육자 결정)는 **과제 B로 연기**.

## 6. 검증

- 순수 함수 TDD: `groupEmotionsByFamily`(가족 순서/빈 가족/미지정 fallback), 카탈로그 불변식(핵심12 보존·family 전원 존재·content 커버),
  단계별 누적수(10/13/…/34)·전 단계 6가족 존재.
- `node tools/check-syntax.mjs` + `npx vitest run`.
- 프리뷰(태블릿 세로/가로)에서 단계 1·4·8을 가족 라벨로 렌더 → 잘림 0, 가족별 묶임, 선택 동작 유지, 콘솔 0.

## 7. 범위 밖 (YAGNI) / 후속 과제 B

- 4구역(무드미터) 좌표 배치 — 가족 방식 채택으로 비채택.
- 감정 색/아이콘 전면 개편 — 신규 7개만 지정, 기존 불변.
- 학기 자동 진급 로직 변경 — 무관.
- **측정 모델 재설계(과제 B, 별도 brainstorm):** "긍정률→위험도" 의존을 줄이고 **감정 다양성(granularity) + 강도 추이**
  중심으로. "부정 많음=불건강" 병리화 제거, 2 vs 3 가족 비대칭으로 인한 긍정률 하향 편향 해소. "관심 필요" 기준선은
  교육자/상담교사가 결정·검토(앱은 진단 도구가 아닌 지원 도구). 보고서·성장추이·학기비교 전반 영향 → 신중한 설계 필요.
