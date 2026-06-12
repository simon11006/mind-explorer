# 검사별 "점수" 필드 조사 (학기초/말 비교 기능의 입력 명세)

> 2026-06-12, 저장 코드를 직접 추적해 확인한 사실. 비교 화면 UI(페이즈 4)는 이 명세를 따른다.

## 검사별 수치 필드 현황

| 검사 | 컬렉션 | 수치 필드 (확인된 사실) | 비교 방식 결정 |
|---|---|---|---|
| 감정나침반 | `emotions` | **`intensity`**(정수, parseInt 폴백 3 — t-growth-trend:780,1547에서 사용) + 감정종류의 긍정/부정 분류(`getEmotionCategory`) | **수치**: intensity 평균 + 긍정비율(posRatio). 성장추이 탭이 이미 first/last 비교에 같은 필드 사용(선례) |
| 생각탐험수첩(SCT) | `sct_tests` | 문서에 단일 점수 필드 **없음**. `analysis`(요약/카테고리결과/`categoryStatus`: good 등)만 저장(sct-module.js:1022 testData). 위험도 점수는 t-overview가 **리포트 생성 시점에 계산**(domainScores 기본 5) | 1차: **정성(before/after)**. 추후 categoryStatus→수치 매핑은 별도 결정 |
| 마음그림여행(HTP) | `htp_tests` | SCT와 동일 구조(분석 텍스트 중심, 단일 점수 없음) | **정성(before/after)** — 설계 §2-3의 그림검사 원칙 |
| 성격돋보기 | `personalityResults` | **`scores`**(Big5 수치, personality-module.js:2686) + `analysis`/`aiResults`. ⚠️ 날짜는 `timestamp`(ISO 문자열) — 어댑터가 처리(2026-06-12 보정) | **수치**: Big5 영역별 변화. 단 "개선/악화" 방향성은 영역별 해석 필요(외향성 증가=개선? 아님) → 방향 판정 없이 **변화량만** 제시 |
| 고민망원경 | `worryPosts` | 게시글(텍스트) — 점수 없음 | 비교 대상 제외 또는 **건수 추이**만 |
| 교우관계지도 | `relationshipResults` | 소시오그램 관계 데이터, `month`(YYYY-MM) | 1차 제외(관계 지표는 별도 설계 필요) |

## 비교 코어와의 연결

- `src/data/compare.js`는 **순수 점수 배열**을 받는다 — 위 필드에서 점수를 뽑는 건 비교 UI/어댑터의 몫.
- 감정: `docs.map(d => parseInt(d.intensity) || 3)` (성장추이와 동일 규칙).
- 위험도 분포(riskDistribution)는 1~10 척도 전제 → **감정 intensity(1~5)에 그대로 쓰면 안 됨**(전부 danger/attention로 분류됨). 위험도 분포는 리포트의 종합점수(1~10)용.
- T1/T2 기간 정의: 학기초/학기말은 월 범위(예: 3~4월 vs 11~12월)로 받고, 어댑터 `getYMD`/`getYM`으로 문서를 기간에 배정.

## 시사점 (UI 설계 시)

1. 비교 화면 1차 범위: **감정(수치) + 성격(수치 변화량) + SCT/HTP(정성 before/after)**.
2. "개선/유지/악화" 라벨은 감정(높을수록 긍정) 등 **방향이 자명한 지표에만** 붙인다. Big5는 변화량만.
3. 고민/교우관계는 1차 제외(추후 별도 지표 설계).
