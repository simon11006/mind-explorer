# 측정 모델 재설계 (과제 B) 구현 계획

> **For agentic workers:** 각 step 체크박스. 순수 코어부터 TDD, 화면은 플래그 뒤 마지막에.

**Goal:** 비병리화 측정 모델(다양성+강도추이+참여+서술분포+지원신호)을 순수 함수로 만들고, 플래그 뒤 새 화면으로 병행.
기존 건강도/위험도/분류 공식은 불변.

**설계:** `docs/superpowers/specs/2026-06-17-measurement-model-redesign-design.md`

**제약:** 기존 화면/공식 무변경. 새 코어는 화면 미연결로 먼저(동작 0 변화). 플래그 OFF 시 기존과 100% 동일.

---

## Phase B1 — 순수 측정 코어 (TDD, 화면 미연결 = 안전)

### Task 1: granularity (감정 다양성)
- Files: `src/data/measurement.js`(신규), `tests/data/measurement.test.js`(신규)
- [ ] `emotionGranularity(records, opts)` → `{ distinctEmotions, distinctFamilies, granularityIndex }`.
  - distinctFamilies는 카탈로그 family로(브리지 의존 회피 위해 family 조회 함수 주입 가능: `opts.familyOf`).
  - granularityIndex = distinctEmotions / max(1, min(records.length, opts.vocabSize||records.length)).
- [ ] 테스트: 고유 카운트, 가족 카운트(중복 가족), 빈/널 → 0, 지수 경계.
- [ ] 커밋 `feat(measurement): emotion granularity (pure)`.

### Task 2: intensityTrend (강도 추이)
- [ ] `intensitySummary(records, opts)` → `{ meanIntensity, negMeanIntensity, highIntensityNegativeCount }`.
  - 부정 판정은 `opts.categoryOf`(주입, 기본은 카탈로그 위임) 사용. highIntensity 기준 `opts.highThreshold||4`.
- [ ] `intensityTrend(records, opts)` → 전/후반 분할(`splitMonthsHalf`/단순 절반) 후 negMeanIntensity·highCount 변화 →
  `{ direction: 'eased'|'same'|'worsened'|null, ... }`. 데이터 부족 null.
- [ ] 테스트: 평균, 부정평균, 고강도카운트, 추이 방향, 데이터부족 null.
- [ ] 커밋 `feat(measurement): intensity summary + trend (pure)`.

### Task 3: distribution (서술 분포)
- [ ] `emotionDistribution(records, opts)` → `{ counts:{positive,negative,neutral}, ratios:{...}, byFamily:{...}, total }`.
- [ ] 테스트: 카운트/비율/byFamily/빈입력.
- [ ] 커밋 `feat(measurement): descriptive distribution (pure)`.

### Task 4: supportSignals (지원 신호, 진단 아님)
- [ ] `SUPPORT_SIGNAL_DEFAULTS` 상수 + `supportSignals(records, opts)` →
  `[{ id, active, value, threshold, message }]` (frequentHighIntensityNegative, risingDistress, lowParticipation, consecutiveDistress).
  - 임계값은 opts로 오버라이드 가능(교육자 조정 대비).
- [ ] 테스트: 각 신호 경계 on/off, 임계값 오버라이드.
- [ ] 커밋 `feat(measurement): support signals (educator-tunable, non-diagnostic)`.

### Task 5: 브리지 노출
- [ ] `src/data/index.js`에 measurement 함수 노출(`window.MaumData`). 호출처 없으니 무영향.
- [ ] `npm run build` + `npx vitest run`. 커밋 `feat(bridge): expose measurement model`.

---

## Phase B2 — 플래그 뒤 새 화면 (성장추이 "마음 지표" 하위 탭)

### Task 6: 렌더러(순수 HTML 생성) + 테스트
- Files: `src/ui/measurement-view.js`(신규) + 테스트
- [ ] `renderMeasurementHTML(classData, opts)` 순수 함수(XSS 이스케이프). 학급 요약 + 학생별 표.
- [ ] 테스트(정규화 비교), 커밋.

### Task 7: 성장추이 탭 배선(플래그 뒤)
- [ ] `?measure=new`일 때만 "마음 지표(새 모델)" 하위 탭 추가. OFF면 마크업/동작 100% 동일.
- [ ] check-syntax + vitest + 프리뷰(플래그 ON/OFF diff). 커밋.

### Task 8: 검증 + 문서
- [ ] 더미 학급으로 현행 대비 비병리화 확인(고학년 부정多 학급 불이익 해소).
- [ ] PROGRESS.md 갱신. 커밋.

---

## Self-Review
- 안전: 코어는 미연결, 화면은 플래그 뒤 → 기존 동작 0 변화.
- 비대칭 편향: 분포를 단일 긍정률 점수로 환원 안 함 → 편향 점수 미반영.
- 비병리화: 부정 감정 종류↑도 다양성=성장으로, 고통은 강도·추이로만.
- 교육자 결정: 임계값 opts化 + 기본값 보수적.
